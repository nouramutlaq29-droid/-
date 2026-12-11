/*
 * chart.js — رسوم SVG خفيفة بدون مكتبات (تعمل دون إنترنت)
 */
(function (root) {
  'use strict';
  var WC = root.WC;
  var NS = 'http://www.w3.org/2000/svg';
  var C = {
    ink: '#141414', points: '#8C8476', plan: '#B07D00', yellow: '#F5C518',
    grid: 'rgba(20,20,20,0.08)', axis: '#6B6458', surface: '#FFFDF7'
  };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function fmtDate(s) { var p = s.split('-'); return +p[2] + '/' + +p[1]; }
  function hijri(s) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' })
        .format(new Date(WC.parseISO(s)));
    } catch (e) { return ''; }
  }

  function setupTooltip(container) {
    var tip = container.querySelector('.chart-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true; container.appendChild(tip); }
    return tip;
  }
  function placeTip(container, tip, x, y) {
    tip.hidden = false;
    var cw = container.clientWidth, tw = tip.offsetWidth;
    var left = x + 14; if (left + tw > cw - 4) left = x - tw - 14; if (left < 4) left = 4;
    tip.style.left = left + 'px'; tip.style.top = Math.max(4, y - 10) + 'px';
  }

  /* ---------------- رسم الوزن ---------------- */
  function weightChart(container, state, opts) {
    opts = opts || {};
    container.querySelectorAll('svg').forEach(function (s) { s.remove(); });
    var W = Math.max(280, container.clientWidth), H = opts.height || (W < 500 ? 240 : 300);
    var m = { t: 18, r: 16, b: 30, l: 40 };
    var p = state.profile;
    var weights = WC.sortedWeights(state);
    var trend = WC.movingAverage(weights, 7);
    var ms = WC.sortedMilestones(state);
    var today = WC.todayISO();

    var x0 = p.startDate, x1 = p.endDate;
    if (ms.length && ms[ms.length - 1].date > x1) x1 = ms[ms.length - 1].date;
    if (weights.length) { if (weights[0].date < x0) x0 = weights[0].date; if (weights[weights.length - 1].date > x1) x1 = weights[weights.length - 1].date; }
    if (opts.compact && weights.length) { // اللوحة: من البداية حتى اليوم + أسبوعين
      var end = WC.addDays(today > weights[weights.length - 1].date ? today : weights[weights.length - 1].date, 14);
      if (end < x1) x1 = end;
    }
    var span = Math.max(1, WC.diffDays(x0, x1));

    var vals = [Number(p.startWeight), Number(p.targetWeight)].concat(weights.map(function (w) { return Number(w.weight); }), ms.map(function (x) { return Number(x.weight); }));
    var yMin = Math.floor(Math.min.apply(null, vals) - 0.5), yMax = Math.ceil(Math.max.apply(null, vals) + 0.5);

    var X = function (d) { return m.l + (WC.diffDays(x0, d) / span) * (W - m.l - m.r); };
    var Y = function (v) { return m.t + (1 - (v - yMin) / (yMax - yMin)) * (H - m.t - m.b); };

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': 'رسم بياني لتغير الوزن', direction: 'ltr' });
    container.insertBefore(svg, container.firstChild);

    // الشبكة والمحور الرأسي
    var step = (yMax - yMin) > 8 ? 2 : 1;
    for (var v = yMin; v <= yMax; v += step) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: C.grid }, svg);
      var t = el('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.axis }, svg); t.textContent = v;
    }
    // المحور الأفقي
    var ticks = W < 500 ? 4 : 6;
    for (var i = 0; i <= ticks; i++) {
      var d = WC.addDays(x0, Math.round(span * i / ticks));
      var tx = el('text', { x: X(d), y: H - 10, 'text-anchor': i === 0 ? 'start' : i === ticks ? 'end' : 'middle', 'font-size': 11, fill: C.axis }, svg);
      tx.textContent = fmtDate(d);
    }
    // خط اليوم
    if (today >= x0 && today <= x1) {
      el('line', { x1: X(today), x2: X(today), y1: m.t, y2: H - m.b, stroke: C.ink, 'stroke-opacity': 0.25, 'stroke-dasharray': '2 3' }, svg);
      var tt = el('text', { x: X(today), y: m.t - 5, 'text-anchor': 'middle', 'font-size': 10, fill: C.axis }, svg); tt.textContent = 'اليوم';
    }
    // خط الخطة (متقطع)
    var planPts = [{ date: p.startDate, weight: Number(p.startWeight) }].concat(ms.map(function (x) { return { date: x.date, weight: Number(x.weight) }; }));
    el('polyline', { points: planPts.map(function (q) { return X(q.date) + ',' + Y(q.weight); }).join(' '), fill: 'none', stroke: C.plan, 'stroke-width': 2, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round' }, svg);
    // الأهداف المرحلية (معيّنات)
    ms.forEach(function (x) {
      var cx = X(x.date), cy = Y(Number(x.weight)), s = 6;
      el('path', { d: 'M' + cx + ' ' + (cy - s) + 'L' + (cx + s) + ' ' + cy + 'L' + cx + ' ' + (cy + s) + 'L' + (cx - s) + ' ' + cy + 'Z', fill: C.yellow, stroke: C.ink, 'stroke-width': 1.5 }, svg);
      var lab = el('text', { x: cx, y: cy - 10, 'text-anchor': cx > W - 40 ? 'end' : 'middle', 'font-size': 11, 'font-weight': 700, fill: C.ink }, svg);
      lab.textContent = Number(x.weight).toFixed(2);
    });
    // القراءات الفعلية (دوائر مفرغة)
    weights.forEach(function (w) {
      el('circle', { cx: X(w.date), cy: Y(Number(w.weight)), r: 4, fill: C.surface, stroke: C.points, 'stroke-width': 2 }, svg);
    });
    // خط الاتجاه (متوسط 7 أيام)
    if (trend.length >= 2) {
      el('polyline', { points: trend.map(function (q) { return X(q.date) + ',' + Y(q.weight); }).join(' '), fill: 'none', stroke: C.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    }
    if (weights.length) {
      var lw = weights[weights.length - 1];
      el('circle', { cx: X(lw.date), cy: Y(Number(lw.weight)), r: 6, fill: C.yellow, stroke: C.ink, 'stroke-width': 2 }, svg);
    }

    // طبقة التفاعل
    var cross = el('line', { y1: m.t, y2: H - m.b, stroke: C.ink, 'stroke-opacity': 0.4, visibility: 'hidden' }, svg);
    var overlay = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' }, svg);
    var tip = setupTooltip(container);
    function move(ev) {
      var r = svg.getBoundingClientRect();
      var px = (ev.clientX - r.left) * (W / r.width);
      var dayN = Math.round(((px - m.l) / (W - m.l - m.r)) * span);
      dayN = Math.max(0, Math.min(span, dayN));
      var d = WC.addDays(x0, dayN);
      // التقاط أقرب قراءة فعلية إن كانت قريبة
      var near = null, best = 1e9;
      weights.forEach(function (w) { var dd = Math.abs(WC.diffDays(w.date, d)); if (dd < best) { best = dd; near = w; } });
      if (near && best <= Math.max(1, span / 40)) d = near.date;
      var entry = weights.filter(function (w) { return w.date === d; }).pop();
      var tr = trend.filter(function (q) { return q.date === d; }).pop();
      cross.setAttribute('x1', X(d)); cross.setAttribute('x2', X(d)); cross.setAttribute('visibility', 'visible');
      tip.innerHTML = '<b>' + fmtDate(d) + ' · ' + hijri(d) + '</b>' +
        (entry ? '<div><i class="k k-pt"></i>الوزن: <b>' + Number(entry.weight).toFixed(2) + '</b> كجم</div>' : '<div class="muted">لا توجد قراءة</div>') +
        (tr ? '<div><i class="k k-tr"></i>الاتجاه: ' + tr.weight.toFixed(2) + '</div>' : '') +
        '<div><i class="k k-pl"></i>الخطة: ' + WC.plannedWeightAt(state, d).toFixed(2) + '</div>';
      placeTip(container, tip, X(d) * (r.width / W), 20);
    }
    function leave() { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; }
    overlay.addEventListener('pointermove', move);
    overlay.addEventListener('pointerdown', move);
    overlay.addEventListener('pointerleave', leave);
  }

  /* ---------------- رسم السعرات (آخر 14 يومًا) ---------------- */
  function caloriesChart(container, state, endDate, days) {
    days = days || 14;
    container.querySelectorAll('svg').forEach(function (s) { s.remove(); });
    var W = Math.max(280, container.clientWidth), H = W < 500 ? 200 : 240;
    var m = { t: 16, r: 10, b: 28, l: 42 };
    var list = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = WC.addDays(endDate, -i), cs = WC.calorieSummary(state, d);
      list.push({ date: d, eaten: cs.eaten, budget: cs.budget, count: cs.count });
    }
    var maxV = Math.max.apply(null, list.map(function (x) { return Math.max(x.eaten, x.budget); }));
    maxV = Math.ceil((maxV * 1.1) / 200) * 200;
    var bw = (W - m.l - m.r) / days;
    var Y = function (v) { return m.t + (1 - v / maxV) * (H - m.t - m.b); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': 'السعرات اليومية مقابل الميزانية', direction: 'ltr' });
    container.insertBefore(svg, container.firstChild);
    for (var v = 0; v <= maxV; v += maxV > 2000 ? 500 : 400) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: C.grid }, svg);
      var t = el('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.axis }, svg); t.textContent = v;
    }
    list.forEach(function (x, i) {
      var bx = m.l + i * bw + 2, w = Math.max(4, bw - 4);
      if (x.eaten > 0) {
        var y = Y(x.eaten), h = Y(0) - y, r = Math.min(4, w / 2, h);
        el('path', { d: 'M' + bx + ' ' + Y(0) + 'V' + (y + r) + 'Q' + bx + ' ' + y + ' ' + (bx + r) + ' ' + y + 'H' + (bx + w - r) + 'Q' + (bx + w) + ' ' + y + ' ' + (bx + w) + ' ' + (y + r) + 'V' + Y(0) + 'Z',
          fill: x.eaten > x.budget ? C.plan : C.ink }, svg);
      }
      // علامة الميزانية لكل يوم
      el('line', { x1: bx - 1, x2: bx + w + 1, y1: Y(x.budget), y2: Y(x.budget), stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      if ((days - 1 - i) % (days > 10 && W < 500 ? 3 : 2) === 0) {
        var tx = el('text', { x: bx + w / 2, y: H - 9, 'text-anchor': 'middle', 'font-size': 10, fill: C.axis }, svg); tx.textContent = fmtDate(x.date);
      }
    });
    el('line', { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), stroke: C.axis, 'stroke-opacity': 0.5 }, svg);
    var tip = setupTooltip(container);
    var overlay = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' }, svg);
    function move(ev) {
      var r = svg.getBoundingClientRect();
      var px = (ev.clientX - r.left) * (W / r.width);
      var i = Math.max(0, Math.min(days - 1, Math.floor((px - m.l) / bw)));
      var x = list[i];
      tip.innerHTML = '<b>' + fmtDate(x.date) + ' · ' + hijri(x.date) + '</b>' +
        '<div>المأكول: <b>' + x.eaten + '</b> سعرة</div><div>الميزانية: ' + x.budget + '</div>' +
        (x.count ? '<div>' + (x.eaten <= x.budget ? 'المتبقي: ' + (x.budget - x.eaten) : 'فوق الميزانية بـ ' + (x.eaten - x.budget)) + '</div>' : '<div class="muted">لا توجد وجبات مسجلة</div>');
      placeTip(container, tip, (m.l + i * bw + bw / 2) * (r.width / W), 10);
    }
    overlay.addEventListener('pointermove', move);
    overlay.addEventListener('pointerdown', move);
    overlay.addEventListener('pointerleave', function () { tip.hidden = true; });
  }

  root.Charts = { weightChart: weightChart, caloriesChart: caloriesChart, hijri: hijri };
})(window);
