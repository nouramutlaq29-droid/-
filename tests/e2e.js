/* اختبار شامل في المتصفح عبر Playwright: node tests/e2e.js [outDir] */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert/strict');

const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = process.argv[2] || path.resolve(__dirname, '..', 'test-results');
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar-SA', acceptDownloads: true });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date('2026-12-11T09:00:00') });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text()) && !/ERR_/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  const txt = async sel => (await page.locator(sel).first().innerText()).trim();
  const tab = async name => { await page.click(`.tab[data-tab=${name}]`); };
  const step = (s) => console.log('✓', s);

  await page.goto(URL);
  // 1) اللوحة
  assert.equal(await txt('[data-testid=current-weight]'), '63.85كجم'.replace('كجم', '') + 'كجم');
  assert.equal(await txt('[data-testid=remaining-kg]'), '8.85');
  const ms = await page.locator('.ms .ms-w').allInnerTexts();
  assert.deepEqual(ms.map(s => s.replace(/\s*كجم/, '')), ['60.90', '57.95', '55.00']);
  assert.equal(await txt('[data-testid=dash-remaining]'), '1,400');
  await page.screenshot({ path: OUT + '/01-dashboard-mobile.png', fullPage: true });
  step('اللوحة: الوزن الحالي والمتبقي والأهداف الشهرية');

  // 2) السعرات — مثال المستخدم
  await tab('calories');
  const add = async (type, name, cal) => {
    await page.check(`#meal-form input[name=type][value=${type}]`, { force: true });
    await page.fill('#meal-form [name=name]', name);
    await page.fill('#meal-form [name=calories]', String(cal));
    await page.click('#meal-form button[type=submit]');
  };
  await add('breakfast', 'شوفان بالحليب', 450);
  assert.equal(await txt('[data-testid=cal-remaining]'), '950');
  await add('lunch', 'دجاج ورز', 550);
  await add('dinner', 'سلطة وتونة', 300);
  await add('snack', 'تفاحة', '١٠٠'); // أرقام عربية
  assert.equal(await txt('[data-testid=cal-eaten]'), '1,400');
  assert.equal(await txt('[data-testid=cal-remaining]'), '0');
  step('السعرات: 450+550+300+100 → المتبقي 0 (مع أرقام عربية)');

  // تحقق من الأخطاء
  await page.fill('#meal-form [name=name]', '');
  await page.fill('#meal-form [name=calories]', '200');
  await page.click('#meal-form button[type=submit]');
  assert.match(await txt('#meal-err'), /اسم الوجبة مطلوب/);
  assert.equal(await txt('[data-testid=cal-remaining]'), '0');
  step('السعرات: رفض وجبة بدون اسم');

  // تعديل
  await page.click('.meal:has-text("شوفان") [data-action=edit-meal]');
  assert.equal(await page.inputValue('#meal-form [name=calories]'), '450');
  await page.fill('#meal-form [name=calories]', '400');
  await page.click('#meal-form button[type=submit]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '50');
  step('السعرات: تعديل وجبة يحدّث المتبقي (50)');

  // حذف ثم تراجع
  await page.click('.meal:has-text("تفاحة") [data-action=del-meal]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '150');
  await page.click('#toast [data-action=undo]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '50');
  await page.click('.meal:has-text("تفاحة") [data-action=del-meal]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '150');
  step('السعرات: حذف وجبة + تراجع');

  // مشروب يتجاوز الميزانية
  await add('drink', 'لاتيه', 250);
  assert.equal(await txt('[data-testid=cal-remaining]'), '−100');
  assert.match(await txt('.summary .note'), /دون أي تعويض/);
  await page.screenshot({ path: OUT + '/02-calories-mobile.png', fullPage: true });
  step('السعرات: التجاوز يعرض رسالة لطيفة بلا تعويض');

  // 3) الحفظ بعد إعادة التحميل
  await page.reload();
  await tab('calories');
  assert.equal(await txt('[data-testid=cal-remaining]'), '−100');
  assert.equal(await page.locator('.meal').count(), 4);
  step('الحفظ: البيانات باقية بعد إعادة التحميل');

  // 4) يوم جديد لا يصفّر السابق + الميزانية تسري للأمام
  await page.click('.datenav [data-action=day-next]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '1,400');
  await page.click('[data-action=edit-budget]');
  await page.fill('#budget-form input', '1500');
  await page.click('#budget-form button');
  assert.equal(await txt('[data-testid=cal-budget]'), '1,500');
  await add('breakfast', 'بيض', 300);
  assert.equal(await txt('[data-testid=cal-remaining]'), '1,200');
  await page.click('.datenav [data-action=day-prev]');
  assert.equal(await txt('[data-testid=cal-budget]'), '1,400');
  assert.equal(await txt('[data-testid=cal-remaining]'), '−100');
  step('الأيام: اليوم التالي منفصل، والميزانية الجديدة لا تغيّر الأيام السابقة');

  // 5) الوزن
  await tab('weight');
  const addW = async (date, v) => {
    await page.fill('#weight-form [name=date]', date);
    await page.fill('#weight-form [name=weight]', String(v));
    await page.click('#weight-form button[type=submit]');
  };
  await addW('2026-12-10', 63.85);
  await addW('2026-12-11', 63.4);
  assert.equal(await txt('[data-testid=w-current]'), '63.40');
  assert.equal(await txt('[data-testid=w-lost]'), '0.45');
  assert.equal(await txt('[data-testid=w-weekly]'), '—');
  await addW('2026-12-12', 63.6);
  assert.match(await txt('[data-testid=fluct]'), /ليست دهونًا/);
  await addW('2026-12-18', 63.0);
  const weekly = Number(await txt('[data-testid=w-weekly]'));
  assert.ok(weekly > 0.3 && weekly < 1.2, 'weekly=' + weekly);
  assert.equal(await page.locator('.table tbody tr').count(), 4);
  // نفس التاريخ يحدّث
  await addW('2026-12-18', 62.9);
  assert.equal(await page.locator('.table tbody tr').count(), 4);
  assert.equal(await txt('[data-testid=w-current]'), '62.90');
  // تعديل وحذف
  await page.click('.table tr:has-text("62.90") [data-action=edit-weight]');
  await page.fill('#weight-form [name=weight]', '62.95');
  await page.click('#weight-form button[type=submit]');
  assert.equal(await txt('[data-testid=w-current]'), '62.95');
  await page.click('.table tr:has-text("63.60") [data-action=del-weight]');
  assert.equal(await page.locator('.table tbody tr').count(), 3);
  // قيمة غير منطقية
  await addW('2026-12-19', 5);
  assert.match(await txt('#weight-err'), /بين 30 و 250/);
  assert.equal(await page.locator('#weight-chart svg circle').count() >= 3, true);
  // التلميح في الرسم
  const svgBox = page.locator('#weight-chart svg');
  await svgBox.scrollIntoViewIfNeeded();
  const box = await svgBox.boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  assert.equal(await page.locator('#weight-chart .chart-tip').isVisible(), true);
  await page.screenshot({ path: OUT + '/03-weight-mobile.png', fullPage: true });
  step('الوزن: تسجيل، تحديث، تعديل، حذف، متوسط أسبوعي، تذبذب، رسم وتلميح');

  // 6) التحدي اليومي (11/12 جمعة = يوم قياس وفيه وزن)
  await tab('daily');
  for (let i = 0; i < 8; i++) await page.click('[data-action=water][data-delta="1"]');
  assert.equal(await txt('[data-testid=water-count]'), '8');
  await page.fill('#steps-form input', '8500');
  await page.click('#steps-form button');
  await page.click('[data-action=toggle-meals]');
  const states = await page.locator('.check').evaluateAll(els => els.map(e => e.dataset.item + ':' + e.className.split(' ')[1]));
  assert.deepEqual(states, ['calories:todo', 'water:done', 'steps:done', 'meals:done', 'weight:done']);
  assert.match(await txt('.daily-head .ring-label b'), /4\/5/);
  step('اليومي: الماء والخطوات والوجبات والوزن (السعرات فوق الميزانية = غير منجز)');
  // سجل الأيام والانتقال إليها
  assert.ok(await page.locator('.history li').count() >= 2);
  await page.click('.history [data-date="2026-12-12"]');
  assert.match(await txt('.datenav .dn-main'), /غدًا/);
  await page.screenshot({ path: OUT + '/04-daily-mobile.png', fullPage: true });
  step('اليومي: سجل الأيام السابقة قابل للفتح');

  // 7) الإعدادات: تعديل الأهداف
  await tab('settings');
  await page.fill('.ms-row:nth-child(1) [name=weight]', '61');
  await page.click('#ms-form button[type=submit]');
  await page.click('[data-action=add-ms]');
  await page.fill('.ms-row:nth-child(4) [name=label]', 'منتصف رمضان');
  await page.fill('.ms-row:nth-child(4) [name=date]', '2027-02-22');
  await page.fill('.ms-row:nth-child(4) [name=weight]', '56.5');
  await page.click('#ms-form button[type=submit]');
  await page.fill('#profile-form [name=waterGoal]', '10');
  await page.click('#profile-form button[type=submit]');
  await tab('dashboard');
  const ms2 = await page.locator('.ms h3').allInnerTexts();
  assert.deepEqual(ms2, ['نهاية رجب', 'نهاية شعبان', 'منتصف رمضان', 'نهاية رمضان']);
  assert.match(await txt('.ms .ms-w'), /61.00/);
  assert.equal(await txt('[data-testid=current-weight]'), '62.95كجم');
  await page.screenshot({ path: OUT + '/05-dashboard-filled-mobile.png', fullPage: true });
  step('الإعدادات: تعديل وإضافة أهداف، وتعديل هدف الماء');

  // 8) التصدير
  await tab('settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action=export]')]);
  const data = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
  assert.equal(data.data.meals.length, 5);
  assert.equal(data.data.weights.length, 3);
  assert.ok(data.data.meals.every(m => m.date && m.createdAt));
  step('البيانات: التصدير يحتوي الوجبات والأوزان مع تواريخها');

  // 9) لا تمرير أفقي في أي قسم
  for (const t of ['dashboard', 'calories', 'weight', 'daily', 'settings']) {
    await tab(t);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(over <= 0, t + ' overflows by ' + over);
  }
  step('التجاوب: لا يوجد تمرير أفقي على عرض 390px');

  // 10) سطح المكتب
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const t of ['dashboard', 'calories', 'weight']) {
    await tab(t);
    await page.screenshot({ path: OUT + `/06-${t}-desktop.png`, fullPage: true });
  }
  step('سطح المكتب: لقطات الشاشة');

  // 11) الانتقال ليوم جديد أثناء فتح التطبيق
  await tab('calories');
  await page.click('.datenav [data-action=day-today]').catch(() => {});
  await page.clock.fastForward('24:00:00');
  await page.waitForTimeout(100);
  assert.match(await txt('.datenav .dn-main'), /اليوم/);
  assert.equal(await txt('[data-testid=cal-remaining]'), '1,200'); // 12/12: ميزانية 1500 − بيض 300
  await page.click('.datenav [data-action=day-prev]');
  assert.equal(await txt('[data-testid=cal-remaining]'), '−100');
  step('منتصف الليل: العرض ينتقل لليوم الجديد والبيانات السابقة محفوظة');

  assert.deepEqual(errors, [], 'console errors: ' + errors.join('\n'));
  step('لا توجد أخطاء في الكونسول');
  await browser.close();
  console.log('\nكل الاختبارات نجحت ✅');
})().catch(async e => { console.error('✗ FAILED:', e.message); process.exit(1); });
