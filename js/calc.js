/*
 * calc.js — منطق الحسابات (دوال نقية بلا واجهة)
 * يعمل في المتصفح (window.WC) وفي Node (module.exports) للاختبار.
 */
(function (root) {
  'use strict';

  var MEAL_TYPES = [
    { id: 'breakfast', label: 'الفطور', icon: '🌅' },
    { id: 'lunch', label: 'الغداء', icon: '🍽️' },
    { id: 'dinner', label: 'العشاء', icon: '🌙' },
    { id: 'snack', label: 'السناكات', icon: '🍎' },
    { id: 'drink', label: 'المشروبات', icon: '🥤' }
  ];

  /* ---------- التواريخ (نصوص YYYY-MM-DD بالتوقيت المحلي) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO(now) { return toISO(now || new Date()); }
  function parseISO(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); } // b - a
  function addDays(s, n) {
    var d = new Date(parseISO(s) + n * 86400000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function weekday(s) { return new Date(parseISO(s)).getUTCDay(); } // 0 = الأحد
  function isValidISO(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseISO(s)); }

  function round(n, d) { var f = Math.pow(10, d == null ? 2 : d); return Math.round(n * f) / f; }

  /* ---------- الحالة الافتراضية ---------- */
  function defaultState() {
    return {
      version: 1,
      profile: {
        startWeight: 63.85,
        targetWeight: 55,
        height: 155,
        startDate: '2026-12-10',   // 1 رجب 1448
        endDate: '2027-03-08',     // 29 رمضان 1448
        waterGoal: 8,              // أكواب
        stepsGoal: 8000,
        weighDays: [5]             // الجمعة
      },
      // سجل الميزانية: كل تعديل يسري من تاريخه، والأيام السابقة تحتفظ بميزانيتها
      budgets: [{ from: '2000-01-01', value: 1400 }],
      milestones: [
        { id: 'm1', label: 'نهاية رجب', date: '2027-01-08', weight: 60.90 },
        { id: 'm2', label: 'نهاية شعبان', date: '2027-02-07', weight: 57.95 },
        { id: 'm3', label: 'نهاية رمضان', date: '2027-03-08', weight: 55 }
      ],
      meals: [],    // {id, date, type, name, calories, createdAt, updatedAt}
      weights: [],  // {id, date, weight, note, createdAt, updatedAt}
      days: {}      // 'YYYY-MM-DD' -> {water, steps, mealsComplete}
    };
  }

  /* ---------- الميزانية والسعرات ---------- */
  function budgetFor(state, date) {
    var list = state.budgets.slice().sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
    var v = list.length ? list[0].value : 1400;
    for (var i = 0; i < list.length; i++) if (list[i].from <= date) v = list[i].value;
    return v;
  }

  function setBudgetFrom(state, date, value) {
    state.budgets = state.budgets.filter(function (b) { return b.from !== date; });
    state.budgets.push({ from: date, value: value });
    // أي تعديل لاحق مجدول بعد هذا التاريخ يُحذف حتى يسري الجديد على المستقبل
    state.budgets = state.budgets.filter(function (b) { return b.from <= date; });
    return state;
  }

  function mealsFor(state, date) {
    return state.meals.filter(function (m) { return m.date === date; })
      .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  }

  function caloriesFor(state, date) {
    return mealsFor(state, date).reduce(function (s, m) { return s + (Number(m.calories) || 0); }, 0);
  }

  function calorieSummary(state, date) {
    var budget = budgetFor(state, date);
    var eaten = caloriesFor(state, date);
    var byType = {};
    MEAL_TYPES.forEach(function (t) { byType[t.id] = 0; });
    mealsFor(state, date).forEach(function (m) { byType[m.type] = (byType[m.type] || 0) + Number(m.calories); });
    return {
      budget: budget,
      eaten: eaten,
      remaining: budget - eaten,          // سالب = تجاوز
      over: Math.max(0, eaten - budget),
      pct: budget > 0 ? Math.min(100, (eaten / budget) * 100) : 0,
      byType: byType,
      count: mealsFor(state, date).length
    };
  }

  /* ---------- الوزن ---------- */
  function sortedWeights(state) {
    return state.weights.slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0);
    });
  }

  function currentWeight(state) {
    var w = sortedWeights(state);
    return w.length ? Number(w[w.length - 1].weight) : Number(state.profile.startWeight);
  }

  // متوسط متحرك لآخر 7 أيام (حسب التاريخ وليس عدد القراءات)
  function movingAverage(weights, windowDays) {
    windowDays = windowDays || 7;
    return weights.map(function (w) {
      var pts = weights.filter(function (x) { var d = diffDays(x.date, w.date); return d >= 0 && d < windowDays; });
      var avg = pts.reduce(function (s, x) { return s + Number(x.weight); }, 0) / pts.length;
      return { date: w.date, weight: round(avg, 2) };
    });
  }

  // ميل خط الانحدار (كجم/يوم)
  function regressionSlope(points) {
    if (points.length < 2) return null;
    var x0 = points[0].date, n = points.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    points.forEach(function (p) {
      var x = diffDays(x0, p.date), y = Number(p.weight);
      sx += x; sy += y; sxx += x * x; sxy += x * y;
    });
    var den = n * sxx - sx * sx;
    if (den === 0) return null;
    return (n * sxy - sx * sy) / den;
  }

  function weightStats(state) {
    var p = state.profile;
    var w = sortedWeights(state);
    var start = Number(p.startWeight), target = Number(p.targetWeight);
    var current = currentWeight(state);
    var totalToLose = start - target;
    var lost = start - current;
    var progress = totalToLose > 0 ? Math.max(0, Math.min(100, (lost / totalToLose) * 100)) : 0;

    // متوسط النزول الأسبوعي: يحتاج قراءتين على الأقل تفصل بينهما 7 أيام فأكثر
    var spanDays = w.length >= 2 ? diffDays(w[0].date, w[w.length - 1].date) : 0;
    var weeklyLoss = null;
    if (w.length >= 2 && spanDays >= 7) {
      var slope = regressionSlope(w);
      if (slope !== null) weeklyLoss = round(-slope * 7, 2);
    }

    var last = w[w.length - 1], prev = w[w.length - 2];
    var lastChange = last && prev ? round(Number(last.weight) - Number(prev.weight), 2) : null;

    var h = Number(p.height) / 100;
    return {
      start: start,
      target: target,
      current: current,
      lost: round(lost, 2),
      remaining: round(Math.max(0, current - target), 2),
      progress: round(progress, 1),
      reached: current <= target,
      count: w.length,
      spanDays: spanDays,
      daysUntilWeekly: w.length >= 1 ? Math.max(0, 7 - spanDays) : 7,
      weeklyLoss: weeklyLoss,
      lastChange: lastChange,
      bmi: h > 0 ? round(current / (h * h), 1) : null,
      targetBmi: h > 0 ? round(target / (h * h), 1) : null
    };
  }

  // رسالة تفسير التذبذب — بدون تأنيب
  function fluctuationNote(state) {
    var s = weightStats(state);
    if (s.lastChange === null) return null;
    if (s.lastChange > 0) {
      return {
        kind: 'up',
        text: 'ارتفاع بمقدار ' + s.lastChange.toFixed(2) + ' كجم عن القراءة السابقة. هذا طبيعي جدًا: الماء والملح ومحتوى الهضم والهرمونات وقلة النوم تغيّر الميزان يوميًا. لبناء 1 كجم دهون يلزم فائض يقارب 7700 سعرة، لذلك الزيادة السريعة غالبًا ليست دهونًا. المهم هو خط الاتجاه الأسبوعي وليس القراءة المفردة.'
      };
    }
    if (s.lastChange < 0) {
      return { kind: 'down', text: 'نزول بمقدار ' + Math.abs(s.lastChange).toFixed(2) + ' كجم عن القراءة السابقة. الاستمرارية تصنع الفرق 👏' };
    }
    return { kind: 'same', text: 'الوزن ثابت مقارنة بالقراءة السابقة — الثبات المؤقت جزء طبيعي من الرحلة.' };
  }

  /* ---------- الأهداف المرحلية والخطة ---------- */
  function sortedMilestones(state) {
    return state.milestones.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  // الوزن المخطط في تاريخ معين (خط مستقيم بين البداية والأهداف)
  function plannedWeightAt(state, date) {
    var pts = [{ date: state.profile.startDate, weight: Number(state.profile.startWeight) }]
      .concat(sortedMilestones(state).map(function (m) { return { date: m.date, weight: Number(m.weight) }; }));
    if (date <= pts[0].date) return pts[0].weight;
    for (var i = 1; i < pts.length; i++) {
      if (date <= pts[i].date) {
        var span = diffDays(pts[i - 1].date, pts[i].date) || 1;
        var t = diffDays(pts[i - 1].date, date) / span;
        return round(pts[i - 1].weight + (pts[i].weight - pts[i - 1].weight) * t, 2);
      }
    }
    return pts[pts.length - 1].weight;
  }

  function milestoneStatus(state, today) {
    var current = currentWeight(state);
    var w = sortedWeights(state);
    return sortedMilestones(state).map(function (m) {
      var target = Number(m.weight);
      var reachedEntry = null;
      for (var i = 0; i < w.length; i++) if (Number(w[i].weight) <= target) { reachedEntry = w[i]; break; }
      var daysLeft = diffDays(today, m.date);
      var kgToGo = round(Math.max(0, current - target), 2);
      var weeks = daysLeft / 7;
      return {
        id: m.id, label: m.label, date: m.date, weight: target,
        reached: !!reachedEntry || current <= target,
        reachedDate: reachedEntry ? reachedEntry.date : null,
        daysLeft: daysLeft,
        kgToGo: kgToGo,
        weeklyNeeded: weeks > 0 && kgToGo > 0 ? round(kgToGo / weeks, 2) : null,
        past: daysLeft < 0
      };
    });
  }

  /* ---------- التحدي اليومي ---------- */
  function isWeighDay(state, date) {
    var days = state.profile.weighDays || [];
    return days.indexOf(weekday(date)) !== -1;
  }

  function dayData(state, date) {
    var d = state.days[date] || {};
    return { water: Number(d.water) || 0, steps: Number(d.steps) || 0, mealsComplete: !!d.mealsComplete };
  }

  function dayChecklist(state, date) {
    var p = state.profile, dd = dayData(state, date), cs = calorieSummary(state, date);
    var weighDay = isWeighDay(state, date);
    var hasWeight = state.weights.some(function (w) { return w.date === date; });
    var items = [
      { id: 'calories', label: 'الالتزام بالسعرات', auto: true,
        done: cs.count > 0 && cs.eaten <= cs.budget,
        detail: cs.count ? (cs.eaten + ' / ' + cs.budget + ' سعرة') : 'لم تُسجَّل وجبات بعد' },
      { id: 'water', label: 'شرب الماء', auto: true,
        done: dd.water >= p.waterGoal,
        detail: dd.water + ' / ' + p.waterGoal + ' أكواب' },
      { id: 'steps', label: 'المشي ' + Number(p.stepsGoal).toLocaleString('en') + ' خطوة على الأقل', auto: true,
        done: dd.steps >= p.stepsGoal,
        detail: dd.steps.toLocaleString('en') + ' خطوة' },
      { id: 'meals', label: 'تسجيل جميع الوجبات', auto: false,
        done: dd.mealsComplete,
        detail: cs.count + ' عنصر مسجّل' },
      { id: 'weight', label: 'تسجيل الوزن في أيام القياس', auto: true,
        na: !weighDay && !hasWeight,
        done: hasWeight,
        detail: weighDay ? (hasWeight ? 'تم التسجيل' : 'اليوم يوم قياس') : (hasWeight ? 'تم التسجيل (اختياري اليوم)' : 'ليس يوم قياس') }
    ];
    var applicable = items.filter(function (i) { return !i.na; });
    var done = applicable.filter(function (i) { return i.done; }).length;
    return { items: items, done: done, total: applicable.length, pct: applicable.length ? Math.round(done / applicable.length * 100) : 0 };
  }

  // كل الأيام التي فيها أي بيانات، الأحدث أولًا
  function historyDates(state) {
    var set = {};
    state.meals.forEach(function (m) { set[m.date] = 1; });
    state.weights.forEach(function (w) { set[w.date] = 1; });
    Object.keys(state.days).forEach(function (d) {
      var x = state.days[d];
      if (x && (x.water || x.steps || x.mealsComplete)) set[d] = 1;
    });
    return Object.keys(set).sort().reverse();
  }

  // سلسلة الأيام المتتالية التي أُنجز فيها 60% فأكثر
  function streak(state, today) {
    var n = 0, d = today;
    if (dayChecklist(state, d).pct < 60) d = addDays(d, -1); // اليوم لم ينتهِ بعد
    while (dayChecklist(state, d).pct >= 60) { n++; d = addDays(d, -1); if (n > 1000) break; }
    return n;
  }

  /* ---------- التحقق من المدخلات ---------- */
  function validateMeal(m) {
    var errs = [];
    if (!m.name || !String(m.name).trim()) errs.push('اسم الوجبة مطلوب');
    var c = Number(m.calories);
    if (m.calories === '' || m.calories == null || isNaN(c)) errs.push('عدد السعرات مطلوب');
    else if (c < 0 || c > 5000) errs.push('السعرات يجب أن تكون بين 0 و 5000');
    if (!MEAL_TYPES.some(function (t) { return t.id === m.type; })) errs.push('نوع الوجبة مطلوب');
    if (!isValidISO(m.date)) errs.push('التاريخ غير صحيح');
    return errs;
  }

  function validateWeight(w) {
    var errs = [], v = Number(w.weight);
    if (w.weight === '' || w.weight == null || isNaN(v)) errs.push('الوزن مطلوب');
    else if (v < 30 || v > 250) errs.push('الوزن يجب أن يكون بين 30 و 250 كجم');
    if (!isValidISO(w.date)) errs.push('التاريخ غير صحيح');
    return errs;
  }

  var api = {
    MEAL_TYPES: MEAL_TYPES,
    toISO: toISO, todayISO: todayISO, parseISO: parseISO, diffDays: diffDays, addDays: addDays,
    weekday: weekday, isValidISO: isValidISO, round: round,
    defaultState: defaultState,
    budgetFor: budgetFor, setBudgetFrom: setBudgetFrom,
    mealsFor: mealsFor, caloriesFor: caloriesFor, calorieSummary: calorieSummary,
    sortedWeights: sortedWeights, currentWeight: currentWeight, movingAverage: movingAverage,
    regressionSlope: regressionSlope, weightStats: weightStats, fluctuationNote: fluctuationNote,
    sortedMilestones: sortedMilestones, plannedWeightAt: plannedWeightAt, milestoneStatus: milestoneStatus,
    isWeighDay: isWeighDay, dayData: dayData, dayChecklist: dayChecklist, historyDates: historyDates, streak: streak,
    validateMeal: validateMeal, validateWeight: validateWeight
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WC = api;
})(typeof window !== 'undefined' ? window : this);
