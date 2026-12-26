const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + process.cwd() + '/index.html');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const fa = document.getElementById('fa');
    gsap.set('#fa', { clearProps: 'all' });
    const t0 = fa.getBoundingClientRect().top; const o = {};
    fa.querySelectorAll('[data-anchor]').forEach(e => { o[e.dataset.anchor] = Math.round(e.getBoundingClientRect().top - t0); });
    o.feedH = Math.round(fa.getBoundingClientRect().height);
    return o;
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
