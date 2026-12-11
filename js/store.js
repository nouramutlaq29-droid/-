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
    return s;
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

  /*
   * يتصل بالقاعدة السحابية إن توفرت. onRemote(state) يُستدعى عندما تصل بيانات محفوظة سحابيًا.
   * getLocal() يعيد الحالة الحالية في الصفحة لرفعها إن كانت السحابة فارغة.
   */
  function connect(getLocal, onRemote, onStatus) {
    cloud.onStatus = onStatus;
    if (!root.claude || typeof root.claude.use !== 'function') return;
    root.claude.use('db').then(function (db) {
      if (!db) return;
      cloud.db = db;
      setStatus('loading');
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
            cloud.ready = true;
            safeSet(KEY, JSON.stringify(remote));
            onRemote(remote);
            setStatus('synced');
          } else if (!cfg.metadata.fromCache) {
            // السحابة فارغة: تُرفع بيانات الجهاز إن وُجدت أو عُدّلت
            cloud.ready = true;
            var local = getLocal();
            if (cloud.pending || hasData(local)) syncCloud(local);
            setStatus('synced');
          } else {
            setStatus('slow');
          }
        }, function () { clearTimeout(timer); setStatus('error'); });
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
    connect: connect, toDocs: toDocs, fromDocs: fromDocs,
    cloudStatus: function () { return cloud.status; }
  };
})(window);
