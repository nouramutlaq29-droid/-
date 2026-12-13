/*
 * app.js — واجهة التطبيق والتفاعل
 */
(function () {
  'use strict';
  var WC = window.WC, Store = window.Store, Charts = window.Charts;
  var S = Store.load();
  var main = document.getElementById('app');

  var ui = {
    tab: readPref('tab', 'dashboard'),
    calDate: WC.todayISO(),
    dayDate: WC.todayISO(),
    weightDate: WC.todayISO(),
    mealType: 'breakfast',
    editingMeal: null,
    editingWeight: null,
    editingBudget: false,
    lastToday: WC.todayISO()
  };
  if (['dashboard', 'calories', 'weight', 'daily', 'settings'].indexOf(ui.tab) === -1) ui.tab = 'dashboard';

  /* ---------------- أدوات ---------------- */
  function readPref(k, d) { try { return localStorage.getItem('challenge55.pref.' + k) || d; } catch (e) { return d; } }
  function writePref(k, v) { try { localStorage.setItem('challenge55.pref.' + k, v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // يقبل الأرقام العربية والفاصلة العربية
  function num(s) {
    if (typeof s === 'number') return s;
    s = String(s || '').trim()
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; })
      .replace(/[٫,،]/g, '.')
      .replace(/[^0-9.\-]/g, '');            // يزيل الوحدات والمسافات مثل «كجم» و«kg»
    if (s === '') return '';
    var parts = s.split('.');
    if (parts.length > 2) s = parts.shift() + '.' + parts.join(''); // نقطة عشرية واحدة
    return Number(s);
  }
  function f2(n) { return Number(n).toFixed(2); }
  function fint(n) { return Math.round(Number(n)).toLocaleString('en'); }
  function today() { return WC.todayISO(); }
  function gdate(s) {
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(WC.parseISO(s))); }
    catch (e) { return s; }
  }
  function hdate(s) {
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(WC.parseISO(s))); }
    catch (e) { return ''; }
  }
  function shortDate(s) { var p = s.split('-'); return +p[2] + '/' + +p[1] + '/' + p[0]; }
  function timeOf(ts) {
    if (!ts) return '';
    try { return new Date(ts).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function relDay(s) {
    var d = WC.diffDays(today(), s);
    return d === 0 ? 'اليوم' : d === -1 ? 'أمس' : d === 1 ? 'غدًا' : '';
  }
  function mealType(id) { return WC.MEAL_TYPES.filter(function (t) { return t.id === id; })[0] || WC.MEAL_TYPES[3]; }

  var toastTimer, undoFn = null;
  function toast(msg, undo) {
    var t = document.getElementById('toast');
    undoFn = undo || null;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" data-action="undo">تراجع</button>' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; undoFn = null; }, undo ? 6000 : 2800);
  }
  document.getElementById('toast').addEventListener('click', function (e) {
    if (e.target.dataset.action === 'undo' && undoFn) { undoFn(); undoFn = null; this.hidden = true; }
  });

  function commit(msg, undo) {
    if (!Store.save(S)) toast('تعذّر الحفظ في المتصفح — صدّر نسخة احتياطية من الإعدادات');
    else if (msg) toast(msg, undo);
    render();
  }

  function snapshot() { return JSON.parse(JSON.stringify(S)); }

  var CHEERS = [
    'كل يوم ملتزم هو خطوة حقيقية نحو 55 ✨',
    'التقدّم لا يحتاج كمالًا، يحتاج استمرارًا 💛',
    'يوم واحد لا يحدد الرحلة — المجموع هو ما يصنع الفرق',
    'الماء والمشي والنوم الجيد شركاء في الهدف 🚶‍♀️',
    'النزول التدريجي هو النزول الذي يبقى ❤️'
  ];

  /* ---------------- التنقل ---------------- */
  function setTab(t) {
    ui.tab = t; writePref('tab', t);
    render();
    window.scrollTo(0, 0);
  }
  document.querySelector('.tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab);
  });

  function dateNav(which, value) {
    var rel = relDay(value);
    return '<div class="datenav" data-which="' + which + '">' +
      '<button type="button" class="icon-btn" data-action="day-prev" aria-label="اليوم السابق">→</button>' +
      '<label class="datenav-mid"><span class="dn-main">' + (rel ? rel + ' · ' : '') + esc(gdate(value)) + '</span>' +
      '<span class="dn-sub">' + esc(hdate(value)) + '</span>' +
      '<input type="date" class="dn-input" data-action="day-pick" value="' + value + '" aria-label="اختيار التاريخ"></label>' +
      '<button type="button" class="icon-btn" data-action="day-next" aria-label="اليوم التالي">←</button>' +
      (value !== today() ? '<button type="button" class="chip-btn" data-action="day-today">اليوم</button>' : '') +
      '</div>';
  }

  /* ================= اللوحة ================= */
  function viewDashboard() {
    var t = today(), st = WC.weightStats(S), p = S.profile;
    var ms = WC.milestoneStatus(S, t);
    var cs = WC.calorieSummary(S, t), ck = WC.dayChecklist(S, t);
    var totalDays = WC.diffDays(p.startDate, p.endDate) + 1;
    var dayN = WC.diffDays(p.startDate, t) + 1;
    var left = WC.diffDays(t, p.endDate);
    var lastW = WC.sortedWeights(S).pop();
    var totalToLose = st.start - st.target;
    var ticks = ms.map(function (m) {
      var pos = totalToLose > 0 ? Math.max(0, Math.min(100, (st.start - m.weight) / totalToLose * 100)) : 0;
      return '<span class="tick' + (m.reached ? ' on' : '') + '" style="inset-inline-start:' + pos + '%" title="' + esc(m.label) + '"></span>';
    }).join('');
    var dayLine = dayN < 1 ? 'يبدأ التحدي بعد ' + (1 - dayN) + ' يوم' : left < 0 ? 'انتهت فترة التحدي — يمكن تمديدها من الإعدادات' : 'اليوم ' + dayN + ' من ' + totalDays + ' · باقي ' + left + ' يوم على نهاية رمضان';

    return '' +
      '<section class="hero" aria-label="ملخص التحدي">' +
      '  <div class="hero-top">' +
      '    <div class="hero-main"><span class="eyebrow">الوزن الحالي</span>' +
      '      <div class="big" data-testid="current-weight">' + f2(st.current) + '<small>كجم</small></div>' +
      '      <span class="hero-note">' + (lastW ? 'آخر تسجيل: ' + shortDate(lastW.date) : 'وزن البداية — أول قراءة تُسجَّل من قسم الوزن') + '</span></div>' +
      '    <div class="hero-stats">' +
      '      <div><span>المستهدف</span><b>' + f2(st.target) + '</b></div>' +
      '      <div><span>المتبقي</span><b data-testid="remaining-kg">' + f2(st.remaining) + '</b></div>' +
      '      <div><span>تم النزول</span><b data-testid="lost-kg">' + f2(Math.max(0, st.lost)) + '</b></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + st.progress + '" aria-label="نسبة التقدم">' +
      '    <div class="progress-fill" style="width:' + st.progress + '%"></div>' + ticks + '</div>' +
      '  <div class="progress-labels"><span>' + f2(st.start) + '</span><b data-testid="progress-pct">' + st.progress + '%</b><span>' + f2(st.target) + '</span></div>' +
      (st.reached ? '<p class="celebrate">🎉 وصلت إلى الهدف! إنجاز يستحق الفخر ❤️</p>' : '') +
      '  <p class="hero-foot">' + dayLine + '</p>' +
      '</section>' +

      '<section class="milestones" aria-label="الأهداف الشهرية">' +
      ms.map(function (m) {
        var status = m.reached ? '<span class="badge ok">✓ تحقق</span>' :
          m.past ? '<span class="badge">انتهى موعده</span>' :
            '<span class="badge soft">باقي ' + m.daysLeft + ' يوم</span>';
        var need = m.reached ? (m.reachedDate ? 'تحقق في ' + shortDate(m.reachedDate) : 'تحقق') :
          (m.weeklyNeeded ? 'باقي ' + f2(m.kgToGo) + ' كجم · نحو ' + f2(m.weeklyNeeded) + ' كجم/أسبوع' : 'باقي ' + f2(m.kgToGo) + ' كجم');
        return '<article class="ms' + (m.reached ? ' done' : '') + '"><header><h3>' + esc(m.label) + '</h3>' + status + '</header>' +
          '<div class="ms-w">' + f2(m.weight) + '<small>كجم</small></div>' +
          '<p class="ms-d">' + shortDate(m.date) + ' · ' + esc(hdate(m.date)) + '</p><p class="ms-need">' + need + '</p></article>';
      }).join('') +
      '<button class="ms-edit link" data-action="goto" data-to="settings" data-anchor="milestones">تعديل الأهداف ✎</button>' +
      '</section>' +

      '<section class="grid-2">' +
      '  <article class="card stat-card" data-action="goto" data-to="calories" tabindex="0">' +
      '    <h2>سعرات اليوم</h2>' +
      '    <div class="mega' + (cs.remaining < 0 ? ' over' : '') + '" data-testid="dash-remaining">' + fint(Math.abs(cs.remaining)) + '</div>' +
      '    <p class="mega-sub">' + (cs.remaining < 0 ? 'فوق الميزانية' : 'سعرة متبقية') + ' من ' + fint(cs.budget) + '</p>' +
      '    <div class="bar"><div style="width:' + cs.pct + '%"></div></div>' +
      '    <span class="link">تسجيل وجبة ←</span>' +
      '  </article>' +
      '  <article class="card stat-card" data-action="goto" data-to="daily" tabindex="0">' +
      '    <h2>تحدي اليوم</h2>' +
      ring(ck.pct, ck.done + '/' + ck.total) +
      '    <p class="mega-sub">سلسلة الأيام المنجزة: <b>' + WC.streak(S, t) + '</b> يوم</p>' +
      '    <span class="link">افتح القائمة ←</span>' +
      '  </article>' +
      '</section>' +

      '<section class="card">' +
      '  <div class="card-head"><h2>مسار الوزن</h2><button class="link" data-action="goto" data-to="weight">التفاصيل ←</button></div>' +
      legend() +
      '  <div class="chart" id="dash-chart"></div>' +
      '</section>' +
      '<p class="cheer">' + CHEERS[(WC.diffDays('2026-01-01', t) % CHEERS.length + CHEERS.length) % CHEERS.length] + '</p>';
  }

  function ring(pct, label) {
    var r = 42, c = 2 * Math.PI * r;
    return '<div class="ring" data-testid="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="50" cy="50" r="' + r + '" class="ring-fg" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct / 100)) + '"/></svg>' +
      '<div class="ring-label"><b>' + label + '</b><span>' + pct + '%</span></div></div>';
  }

  function legend() {
    return '<div class="legend" aria-hidden="true">' +
      '<span><i class="k k-pt"></i>القراءات</span><span><i class="k k-tr"></i>الاتجاه (متوسط 7 أيام)</span>' +
      '<span><i class="k k-pl"></i>الخطة</span><span><i class="k k-ms"></i>الأهداف الشهرية</span></div>';
  }

  /* ================= السعرات ================= */
  function viewCalories() {
    var d = ui.calDate, cs = WC.calorieSummary(S, d), meals = WC.mealsFor(S, d);
    var em = ui.editingMeal ? S.meals.filter(function (m) { return m.id === ui.editingMeal; })[0] : null;
    if (ui.editingMeal && !em) ui.editingMeal = null;
    var type = em ? em.type : ui.mealType;
    var note = '';
    if (cs.remaining < 0) note = '<p class="note soft">تجاوز بسيط بمقدار ' + fint(cs.over) + ' سعرة — يوم واحد لا يغيّر المسار. غدًا يبدأ بميزانيته الطبيعية كاملة، دون أي تعويض أو تقليل.</p>';
    else if (d < today() && cs.count > 0 && cs.eaten < cs.budget * 0.7) note = '<p class="note soft">💛 تذكير لطيف: الأكل أقل بكثير من الميزانية لا يسرّع النتيجة بطريقة صحية. الميزانية موجودة لتُستخدم وتمنح طاقة وشبعًا.</p>';

    return dateNav('cal', d) +
      '<section class="card summary">' +
      '  <div class="sum-main"><span class="eyebrow">المتبقي</span>' +
      '    <div class="mega' + (cs.remaining < 0 ? ' over' : '') + '" data-testid="cal-remaining">' + (cs.remaining < 0 ? '−' : '') + fint(Math.abs(cs.remaining)) + '</div>' +
      '    <span class="mega-sub">سعرة</span></div>' +
      '  <div class="sum-side">' +
      '    <div><span>المأكول</span><b data-testid="cal-eaten">' + fint(cs.eaten) + '</b></div>' +
      '    <div><span>الميزانية</span>' + (ui.editingBudget ?
        '<form id="budget-form" class="inline-form"><input name="budget" inputmode="numeric" value="' + cs.budget + '" aria-label="الميزانية اليومية"><button class="btn sm">حفظ</button></form>' :
        '<b data-testid="cal-budget">' + fint(cs.budget) + '</b><button class="link sm" data-action="edit-budget">تعديل</button>') + '</div>' +
      '  </div>' +
      '  <div class="bar big-bar"><div style="width:' + cs.pct + '%"></div></div>' +
      '  <div class="type-break">' + WC.MEAL_TYPES.map(function (t) { return '<span>' + t.icon + ' ' + t.label + ' <b>' + fint(cs.byType[t.id] || 0) + '</b></span>'; }).join('') + '</div>' +
      note +
      '</section>' +

      '<section class="card">' +
      '  <h2>' + (em ? 'تعديل وجبة' : 'إضافة وجبة') + '</h2>' +
      '  <form id="meal-form" class="meal-form" novalidate>' +
      '    <div class="chips" role="radiogroup" aria-label="نوع الوجبة">' +
      WC.MEAL_TYPES.map(function (t) {
        return '<label class="chip"><input type="radio" name="type" value="' + t.id + '"' + (t.id === type ? ' checked' : '') + '><span>' + t.icon + ' ' + t.label + '</span></label>';
      }).join('') + '</div>' +
      '    <div class="row">' +
      '      <label class="field grow"><span>اسم الوجبة</span><input name="name" maxlength="80" autocomplete="off" placeholder="مثال: شوفان بالحليب" value="' + esc(em ? em.name : '') + '"></label>' +
      '      <label class="field"><span>السعرات</span><input name="calories" inputmode="numeric" placeholder="450" value="' + (em ? em.calories : '') + '"></label>' +
      '    </div>' +
      '    <p class="form-err" id="meal-err" role="alert"></p>' +
      '    <div class="row actions"><button class="btn" type="submit">' + (em ? 'حفظ التعديل' : '+ إضافة') + '</button>' +
      (em ? '<button class="btn ghost" type="button" data-action="cancel-meal">إلغاء</button>' : '') + '</div>' +
      '  </form>' +
      '  <p class="hint">🚶 سعرات المشي لا تُضاف إلى ميزانية الطعام تلقائيًا.</p>' +
      '</section>' +

      '<section class="card">' +
      '  <h2>وجبات اليوم <small>(' + meals.length + ')</small></h2>' +
      (meals.length ? WC.MEAL_TYPES.map(function (t) {
        var list = meals.filter(function (m) { return m.type === t.id; });
        if (!list.length) return '';
        return '<div class="meal-group"><h3>' + t.icon + ' ' + t.label + '<span>' + fint(cs.byType[t.id]) + ' سعرة</span></h3><ul class="list">' +
          list.map(function (m) {
            return '<li class="meal' + (m.id === ui.editingMeal ? ' editing' : '') + '" data-id="' + m.id + '"><div class="li-main"><b>' + esc(m.name) + '</b><small>' + timeOf(m.createdAt) + (m.updatedAt ? ' · عُدّلت' : '') + '</small></div>' +
              '<span class="kcal">' + fint(m.calories) + '</span>' +
              '<button class="icon-btn" data-action="edit-meal" data-id="' + m.id + '" aria-label="تعديل ' + esc(m.name) + '">✎</button>' +
              '<button class="icon-btn del" data-action="del-meal" data-id="' + m.id + '" aria-label="حذف ' + esc(m.name) + '">🗑</button></li>';
          }).join('') + '</ul></div>';
      }).join('') : '<p class="empty">لا توجد وجبات مسجلة لهذا اليوم بعد.</p>') +
      '</section>' +

      '<section class="card">' +
      '  <div class="card-head"><h2>آخر 14 يومًا</h2></div>' +
      '  <div class="legend" aria-hidden="true"><span><i class="k k-bar"></i>ضمن الميزانية</span><span><i class="k k-over"></i>فوق الميزانية</span><span><i class="k k-budget"></i>الميزانية</span></div>' +
      '  <div class="chart" id="cal-chart"></div>' +
      '</section>';
  }

  /* ================= الوزن ================= */
  function viewWeight() {
    var st = WC.weightStats(S), t = today();
    var ew = ui.editingWeight ? S.weights.filter(function (w) { return w.id === ui.editingWeight; })[0] : null;
    if (ui.editingWeight && !ew) ui.editingWeight = null;
    var weights = WC.sortedWeights(S);
    var plan = WC.plannedWeightAt(S, t);
    var diffPlan = WC.round(st.current - plan, 2);
    var fl = WC.fluctuationNote(S);
    var rows = weights.slice().reverse().map(function (w, i, arr) {
      var prev = arr[i + 1];
      var ch = prev ? WC.round(w.weight - prev.weight, 2) : null;
      return '<tr data-id="' + w.id + '"><td>' + shortDate(w.date) + '<small>' + esc(hdate(w.date)) + '</small></td>' +
        '<td><b>' + f2(w.weight) + '</b></td>' +
        '<td class="' + (ch > 0 ? 'up' : ch < 0 ? 'down' : '') + '">' + (ch === null ? '—' : (ch > 0 ? '+' : '') + f2(ch)) + '</td>' +
        '<td class="note-cell">' + esc(w.note || '') + '</td>' +
        '<td class="nowrap"><button class="icon-btn" data-action="edit-weight" data-id="' + w.id + '" aria-label="تعديل">✎</button>' +
        '<button class="icon-btn del" data-action="del-weight" data-id="' + w.id + '" aria-label="حذف">🗑</button></td></tr>';
    }).join('');

    return '<section class="card">' +
      '  <h2>' + (ew ? 'تعديل قراءة' : 'تسجيل الوزن') + '</h2>' +
      '  <form id="weight-form" class="row wrap" novalidate>' +
      '    <label class="field"><span>التاريخ</span><input type="date" name="date" value="' + (ew ? ew.date : ui.weightDate) + '" max="2100-12-31"></label>' +
      '    <label class="field"><span>الوزن (كجم)</span><input name="weight" inputmode="decimal" placeholder="63.85" value="' + (ew ? ew.weight : '') + '"></label>' +
      '    <label class="field grow"><span>ملاحظة (اختياري)</span><input name="note" maxlength="120" placeholder="مثال: بعد الاستيقاظ" value="' + esc(ew ? ew.note : '') + '"></label>' +
      '    <div class="row actions"><button class="btn" type="submit">' + (ew ? 'حفظ التعديل' : 'تسجيل') + '</button>' +
      (ew ? '<button class="btn ghost" type="button" data-action="cancel-weight">إلغاء</button>' : '') + '</div>' +
      '  </form>' +
      '  <p class="form-err" id="weight-err" role="alert"></p>' +
      '  <p class="hint">للمقارنة العادلة: قِس في نفس الوقت (صباحًا بعد دورة المياه وقبل الأكل). تسجيل وزن جديد لنفس التاريخ يحدّث القراءة الموجودة.</p>' +
      '</section>' +

      '<section class="tiles">' +
      tile('وزن البداية', f2(st.start), 'كجم') +
      tile('الوزن الحالي', f2(st.current), 'كجم', 'w-current') +
      tile('إجمالي النزول', (st.lost < 0 ? '+' + f2(-st.lost) : f2(st.lost)), 'كجم', 'w-lost') +
      tile('المتبقي للهدف', f2(st.remaining), 'كجم', 'w-remaining') +
      tile('متوسط النزول الأسبوعي', st.weeklyLoss === null ? '—' : f2(st.weeklyLoss), st.weeklyLoss === null ? (st.count < 2 ? 'يحتاج قراءتين' : 'بعد ' + st.daysUntilWeekly + ' يوم') : 'كجم/أسبوع', 'w-weekly') +
      tile('مؤشر كتلة الجسم', st.bmi === null ? '—' : st.bmi, 'الهدف ' + st.targetBmi) +
      '</section>' +

      '<section class="card compare">' +
      '  <h2>مقارنة بالهدف والخطة</h2>' +
      '  <div class="cmp-bar"><div class="cmp-fill" style="width:' + st.progress + '%"></div></div>' +
      '  <p>تم إنجاز <b>' + st.progress + '%</b> من الطريق إلى ' + f2(st.target) + ' كجم. ' +
      (t >= S.profile.startDate && t <= S.profile.endDate ? 'حسب الخطة الخطية يكون الوزن اليوم حوالي <b>' + f2(plan) + '</b> كجم، ' +
        (diffPlan <= 0 ? 'والوزن الحالي أمام الخطة بـ <b>' + f2(-diffPlan) + '</b> كجم 👏' : 'والفرق الحالي <b>' + f2(diffPlan) + '</b> كجم — الفرق الصغير طبيعي ويتقارب مع الاستمرار.') : '') + '</p>' +
      (fl ? '<p class="note ' + (fl.kind === 'up' ? 'info' : 'soft') + '" data-testid="fluct">' + esc(fl.text) + '</p>' : '') +
      '</section>' +

      '<section class="card">' +
      '  <div class="card-head"><h2>رسم تغير الوزن</h2></div>' + legend() +
      '  <div class="chart" id="weight-chart"></div>' +
      '  <details class="explain"><summary>لماذا يتذبذب الوزن؟</summary>' +
      '    <ul><li>الماء: وجبة مالحة أو غنية بالنشويات قد ترفع الوزن 0.5–1.5 كجم مؤقتًا.</li>' +
      '    <li>محتوى الجهاز الهضمي ووقت آخر وجبة يؤثران على القراءة.</li><li>التغيرات الهرمونية الشهرية قد تحبس الماء عدة أيام.</li>' +
      '    <li>قلة النوم والإجهاد وتمارين جديدة (التهاب عضلي مؤقت) ترفع الماء.</li>' +
      '    <li>زيادة 1 كجم دهون تحتاج فائضًا يقارب 7700 سعرة؛ لذلك القفزات اليومية ليست دهونًا.</li></ul>' +
      '    <p>لهذا يعرض الرسم <b>خط الاتجاه</b> (متوسط 7 أيام) — هو المقياس الأصدق للتقدم.</p></details>' +
      '</section>' +

      '<section class="card">' +
      '  <h2>سجل القراءات <small>(' + weights.length + ')</small></h2>' +
      (weights.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>التاريخ</th><th>الوزن</th><th>التغير</th><th>ملاحظة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="empty">لم تُسجَّل أي قراءة بعد. وزن البداية: ' + f2(st.start) + ' كجم.</p>') +
      '</section>';
  }

  function tile(label, value, unit, testid) {
    return '<div class="tile"><span>' + label + '</span><b' + (testid ? ' data-testid="' + testid + '"' : '') + '>' + value + '</b><small>' + unit + '</small></div>';
  }

  /* ================= التحدي اليومي ================= */
  function viewDaily() {
    var d = ui.dayDate, ck = WC.dayChecklist(S, d), dd = WC.dayData(S, d), p = S.profile;
    var items = ck.items.map(function (it) {
      var state = it.na ? 'na' : it.done ? 'done' : 'todo';
      var icon = it.na ? '–' : it.done ? '✓' : '';
      var control = '';
      if (it.id === 'water') {
        control = '<div class="stepper"><button type="button" class="icon-btn" data-action="water" data-delta="-1" aria-label="إنقاص كوب">−</button>' +
          '<span class="cups" data-testid="water-count">' + dd.water + '</span>' +
          '<button type="button" class="icon-btn add" data-action="water" data-delta="1" aria-label="إضافة كوب">+</button></div>' +
          '<div class="cups-row" aria-hidden="true">' + Array.from({ length: p.waterGoal }, function (_, i) { return '<i class="' + (i < dd.water ? 'full' : '') + '"></i>'; }).join('') + '</div>';
      } else if (it.id === 'steps') {
        control = '<form class="inline-form" id="steps-form"><input name="steps" inputmode="numeric" value="' + (dd.steps || '') + '" placeholder="0" aria-label="عدد الخطوات"><button class="btn sm">حفظ</button></form>' +
          '<div class="bar"><div style="width:' + Math.min(100, dd.steps / p.stepsGoal * 100) + '%"></div></div><small class="hint">لا تُضاف سعرات المشي إلى ميزانية الطعام.</small>';
      } else if (it.id === 'meals') {
        control = '<button type="button" class="btn ' + (dd.mealsComplete ? '' : 'ghost') + ' sm" data-action="toggle-meals" aria-pressed="' + dd.mealsComplete + '">' + (dd.mealsComplete ? '✓ تم تسجيل الكل' : 'تأكيد تسجيل كل الوجبات') + '</button>';
      } else if (it.id === 'calories') {
        control = '<button type="button" class="link" data-action="goto-cal" data-date="' + d + '">فتح السعرات ←</button>';
      } else if (it.id === 'weight' && !it.done && !it.na) {
        control = '<button type="button" class="link" data-action="goto-weight" data-date="' + d + '">تسجيل الوزن ←</button>';
      }
      return '<li class="check ' + state + '" data-item="' + it.id + '"><span class="cbox" aria-hidden="true">' + icon + '</span>' +
        '<div class="check-body"><b>' + it.label + '</b><small>' + it.detail + (it.auto ? '' : ' · يدوي') + '</small>' + control + '</div></li>';
    }).join('');

    var hist = WC.historyDates(S).filter(function (x) { return x !== d; }).slice(0, 60);
    return dateNav('day', d) +
      '<section class="card daily-head">' + ring(ck.pct, ck.done + '/' + ck.total) +
      '<div><h2>' + (ck.pct === 100 ? 'يوم مكتمل! 🌟' : ck.pct >= 60 ? 'يوم جميل 💛' : 'كل بند يُنجز يُحسب ✨') + '</h2>' +
      '<p class="mega-sub">' + (WC.isWeighDay(S, d) ? '⚖️ اليوم يوم قياس' : 'ليس يوم قياس') + ' · سلسلة الإنجاز: <b>' + WC.streak(S, today()) + '</b> يوم</p></div></section>' +
      '<section class="card"><ul class="checklist">' + items + '</ul></section>' +
      '<section class="card"><h2>سجل الأيام السابقة</h2>' +
      (hist.length ? '<ul class="list history">' + hist.map(function (x) {
        var c = WC.dayChecklist(S, x), cs = WC.calorieSummary(S, x);
        return '<li><button class="hist-btn" data-action="open-day" data-date="' + x + '"><span><b>' + shortDate(x) + '</b><small>' + esc(hdate(x)) + '</small></span>' +
          '<span class="hist-cal">' + fint(cs.eaten) + ' / ' + fint(cs.budget) + '</span><span class="pill ' + (c.pct >= 60 ? 'ok' : '') + '">' + c.done + '/' + c.total + '</span></button></li>';
      }).join('') + '</ul>' : '<p class="empty">ستظهر هنا الأيام السابقة بعد بدء التسجيل.</p>') + '</section>';
  }

  /* ================= الإعدادات ================= */
  function viewSettings() {
    var p = S.profile, t = today();
    var days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var ms = WC.sortedMilestones(S);
    return '<section class="card"><h2>بياناتي</h2>' +
      '<form id="profile-form" class="grid-form" novalidate>' +
      field('startWeight', 'وزن البداية (كجم)', p.startWeight, 'decimal') +
      field('targetWeight', 'الوزن المستهدف (كجم)', p.targetWeight, 'decimal') +
      field('height', 'الطول (سم)', p.height, 'numeric') +
      field('budget', 'السعرات اليومية', WC.budgetFor(S, t), 'numeric') +
      field('waterGoal', 'هدف الماء (أكواب)', p.waterGoal, 'numeric') +
      field('stepsGoal', 'هدف الخطوات', p.stepsGoal, 'numeric') +
      '<label class="field"><span>بداية التحدي</span><input type="date" name="startDate" value="' + p.startDate + '"></label>' +
      '<label class="field"><span>نهاية التحدي</span><input type="date" name="endDate" value="' + p.endDate + '"></label>' +
      '<fieldset class="field full"><legend>أيام القياس</legend><div class="chips">' + days.map(function (n, i) {
        return '<label class="chip"><input type="checkbox" name="weighDays" value="' + i + '"' + (p.weighDays.indexOf(i) !== -1 ? ' checked' : '') + '><span>' + n + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<p class="hint full">تعديل السعرات يسري من اليوم فصاعدًا، والأيام السابقة تحتفظ بميزانيتها كما كانت.</p>' +
      '<p class="form-err full" id="profile-err" role="alert"></p>' +
      '<div class="full"><button class="btn" type="submit">حفظ البيانات</button></div></form></section>' +

      '<section class="card" id="milestones"><h2>الأهداف المرحلية</h2>' +
      '<form id="ms-form" novalidate><div class="ms-rows">' + ms.map(msRow).join('') + '</div>' +
      '<p class="form-err" id="ms-err" role="alert"></p>' +
      '<div class="row wrap actions"><button class="btn" type="submit">حفظ الأهداف</button>' +
      '<button class="btn ghost" type="button" data-action="add-ms">+ هدف جديد</button>' +
      '<button class="btn ghost" type="button" data-action="spread-ms">توزيع متساوٍ تلقائي</button></div></form></section>' +

      '<section class="card"><h2>البيانات</h2>' +
      '<p class="hint">تُحفظ بياناتك تلقائيًا على هذا الجهاز وتبقى بعد إغلاق التطبيق. يُنصح بتصدير نسخة احتياطية من وقت لآخر.</p>' +
      '<div class="row wrap actions"><button class="btn" data-action="export">⬇ تصدير نسخة احتياطية</button>' +
      '<label class="btn ghost file-btn">⬆ استيراد نسخة<input type="file" id="import-file" accept="application/json,.json" hidden></label>' +
      '<button class="btn danger" data-action="reset">مسح كل البيانات</button></div>' +
      '<p class="hint">الوجبات: ' + S.meals.length + ' · قراءات الوزن: ' + S.weights.length + ' · أيام مسجلة: ' + WC.historyDates(S).length + '</p></section>';
  }
  function field(name, label, value, mode) {
    return '<label class="field"><span>' + label + '</span><input name="' + name + '" inputmode="' + mode + '" value="' + esc(value) + '"></label>';
  }
  function msRow(m) {
    return '<div class="ms-row" data-id="' + esc(m.id) + '">' +
      '<label class="field grow"><span>الاسم</span><input name="label" value="' + esc(m.label) + '" maxlength="40"></label>' +
      '<label class="field"><span>التاريخ</span><input type="date" name="date" value="' + esc(m.date) + '"></label>' +
      '<label class="field"><span>الوزن</span><input name="weight" inputmode="decimal" value="' + esc(m.weight) + '"></label>' +
      '<button type="button" class="icon-btn del" data-action="del-ms" aria-label="حذف الهدف">🗑</button></div>';
  }

  /* ================= العرض ================= */
  var views = { dashboard: viewDashboard, calories: viewCalories, weight: viewWeight, daily: viewDaily, settings: viewSettings };
  function render() {
    var t = today();
    document.getElementById('today-label').textContent = gdate(t) + ' · ' + hdate(t);
    document.querySelectorAll('.tab').forEach(function (b) {
      var on = b.dataset.tab === ui.tab; b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    main.innerHTML = views[ui.tab]();
    main.dataset.view = ui.tab;
    drawCharts();
  }
  function drawCharts() {
    var a = document.getElementById('dash-chart'); if (a) Charts.weightChart(a, S, { compact: true, height: 220 });
    var b = document.getElementById('weight-chart'); if (b) Charts.weightChart(b, S);
    var c = document.getElementById('cal-chart'); if (c) Charts.caloriesChart(c, S, ui.calDate, 14);
  }
  var rT; window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(drawCharts, 150); });

  // تحديث تلقائي عند منتصف الليل: البيانات لا تُصفّر، فقط ينتقل العرض لليوم الجديد
  setInterval(function () {
    var t = today();
    if (t !== ui.lastToday) {
      ['calDate', 'dayDate', 'weightDate'].forEach(function (k) { if (ui[k] === ui.lastToday) ui[k] = t; });
      ui.lastToday = t; render();
    }
  }, 30000);

  /* ================= الأحداث ================= */
  main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]'); if (!b || b.tagName === 'INPUT') return;
    var a = b.dataset.action, id = b.dataset.id;
    var nav = b.closest('.datenav');
    var key = nav ? (nav.dataset.which === 'cal' ? 'calDate' : 'dayDate') : null;
    switch (a) {
      case 'goto':
        setTab(b.dataset.to);
        if (b.dataset.anchor) { var x = document.getElementById(b.dataset.anchor); if (x) x.scrollIntoView({ behavior: 'smooth' }); }
        break;
      case 'goto-cal': ui.calDate = b.dataset.date; setTab('calories'); break;
      case 'goto-weight': ui.weightDate = b.dataset.date; ui.editingWeight = null; setTab('weight'); break;
      case 'open-day': ui.dayDate = b.dataset.date; render(); window.scrollTo(0, 0); break;
      case 'day-prev': ui[key] = WC.addDays(ui[key], -1); ui.editingMeal = null; render(); break;
      case 'day-next': ui[key] = WC.addDays(ui[key], 1); ui.editingMeal = null; render(); break;
      case 'day-today': ui[key] = today(); ui.editingMeal = null; render(); break;
      case 'edit-budget': ui.editingBudget = true; render(); var bi = document.querySelector('#budget-form input'); if (bi) { bi.focus(); bi.select(); } break;
      case 'edit-meal':
        ui.editingMeal = id; render();
        var f = document.getElementById('meal-form'); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.name.focus();
        break;
      case 'cancel-meal': ui.editingMeal = null; render(); break;
      case 'del-meal': {
        var snap = snapshot(), m = S.meals.filter(function (x) { return x.id === id; })[0];
        S.meals = S.meals.filter(function (x) { return x.id !== id; });
        if (ui.editingMeal === id) ui.editingMeal = null;
        commit('تم حذف "' + (m ? m.name : '') + '"', function () { S = snap; commit('تمت الاستعادة'); });
        break;
      }
      case 'edit-weight': ui.editingWeight = id; render(); document.getElementById('weight-form').weight.focus(); window.scrollTo(0, 0); break;
      case 'cancel-weight': ui.editingWeight = null; render(); break;
      case 'del-weight': {
        var snap2 = snapshot();
        S.weights = S.weights.filter(function (x) { return x.id !== id; });
        if (ui.editingWeight === id) ui.editingWeight = null;
        commit('تم حذف القراءة', function () { S = snap2; commit('تمت الاستعادة'); });
        break;
      }
      case 'water': {
        var d = ui.dayDate, cur = WC.dayData(S, d);
        S.days[d] = Object.assign({}, S.days[d], { water: Math.max(0, Math.min(30, cur.water + Number(b.dataset.delta))) });
        commit();
        break;
      }
      case 'toggle-meals': {
        var d2 = ui.dayDate, c2 = WC.dayData(S, d2);
        S.days[d2] = Object.assign({}, S.days[d2], { mealsComplete: !c2.mealsComplete });
        commit(!c2.mealsComplete ? 'رائع! تم تأكيد تسجيل الوجبات ✓' : '');
        break;
      }
      case 'add-ms': {
        var rows = document.querySelector('.ms-rows');
        rows.insertAdjacentHTML('beforeend', msRow({ id: Store.uid(), label: '', date: S.profile.endDate, weight: S.profile.targetWeight }));
        rows.lastElementChild.querySelector('input').focus();
        break;
      }
      case 'del-ms': b.closest('.ms-row').remove(); break;
      case 'spread-ms': {
        var rs = Array.prototype.slice.call(document.querySelectorAll('.ms-row'));
        var sw = num(document.querySelector('#profile-form [name=startWeight]').value), tw = num(document.querySelector('#profile-form [name=targetWeight]').value);
        rs.forEach(function (r, i) { r.querySelector('[name=weight]').value = WC.round(sw - (sw - tw) * (i + 1) / rs.length, 2).toFixed(2); });
        toast('تم التوزيع — للتثبيت: حفظ الأهداف');
        break;
      }
      case 'export': {
        exportBackup();
        break;
      }
      case 'reset':
        askConfirm('سيتم مسح كل الوجبات والأوزان والسجل نهائيًا. متابعة المسح؟', 'مسح', function () {
          S = WC.defaultState(); commit('تمت إعادة التعيين');
        });
        break;
    }
  });
  main.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('stat-card')) { e.preventDefault(); e.target.click(); }
  });

  main.addEventListener('change', function (e) {
    if (e.target.dataset.action === 'day-pick' && WC.isValidISO(e.target.value)) {
      var nav = e.target.closest('.datenav');
      ui[nav.dataset.which === 'cal' ? 'calDate' : 'dayDate'] = e.target.value; ui.editingMeal = null; render();
    }
    if (e.target.name === 'type' && e.target.closest('#meal-form') && !ui.editingMeal) ui.mealType = e.target.value;
    if (e.target.id === 'import-file' && e.target.files[0]) {
      var r = new FileReader();
      r.onload = function () {
        try {
          var data = Store.importJSON(r.result);
          askConfirm('سيتم استبدال البيانات الحالية بالنسخة المستوردة. متابعة؟', 'استيراد', function () { S = data; commit('تم الاستيراد بنجاح'); });
        } catch (err) { toast('تعذّر قراءة الملف: ' + err.message); }
      };
      r.readAsText(e.target.files[0]);
    }
  });

  main.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, now = Date.now();
    switch (f.id) {
      case 'meal-form': {
        var meal = { type: (f.querySelector('[name=type]:checked') || {}).value, name: f.name.value.trim(), calories: num(f.calories.value), date: ui.calDate };
        var errs = WC.validateMeal(meal);
        if (errs.length) { document.getElementById('meal-err').textContent = errs.join(' · '); return; }
        meal.calories = Math.round(meal.calories);
        if (ui.editingMeal) {
          S.meals = S.meals.map(function (m) { return m.id === ui.editingMeal ? Object.assign({}, m, meal, { updatedAt: now }) : m; });
          ui.editingMeal = null;
          commit('تم حفظ التعديل');
        } else {
          meal.id = Store.uid(); meal.createdAt = now;
          S.meals.push(meal);
          ui.mealType = meal.type;
          commit('أُضيفت ' + meal.name + ' (' + meal.calories + ' سعرة)');
          var nf = document.getElementById('meal-form'); if (nf) nf.name.focus();
        }
        break;
      }
      case 'budget-form': {
        var v = num(f.budget.value);
        if (!(v >= 800 && v <= 5000)) { toast('الميزانية يجب أن تكون بين 800 و 5000 سعرة'); return; }
        WC.setBudgetFrom(S, ui.calDate, Math.round(v));
        ui.editingBudget = false;
        commit('الميزانية ' + Math.round(v) + ' سعرة تسري من هذا اليوم فصاعدًا');
        break;
      }
      case 'weight-form': {
        var w = { date: f.date.value, weight: num(f.weight.value), note: f.note.value.trim() };
        var werr = WC.validateWeight(w);
        if (werr.length) { document.getElementById('weight-err').textContent = werr.join(' · '); return; }
        w.weight = WC.round(w.weight, 2);
        var msg;
        if (ui.editingWeight) {
          // إن نُقل التاريخ إلى يوم فيه قراءة أخرى تُدمج
          S.weights = S.weights.filter(function (x) { return x.id === ui.editingWeight || x.date !== w.date; });
          S.weights = S.weights.map(function (x) { return x.id === ui.editingWeight ? Object.assign({}, x, w, { updatedAt: now }) : x; });
          ui.editingWeight = null; msg = 'تم حفظ التعديل';
        } else {
          var ex = S.weights.filter(function (x) { return x.date === w.date; })[0];
          if (ex) { Object.assign(ex, w, { updatedAt: now }); msg = 'تم تحديث وزن هذا اليوم'; }
          else { w.id = Store.uid(); w.createdAt = now; S.weights.push(w); msg = 'تم تسجيل ' + f2(w.weight) + ' كجم'; }
        }
        ui.weightDate = today();
        var st = WC.weightStats(S);
        if (st.reached) msg += ' — 🎉 وصلت إلى الهدف!';
        commit(msg);
        break;
      }
      case 'steps-form': {
        var s = num(f.steps.value);
        if (s === '' ) s = 0;
        if (!(s >= 0 && s <= 100000)) { toast('عدد الخطوات غير صحيح'); return; }
        S.days[ui.dayDate] = Object.assign({}, S.days[ui.dayDate], { steps: Math.round(s) });
        commit(s >= S.profile.stepsGoal ? 'هدف المشي تحقق 🚶 رائع!' : 'تم حفظ الخطوات');
        break;
      }
      case 'profile-form': {
        var p = {
          startWeight: num(f.startWeight.value), targetWeight: num(f.targetWeight.value), height: num(f.height.value),
          waterGoal: Math.round(num(f.waterGoal.value)), stepsGoal: Math.round(num(f.stepsGoal.value)),
          startDate: f.startDate.value, endDate: f.endDate.value,
          weighDays: Array.prototype.slice.call(f.querySelectorAll('[name=weighDays]:checked')).map(function (x) { return +x.value; })
        };
        var budget = num(f.budget.value), pe = [];
        if (!(p.startWeight >= 30 && p.startWeight <= 250)) pe.push('وزن البداية غير صحيح');
        if (!(p.targetWeight >= 30 && p.targetWeight <= 250)) pe.push('الوزن المستهدف غير صحيح');
        if (!(p.height >= 100 && p.height <= 230)) pe.push('الطول غير صحيح');
        if (!(budget >= 800 && budget <= 5000)) pe.push('السعرات بين 800 و 5000');
        if (!(p.waterGoal >= 1 && p.waterGoal <= 30)) pe.push('هدف الماء بين 1 و 30');
        if (!(p.stepsGoal >= 500 && p.stepsGoal <= 50000)) pe.push('هدف الخطوات غير صحيح');
        if (!WC.isValidISO(p.startDate) || !WC.isValidISO(p.endDate) || p.endDate <= p.startDate) pe.push('تواريخ التحدي غير صحيحة');
        if (pe.length) { document.getElementById('profile-err').textContent = pe.join(' · '); return; }
        Object.assign(S.profile, p);
        if (Math.round(budget) !== WC.budgetFor(S, today())) WC.setBudgetFrom(S, today(), Math.round(budget));
        commit('تم حفظ البيانات');
        break;
      }
      case 'ms-form': {
        var rows = Array.prototype.slice.call(f.querySelectorAll('.ms-row')), list = [], me = [];
        rows.forEach(function (r, i) {
          var m = { id: r.dataset.id, label: r.querySelector('[name=label]').value.trim(), date: r.querySelector('[name=date]').value, weight: num(r.querySelector('[name=weight]').value) };
          if (!m.label) me.push('اسم الهدف ' + (i + 1) + ' مطلوب');
          if (!WC.isValidISO(m.date)) me.push('تاريخ الهدف ' + (i + 1) + ' غير صحيح');
          if (!(m.weight >= 30 && m.weight <= 250)) me.push('وزن الهدف ' + (i + 1) + ' غير صحيح');
          m.weight = WC.round(Number(m.weight), 2);
          list.push(m);
        });
        if (!list.length) me.push('يلزم هدف واحد على الأقل');
        if (me.length) { document.getElementById('ms-err').textContent = me.join(' · '); return; }
        S.milestones = list;
        commit('تم حفظ الأهداف');
        break;
      }
    }
  });

  // حفظ إضافي عند إغلاق الصفحة
  window.addEventListener('pagehide', function () { Store.save(S); });

  /* ---------------- نافذة تأكيد داخل الصفحة (بدل confirm) ---------------- */
  function askConfirm(msg, okLabel, onOk) {
    var dlg = document.getElementById('confirm-dlg');
    dlg.querySelector('p').textContent = msg;
    var ok = dlg.querySelector('[data-ok]'), cancel = dlg.querySelector('[data-cancel]');
    ok.textContent = okLabel;
    dlg.hidden = false; cancel.focus();
    function close() { dlg.hidden = true; ok.onclick = cancel.onclick = null; }
    ok.onclick = function () { close(); onOk(); };
    cancel.onclick = close;
  }
  document.addEventListener('keydown', function (e) {
    var dlg = document.getElementById('confirm-dlg');
    if (e.key === 'Escape' && dlg && !dlg.hidden) dlg.querySelector('[data-cancel]').click();
  });

  /* ---------------- تصدير نسخة احتياطية ---------------- */
  function exportBackup() {
    var name = 'challenge55-backup-' + today() + '.json', text = Store.exportJSON(S);
    var use = window.claude && window.claude.use ? window.claude.use('downloads') : Promise.resolve(null);
    use.then(function (dl) {
      if (dl) return dl.save({ filename: name, data: text }).then(function () { toast('تم تصدير النسخة الاحتياطية'); }, function () { toast('لم يتم حفظ الملف'); });
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('تم تصدير النسخة الاحتياطية');
    });
  }

  /* ---------------- المزامنة السحابية ---------------- */
  var SYNC = { loading: '⏳ جارٍ تحميل بياناتك…', saving: '☁️ جارٍ الحفظ…', synced: '☁️ محفوظ', slow: '⚠️ الاتصال بطيء — البيانات محفوظة على الجهاز', error: '⚠️ تعذّر الحفظ السحابي — البيانات محفوظة على الجهاز', full: '⚠️ مساحة الحفظ ممتلئة — صدّر نسخة احتياطية' };
  Store.connect(function () { return S; }, function (merged) {
    // يحافظ على ما كُتب في الخانات أثناء وصول البيانات حتى لا يضيع إدخال لم يُحفظ بعد
    var typed = [], focusedName = document.activeElement && document.activeElement.name;
    main.querySelectorAll('form[id] input[name]:not([type=radio]):not([type=checkbox]):not([type=file])').forEach(function (i) {
      typed.push({ form: i.form.id, name: i.name, value: i.value });
    });
    S = merged; render();
    typed.forEach(function (t) {
      var el = document.querySelector('#' + t.form + ' [name="' + t.name + '"]');
      if (el && el.value !== t.value) el.value = t.value;
    });
    if (focusedName) { var f = main.querySelector('form [name="' + focusedName + '"]'); if (f) f.focus(); }
  }, function (st) {
    var el = document.getElementById('sync'); if (!el) return;
    el.textContent = SYNC[st] || ''; el.dataset.state = st;
  });

  render();
})();
