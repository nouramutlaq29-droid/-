(function () {
  const D = CoachData, L = CoachLogic;
  const KEY = 'mudarrabati.v1';
  let memoryOnly = false, S;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- الحفظ المحلي ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const o = JSON.parse(raw); if (o && o.v === 1 && Array.isArray(o.plan)) return o; }
    } catch (e) { memoryOnly = true; }
    return L.demoState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { memoryOnly = true; } }
  S = load(); save();

  /* ---------- أيقونات ---------- */
  const P = {
    home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', cal: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
    target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', chat: 'M4 5h16v11H9l-5 4z',
    book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z M5 17a3 3 0 0 1 3-3h11', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
    check: 'M5 12l5 5 9-10', lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
    pin: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', back: 'M9 5l7 7-7 7', plus: 'M12 5v14 M5 12h14',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'
  };
  const ic = (n, c) => '<svg class="i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>';

  /* ---------- أدوات ---------- */
  const t0 = () => L.today();
  const skill = id => L.skillById(id);
  const sname = id => (skill(id) || { name: id }).name;
  const idxOf = it => S.plan.indexOf(it) + 1;
  const view = it => L.itemView(it);
  const statusLabel = { none: 'لم أبدأ', practicing: 'أتدرب عليها', mastered: 'أتقنتها' };
  const statusCls = { none: '', practicing: 'mid', mastered: 'on' };
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2400); }
  const dots = n => '<span class="dots" aria-label="' + Math.min(n, 3) + ' من 3 حصص ناجحة">' + [0, 1, 2].map(i => '<i class="' + (i < n ? 'f' : '') + '"></i>').join('') + '</span>';
  const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };

  /* ---------- نوافذ ---------- */
  function openModal(html) { const m = $('#modal'); m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>'; m.hidden = false; }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
  function confirmBox(msg, label, fn, danger) {
    confirmBox.fn = fn;
    openModal('<h2>' + esc(msg) + '</h2><div class="row"><button class="btn ' + (danger ? 'danger' : 'primary') + ' grow" data-act="confirm-yes">' + esc(label) + '</button><button class="btn ghost grow" data-act="close">إلغاء</button></div>');
  }

  /* ---------- المسارات ---------- */
  const TABS = [['home', 'الرئيسية', 'home'], ['plan', 'الخطة', 'cal'], ['skills', 'المهارات', 'target'], ['coach', 'مدربتي', 'chat'], ['log', 'السجل', 'book']];
  function route() { const h = (location.hash || '#home').slice(1); const m = h.match(/^day-(.+)$/); return m ? { name: 'day', id: m[1] } : { name: h }; }
  let planMode = 'list', calMonth = null, coachDraft = {};

  function render() {
    const r = route();
    const map = { home: vHome, plan: vPlan, skills: vSkills, coach: vCoach, log: vLog, more: vMore, day: vDay };
    const fn = map[r.name] || vHome;
    $('#view').innerHTML = (memoryOnly ? '<div class="notice warn">تعذر الحفظ في هذا المتصفح، وستضيع البيانات عند الإغلاق. صدّري نسخة احتياطية من الإعدادات.</div>' : '') + fn(r);
    $('#tabs').innerHTML = TABS.map(t => '<a class="tab" href="#' + t[0] + '"' + (r.name === t[0] || (r.name === 'day' && t[0] === 'plan') ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span></a>').join('');
    $('#gear').innerHTML = ic('gear');
    renderActive();
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  /* ---------- الحصة النشطة ---------- */
  function elapsedMin() { return S.active ? Math.max(1, Math.round((Date.now() - S.active.startedAt) / 60000)) : 0; }
  const clock = () => { const s = Math.floor((Date.now() - S.active.startedAt) / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function renderActive() {
    const b = $('#activebar');
    if (!S.active) { b.hidden = true; return; }
    const it = S.plan.find(x => x.id === S.active.itemId);
    b.hidden = false;
    b.innerHTML = '<span class="t js-timer">' + clock() + '</span><a href="#day-' + (it ? it.id : '') + '">' + esc(it ? view(it).title : 'حصة جارية') + '</a><button data-act="end">إنهاء</button>';
  }
  setInterval(() => { if (S.active) document.querySelectorAll('.js-timer').forEach(e => e.textContent = clock()); }, 1000);

  /* ---------- الرئيسية ---------- */
  function vHome() {
    const t = t0(), due = L.dueItem(S, t), next = L.nextItem(S), last = L.lastSession(S), ns = L.nextSkill(S, t);
    const todayIt = S.plan.find(x => x.date === t);
    let hero;
    if (due) {
      const v = view(due), late = due.date < t, miss = L.missing(S, due);
      hero = '<div class="eyebrow">' + (late ? 'حصة متأخرة منذ ' + L.fmt(due.date, true) : 'حصة اليوم · اليوم ' + idxOf(due) + ' من ' + S.plan.length) + '</div>' +
        '<h1>' + esc(v.title) + '</h1><p class="muted">' + esc(v.goal) + '</p>' +
        '<div class="chips"><span class="chip static">' + ic('clock', 's') + v.duration + ' دقيقة</span><span class="chip static">' + ic('pin', 's') + 'ساحة مغلقة</span></div>' +
        (miss.length ? '<div class="notice warn">' + ic('lock', 's') + ' قبل هذه الحصة تحتاجين نجاحاً أكثر في: ' + miss.map(m => esc(sname(m.skill)) + ' (' + m.have + '/' + m.need + ')').join('، ') + '</div>' : '') +
        '<a class="btn primary big block" href="#day-' + due.id + '">ابدأ حصة اليوم</a>' +
        (late ? '<button class="btn ghost sm" data-act="resched-today" data-id="' + due.id + '">أعيدي جدولة الخطة من اليوم</button>' : '');
    } else if (todayIt && todayIt.kind === 'rest') {
      hero = '<div class="eyebrow">اليوم ' + idxOf(todayIt) + ' من ' + S.plan.length + '</div><h1>اليوم يوم راحة</h1><p class="muted">دماغك يثبّت ما تعلمتِه. ' + (next ? 'حصتك القادمة: ' + esc(view(next).title) + ' يوم ' + L.fmt(next.date, true) + '.' : '') + '</p>' +
        (next ? '<a class="btn primary big block" href="#day-' + next.id + '">اطلعي على الحصة القادمة</a>' : '');
    } else if (!next) {
      hero = '<div class="eyebrow">اكتملت الخطة</div><h1>أنهيتِ رحلة الثلاثين يوماً</h1><p class="muted">راجعي المهارات، ثم تابعي التدريب مع مدربة أو مرافق مؤهل وفق الأنظمة.</p><a class="btn primary big block" href="#skills">لوحة المهارات</a>';
    } else {
      hero = '<div class="eyebrow">أحسنتِ</div><h1>أنهيتِ حصة اليوم</h1><p class="muted">الحصة القادمة: ' + esc(view(next).title) + ' يوم ' + L.fmt(next.date, true) + '.</p><a class="btn primary big block" href="#day-' + next.id + '">اطلعي على الحصة القادمة</a>';
    }
    return (S.demo ? '<div class="notice">هذه بيانات تجريبية بسيطة. <a href="#more" style="color:var(--accent);font-weight:600">احذفيها من الإعدادات</a> لتبدئي بسجلك.</div>' : '') +
      '<div><h2>مرحباً بك في رحلة إتقان القيادة</h2><p class="muted small">خطوة بعد خطوة، من مبتدئة إلى سائقة واثقة.</p></div>' +
      '<section class="card hero">' + hero + '</section>' +
      '<section class="stats"><div class="stat"><b>' + L.trainedDays(S) + '</b><span>أيام التدريب</span></div><div class="stat"><b>' + S.sessions.length + '</b><span>حصص مكتملة</span></div><div class="stat"><b>' + L.masteryPercent(S) + '%</b><span>إتقان المهارات</span></div></section>' +
      '<section class="card"><h3>آخر حصة تدريبية</h3>' + (last ? '<div class="row between"><div><b>' + esc(last.title) + '</b><div class="muted small">' + L.fmt(last.date, true) + ' · ' + last.durationMin + ' دقيقة</div></div><span class="pill mid">ثقة ' + last.confidence + '/5</span></div>' : '<p class="muted">لم تسجلي حصة بعد. ابدئي أول حصة واكتبي ما حدث بعدها.</p>') + '</section>' +
      '<section class="card"><h3>المهارة التالية للتدريب</h3>' + (ns ? '<div class="row between"><b>' + esc(ns.skill.name) + '</b><a class="pill mid" href="#skills">اللوحة</a></div><p class="muted small">' + esc(ns.reason) + '</p>' : '<p class="muted">لا توجد مهارة قادمة.</p>') + '</section>' +
      '<p class="muted small center">' + ic('shield', 's') + ' التدريب في مكان مغلق وبمرافقة مؤهلة فقط. لا قيادة منفردة قبل الرخصة.</p>';
  }

  /* ---------- الخطة والتقويم ---------- */
  function rowItem(it) {
    const v = view(it), done = L.isDone(S, it), t = t0(), nx = L.nextItem(S);
    const locked = !done && it === nx && L.missing(S, it).length;
    const late = !done && it.kind !== 'rest' && it.date < t;
    const tag = it.kind === 'rest' ? 'راحة' : it.kind === 'repeat' ? 'تكرار' : it.kind === 'final' ? 'تقييم' : 'حصة';
    return '<a class="item ' + (done ? 'done ' : '') + (it.date === t ? 'today ' : '') + (it.kind === 'rest' ? 'rest' : '') + '" href="#day-' + it.id + '"><span class="num">' + (done ? ic('check') : idxOf(it)) + '</span><div class="grow"><b>' + esc(v.title) + '</b><div class="muted small">' + L.fmt(it.date, true) + (v.duration ? ' · ' + v.duration + ' د' : '') + '</div></div>' +
      (locked ? ic('lock', 's') : '') + '<span class="pill ' + (late ? 'warn' : it.date === t ? 'on' : '') + '">' + (late ? 'فاتت' : it.date === t ? 'اليوم' : tag) + '</span></a>';
  }
  function vPlan() {
    const done = S.plan.filter(i => i.kind !== 'rest' && L.isDone(S, i)).length, total = S.plan.filter(i => i.kind !== 'rest').length;
    const extra = S.plan.length - 30;
    let body;
    if (planMode === 'list') {
      body = [1, 2, 3, 4, 5].map(w => {
        const its = S.plan.filter(i => i.week === w);
        return its.length ? '<section class="stack"><h3>' + D.WEEKS[w - 1] + '</h3><div class="list">' + its.map(rowItem).join('') + '</div></section>' : '';
      }).join('');
    } else body = calendar();
    return '<div class="row between"><h1>خطة التدريب</h1><span class="pill mid">' + done + ' من ' + total + '</span></div>' +
      (extra > 0 ? '<div class="notice">أضيفت ' + extra + ' حصص تكرار فامتدت الخطة إلى ' + S.plan.length + ' يوماً. هذا الإتقان قبل التقدم.</div>' : '') +
      '<div class="seg"><button data-act="pmode" data-v="list" aria-pressed="' + (planMode === 'list') + '">القائمة</button><button data-act="pmode" data-v="cal" aria-pressed="' + (planMode === 'cal') + '">التقويم</button></div>' + body;
  }
  function calendar() {
    const base = calMonth || t0().slice(0, 7); const [y, m] = base.split('-').map(Number);
    const first = new Date(y, m - 1, 1, 12), days = new Date(y, m, 0).getDate(), off = (first.getDay() + 1) % 7;
    let cells = ''; for (let i = 0; i < off; i++) cells += '<div class="e"></div>';
    for (let d = 1; d <= days; d++) {
      const ds = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), it = S.plan.find(x => x.date === ds);
      let c = it ? (it.kind === 'rest' ? 'restd' : L.isDone(S, it) ? 'done' : it.kind === 'repeat' ? 'lesson repeatd' : 'lesson') : '';
      if (ds === t0()) c += ' tdy';
      cells += it ? '<button class="' + c + '" data-act="open" data-id="' + it.id + '" aria-label="' + L.fmt(ds, true) + ' ' + esc(view(it).title) + '">' + d + '</button>' : '<button class="' + c + '" disabled style="opacity:.4">' + d + '</button>';
    }
    const nm = (a) => { const dt = new Date(y, m - 1 + a, 1, 12); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); };
    return '<div class="card"><div class="row between"><button class="btn sm ghost" data-act="cal" data-v="' + nm(-1) + '">السابق</button><b>' + L.MONTHS[m - 1] + ' ' + y + '</b><button class="btn sm ghost" data-act="cal" data-v="' + nm(1) + '">التالي</button></div>' +
      '<div class="cal">' + ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map(x => '<div class="h">' + x + '</div>').join('') + cells + '</div>' +
      '<div class="legend"><span><i class="d"></i>حصة منجزة</span><span><i></i>حصة مجدولة</span><span><i class="r"></i>راحة</span></div></div>';
  }

  /* ---------- صفحة اليوم ---------- */
  function vDay(r) {
    const it = S.plan.find(x => x.id === r.id);
    if (!it) return '<div class="card"><p>لم أجد هذا اليوم.</p><a class="btn" href="#plan">الخطة</a></div>';
    const v = view(it), done = L.isDone(S, it), act = S.active && S.active.itemId === it.id, miss = L.missing(S, it);
    const checks = S.checks[it.id] || [];
    const head = '<div class="row between"><a class="pill" href="#plan">الخطة</a><span class="pill mid">اليوم ' + idxOf(it) + ' · ' + L.fmt(it.date, true) + '</span></div><h1>' + esc(v.title) + '</h1>';
    const edit = '<button class="btn ghost sm" data-act="edit" data-id="' + it.id + '">تعديل وإعادة جدولة</button>';
    if (it.kind === 'rest') return head + '<div class="card"><p>' + esc(v.goal) + '</p><ul class="bul">' + v.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' + edit;
    const sess = S.sessions.filter(x => x.planId === it.id);
    let btns;
    if (miss.length && !done) btns = '<div class="notice warn">' + ic('lock', 's') + ' هذه الحصة مقفلة حتى تتقني الأساسيات: ' + miss.map(m => esc(sname(m.skill)) + ' (' + m.have + ' من ' + m.need + ' حصص ناجحة)').join('، ') + '.</div><button class="btn primary block" data-act="addrepeat" data-skills="' + miss.map(m => m.skill).join(',') + '">أضيفي حصة تكرار لهذه المهارات</button>';
    else btns = '<div class="row"><button class="btn primary grow big" data-act="start" data-id="' + it.id + '"' + (act || S.active ? ' disabled' : '') + '>ابدأ التدريب</button><button class="btn grow big" data-act="end"' + (act ? '' : ' disabled') + '>إنهاء التدريب</button></div>' + (S.active && !act ? '<p class="muted small">لديك حصة جارية أخرى. أنهيها أولاً.</p>' : '');
    return head + (done ? '<div class="notice">تم إنجاز هذه الحصة ✓ يمكنك مراجعتها في <a href="#log" style="color:var(--accent)">السجل</a>.</div>' : '') +
      '<div class="card"><h3>هدف الحصة</h3><p>' + esc(v.goal) + '</p><div class="chips"><span class="chip static">' + ic('clock', 's') + v.duration + ' دقيقة</span>' + v.skills.map(s => '<span class="chip static accent">' + esc(sname(s)) + '</span>').join('') + '</div></div>' +
      '<div class="card"><h3>مكان التدريب</h3><p>' + esc(v.place) + '</p><h3>الأدوات والتجهيزات</h3><ul class="bul">' + v.equipment.map(e => '<li>' + esc(e) + '</li>').join('') + '</ul></div>' +
      (v.note ? '<div class="notice">' + esc(v.note) + '</div>' : '') +
      '<div class="card"><h3>الخطوات</h3><ol class="steps">' + v.steps.map(s => '<li><span>' + esc(s) + '</span></li>').join('') + '</ol></div>' +
      (v.mistakes.length ? '<div class="card"><h3>الأخطاء الشائعة</h3><ul class="bul">' + v.mistakes.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' : '') +
      (v.mastery.length ? '<div class="card"><h3>كيف أعرف أنني أتقنت المهارة؟</h3><ul class="bul">' + v.mastery.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' : '') +
      '<div class="card"><div class="row between"><h3>قائمة المهام</h3><span class="muted small">' + checks.filter(Boolean).length + '/' + v.tasks.length + '</span></div>' + v.tasks.map((t, i) => '<label class="task ' + (checks[i] ? 'on' : '') + '"><input type="checkbox" data-act="task" data-id="' + it.id + '" data-i="' + i + '"' + (checks[i] ? ' checked' : '') + '><span>' + esc(t) + '</span></label>').join('') + '</div>' + btns + edit;
  }

  /* ---------- المهارات ---------- */
  function vSkills() {
    const open = vSkills.open;
    return '<h1>لوحة المهارات</h1><p class="muted small">تُعتبر المهارة متقنة بعد ' + L.MASTER_AT + ' حصص ناجحة، تسجلينها بنفسك في سجل الحصة.</p>' +
      D.SKILLS.map(s => {
        const n = L.succ(S, s.id), st = L.skillStatus(S, s.id), cnt = L.practicedCount(S, s.id), op = open === s.id;
        return '<section class="card"><button class="item" style="border:0;padding:0;background:none" data-act="skopen" data-id="' + s.id + '" aria-expanded="' + op + '"><div class="grow"><b>' + esc(s.name) + '</b><div class="row" style="margin-top:6px">' + dots(n) + '<span class="muted small">تدربتِ ' + cnt + ' مرة</span></div></div><span class="pill ' + statusCls[st] + '">' + statusLabel[st] + '</span></button>' +
          (op ? '<hr><p>' + esc(s.desc) + '</p><h3>تمرين</h3><ul class="bul">' + s.drill.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><h3>علامات الإتقان</h3><ul class="bul">' + s.mastery.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (n > 0 ? '<button class="btn sm danger" data-act="skreset" data-id="' + s.id + '">أحتاج مراجعتها (تصفير النجاحات)</button>' : '') : '') + '</section>';
      }).join('');
  }

  /* ---------- السجل ---------- */
  function vLog() {
    const ss = S.sessions.slice().sort((a, b) => b.createdAt - a.createdAt);
    const tot = ss.reduce((a, x) => a + x.durationMin, 0), recent = ss.slice(0, 10).reverse();
    return '<div class="row between"><h1>سجل التدريب</h1><button class="btn sm" data-act="logadd">' + ic('plus', 's') + 'حصة</button></div>' +
      (ss.length ? '<div class="card"><div class="row between"><span>' + ss.length + ' حصة · ' + tot + ' دقيقة</span><button class="btn sm ghost" data-act="export">تصدير</button></div><div class="mini" aria-label="الثقة في آخر الحصص">' + recent.map(x => '<i style="height:' + x.confidence * 20 + '%" title="' + x.confidence + '"></i>').join('') + '</div><span class="muted small">مستوى الثقة في آخر الحصص</span></div>' : '<div class="card"><p class="muted">لا حصص مسجلة. بعد كل تدريب أنهِ الحصة وسجليها هنا.</p></div>') +
      ss.map(x => '<section class="card"><div class="row between"><b>' + esc(x.title) + '</b><span class="pill mid">ثقة ' + x.confidence + '/5</span></div><div class="muted small">' + L.fmt(x.date, true) + ' · ' + x.durationMin + ' دقيقة</div>' +
        '<div class="chips">' + x.practiced.map(s => '<span class="chip static ' + (x.mastered.includes(s) ? 'accent' : '') + '">' + (x.mastered.includes(s) ? '✓ ' : '') + esc(sname(s)) + '</span>').join('') + '</div>' +
        ((x.mistakes.length || x.mistakesText) ? '<p class="small"><b>أخطاء:</b> ' + esc(x.mistakes.concat(x.mistakesText ? [x.mistakesText] : []).join('، ')) + '</p>' : '') + (x.notes ? '<p class="small muted">' + esc(x.notes) + '</p>' : '') +
        '<div class="row"><button class="btn sm ghost" data-act="logedit" data-id="' + x.id + '">تعديل</button><button class="btn sm danger" data-act="logdel" data-id="' + x.id + '">حذف</button></div></section>').join('');
  }

  function openLog(o) {
    o = o || {}; const ed = o.editId && S.sessions.find(x => x.id === o.editId);
    const it = o.itemId ? S.plan.find(x => x.id === o.itemId) : ed ? S.plan.find(x => x.id === ed.planId) : null;
    const v = it ? view(it) : null;
    const pr = ed ? ed.practiced : v ? v.skills : [], ma = ed ? ed.mastered : [];
    const mis = ed ? ed.mistakes : [];
    const opts = S.plan.filter(i => i.kind !== 'rest').map(i => '<option value="' + i.id + '"' + (it && it.id === i.id ? ' selected' : '') + '>' + esc(view(i).title) + ' (' + L.fmt(i.date) + ')</option>').join('');
    const mlist = [...new Set((v ? v.mistakes : []).concat(mis))];
    openModal('<h2>' + (ed ? 'تعديل الحصة' : 'تسجيل الحصة') + '</h2><form id="logform" class="stack" data-edit="' + (ed ? ed.id : '') + '" data-item="' + (it ? it.id : '') + '" onsubmit="return false">' +
      (it ? '' : '<div class="field"><label for="f-item">الحصة</label><select id="f-item"><option value="">حصة حرة</option>' + opts + '</select></div>') +
      '<div class="row"><div class="field grow"><label for="f-date">التاريخ</label><input type="date" id="f-date" value="' + (ed ? ed.date : t0()) + '"></div><div class="field grow"><label for="f-dur">المدة بالدقائق</label><input type="number" id="f-dur" min="1" max="240" inputmode="numeric" value="' + (ed ? ed.durationMin : o.durationMin || 30) + '"></div></div>' +
      '<div class="field"><span class="lbl">المهارات التي تدربت عليها</span><div class="chips">' + D.SKILLS.map(s => '<button type="button" class="chip" data-grp="pr" data-v="' + s.id + '" aria-pressed="' + pr.includes(s.id) + '">' + esc(s.name) + '</button>').join('') + '</div></div>' +
      '<div class="field"><span class="lbl">المهارات التي أتقنتها اليوم</span><p class="muted small">اختاري فقط ما نجحتِ فيه دون مساعدة ودون خطأ، وفق علامات الإتقان.</p><div class="chips">' + D.SKILLS.map(s => '<button type="button" class="chip" data-grp="ma" data-v="' + s.id + '" aria-pressed="' + ma.includes(s.id) + '"' + (pr.includes(s.id) ? '' : ' disabled') + '>' + esc(s.name) + '</button>').join('') + '</div></div>' +
      '<div class="field"><span class="lbl">الأخطاء التي وقعت فيها</span><div class="chips">' + mlist.map(m => '<button type="button" class="chip" data-grp="mis" data-v="' + esc(m) + '" aria-pressed="' + mis.includes(m) + '">' + esc(m) + '</button>').join('') + '</div><input type="text" id="f-mis" placeholder="أخطاء أخرى" value="' + esc(ed ? ed.mistakesText : '') + '"></div>' +
      '<div class="field"><span class="lbl">مستوى الثقة</span><div class="conf">' + [1, 2, 3, 4, 5].map(n => '<button type="button" class="chip" data-grp="conf" data-v="' + n + '" aria-pressed="' + (ed && ed.confidence === n) + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="field"><label for="f-notes">ملاحظات شخصية</label><textarea id="f-notes">' + esc(ed ? ed.notes : '') + '</textarea></div>' +
      '<div class="row"><button class="btn primary grow" data-act="logsave">حفظ</button><button class="btn ghost grow" data-act="close">إلغاء</button></div></form>');
  }
  function saveLog() {
    const f = $('#logform'), g = grp => [...f.querySelectorAll('[data-grp=' + grp + '][aria-pressed=true]')].map(b => b.dataset.v);
    const conf = +(g('conf')[0] || 0), dur = Math.round(+$('#f-dur').value), date = $('#f-date').value;
    if (!date) return toast('اختاري التاريخ');
    if (!(dur >= 1)) return toast('اكتبي مدة التدريب بالدقائق');
    if (!conf) return toast('اختاري مستوى الثقة من 1 إلى 5');
    const pr = g('pr'); if (!pr.length) return toast('اختاري مهارة واحدة على الأقل');
    const ma = g('ma').filter(x => pr.includes(x));
    const itemId = f.dataset.item || ($('#f-item') && $('#f-item').value) || '', it = S.plan.find(x => x.id === itemId);
    const rec = { planId: itemId || null, date, durationMin: dur, practiced: pr, mastered: ma, mistakes: g('mis'), mistakesText: $('#f-mis').value.trim(), confidence: conf, notes: $('#f-notes').value.trim(), title: it ? view(it).title : 'حصة حرة' };
    let s, isNew = !f.dataset.edit;
    if (isNew) { s = Object.assign({ id: 's' + L.uid(), createdAt: date === t0() ? Date.now() : L.parse(date).getTime(), coach: null }, rec); S.sessions.push(s); }
    else { s = S.sessions.find(x => x.id === f.dataset.edit); Object.assign(s, rec); }
    const fromActive = isNew && S.active && S.active.itemId === (itemId || S.active.itemId);
    if (fromActive && f.dataset.item) S.active = null;
    save(); closeModal();
    if (isNew) { coachDraft = {}; toast('تم حفظ الحصة'); go('coach'); } else { toast('تم التعديل'); render(); }
  }

  /* ---------- المدربة ---------- */
  const PERF = [[4, 'ممتاز'], [3, 'جيد'], [2, 'متوسط'], [1, 'صعب']], TENS = [[0, 'لا'], [1, 'قليلاً'], [2, 'كثيراً']];
  function chipRow(k, opts, cur) { return '<div class="chips">' + opts.map(o => '<button class="chip" data-act="pick" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>').join('') + '</div>'; }
  function vCoach() {
    const ss = S.sessions.slice().sort((a, b) => b.createdAt - a.createdAt);
    const pend = ss[0] && !ss[0].coach ? ss[0] : null, lastC = ss.find(x => x.coach);
    const sk = [['none', 'لا شيء']].concat(D.SKILLS.map(s => [s.id, s.name]));
    if (pend) {
      const d = coachDraft, ok = d.performance && d.hardest && d.tension !== undefined && d.repeat;
      return '<h1>مدربتي</h1><div class="notice">أسئلة سريعة بعد حصة «' + esc(pend.title) + '»</div>' +
        '<div class="card"><h3>كيف كان أداؤك اليوم؟</h3>' + chipRow('performance', PERF, d.performance) + '</div>' +
        '<div class="card"><h3>ما أصعب شيء واجهك؟</h3>' + chipRow('hardest', sk, d.hardest) + '</div>' +
        '<div class="card"><h3>هل شعرت بالتوتر؟</h3>' + chipRow('tension', TENS, d.tension) + '</div>' +
        '<div class="card"><h3>ما المهارة التي تريدين تكرارها؟</h3>' + chipRow('repeat', sk, d.repeat) + '</div>' +
        '<button class="btn primary big block" data-act="coachgo" data-id="' + pend.id + '"' + (ok ? '' : ' disabled') + '>اقترحي لي التدريب التالي</button>';
    }
    if (lastC) {
      const r = lastC.coach.rec, applied = lastC.coach.applied && S.plan.find(x => x.id === lastC.coach.applied);
      const nx = r.kind === 'continue' ? (S.plan.find(x => x.id === r.itemId) || L.nextItem(S)) : null;
      return '<h1>مدربتي</h1><div class="card hero"><div class="eyebrow">بعد حصة ' + L.fmt(lastC.date) + '</div><h2>' + esc(r.title) + '</h2>' + (r.kind === 'repeat' ? '<div class="chips">' + r.focus.map(f => '<span class="chip static accent">' + esc(sname(f)) + '</span>').join('') + '</div>' : nx ? '<p><b>' + esc(view(nx).title) + '</b> · ' + L.fmt(nx.date, true) + '</p>' : '') +
        '<ul class="bul">' + r.why.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        (r.kind === 'repeat' ? (applied ? '<a class="btn block" href="#day-' + applied.id + '">أضيفت للجدول: ' + L.fmt(applied.date, true) + '</a>' : '<button class="btn primary block" data-act="applyrec" data-id="' + lastC.id + '">أضيفي حصة التكرار للجدول</button>') : (nx ? '<a class="btn primary block" href="#day-' + nx.id + '">افتحي الحصة التالية</a>' : '')) + '</div>' +
        '<div class="card"><h3>نصائح لك</h3><ul class="bul">' + r.tips.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><button class="btn ghost" data-act="coachredo" data-id="' + lastC.id + '">أعيدي الإجابة عن أسئلة هذه الحصة</button>';
    }
    return '<h1>مدربتي</h1><div class="card"><p>بعد كل حصة ستسألك مدربتك عن أدائك وتوترك، ثم تقترح التدريب التالي. أنهِ حصة وسجليها لتبدأ.</p><a class="btn primary" href="#plan">اذهبي للخطة</a></div>';
  }

  /* ---------- الإعدادات والتصدير ---------- */
  function vMore() {
    return '<h1>الإعدادات</h1>' +
      '<section class="card"><h3>قواعد السلامة</h3><ul class="bul">' + D.SAFETY_RULES.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' +
      '<section class="card"><h3>تاريخ اليوم الأول</h3><div class="row"><input type="date" id="f-start" value="' + S.startDate + '"><button class="btn" data-act="setstart">حفظ</button></div><p class="muted small">تغييره يحرك كل أيام الخطة بنفس المقدار.</p></section>' +
      '<section class="card"><h3>النسخ الاحتياطي</h3><p class="muted small">بياناتك محفوظة في هذا المتصفح فقط ولا تُرسل لأي مكان.</p><div class="row wrap"><button class="btn" data-act="export">تصدير السجل</button><button class="btn" data-act="import">استيراد نسخة</button></div></section>' +
      '<section class="card"><h3>البيانات</h3>' + (S.demo ? '<button class="btn danger" data-act="deldemo">حذف البيانات التجريبية</button>' : '<button class="btn danger" data-act="reset">حذف كل بياناتي وبدء من جديد</button>') + '</section>';
  }
  function csv() {
    const q = x => '"' + String(x).replace(/"/g, '""') + '"';
    return '\ufeff' + ['التاريخ,الحصة,المدة (دقيقة),المهارات,المتقنة,الأخطاء,الثقة,ملاحظات'].concat(S.sessions.slice().sort((a, b) => a.createdAt - b.createdAt).map(x => [x.date, x.title, x.durationMin, x.practiced.map(sname).join(' / '), x.mastered.map(sname).join(' / '), x.mistakes.concat(x.mistakesText || []).join(' / '), x.confidence, x.notes].map(q).join(','))).join('\n');
  }
  function txt() {
    return 'سجل التدريب - مدربتي\n\n' + S.sessions.slice().sort((a, b) => a.createdAt - b.createdAt).map(x => x.date + ' | ' + x.title + '\nالمدة: ' + x.durationMin + ' دقيقة | الثقة: ' + x.confidence + '/5\nتدربت: ' + x.practiced.map(sname).join('، ') + '\nأتقنت: ' + (x.mastered.map(sname).join('، ') || 'لا شيء') + '\nأخطاء: ' + (x.mistakes.concat(x.mistakesText || []).join('، ') || 'لا شيء') + '\nملاحظات: ' + (x.notes || '-')).join('\n\n');
  }
  let expKind = 'txt';
  function exportData(k) { return k === 'csv' ? csv() : k === 'json' ? JSON.stringify(S, null, 1) : txt(); }
  function openExport() {
    openModal('<h2>تصدير السجل</h2><div class="seg">' + [['txt', 'نص'], ['csv', 'جدول CSV'], ['json', 'نسخة كاملة']].map(a => '<button data-act="expk" data-v="' + a[0] + '" aria-pressed="' + (expKind === a[0]) + '">' + a[1] + '</button>').join('') + '</div><textarea id="expta" class="export" readonly>' + esc(exportData(expKind)) + '</textarea><div class="row"><button class="btn primary grow" data-act="expcopy">نسخ</button><button class="btn grow" data-act="expdl">تنزيل ملف</button><button class="btn ghost" data-act="close">إغلاق</button></div>');
  }
  async function download() {
    const k = expKind, data = exportData(k), name = 'mudarrabati-' + t0() + (k === 'csv' ? '.csv' : k === 'json' ? '.json' : '.txt');
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data }); return toast('تم الحفظ'); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('بدأ التنزيل');
    } catch (e) { toast('تعذر التنزيل. استخدمي زر النسخ.'); }
  }
  function openImport() {
    openModal('<h2>استيراد نسخة كاملة</h2><p class="muted small">الصقي نص النسخة الكاملة (JSON) أو اختاري الملف. سيحل محل بياناتك الحالية.</p><input type="file" id="impfile" accept=".json,application/json"><textarea id="impta" class="export" placeholder="{...}"></textarea><div class="row"><button class="btn primary grow" data-act="impgo">استيراد</button><button class="btn ghost grow" data-act="close">إلغاء</button></div>');
  }

  /* ---------- تعديل الحصة ---------- */
  function openEdit(id) {
    const it = S.plan.find(x => x.id === id), v = view(it);
    openModal('<h2>تعديل اليوم ' + idxOf(it) + '</h2><div class="stack">' +
      (it.kind !== 'rest' ? '<div class="field"><label for="e-title">العنوان</label><input type="text" id="e-title" value="' + esc(v.title) + '"></div><div class="row"><div class="field grow"><label for="e-dur">المدة (دقيقة)</label><input type="number" id="e-dur" min="10" max="120" value="' + v.duration + '"></div></div><div class="field"><label for="e-place">المكان</label><input type="text" id="e-place" value="' + esc(v.place) + '"></div><div class="field"><label for="e-note">ملاحظة خاصة بهذه الحصة</label><textarea id="e-note">' + esc((it.custom || {}).note || '') + '</textarea></div>' : '') +
      '<div class="field"><label for="e-date">التاريخ (إعادة الجدولة)</label><input type="date" id="e-date" value="' + it.date + '"></div><label class="task"><input type="checkbox" id="e-shift" checked><span>حرّكي بقية الخطة بنفس المقدار</span></label>' +
      '<div class="row"><button class="btn primary grow" data-act="editsave" data-id="' + id + '">حفظ</button><button class="btn grow" data-act="postpone" data-id="' + id + '">تأجيل يوم</button><button class="btn ghost" data-act="close">إلغاء</button></div></div>');
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', e => {
    const chip = e.target.closest('[data-grp]');
    if (chip && !chip.disabled) {
      const g = chip.dataset.grp;
      if (g === 'conf') chip.parentNode.querySelectorAll('[data-grp=conf]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') !== 'true');
      if (g === 'pr') { const m = document.querySelector('[data-grp=ma][data-v=' + chip.dataset.v + ']'), on = chip.getAttribute('aria-pressed') === 'true'; m.disabled = !on; if (!on) m.setAttribute('aria-pressed', 'false'); }
      return;
    }
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const a = b.dataset.act, id = b.dataset.id, v = b.dataset.v;
    switch (a) {
      case 'close': closeModal(); break;
      case 'confirm-yes': closeModal(); confirmBox.fn && confirmBox.fn(); break;
      case 'pmode': planMode = v; render(); break;
      case 'cal': calMonth = v; render(); break;
      case 'open': go('day-' + id); break;
      case 'start': {
        openModal('<h2>فحص السلامة قبل الحصة</h2><p class="muted small">أكدي كل بند قبل أن تتحركي.</p>' + D.SAFETY.map((s, i) => '<label class="task"><input type="checkbox" class="sf"><span>' + esc(s) + '</span></label>').join('') + '<button class="btn primary big block" id="safego" data-act="safego" data-id="' + id + '" disabled>ابدئي التدريب</button><button class="btn ghost" data-act="close">إلغاء</button>'); break; }
      case 'safego': S.active = { itemId: id, startedAt: Date.now() }; save(); closeModal(); render(); toast('بدأت الحصة. قيادة آمنة'); break;
      case 'end': if (S.active) { openLog({ itemId: S.active.itemId, durationMin: elapsedMin() }); } break;
      case 'task': break;
      case 'logadd': openLog(); break;
      case 'logedit': openLog({ editId: id }); break;
      case 'logdel': confirmBox('حذف هذه الحصة من السجل؟', 'حذف', () => { S.sessions = S.sessions.filter(x => x.id !== id); save(); render(); toast('تم الحذف'); }, true); break;
      case 'logsave': saveLog(); break;
      case 'skopen': vSkills.open = vSkills.open === id ? null : id; render(); break;
      case 'skreset': confirmBox('تصفير نجاحات هذه المهارة لتعيدي إثباتها؟', 'تصفير', () => { S.resets[id] = Date.now(); save(); render(); }); break;
      case 'pick': coachDraft[b.dataset.k] = b.dataset.k === 'performance' || b.dataset.k === 'tension' ? +v : v; render(); break;
      case 'coachgo': { const s = S.sessions.find(x => x.id === id), d = coachDraft; const rec = L.recommend(S, s, d, t0()); s.coach = Object.assign({}, d, { rec, applied: null }); save(); coachDraft = {}; render(); window.scrollTo(0, 0); break; }
      case 'coachredo': { const s = S.sessions.find(x => x.id === id); s.coach = null; coachDraft = {}; save(); render(); break; }
      case 'applyrec': { const s = S.sessions.find(x => x.id === id), it = L.insertRepeat(S, s.coach.rec.focus, t0()); s.coach.applied = it.id; save(); render(); toast('أضيفت حصة التكرار'); break; }
      case 'addrepeat': { const it = L.insertRepeat(S, b.dataset.skills.split(','), t0()); save(); toast('أضيفت حصة تكرار'); go('day-' + it.id); break; }
      case 'resched-today': { const it = S.plan.find(x => x.id === id), i = S.plan.indexOf(it); L.shiftFrom(S, i, L.diffDays(t0(), it.date)); save(); render(); toast('أعيدت الجدولة من اليوم'); break; }
      case 'edit': openEdit(id); break;
      case 'editsave': {
        const it = S.plan.find(x => x.id === id), c = it.custom = it.custom || {};
        if (it.kind !== 'rest') { c.title = $('#e-title').value.trim(); c.duration = +$('#e-dur').value || undefined; c.place = $('#e-place').value.trim(); c.note = $('#e-note').value.trim(); }
        const nd = $('#e-date').value, r = nd ? L.moveItem(S, id, nd, $('#e-shift').checked) : { ok: true };
        if (!r.ok) return toast(r.msg);
        save(); closeModal(); render(); toast('تم الحفظ'); break; }
      case 'postpone': { const i = S.plan.findIndex(x => x.id === id); L.shiftFrom(S, i, 1); save(); closeModal(); render(); toast('تم التأجيل يوماً'); break; }
      case 'setstart': { const d = $('#f-start').value; if (d) { L.setStart(S, d); save(); toast('تم تحديث التاريخ'); render(); } break; }
      case 'export': openExport(); break;
      case 'expk': expKind = v; openExport(); break;
      case 'expcopy': { const ta = $('#expta'); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => toast('تم النسخ'), () => { try { document.execCommand('copy'); toast('تم النسخ'); } catch (x) { toast('حددي النص وانسخيه يدوياً'); } }); break; }
      case 'expdl': download(); break;
      case 'import': openImport(); break;
      case 'impgo': {
        try {
          const o = JSON.parse($('#impta').value); if (!o || o.v !== 1 || !Array.isArray(o.plan) || !Array.isArray(o.sessions)) throw 0;
          confirmBox('استبدال بياناتك الحالية بالنسخة المستوردة؟', 'استبدال', () => { S = o; S.resets = S.resets || {}; S.checks = S.checks || {}; save(); go('home'); render(); toast('تم الاستيراد'); }, true);
        } catch (x) { toast('النص ليس نسخة صالحة'); } break; }
      case 'deldemo': case 'reset': confirmBox(a === 'deldemo' ? 'حذف البيانات التجريبية والبدء من اليوم؟' : 'حذف كل بياناتك نهائياً؟ صدّري نسخة قبل ذلك.', 'حذف', () => { S = L.freshState(t0()); save(); go('home'); render(); toast('بدأ سجل جديد من اليوم'); }, true); break;
    }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.classList.contains('sf')) { $('#safego').disabled = ![...document.querySelectorAll('.sf')].every(x => x.checked); }
    else if (el.dataset.act === 'task') { const arr = S.checks[el.dataset.id] = S.checks[el.dataset.id] || []; arr[+el.dataset.i] = el.checked; save(); render(); }
    else if (el.id === 'impfile' && el.files[0]) { const r = new FileReader(); r.onload = () => { $('#impta').value = r.result; }; r.readAsText(el.files[0]); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  if (!location.hash) location.hash = '#home';
  render();
})();
