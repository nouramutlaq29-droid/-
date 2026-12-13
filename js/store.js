/*
 * store.js — حفظ البيانات
 * 1) localStorage على الجهاز (فوري، ويعمل دون إنترنت)
 * 2) قاعدة بيانات Claude السحابية عند فتح التطبيق كرابط Claude (تبقى البيانات وتنتقل بين الأجهزة)
 */
(function (root) {
  'use strict';
  var WC = root.WC;
  var KEY = 'challenge55.v1';
  var BACKUP_KEY = 'challenge55.v1.backup';

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // يدمج البيانات المحفوظة مع الافتراضية حتى لا تنكسر عند إضافة حقول جديدة
  function normalize(raw) {
    var d = WC.defaultState();
    if (!raw || typeof raw !== 'object') return d;
    var s = {
      version: 1,
      profile: Object.assign({}, d.profile, raw.profile || {}),
      budgets: Array.isArray(raw.budgets) && raw.budgets.length ? raw.budgets : d.budgets,
      milestones: Array.isArray(raw.milestones) ? raw.milestones : d.milestones,
      meals: Array.isArray(raw.meals) ? raw.meals : [],
      weights: Array.isArray(raw.weights) ? raw.weights : [],
      days: raw.days && typeof raw.days === 'object' ? raw.days : {}
    };
    if (!Array.isArray(s.profile.weighDays)) s.profile.weighDays = d.profile.weighDays;
    s.weights = dedupeWeights(s.weights);
    return s;
  }

  // قراءة واحدة لكل تاريخ (الأحدث تعديلًا)، ووزن رقمي وتاريخ صحيح
  function dedupeWeights(list) {
    var byDate = {};
    list.forEach(function (w) {
      if (!w || !WC.isValidISO(w.date)) return;
      var v = Number(w.weight);
      if (!(v >= 30 && v <= 250)) return;
      var x = Object.assign({}, w, { weight: v });
      if (!x.id) x.id = uid();
      var cur = byDate[x.date];
      var t = function (y) { return Number(y.updatedAt || y.createdAt) || 0; };
      if (!cur || t(x) >= t(cur)) byDate[x.date] = x;
    });
    return Object.keys(byDate).sort().map(function (k) { return byDate[k]; });
  }

  function hasData(s) { return s.meals.length > 0 || s.weights.length > 0 || Object.keys(s.days).length > 0; }

  function safeGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function load() {
    var txt = safeGet(KEY);
    if (txt) {
      try { return normalize(JSON.parse(txt)); } catch (e) { /* تالف: جرّب النسخة الاحتياطية */ }
      var bak = safeGet(BACKUP_KEY);
      if (bak) { try { return normalize(JSON.parse(bak)); } catch (e2) { } }
    }
    return WC.defaultState();
  }

  /* ---------------- المزامنة السحابية ----------------
   * المستندات: app/config (البيانات والأهداف والميزانية)، app/weights (قراءات الوزن)،
   * months/<YYYY-MM> (وجبات وبيانات أيام ذلك الشهر) — حتى يبقى كل مستند صغيرًا.
   */
  var cloud = { db: null, ready: false, pending: false, saved: {}, chains: {}, status: 'local', onStatus: null };

  function toDocs(s) {
    var docs = {
      'app/config': { profile: s.profile, budgets: s.budgets, milestones: s.milestones, version: 1 },
      'app/weights': { list: s.weights }
    };
    function month(d) { var k = 'months/' + d.slice(0, 7); if (!docs[k]) docs[k] = { meals: [], days: {} }; return docs[k]; }
    s.meals.forEach(function (m) { month(m.date).meals.push(m); });
    Object.keys(s.days).forEach(function (d) { month(d).days[d] = s.days[d]; });
    // الشهور التي أصبحت فارغة تُكتب فارغة حتى يُحذف محتواها
    Object.keys(cloud.saved).forEach(function (k) { if (k.indexOf('months/') === 0 && !docs[k]) docs[k] = { meals: [], days: {} }; });
    return docs;
  }

  function fromDocs(config, weights, months) {
    var raw = { profile: config.profile, budgets: config.budgets, milestones: config.milestones, weights: (weights && weights.list) || [], meals: [], days: {} };
    months.forEach(function (m) {
      (m.meals || []).forEach(function (x) { raw.meals.push(x); });
      Object.keys(m.days || {}).forEach(function (d) { raw.days[d] = m.days[d]; });
    });
    return normalize(raw);
  }

  function setStatus(st) { cloud.status = st; if (cloud.onStatus) cloud.onStatus(st); }

  // كتابة واحدة في كل مرة لكل مستند، وفقط عند تغيّر المحتوى
  function writeDoc(path, body) {
    var json = JSON.stringify(body);
    if (cloud.saved[path] === json) return;
    cloud.saved[path] = json;
    var prev = cloud.chains[path] || Promise.resolve();
    cloud.chains[path] = prev.then(function () {
      setStatus('saving');
      return cloud.db.doc(path).set(JSON.parse(json)).catch(function (e) {
        if (e && e.code === 'unavailable') {
          return new Promise(function (r) { setTimeout(r, 800 + Math.random() * 800); })
            .then(function () { return cloud.db.doc(path).set(JSON.parse(json)); });
        }
        throw e;
      });
    }).then(function () { setStatus('synced'); }, function (e) {
      delete cloud.saved[path];
      setStatus(e && e.code === 'quota_exceeded' ? 'full' : 'error');
    });
  }

  function syncCloud(s) {
    if (!cloud.db) return;
    if (!cloud.ready) { cloud.pending = true; return; }
    var docs = toDocs(s);
    Object.keys(docs).forEach(function (p) { writeDoc(p, docs[p]); });
  }

  function save(state) {
    var txt = JSON.stringify(state);
    var prev = safeGet(KEY);
    if (prev) safeSet(BACKUP_KEY, prev);
    var ok = safeSet(KEY, txt);
    syncCloud(state);
    return ok || cloud.ready;
  }

  /* ---------------- دمج بيانات الجهاز مع السحابة ----------------
   * السبب الجذري لاختفاء الوزن سابقًا: إذا سُجّل وزن قبل وصول بيانات السحابة، كانت
   * بيانات السحابة تستبدل الحالة كاملة فيضيع الإدخال ولا يُرفع. الآن تُدمج التغييرات.
   * base = حالة الجهاز لحظة فتح التطبيق، local = الحالة الحالية، remote = السحابة.
   */
  function stamp(x) { return Number(x && (x.updatedAt || x.createdAt)) || 0; }
  function byId(list) { var o = {}; (list || []).forEach(function (x) { if (x && x.id) o[x.id] = x; }); return o; }

  function mergeLists(base, local, remote) {
    var b = byId(base), l = byId(local), r = byId(remote), out = {};
    Object.keys(r).forEach(function (id) {
      if (b[id] && !l[id]) return;                 // حُذف على الجهاز قبل اكتمال التحميل
      out[id] = r[id];
    });
    Object.keys(l).forEach(function (id) {
      var changedLocally = !b[id] || JSON.stringify(b[id]) !== JSON.stringify(l[id]);
      if (!out[id] || (changedLocally && stamp(l[id]) >= stamp(out[id]))) out[id] = l[id];
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }

  function mergeStates(base, local, remote) {
    var m = normalize(remote);
    var cfgOf = function (x) { return JSON.stringify([x.profile, x.budgets, x.milestones]); };
    if (cfgOf(local) !== cfgOf(base)) { m.profile = local.profile; m.budgets = local.budgets; m.milestones = local.milestones; }
    m.meals = mergeLists(base.meals, local.meals, remote.meals);
    m.weights = mergeLists(base.weights, local.weights, remote.weights);
    m.days = Object.assign({}, remote.days);
    Object.keys(local.days).forEach(function (d) {
      if (JSON.stringify(local.days[d]) !== JSON.stringify(base.days[d])) m.days[d] = local.days[d];
    });
    return normalize(m); // يزيل أي تكرار للوزن في نفس اليوم
  }

  /*
   * يتصل بالقاعدة السحابية إن توفرت. onRemote(state) يُستدعى عندما تصل بيانات محفوظة سحابيًا.
   * getLocal() يعيد الحالة الحالية في الصفحة.
   */
  function connect(getLocal, onRemote, onStatus) {
    cloud.onStatus = onStatus;
    if (!root.claude || typeof root.claude.use !== 'function') return;
    var base = JSON.parse(JSON.stringify(getLocal()));
    root.claude.use('db').then(function (db) {
      if (!db) return;
      cloud.db = db;
      setStatus('loading');
      var attempt = 0;
      function tryLoad() {
        attempt++;
        var timer = setTimeout(function () { if (!cloud.ready) setStatus('slow'); }, 10000);
        Promise.all([db.doc('app/config').get(), db.doc('app/weights').get(), db.collection('months').get()])
          .then(function (r) {
            clearTimeout(timer);
            var cfg = r[0], wts = r[1], months = r[2];
            if (cfg.exists) {
              cloud.saved['app/config'] = JSON.stringify(cfg.data());
              if (wts.exists) cloud.saved['app/weights'] = JSON.stringify(wts.data());
              months.docs.forEach(function (d) { cloud.saved['months/' + d.id] = JSON.stringify(d.data()); });
              var remote = fromDocs(cfg.data(), wts.exists ? wts.data() : null, months.docs.map(function (d) { return d.data(); }));
              var merged = mergeStates(base, normalize(getLocal()), remote);
              cloud.ready = true;
              safeSet(KEY, JSON.stringify(merged));
              onRemote(merged);
              syncCloud(merged);               // يرفع ما سُجّل قبل اكتمال التحميل
              if (cloud.status === 'loading' || cloud.status === 'slow') setStatus('synced');
            } else if (!cfg.metadata.fromCache) {
              // السحابة فارغة: تُرفع بيانات الجهاز إن وُجدت أو عُدّلت
              cloud.ready = true;
              var local = getLocal();
              if (cloud.pending || hasData(local)) syncCloud(local);
              if (cloud.status === 'loading' || cloud.status === 'slow') setStatus('synced');
            } else retry();
          }, function () { clearTimeout(timer); retry(); });
      }
      function retry() {
        if (attempt >= 6) { setStatus('error'); return; }
        setStatus('slow');
        setTimeout(tryLoad, Math.min(30000, 2000 * attempt));
      }
      tryLoad();
    });
  }

  function exportJSON(state) {
    return JSON.stringify({ app: 'challenge55', exportedAt: new Date().toISOString(), data: state }, null, 2);
  }

  function importJSON(text) {
    var obj = JSON.parse(text);
    var data = obj && obj.data ? obj.data : obj;
    if (!data || !data.profile) throw new Error('الملف لا يحتوي بيانات التحدي');
    return normalize(data);
  }

  root.Store = {
    KEY: KEY, uid: uid, load: load, save: save, normalize: normalize, exportJSON: exportJSON, importJSON: importJSON,
    connect: connect, toDocs: toDocs, fromDocs: fromDocs, mergeStates: mergeStates,
    cloudStatus: function () { return cloud.status; }
  };
})(window);
