/* اختبار المزامنة السحابية بقاعدة بيانات وهمية تحاكي claude.use("db") */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert/strict');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

const MOCK = () => {
  const K = '__mockdb';
  const all = () => JSON.parse(sessionStorage.getItem(K) || '{}');
  const put = o => sessionStorage.setItem(K, JSON.stringify(o));
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  const db = {
    doc: p => ({ path: p, get: async () => snap(p.split('/').pop(), all()[p]),
      set: async d => { const o = all(); o[p] = d; put(o); window.__writes = (window.__writes || 0) + 1; } }),
    collection: c => ({ get: async () => { const o = all(); const docs = Object.keys(o).filter(k => k.startsWith(c + '/')).map(k => snap(k.split('/').pop(), o[k])); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; } })
  };
  window.claude = { use: async n => (n === 'db' ? db : null) };
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.clock.install({ time: new Date('2026-12-11T09:00:00') });
  await page.addInitScript(MOCK);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForFunction(() => document.getElementById('sync').dataset.state === 'synced');
  assert.equal(await page.evaluate(() => window.__writes || 0), 0, 'no writes of starter data on load');

  await page.click('.tab[data-tab=calories]');
  await page.fill('#meal-form [name=name]', 'شوفان');
  await page.fill('#meal-form [name=calories]', '450');
  await page.click('#meal-form button[type=submit]');
  await page.click('.tab[data-tab=weight]');
  await page.fill('#weight-form [name=weight]', '63.5');
  await page.click('#weight-form button[type=submit]');
  await page.waitForTimeout(200);
  const db = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__mockdb')));
  assert.deepEqual(Object.keys(db).sort(), ['app/config', 'app/weights', 'months/2026-12']);
  assert.equal(db['months/2026-12'].meals[0].calories, 450);
  console.log('✓ الكتابة إلى السحابة عند التعديل فقط');

  // مسح بيانات الجهاز ثم إعادة الفتح: تعود البيانات من السحابة
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => document.getElementById('sync').dataset.state === 'synced');
  await page.click('.tab[data-tab=calories]');
  assert.equal((await page.locator('[data-testid=cal-remaining]').innerText()).trim(), '950');
  await page.click('.tab[data-tab=weight]');
  assert.equal((await page.locator('[data-testid=w-current]').innerText()).trim(), '63.50');
  console.log('✓ استعادة البيانات من السحابة بعد مسح الجهاز');

  // الحذف يُزامن
  await page.click('.tab[data-tab=calories]');
  await page.click('.meal [data-action=del-meal]');
  await page.waitForTimeout(200);
  const db2 = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__mockdb')));
  assert.equal(db2['months/2026-12'].meals.length, 0);
  console.log('✓ الحذف يُزامن');

  // نافذة التأكيد داخل الصفحة
  await page.click('.tab[data-tab=settings]');
  await page.click('[data-action=reset]');
  assert.equal(await page.locator('#confirm-dlg').isVisible(), true);
  await page.click('#confirm-dlg [data-cancel]');
  assert.equal(await page.locator('#confirm-dlg').isVisible(), false);
  console.log('✓ نافذة التأكيد تعمل بدون confirm()');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('كل اختبارات المزامنة نجحت ✅');
})().catch(e => { console.error('✗ FAILED:', e.message); process.exit(1); });
