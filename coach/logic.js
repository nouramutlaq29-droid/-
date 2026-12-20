/* منطق نقي بدون واجهة: التواريخ، الخطة، المهارات، الإتقان، المدربة */
(function (root) {
  const D = root.CoachData || (typeof require !== 'undefined' ? require('./data.js') : null);
  const MASTER_AT = 3;

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
  const today = () => iso(new Date());
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const fmt = (s, withDay) => { const d = parse(s); return (withDay ? DAYS[d.getDay()] + ' ' : '') + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const uid = () => Math.random().toString(36).slice(2, 9);

  const lessonById = id => D.LESSONS.find(l => l.id === id) || (id === 'final' ? D.FINAL : null);
  const skillById = id => D.SKILLS.find(s => s.id === id);

  function buildPlan(start) {
    return D.PLAN.map((k, i) => {
      const week = Math.min(5, Math.floor(i / 7) + 1);
      const base = { id: 'p' + (i + 1), date: addDays(start, i), week, custom: {} };
      if (k === 'rest') return Object.assign(base, { kind: 'rest' });
      if (k === 'repeat') return Object.assign(base, { kind: 'repeat', focus: [] });
      if (k === 'final') return Object.assign(base, { kind: 'final', lessonId: 'final' });
      return Object.assign(base, { kind: 'lesson', lessonId: k });
    });
  }

  function freshState(start) {
    return { v: 1, startDate: start, plan: buildPlan(start), sessions: [], checks: {}, resets: {}, active: null, demo: false, coachLog: [] };
  }

  function demoState() {
    const t = today();
    const start = addDays(t, -7);
    const s = freshState(start);
    s.demo = true;
    const mk = (day, lessonId, dur, pr, ma, mis, conf, note, coach) => {
      const item = s.plan[day - 1];
      return { id: 'demo' + day, planId: item.id, date: item.date, durationMin: dur, practiced: pr, mastered: ma, mistakes: mis, mistakesText: '', confidence: conf, notes: note, title: lessonById(lessonId).title, createdAt: parse(item.date).getTime() + 36e5 * 6, coach: coach || null, demo: true };
    };
    s.sessions = [
      mk(1, 'l1', 28, ['mirrors', 'sizing'], ['mirrors'], ['ضبط المرايا بعد الانطلاق'], 3, 'أول حصة، أحسست بالفرق بعد ضبط الكرسي.'),
      mk(3, 'l2', 35, ['start_stop', 'mirrors', 'sizing'], ['start_stop', 'mirrors'], ['فرملة قوية ومتأخرة'], 3, 'الانطلاق صار أنعم.'),
      mk(4, 'l3', 35, ['steering', 'lane', 'start_stop', 'mirrors'], ['start_stop', 'steering', 'lane'], [], 4, 'ثبتت يدي أخيراً.'),
      mk(6, 'l4', 40, ['turns', 'steering', 'lane', 'start_stop', 'sizing'], ['turns', 'start_stop', 'steering', 'lane'], ['ترك الدركسون يرجع بسرعة'], 3, 'اللفة اليسرى أصعب من اليمنى.',
        { performance: 3, hardest: 'turns', tension: 1, repeat: 'none' })
    ];
    return s;
  }

  const isDone = (st, item) => st.sessions.some(x => x.planId === item.id);
  const itemLesson = item => item.kind === 'lesson' || item.kind === 'final' ? lessonById(item.lessonId) : null;
  const itemSkills = item => {
    if (item.kind === 'rest') return [];
    if (item.kind === 'repeat') return item.focus || [];
    return itemLesson(item).skills;
  };
  function itemView(item) {
    const c = item.custom || {};
    if (item.kind === 'rest') return { title: 'يوم راحة', goal: 'الراحة جزء من التعلم: يثبت دماغك ما تدربتِ عليه.', duration: 0, place: '', equipment: [], steps: ['اشربي ماء وارتاحي.', 'اقرئي أخطاء آخر حصة دون لوم.', 'تخيّلي الحصة القادمة وراجعي خطواتها بذهنك 5 دقائق.'], mistakes: [], mastery: [], tasks: [], skills: [], requires: {}, c };
    let base;
    if (item.kind === 'repeat') {
      const f = (item.focus || []).map(skillById).filter(Boolean);
      base = Object.assign({}, D.REPEAT, {
        title: f.length ? 'تكرار: ' + f.map(s => s.name).join(' + ') : 'حصة تكرار ومراجعة',
        goal: f.length ? 'تثبيت: ' + f.map(s => s.name).join('، ') + '.' : D.REPEAT.goal,
        steps: ['تسخين 5 دقائق: انطلاق وتوقف وسير مستقيم ببطء.'].concat(f.flatMap(s => s.drill.map(x => s.name + ': ' + x)), ['ختام: وقوف على P وفرامل اليد ثم تسجيل الحصة فوراً.']),
        mistakes: [...new Set(f.flatMap(s => s.mistakes))],
        mastery: [...new Set(f.flatMap(s => s.mastery))],
        skills: f.map(s => s.id), requires: {}
      });
    } else base = Object.assign({}, itemLesson(item));
    base.title = c.title || base.title;
    base.duration = c.duration || base.duration;
    base.place = c.place || base.place;
    base.note = c.note || '';
    return base;
  }

  function succ(st, id) {
    const r = st.resets[id] || 0;
    return st.sessions.filter(x => x.mastered.includes(id) && x.createdAt > r).length;
  }
  const practicedCount = (st, id) => st.sessions.filter(x => x.practiced.includes(id)).length;
  function skillStatus(st, id) {
    const n = succ(st, id);
    if (n >= MASTER_AT) return 'mastered';
    if (n > 0 || practicedCount(st, id) > 0) return 'practicing';
    return 'none';
  }
  const masteryPercent = st => Math.round(D.SKILLS.reduce((a, s) => a + Math.min(succ(st, s.id), MASTER_AT), 0) / (D.SKILLS.length * MASTER_AT) * 100);

  function missing(st, item) {
    if (item.kind !== 'lesson' && item.kind !== 'final') return [];
    const req = itemLesson(item).requires || {};
    return Object.keys(req).filter(k => succ(st, k) < req[k]).map(k => ({ skill: k, need: req[k], have: succ(st, k) }));
  }

  const trainedDays = st => new Set(st.sessions.map(x => x.date)).size;
  const lastSession = st => st.sessions.slice().sort((a, b) => b.createdAt - a.createdAt)[0] || null;
  const unfinished = st => st.plan.filter(i => i.kind !== 'rest' && !isDone(st, i));

  /* الحصة المستحقة: أول حصة غير منجزة تاريخها اليوم أو قبله */
  function dueItem(st, t) { return unfinished(st).find(i => i.date <= t) || null; }
  function nextItem(st) { return unfinished(st)[0] || null; }

  function nextSkill(st, t) {
    const item = dueItem(st, t) || nextItem(st);
    if (!item) return null;
    const m = missing(st, item);
    if (m.length) { const x = m[0]; return { skill: skillById(x.skill), reason: 'مطلوبة قبل «' + itemView(item).title + '»: ' + x.have + ' من ' + x.need + ' حصص ناجحة.' }; }
    const sk = itemSkills(item).slice().sort((a, b) => succ(st, a) - succ(st, b))[0];
    return sk ? { skill: skillById(sk), reason: 'محور حصة «' + itemView(item).title + '».' } : null;
  }

  /* تحريك العناصر من فهرس معين بمقدار أيام */
  function shiftFrom(st, idx, delta) { for (let i = idx; i < st.plan.length; i++) st.plan[i].date = addDays(st.plan[i].date, delta); }
  function normalize(st, from) {
    for (let i = Math.max(1, from); i < st.plan.length; i++) if (st.plan[i].date <= st.plan[i - 1].date) st.plan[i].date = addDays(st.plan[i - 1].date, 1);
  }
  function insertRepeat(st, focus, t) {
    const u = nextItem(st);
    const idx = u ? st.plan.indexOf(u) : st.plan.length;
    const prev = st.plan[idx - 1];
    let date = u ? (u.date > t ? u.date : t) : addDays(prev.date, 1);
    if (prev && date <= prev.date) date = addDays(prev.date, 1);
    const item = { id: 'r' + uid(), kind: 'repeat', date, week: (prev || u || { week: 1 }).week, focus: focus.slice(0, 3), custom: {} };
    st.plan.splice(idx, 0, item);
    normalize(st, idx + 1);
    return item;
  }

  /* نقل عنصر لتاريخ جديد. يعيد {ok, msg} */
  function moveItem(st, id, date, shiftRest) {
    const i = st.plan.findIndex(x => x.id === id), it = st.plan[i];
    if (date === it.date) return { ok: true };
    const prev = st.plan[i - 1], next = st.plan[i + 1];
    if (shiftRest) {
      const delta = diffDays(date, it.date);
      if (prev && date <= prev.date) return { ok: false, msg: 'التاريخ يتداخل مع الحصة السابقة.' };
      shiftFrom(st, i, delta);
      return { ok: true };
    }
    const other = st.plan.find(x => x.date === date);
    if (other) {
      if (other.kind !== 'rest' && it.kind !== 'rest') return { ok: false, msg: 'لا يمكن تبديل حصتين، فالخطة متدرجة. اختاري يوم راحة أو تاريخاً فارغاً.' };
      const j = st.plan.indexOf(other);
      const d = it.date; it.date = other.date; other.date = d;
      st.plan[i] = other; st.plan[j] = it;
      return { ok: true };
    }
    if ((prev && date <= prev.date) || (next && date >= next.date)) return { ok: false, msg: 'اختاري تاريخاً بين الحصة السابقة والتالية، أو فعّلي تحريك بقية الخطة.' };
    it.date = date; return { ok: true };
  }

  function setStart(st, start) {
    const d = diffDays(start, st.startDate);
    st.startDate = start; shiftFrom(st, 0, d);
  }

  function recommend(st, session, ans, t) {
    const calm = ans.tension === 2 || session.confidence <= 2 || ans.performance <= 1;
    const nxt = nextItem(st);
    const miss = nxt ? missing(st, nxt) : [];
    const focus = [];
    const push = x => { if (x && x !== 'none' && skillById(x) && !focus.includes(x)) focus.push(x); };
    push(ans.repeat);
    if (calm) push(ans.hardest);
    miss.forEach(m => push(m.skill));
    if (calm && !focus.length) session.practiced.filter(x => !session.mastered.includes(x)).forEach(push);
    if (calm && !focus.length) session.practiced.slice(0, 2).forEach(push);
    const why = [], tips = [];
    if (ans.repeat && ans.repeat !== 'none') why.push('طلبتِ تكرار «' + skillById(ans.repeat).name + '».');
    if (calm) why.push('حصة اليوم كانت مرهقة نفسياً، والأفضل تثبيتها قبل الانتقال.');
    if (miss.length) why.push('ما زال ينقصك نجاح في: ' + miss.map(m => skillById(m.skill).name + ' (' + m.have + '/' + m.need + ')').join('، ') + '.');
    if (ans.tension >= 1) tips.push('خذي نفساً عميقاً قبل كل انطلاقة، وابقي بسرعة أقل مما تظنين أنك تقدرين.');
    if (ans.tension === 2) tips.push('ابدئي الحصة القادمة بخمس دقائق من القيادة السهلة التي أتقنتها، ثم انتقلي للتمرين الصعب.');
    if (ans.hardest && ans.hardest !== 'none') tips.push('أصعب شيء كان «' + skillById(ans.hardest).name + '»، فاجعليه أول تمرين بعد التسخين.');
    tips.push('أوقفي السيارة فوراً وأخبري المرافقة إن شعرتِ بفقدان التحكم.');
    if (focus.length && (calm || miss.length || (ans.repeat && ans.repeat !== 'none')))
      return { kind: 'repeat', title: 'أنصحك بحصة تكرار', focus: focus.slice(0, 3), why, tips };
    return { kind: 'continue', title: nxt ? 'جاهزة للانتقال للحصة التالية' : 'أنهيتِ كل الحصص', itemId: nxt && nxt.id, why: ['أداؤك ومستوى ثقتك يسمحان بالانتقال.'], tips };
  }

  root.CoachLogic = { MASTER_AT, iso, parse, addDays, diffDays, today, fmt, uid, lessonById, skillById, buildPlan, freshState, demoState, isDone, itemLesson, itemSkills, itemView, succ, practicedCount, skillStatus, masteryPercent, missing, trainedDays, lastSession, unfinished, dueItem, nextItem, nextSkill, shiftFrom, normalize, insertRepeat, moveItem, setStart, recommend, MONTHS, DAYS };
  if (typeof module !== 'undefined') module.exports = root.CoachLogic;
})(typeof window !== 'undefined' ? window : globalThis);
