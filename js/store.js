/*
 * store.js — حفظ البيانات في localStorage مع نسخ احتياطي واستيراد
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

  function save(state) {
    var txt = JSON.stringify(state);
    var prev = safeGet(KEY);
    if (prev) safeSet(BACKUP_KEY, prev);
    return safeSet(KEY, txt);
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

  root.Store = { KEY: KEY, uid: uid, load: load, save: save, normalize: normalize, exportJSON: exportJSON, importJSON: importJSON };
})(window);
