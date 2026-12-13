/*
 * اختبار إصلاح الوزن: حفظ وزن قبل اكتمال تحميل السحابة (السبب الجذري للمشكلة)،
 * وانعكاسه في كل أجزاء التطبيق، وعدم التكرار في نفس اليوم، وبقاؤه بعد إعادة التحميل.
 */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert/strict');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

// قاعدة بيانات وهمية بطيئة، تبدأ ببيانات تشبه بيانات المستخدمة الحقيقية (وجبات بلا أوزان)
const MOCK = (delay) => {
  const K = '__mockdb';
  const seed = {
    'app/config': { profile: { startWeight: 63.85, targetWeight: 55, height: 155, startDate: '2026-12-10', endDate: '2027-03-08', waterGoal: 8, stepsGoal: 8000, weighDays: [5] }, budgets: [{ from: '2000-01-01', value: 1400 }], milestones: [{ id: 'm1', label: 'نهاية رجب', date: '2027-01-08', weight: 60.9 }, { id: 'm2', label: 'نهاية شعبان', date: '2027-02-07', weight: 57.95 }, { id: 'm3', label: 'نهاية رمضان', date: '2027-03-08', weight: 55 }], version: 1 },
    'app/weights': { list: [] },
    'months/2026-12': { meals: [{ id: 'a1', date: '2026-12-11', type: 'breakfast', name: 'بيض زعتر', calories: 272, createdAt: 1 }, { id: 'a2', date: '2026-12-13', type: 'breakfast', name: 'حليب', calories: 13, createdAt: 2 }], days: {} }
  };
  const all = () => JSON.parse(sessionStorage.getItem(K) || 'null') || seed;
  const put = o => sessionStorage.setItem(K, JSON.stringify(o));
  const wait = () => new Promise(r => setTimeout(r, delay));
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => d, metadata: { fromCache: false } });
  const db = {
    doc: p => ({ get: async () => { await wait(); return snap(p, all()[p]); }, set: async d => { const o = all(); o[p] = d; put(o); } }),
    collection: c => ({ get: async () => { await wait(); const o = all(); return { docs: Object.keys(o).filter(k => k.startsWith(c + '/')).map(k => snap(k.split('/').pop(), o[k])) }; } })
  };
  window.claude = { use: async n => (n === 'db' ? db : null) };
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.clock.install({ time: new Date('2026-12-13T08:00:00') });
  await page.addInitScript(MOCK, 1500);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const txt = async s => (await page.locator(s).first().innerText()).trim();
  const cloud = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('__mockdb')));
  const settle = async () => { await page.clock.runFor(4000); await page.waitForFunction(() => document.getElementById('sync').dataset.state === 'synced'); await page.waitForTimeout(100); };

  await page.goto(URL);
  // 1) حفظ وزن قبل وصول بيانات السحابة (هذا ما كان يضيع)
  await page.click('.tab[data-tab=weight]');
  assert.equal(await page.inputValue('#weight-form [name=date]'), '2026-12-13', 'تاريخ اليوم الافتراضي');
  await page.fill('#weight-form [name=weight]', '٦٣٫٢ كجم'); // أرقام عربية + وحدة
  await page.click('#weight-form button[type=submit]');
  assert.equal(await txt('[data-testid=w-current]'), '63.20');
  await settle();
  assert.equal(await txt('[data-testid=w-current]'), '63.20', 'الوزن بقي بعد وصول بيانات السحابة');
  let c = await cloud();
  assert.equal(c['app/weights'].list.length, 1);
  assert.equal(c['app/weights'].list[0].weight, 63.2);
  assert.equal(c['app/weights'].list[0].date, '2026-12-13');
  assert.equal(c['months/2026-12'].meals.length, 2, 'الوجبات السابقة لم تُحذف');
  console.log('✓ وزن محفوظ قبل اكتمال التحميل لم يعد يضيع، ورُفع إلى السحابة بتاريخه الصحيح');

  // 2) الكتابة أثناء التحميل تبقى في الخانة
  await page.reload();
  await page.click('.tab[data-tab=weight]');
  await page.fill('#weight-form [name=weight]', '63.1');
  await settle();
  assert.equal(await page.inputValue('#weight-form [name=weight]'), '63.1', 'المكتوب لم يُمسح');
  console.log('✓ ما يُكتب في خانة الوزن لا يُمسح عند وصول البيانات');

  // 3) نفس اليوم: تحديث وليس تكرار
  await page.click('#weight-form button[type=submit]');
  assert.match(await txt('#toast'), /تم تحديث وزن هذا اليوم/);
  assert.equal(await page.locator('.table tbody tr').count(), 1);
  assert.equal(await txt('[data-testid=w-current]'), '63.10');
  await page.waitForTimeout(100);
  c = await cloud();
  assert.equal(c['app/weights'].list.length, 1);
  assert.equal(c['app/weights'].list[0].weight, 63.1);
  console.log('✓ وزن جديد في نفس اليوم يحدّث القراءة دون تكرار');

  // 4) يوم سابق + الانعكاس في كل الأجزاء
  await page.fill('#weight-form [name=date]', '2026-12-10');
  await page.fill('#weight-form [name=weight]', '63.85');
  await page.click('#weight-form button[type=submit]');
  assert.equal(await txt('[data-testid=w-current]'), '63.10', 'الوزن الحالي = آخر تاريخ');
  assert.equal(await txt('[data-testid=w-lost]'), '0.75');
  assert.equal(await txt('[data-testid=w-remaining]'), '8.10');
  assert.equal(await page.locator('.table tbody tr').count(), 2);
  assert.match(await txt('.table tbody tr:first-child'), /13\/12\/2026[\s\S]*63.10[\s\S]*-0.75/);
  assert.equal(await page.locator('#weight-chart svg circle').count(), 3, 'نقطتان + علامة آخر قراءة');
  assert.match(await txt('.compare'), /8.5%/);
  await page.click('.tab[data-tab=dashboard]');
  assert.equal(await txt('[data-testid=current-weight]'), '63.10كجم');
  assert.equal(await txt('[data-testid=remaining-kg]'), '8.10');
  assert.equal(await txt('[data-testid=lost-kg]'), '0.75');
  assert.equal(await txt('[data-testid=progress-pct]'), '8.5%');
  assert.match(await txt('.hero-note'), /آخر تسجيل: 13\/12\/2026/);
  assert.match(await txt('.ms .ms-need'), /باقي 2.20 كجم/);
  assert.ok(await page.locator('#dash-chart svg circle').count() >= 3);
  await page.click('.tab[data-tab=daily]');
  // 13/12 أحد — ليس يوم قياس لكن فيه وزن مسجل
  assert.equal(await page.locator('.check[data-item=weight]').getAttribute('class'), 'check done');
  console.log('✓ الوزن ينعكس في: اللوحة، المتبقي، نسبة النزول، الأهداف، الرسمين، السجل، التحدي اليومي');

  // 5) إعادة التحميل ومسح بيانات الجهاز: البيانات باقية
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await settle();
  await page.click('.tab[data-tab=weight]');
  assert.equal(await txt('[data-testid=w-current]'), '63.10');
  assert.equal(await page.locator('.table tbody tr').count(), 2);
  console.log('✓ البيانات باقية بعد إعادة التحميل ومسح بيانات الجهاز');

  // 6) حذف قبل اكتمال التحميل لا يُعيد القراءة المحذوفة
  await page.reload();
  await page.click('.tab[data-tab=weight]');
  await page.click('.table tr:has-text("63.85") [data-action=del-weight]');
  await settle();
  assert.equal(await page.locator('.table tbody tr').count(), 1);
  c = await cloud();
  assert.deepEqual(c['app/weights'].list.map(w => w.weight), [63.1]);
  console.log('✓ الحذف أثناء التحميل يُحترم');

  // 7) قراءات مكررة قديمة لنفس اليوم تُدمج عند الفتح
  await page.evaluate(() => { const o = JSON.parse(sessionStorage.getItem('__mockdb')); o['app/weights'].list.push({ id: 'dup', date: '2026-12-13', weight: 63.4, createdAt: 1 }); sessionStorage.setItem('__mockdb', JSON.stringify(o)); localStorage.clear(); });
  await page.reload(); await settle();
  await page.click('.tab[data-tab=weight]');
  assert.equal(await page.locator('.table tbody tr').count(), 1);
  assert.equal(await txt('[data-testid=w-current]'), '63.10');
  console.log('✓ لا تكرار لنفس اليوم حتى لو وُجد في بيانات قديمة');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('كل اختبارات الوزن نجحت ✅');
})().catch(e => { console.error('✗ FAILED:', e.message); process.exit(1); });
