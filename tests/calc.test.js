const test = require('node:test');
const assert = require('node:assert/strict');
const WC = require('../js/calc.js');

function fresh() { return WC.defaultState(); }
let n = 0;
function meal(date, type, calories, name = 'x') { return { id: 'm' + (++n), date, type, name, calories, createdAt: n }; }
function w(date, weight) { return { id: 'w' + (++n), date, weight, createdAt: n }; }

test('القيم الافتراضية مطابقة للمطلوب', () => {
  const s = fresh();
  assert.equal(s.profile.startWeight, 63.85);
  assert.equal(s.profile.targetWeight, 55);
  assert.equal(s.profile.height, 155);
  assert.equal(WC.budgetFor(s, '2026-12-11'), 1400);
  assert.deepEqual(s.milestones.map(m => m.weight), [60.90, 57.95, 55]);
});

test('مثال المستخدم: 450+550+300+100 = 1400 والمتبقي صفر', () => {
  const s = fresh(), d = '2026-12-11';
  s.meals.push(meal(d, 'breakfast', 450), meal(d, 'lunch', 550), meal(d, 'dinner', 300), meal(d, 'snack', 100));
  const cs = WC.calorieSummary(s, d);
  assert.equal(cs.eaten, 1400);
  assert.equal(cs.remaining, 0);
  assert.equal(cs.byType.lunch, 550);
});

test('التعديل والحذف يحدثان المتبقي', () => {
  const s = fresh(), d = '2026-12-11';
  const m = meal(d, 'breakfast', 450); s.meals.push(m, meal(d, 'drink', 120));
  assert.equal(WC.calorieSummary(s, d).remaining, 830);
  m.calories = 300;
  assert.equal(WC.calorieSummary(s, d).remaining, 980);
  s.meals = s.meals.filter(x => x.id !== m.id);
  assert.equal(WC.calorieSummary(s, d).remaining, 1280);
});

test('الأيام منفصلة ولا يحدث تصفير', () => {
  const s = fresh();
  s.meals.push(meal('2026-12-11', 'lunch', 600), meal('2026-12-12', 'lunch', 200));
  assert.equal(WC.caloriesFor(s, '2026-12-11'), 600);
  assert.equal(WC.caloriesFor(s, '2026-12-12'), 200);
  assert.deepEqual(WC.historyDates(s), ['2026-12-12', '2026-12-11']);
});

test('تعديل الميزانية يسري للمستقبل فقط', () => {
  const s = fresh();
  WC.setBudgetFrom(s, '2026-12-20', 1500);
  assert.equal(WC.budgetFor(s, '2026-12-19'), 1400);
  assert.equal(WC.budgetFor(s, '2026-12-20'), 1500);
  assert.equal(WC.budgetFor(s, '2027-01-30'), 1500);
});

test('تجاوز الميزانية يعطي متبقي سالب', () => {
  const s = fresh(), d = '2026-12-11';
  s.meals.push(meal(d, 'lunch', 1600));
  const cs = WC.calorieSummary(s, d);
  assert.equal(cs.remaining, -200); assert.equal(cs.over, 200);
});

test('إحصاءات الوزن: الحالي والنزول والمتبقي والتقدم', () => {
  const s = fresh();
  let st = WC.weightStats(s);
  assert.equal(st.current, 63.85); assert.equal(st.remaining, 8.85); assert.equal(st.progress, 0);
  s.weights.push(w('2026-12-10', 63.85), w('2026-12-12', 63.2));
  st = WC.weightStats(s);
  assert.equal(st.current, 63.2); assert.equal(st.lost, 0.65); assert.equal(st.remaining, 8.2);
  assert.equal(st.progress, 7.3);
  assert.equal(st.bmi, 26.3); assert.equal(st.targetBmi, 22.9);
});

test('متوسط النزول الأسبوعي لا يظهر قبل 7 أيام', () => {
  const s = fresh();
  s.weights.push(w('2026-12-10', 63.85), w('2026-12-15', 63.3));
  assert.equal(WC.weightStats(s).weeklyLoss, null);
  assert.equal(WC.weightStats(s).daysUntilWeekly, 2);
  s.weights.push(w('2026-12-17', 63.15));
  const wl = WC.weightStats(s).weeklyLoss;
  assert.ok(wl > 0.6 && wl < 0.8, 'weekly ' + wl);
});

test('رسالة التذبذب عند الارتفاع بدون تأنيب', () => {
  const s = fresh();
  s.weights.push(w('2026-12-10', 63.0), w('2026-12-11', 63.4));
  const f = WC.fluctuationNote(s);
  assert.equal(f.kind, 'up');
  assert.match(f.text, /طبيعي/);
  assert.doesNotMatch(f.text, /فشل|خطأ|سيء|عيب/);
});

test('المتوسط المتحرك 7 أيام', () => {
  const s = fresh();
  s.weights.push(w('2026-12-01', 64), w('2026-12-03', 63), w('2026-12-10', 62));
  const ma = WC.movingAverage(WC.sortedWeights(s), 7);
  assert.deepEqual(ma.map(x => x.weight), [64, 63.5, 62]);
});

test('الأهداف المرحلية: التحقق والمتبقي', () => {
  const s = fresh();
  s.weights.push(w('2026-12-30', 60.8));
  const ms = WC.milestoneStatus(s, '2026-12-31');
  assert.equal(ms[0].reached, true); assert.equal(ms[0].reachedDate, '2026-12-30');
  assert.equal(ms[1].reached, false); assert.equal(ms[1].kgToGo, 2.85);
  assert.equal(ms[1].daysLeft, 38);
});

test('الخطة الخطية', () => {
  const s = fresh();
  assert.equal(WC.plannedWeightAt(s, '2026-12-10'), 63.85);
  assert.equal(WC.plannedWeightAt(s, '2027-01-08'), 60.9);
  assert.equal(WC.plannedWeightAt(s, '2027-03-08'), 55);
  const mid = WC.plannedWeightAt(s, '2026-12-24');
  assert.ok(mid < 63.85 && mid > 60.9);
});

test('قائمة اليوم: الإنجاز التلقائي واليدوي وأيام القياس', () => {
  const s = fresh(), d = '2026-12-11'; // جمعة = يوم قياس
  assert.equal(WC.weekday(d), 5);
  let c = WC.dayChecklist(s, d);
  assert.equal(c.total, 5); assert.equal(c.done, 0);
  s.meals.push(meal(d, 'lunch', 1200));
  s.days[d] = { water: 8, steps: 8500, mealsComplete: true };
  s.weights.push(w(d, 63.5));
  c = WC.dayChecklist(s, d);
  assert.equal(c.done, 5); assert.equal(c.pct, 100);
  // يوم ليس للقياس: بند الوزن غير مطبّق
  const c2 = WC.dayChecklist(s, '2026-12-12');
  assert.equal(c2.total, 4);
  // 7999 خطوة لا تكفي
  s.days[d].steps = 7999;
  assert.equal(WC.dayChecklist(s, d).items.find(i => i.id === 'steps').done, false);
});

test('سعرات المشي لا تضاف للميزانية', () => {
  const s = fresh(), d = '2026-12-11';
  s.days[d] = { steps: 20000 };
  assert.equal(WC.calorieSummary(s, d).budget, 1400);
});

test('التحقق من المدخلات', () => {
  assert.equal(WC.validateMeal({ type: 'lunch', name: 'رز', calories: 300, date: '2026-12-11' }).length, 0);
  assert.ok(WC.validateMeal({ type: 'lunch', name: '', calories: 300, date: '2026-12-11' }).length);
  assert.ok(WC.validateMeal({ type: 'lunch', name: 'a', calories: -5, date: '2026-12-11' }).length);
  assert.ok(WC.validateMeal({ type: 'zzz', name: 'a', calories: 5, date: '2026-12-11' }).length);
  assert.ok(WC.validateWeight({ weight: 10, date: '2026-12-11' }).length);
  assert.equal(WC.validateWeight({ weight: 62.4, date: '2026-12-11' }).length, 0);
});

test('التواريخ عبر نهاية الشهر والسنة', () => {
  assert.equal(WC.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(WC.diffDays('2026-12-10', '2027-03-08'), 88);
});

test('سلسلة الإنجاز', () => {
  const s = fresh();
  ['2026-12-09', '2026-12-10'].forEach(d => { s.meals.push(meal(d, 'lunch', 1000)); s.days[d] = { water: 8, steps: 9000, mealsComplete: true }; });
  assert.equal(WC.streak(s, '2026-12-11'), 2);
});
