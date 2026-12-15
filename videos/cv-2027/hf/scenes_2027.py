# -*- coding: utf-8 -*-
# Scenes for the "2027" ad. Loaded after scenes_cv.py (laptop, cvdoc, brand helpers live there).

def photo(sid, src, z0=1.18, z1=1.0, x0=-30, x1=30, a=0, b=4, dim=.55):
    """Ken-Burns photo plate with a dark cinematic grade and a gold light leak"""
    X(f'tl.fromTo("#{sid}-ph",{{scale:{z0},x:{x0}}},{{scale:{z1},x:{x1},duration:{b - a + .4:.2f},ease:"sine.inOut",immediateRender:false}},{a:.3f});')
    X(f'tl.set("#{sid}-ph",{{scale:{z0},x:{x0}}},0);')
    X(f'tl.fromTo("#{sid}-lk",{{x:-700,opacity:0}},{{x:900,opacity:.9,duration:{b - a:.2f},ease:"power1.inOut",immediateRender:false}},{a:.3f});')
    return (f'<div class="plate"><img id="{sid}-ph" src="{src}" alt=""/><div class="grade" style="--dim:{dim}"></div>'
            f'<div class="leak" id="{sid}-lk"></div></div>')

def k_year(sid, a, b, p, W, dark):
    """office photo + a desk calendar flipping 2026 → 2027"""
    out = photo(sid, p.get('img', ''), a=a, b=b) if p.get('img') else ''
    whip(f'#{sid}-cal', a + .2, 120)
    tf = W(p.get('at', 1))
    X(f'tl.to("#{sid}-d6",{{rotationX:-90,duration:.2,ease:"power2.in"}},{tf:.3f});')
    X(f'tl.set("#{sid}-d7",{{rotationX:90}},0);')
    X(f'tl.to("#{sid}-d7",{{rotationX:0,duration:.32,ease:"back.out(2)"}},{tf + .2:.3f});')
    X(f'tl.to("#{sid}-m1",{{y:-40,opacity:0,duration:.2}},{tf:.3f});')
    X(f'tl.fromTo("#{sid}-m2",{{y:40,opacity:0}},{{y:0,opacity:1,duration:.3,immediateRender:false}},{tf + .2:.3f});')
    X(f'tl.set("#{sid}-m2",{{opacity:0}},0);')
    X(f'tl.fromTo("#{sid}-gl",{{opacity:0,scale:.6}},{{opacity:1,scale:1.15,duration:.5,ease:"power2.out",immediateRender:false}},{tf + .2:.3f});')
    X(f'tl.set("#{sid}-gl",{{opacity:0}},0);')
    X(f'tl.fromTo("#{sid}-cal",{{rotationY:-14,rotationX:8}},{{rotationY:8,rotationX:2,duration:{b - a:.2f},ease:"sine.inOut",immediateRender:false}},{a:.3f});')
    S(tf, 'paper.wav', -14); S(tf + .3, 'ding.wav', -16)
    return f'''<div class="stg">{out}
<div class="calw"><div class="calglow" id="{sid}-gl"></div><div class="cal" id="{sid}-cal"><div class="rings"><i></i><i></i></div>
<div class="mon"><span id="{sid}-m1">DEC</span><span id="{sid}-m2">JAN</span></div>
<div class="yr ltr">202<span class="dg"><b id="{sid}-d6">6</b><b id="{sid}-d7">7</b></span></div></div></div></div>'''

def k_jobs(sid, a, b, p, W, dark):
    """job-seeker photo; job listing cards scroll up a glass panel, cursor taps «قدّم الآن»"""
    out = photo(sid, p.get('img', ''), z0=1.1, z1=1.22, x0=20, x1=-20, a=a, b=b, dim=.5) if p.get('img') else ''
    jobs = p.get('items', [])
    cards = ''.join(f'<div class="job" id="{sid}-j{i}"><div><b>{E(t)}</b><small>{E(c)}</small></div><u>جديد</u></div>' for i, (t, c) in enumerate(jobs))
    whip(f'#{sid}-pn', a + .2, 140)
    for i in range(len(jobs)):
        inn(f'#{sid}-j{i}', a + .45 + i * .14, .35, 'opacity:0,x:-60,filter:"blur(8px)"', 'opacity:1,x:0,filter:"blur(0px)"', 'power3.out')
        S(a + .45 + i * .14, 'place.wav', -26)
    X(f'tl.to("#{sid}-ls",{{y:-150,duration:{b - a - 1.0:.2f},ease:"power1.inOut"}},{a + 1.0:.3f});')
    return f'''<div class="stg">{out}<div class="jpanel" id="{sid}-pn"><div class="jh"><i></i>وظائف <b class="ltr">2027</b></div>
<div class="jl"><div id="{sid}-ls">{cards}</div></div></div></div>'''

def k_features(sid, a, b, p, W, dark):
    """zoom-out reveal of a laptop (screen first), the CV builds, four service chips land one by one"""
    X(f'tl.set("#{sid}-lw",{{scale:2.6,y:-160,filter:"blur(14px)",opacity:0}},0);')
    X(f'tl.to("#{sid}-lw",{{scale:1,y:0,filter:"blur(0px)",opacity:1,duration:.8,ease:"expo.out"}},{a + .05:.3f});')
    t = a + .4
    inn(f'#{sid}-dh', t, .35, 'opacity:0,x:40,filter:"blur(8px)"', 'opacity:1,x:0,filter:"blur(0px)"')
    for i in range(4):
        X(f'tl.set("#{sid}-ln{i}",{{scaleX:0,transformOrigin:"100% 50%"}},0);')
        X(f'tl.to("#{sid}-ln{i}",{{scaleX:1,duration:.3,ease:"power2.out"}},{t + .3 + i * .08:.3f});')
    for i in range(3): pop(f'#{sid}-sk{i}', t + .7 + i * .07, .28)
    S(a + .1, 'light.wav', -20)
    chips = ''
    for i, (tx, at) in enumerate(zip(p['items'], p['at'])):
        chips += f'<div class="fch" id="{sid}-f{i}"><i>{CHECK}</i><span>{tx}</span></div>'
        tc = W(at) - .05
        inn(f'#{sid}-f{i}', tc, .38, 'opacity:0,y:40,scale:.9,filter:"blur(10px)"', 'opacity:1,y:0,scale:1,filter:"blur(0px)"', 'back.out(1.6)')
        S(tc, 'tick.wav', -18)
    return f'''<div class="stg"><div class="lapw" id="{sid}-lw">{laptop(sid, cvdoc(sid))}</div><div class="fgrid">{chips}</div></div>'''

def k_shine(sid, a, b, p, W, dark):
    """a large CV page tilting in 3D, a gold sheen sweeps it, two gold words pin to its sides"""
    whip(f'#{sid}-pg', a + .15, 120)
    X(f'tl.fromTo("#{sid}-pg",{{rotationY:-18,rotationX:6,transformPerspective:1800}},{{rotationY:14,rotationX:2,duration:{b - a:.2f},ease:"sine.inOut",immediateRender:false}},{a:.3f});')
    X(f'tl.fromTo("#{sid}-sh",{{x:-700}},{{x:900,duration:.9,ease:"power2.inOut",immediateRender:false}},{W(p.get("sweep", 2)):.3f});')
    for i, (tx, at) in enumerate(zip(p['pins'], p['at'])):
        inn(f'#{sid}-p{i}', W(at) - .05, .35, 'opacity:0,scale:.6,filter:"blur(8px)"', 'opacity:1,scale:1,filter:"blur(0px)"', 'back.out(2)')
        S(W(at), 'light.wav', -20)
    pins = ''.join(f'<div class="pin pin{i}" id="{sid}-p{i}">{E(t)}</div>' for i, t in enumerate(p['pins']))
    return f'''<div class="stg"><div class="bigpg" id="{sid}-pg">{cvdoc(sid)}<div class="sheen" id="{sid}-sh"></div></div>{pins}</div>'''

def k_reviews(sid, a, b, p, W, dark):
    """laptop opens an inbox; each real review screenshot rises out of the screen as a card; earlier ones step back"""
    imgs = p.get('imgs', [])
    n = max(len(imgs), int(p.get('slots', 1)), 1)
    whip(f'#{sid}-lw', a + .1, 120)
    X(f'tl.to("#{sid}-lw",{{y:520,scale:.7,opacity:.35,filter:"blur(4px)",duration:.6,ease:"power3.inOut"}},{a + 1.0:.3f});')
    pill = f'<div class="rvp" id="{sid}-hd"><i></i>آراء عملائنا</div>'
    whip(f'#{sid}-hd', a + .3, -40)
    t0 = a + 1.15; span = (b - .4 - t0) / n
    cards = ''
    for i in range(n):
        src = imgs[i] if imgs else ''
        body = f'<img src="{src}" alt=""/>' if src else f'<div class="rvph">صورة تقييم {i + 1}<small>تُضاف من صورك الأصلية</small></div>'
        cards += f'<div class="rv" id="{sid}-r{i}" style="z-index:{10 + i}">{body}</div>'
        ti = t0 + i * span
        inn(f'#{sid}-r{i}', ti, .55, 'opacity:0,y:520,scale:.55,rotationX:35,filter:"blur(10px)"', 'opacity:1,y:0,scale:1,rotationX:0,filter:"blur(0px)"', 'expo.out')
        S(ti + .05, 'question.wav', -18)
        if i + 1 < n:      # step back when the next one arrives
            X(f'tl.to("#{sid}-r{i}",{{y:-90,scale:.86,opacity:.0,filter:"blur(6px)",duration:.5,ease:"power2.inOut"}},{ti + span - .05:.3f});')
    return f'''<div class="stg"><div class="lapw" id="{sid}-lw">{laptop(sid, '<div class="inbox"><b>رسائل العملاء</b><s></s><s></s><s></s></div>')}</div>{pill}
<div class="rvs">{cards}</div></div>'''

def k_brand27(sid, a, b, p, W, dark):
    """logo reveal (mark + wordmark, gold dot) then a gold-edged «order now» button that gets tapped"""
    t0 = a + .15
    X(f'tl.set("#{sid}-ol",{{strokeDasharray:1200,strokeDashoffset:1200}},0);')
    X(f'tl.to("#{sid}-ol",{{strokeDashoffset:0,duration:.55,ease:"power2.inOut"}},{t0:.3f});')
    inn(f'#{sid}-sq', t0 + .45, .35, 'opacity:0,scale:.9', 'opacity:1,scale:1', 'power3.out')
    inn(f'#{sid}-n', t0 + .7, .4, 'opacity:0,y:40,filter:"blur(10px)"', 'opacity:1,y:0,filter:"blur(0px)"', 'expo.out')
    S(t0 + .45, 'place.wav', -18)
    tw = t0 + 1.0
    for i, ch in enumerate(WORD):
        if ch == '·':
            inn(f'#{sid}-wl{i}', tw + .55, .3, 'opacity:0,scale:0', 'opacity:1,scale:1', 'back.out(3)')
        else:
            inn(f'#{sid}-wl{i}', tw + i * .05, .3, 'opacity:0,y:24,filter:"blur(8px)"', 'opacity:1,y:0,filter:"blur(0px)"', 'power3.out')
    S(tw + .55, 'ding.wav', -16)
    tb = max(tw + .7, W(p.get("at", 0)))
    whip(f'#{sid}-bt', tb, 60)
    tc = tb + .8
    X(f'tl.set("#{sid}-cur",{{x:900,y:1500,opacity:0}},0);')
    X(f'tl.to("#{sid}-cur",{{opacity:1,duration:.15}},{tb + .2:.3f});')
    X(f'tl.to("#{sid}-cur",{{x:880,y:1335,duration:.55,ease:"power3.inOut"}},{tb + .2:.3f});')
    X(f'tl.to("#{sid}-bt",{{scale:.94,duration:.09,yoyo:true,repeat:1}},{tc:.3f});')
    X(f'tl.fromTo("#{sid}-bt",{{boxShadow:"0 0 0 0px hsla(37,34%,52%,.6)"}},{{boxShadow:"0 0 0 46px hsla(37,34%,52%,0)",duration:.9,ease:"power2.out",immediateRender:false}},{tc:.3f});')
    S(tc, 'tick.wav', -14); S(tc + .1, 'ding.wav', -18)
    return f'''<div class="stg"><div class="blk">
<svg class="sqo" viewBox="0 0 300 300"><rect id="{sid}-ol" x="2" y="2" width="296" height="296" fill="none" stroke="hsl(37,34%,52%)" stroke-width="4"/></svg>
<div class="bsq" id="{sid}-sq"><span id="{sid}-n">N</span></div>
<div class="bwm">{wordmark(sid)}</div></div>
<div class="obtn" id="{sid}-bt">{E(p.get("btn", "اطلب سيرتك الذاتية الآن"))}</div>
<div class="cursor" id="{sid}-cur">{CURSOR}</div></div>'''
