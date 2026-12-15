# -*- coding: utf-8 -*-
# Custom scenes for the CV-services ad. Inserted into build.py before KINDS.
# Reds/greens use hsl() on purpose: the palette shifter only rotates #hex and rgb(), so status colours stay true.
RED = 'hsl(356,78%,52%)'
GREEN = 'hsl(146,64%,38%)'

def cvdoc(sid, lang='ar', extra=''):
    """A CV page. lang 'ar' (rtl) or 'en' (ltr). Rows are ids so they can animate in."""
    if lang == 'ar':
        nm, role, s1, s2, sk = 'سارة العتيبي', 'مديرة مشاريع', 'الخبرات', 'المهارات', ['إدارة', 'تحليل', 'قيادة']
        d = 'rtl'
    else:
        nm, role, s1, s2, sk = 'Sara Alotaibi', 'Project Manager', 'EXPERIENCE', 'SKILLS', ['PMP', 'Excel', 'Agile']
        d = 'ltr'
    lines = ''.join(f'<s id="{sid}-ln{i}" style="width:{w}%"></s>' for i, w in enumerate((92, 78, 86, 64)))
    chips = ''.join(f'<u id="{sid}-sk{i}">{E(t)}</u>' for i, t in enumerate(sk))
    return f'''<div class="doc" dir="{d}" data-layout-ignore {extra}>
<div class="dh" id="{sid}-dh"><i class="av"></i><div><b>{E(nm)}</b><small>{E(role)}</small></div></div>
<div class="sec" id="{sid}-s1"><em>{s1}</em>{lines}</div>
<div class="sec" id="{sid}-s2"><em>{s2}</em><div class="sks">{chips}</div></div></div>'''

def laptop(sid, inner):
    return f'''<div class="lap" id="{sid}-lap"><div class="scr"><div class="in">{inner}</div></div><div class="base"><i></i></div></div>'''

def k_ats(sid, a, b, p, W, dark):
    """laptop with a CV; scanner sweeps; stamp: fail (red) or pass (green)"""
    ok = p.get('mode') == 'pass'
    whip(f'#{sid}-lap', a + .15, 120)
    X(f'tl.fromTo("#{sid}-lap",{{rotationX:12}},{{rotationX:4,duration:{b - a:.2f},ease:"sine.inOut",immediateRender:false}},{a:.3f});')
    ts = a + .45; te = W(p.get('at', -1)) - .15
    X(f'tl.set("#{sid}-sc",{{y:0,opacity:0}},0);')
    X(f'tl.to("#{sid}-sc",{{opacity:1,duration:.1}},{ts:.3f});')
    X(f'tl.to("#{sid}-sc",{{y:430,duration:{max(.5, (te - ts) / 2):.2f},ease:"sine.inOut",yoyo:true,repeat:1}},{ts:.3f});')
    X(f'tl.to("#{sid}-sc",{{opacity:0,duration:.1}},{te:.3f});')
    pop(f'#{sid}-tag', a + .35, .3)
    S(ts, 'light.wav', -22)
    tst = W(p.get('at', -1))
    if ok:
        pop(f'#{sid}-st', tst, .35)
        S(tst, 'ding.wav', -16)
        stamp = f'<div data-layout-allow-overlap class="stamp ok" id="{sid}-st">{CHECK}<span>متوافقة مع <b class="ltr">ATS</b></span></div>'
    else:
        inn(f'#{sid}-st', tst, .3, 'opacity:0,scale:2.2,rotation:-24', 'opacity:1,scale:1,rotation:-12', 'power4.in')
        X(f'tl.to("#{sid}-doc",{{filter:"grayscale(1) blur(1.5px)",opacity:.55,duration:.3}},{tst + .1:.3f});')
        X(f'tl.to("#{sid}-lap",{{x:14,duration:.05,yoyo:true,repeat:5}},{tst + .3:.3f});')
        S(tst + .28, 'break.wav', -14)
        stamp = f'<div data-layout-allow-overlap class="stamp no" id="{sid}-st">مرفوضة</div>'
    tag = f'<div class="atstag" id="{sid}-tag"><i></i><span class="ltr">ATS</span> فحص آلي</div>'
    inner = f'<div id="{sid}-doc" style="position:absolute;inset:0">{cvdoc(sid)}</div><div class="scan" id="{sid}-sc"></div>{stamp}'
    return f'<div class="stg">{chrome(sid, p.get("step"), a, dark)}{tag}{laptop(sid, inner)}</div>'

def k_cvbuild(sid, a, b, p, W, dark):
    """laptop: the CV builds itself row by row, then an ATS-ready badge"""
    whip(f'#{sid}-lap', a + .15, 120)
    t = a + .45
    inn(f'#{sid}-dh', t, .35, 'opacity:0,x:40,filter:"blur(8px)"', 'opacity:1,x:0,filter:"blur(0px)"')
    X(f'tl.set("#{sid}-s1 em,#{sid}-s2 em",{{opacity:0}},0);')
    X(f'tl.to("#{sid}-s1 em",{{opacity:1,duration:.2}},{t + .3:.3f});')
    for i in range(4):
        X(f'tl.fromTo("#{sid}-ln{i}",{{scaleX:0}},{{scaleX:1,duration:.3,ease:"power2.out",immediateRender:false}},{t + .35 + i * .08:.3f});')
        X(f'tl.set("#{sid}-ln{i}",{{scaleX:0,transformOrigin:"100% 50%"}},0);')
    X(f'tl.to("#{sid}-s2 em",{{opacity:1,duration:.2}},{t + .75:.3f});')
    for i in range(3):
        pop(f'#{sid}-sk{i}', t + .8 + i * .07, .28)
    S(t, 'typing.wav', -24)
    ta = W(p.get('at', -1))
    pop(f'#{sid}-bd', ta, .38)
    X(f'tl.fromTo("#{sid}-bd",{{boxShadow:"0 0 0 0px rgba(242,106,12,.45)"}},{{boxShadow:"0 0 0 50px rgba(242,106,12,0)",duration:.8,ease:"power2.out",immediateRender:false}},{ta + .1:.3f});')
    S(ta, 'ding.wav', -16)
    inner = cvdoc(sid)
    bd = f'<div class="atsok" id="{sid}-bd">{CHECK}<span><b class="ltr">ATS</b> ✓ جاهزة</span></div>'
    return f'<div class="stg">{chrome(sid, p.get("step"), a, dark)}{laptop(sid, inner)}{bd}</div>'

def k_flip(sid, a, b, p, W, dark):
    """A big CV card flips in 3D from Arabic to English"""
    whip(f'#{sid}-w', a + .15, 110)
    tf = W(p.get('at', 1))
    X(f'tl.set("#{sid}-c",{{rotationY:0,transformPerspective:2000}},0);')
    X(f'tl.fromTo("#{sid}-c",{{rotationY:0}},{{rotationY:180,duration:.7,ease:"power3.inOut",immediateRender:false}},{tf - .2:.3f});')
    X(f'tl.to("#{sid}-c",{{scale:.92,duration:.35,yoyo:true,repeat:1,ease:"sine.inOut"}},{tf - .2:.3f});')
    X(f'tl.to("#{sid}-la",{{opacity:.35,duration:.3}},{tf:.3f});')
    X(f'tl.fromTo("#{sid}-lb",{{opacity:.35}},{{opacity:1,duration:.3,immediateRender:false}},{tf:.3f});')
    X(f'tl.set("#{sid}-lb",{{opacity:.35}},0);')
    S(tf - .15, 'paper.wav', -16)
    return f'''<div class="stg">{chrome(sid, p.get("step"), a, dark)}<div id="{sid}-w" style="position:absolute;inset:0">
<div class="flip" id="{sid}-c" data-layout-allow-overlap><div class="face">{cvdoc(sid + "a", "ar")}</div><div class="face back">{cvdoc(sid + "b", "en")}</div></div>
<div class="langs"><span id="{sid}-lb" class="ltr">English</span><i></i><span id="{sid}-la">عربي</span></div></div></div>'''

def k_profile(sid, a, b, p, W, dark):
    """Generic professional-network profile: headline types, strength bar fills, recruiter message pops"""
    head = p.get('headline', 'Project Manager | PMP | Agile')
    whip(f'#{sid}-c', a + .15, 110)
    t1 = a + .55; t2 = t1 + 1.1
    X(f'const {sid}H={json.dumps(head)};const {sid}Q={{v:0}};tl.fromTo({sid}Q,{{v:0}},{{v:{len(head)},duration:{t2 - t1:.2f},ease:"none",immediateRender:false,onUpdate:()=>{{document.getElementById("{sid}-hl").textContent={sid}H.slice(0,Math.round({sid}Q.v))}}}},{t1:.3f});')
    X(f'tl.set("#{sid}-br",{{scaleX:.3,transformOrigin:"100% 50%"}},0);')
    X(f'tl.to("#{sid}-br",{{scaleX:1,duration:1.0,ease:"power2.inOut"}},{t2 - .2:.3f});')
    X(f'const {sid}P={{v:30}};tl.fromTo({sid}P,{{v:30}},{{v:100,duration:1.0,ease:"power2.inOut",immediateRender:false,onUpdate:()=>{{document.getElementById("{sid}-pc").textContent=Math.round({sid}P.v)+"%"}}}},{t2 - .2:.3f});')
    S(t1, 'typing.wav', -24)
    tn = W(p.get('at', -1))
    inn(f'#{sid}-nt', tn, .4, 'opacity:0,y:-60,scale:.9,filter:"blur(8px)"', 'opacity:1,y:0,scale:1,filter:"blur(0px)"', 'back.out(1.6)')
    S(tn, 'question.wav', -16)
    return f'''<div class="stg">{chrome(sid, p.get("step"), a, dark)}
<div class="prof" id="{sid}-c"><div class="ban"></div><i class="av"></i>
<div class="pn">سارة العتيبي</div><div class="hl"><span id="{sid}-hl"></span><em></em></div>
<div class="str"><span>قوة الملف</span><b id="{sid}-pc">30%</b></div><div class="bar"><i id="{sid}-br"></i></div>
<div class="chips2"><u>تواصل</u><u>رسالة</u></div></div>
<div class="note" id="{sid}-nt"><i></i><div><b>مسؤول توظيف</b><small>شفت ملفك، متاحة لمقابلة؟</small></div></div></div>'''

def k_letter(sid, a, b, p, W, dark):
    """A cover letter writes itself, slides into an envelope, the seal pops"""
    whip(f'#{sid}-lt', a + .15, 100)
    whip(f'#{sid}-ev', a + .3, 140)
    t = a + .5
    for i in range(6):
        X(f'tl.set("#{sid}-l{i}",{{scaleX:0,transformOrigin:"100% 50%"}},0);')
        X(f'tl.to("#{sid}-l{i}",{{scaleX:1,duration:.22,ease:"power1.out"}},{t + i * .16:.3f});')
    S(t, 'typing.wav', -22)
    td = W(p.get('drop', -1))
    X(f'tl.to("#{sid}-lt",{{y:430,scale:.72,duration:.45,ease:"power3.in"}},{td:.3f});')
    X(f'tl.set("#{sid}-lt",{{opacity:0}},{td + .45:.3f});')
    X(f'tl.set("#{sid}-fl",{{rotationX:180,transformOrigin:"50% 0%",transformPerspective:1200}},0);')
    X(f'tl.to("#{sid}-fl",{{rotationX:0,duration:.35,ease:"power2.out"}},{td + .45:.3f});')
    pop(f'#{sid}-se', td + .75, .32)
    S(td + .4, 'paper.wav', -16); S(td + .8, 'ding.wav', -18)
    lines = ''.join(f'<s id="{sid}-l{i}" style="width:{w}%"></s>' for i, w in enumerate((60, 95, 88, 92, 70, 40)))
    return f'''<div class="stg">{chrome(sid, p.get("step"), a, dark)}
<div class="evb" id="{sid}-ev"><div class="ebk"></div>
<div class="ltr2" id="{sid}-lt"><b>{E(p.get("title", "خطاب تعريفي"))}</b>{lines}<i class="sig"></i></div>
<div class="efr"></div><div class="efl" id="{sid}-fl"></div><div class="seal" id="{sid}-se">{CHECK}</div></div></div>'''

# ===================== NA·RESUME brand layer =====================
# The logo: a black square with a white "N", the wordmark NA·RESUME (gold dot), the tagline CV & LINKEDIN STUDIO in mono.
def appic(cls='appic', sid=''):          # replaces the engine's generic spark icon with the brand mark
    return f'<div class="{cls} bmark"{f" id={sid}" if sid else ""}><span>N</span></div>'

WORD = 'NA·RESUME'

def wordmark(sid, size=96):
    letters = ''.join(f'<span class="wl" id="{sid}-wl{i}">{"<i class=gd></i>" if ch == "·" else E(ch)}</span>' for i, ch in enumerate(WORD))
    return f'<div class="wmk ltr" style="font-size:{size}px">{letters}</div>'

def k_brand(sid, a, b, p, W, dark):
    """Logo reveal: gold outline draws the square → fills black → N rises → wordmark letters → gold dot → tagline types"""
    t0 = a + .15
    X(f'tl.set("#{sid}-ol",{{strokeDasharray:1200,strokeDashoffset:1200}},0);')
    X(f'tl.to("#{sid}-ol",{{strokeDashoffset:0,duration:.55,ease:"power2.inOut"}},{t0:.3f});')
    inn(f'#{sid}-sq', t0 + .45, .35, 'opacity:0,scale:.9', 'opacity:1,scale:1', 'power3.out')
    inn(f'#{sid}-n', t0 + .7, .4, 'opacity:0,y:40,filter:"blur(10px)"', 'opacity:1,y:0,filter:"blur(0px)"', 'expo.out')
    S(t0 + .45, 'place.wav', -18)
    tw = max(t0 + 1.0, W(p.get('at', 0)) - .1)
    for i, ch in enumerate(WORD):
        if ch == '·':
            inn(f'#{sid}-wl{i}', tw + .55, .3, 'opacity:0,scale:0', 'opacity:1,scale:1', 'back.out(3)')
        else:
            inn(f'#{sid}-wl{i}', tw + i * .05, .3, 'opacity:0,y:24,filter:"blur(8px)"', 'opacity:1,y:0,filter:"blur(0px)"', 'power3.out')
    S(tw + .55, 'ding.wav', -16)
    tag = 'CV & LINKEDIN STUDIO'; tt = tw + .75
    X(f'const {sid}G={json.dumps(tag)};const {sid}Q={{v:0}};tl.fromTo({sid}Q,{{v:0}},{{v:{len(tag)},duration:.7,ease:"none",immediateRender:false,onUpdate:()=>{{document.getElementById("{sid}-tg").textContent={sid}G.slice(0,Math.round({sid}Q.v))}}}},{tt:.3f});')
    S(tt, 'typing.wav', -24)
    X(f'tl.fromTo("#{sid}-lk",{{scale:1}},{{scale:1.04,duration:{b - a:.2f},ease:"sine.inOut",immediateRender:false}},{a:.3f});')
    return f'''<div class="stg"><div class="blk" id="{sid}-lk">
<svg class="sqo" viewBox="0 0 300 300"><rect id="{sid}-ol" x="2" y="2" width="296" height="296" fill="none" stroke="hsl(37,34%,52%)" stroke-width="4"/></svg>
<div class="bsq" id="{sid}-sq"><span id="{sid}-n">N</span></div>
<div class="bwm">{wordmark(sid)}</div><div class="btg ltr"><span id="{sid}-tg"></span></div></div></div>'''

_k_cta_engine = k_cta
def k_cta(sid, a, b, p, W, dark):          # engine CTA + a small brand lockup underneath
    h = _k_cta_engine(sid, a, b, p, W, dark)
    tf = W(p.get('fill', 2)) + .35
    inn(f'#{sid}-ml', tf, .4, 'opacity:0,y:30,filter:"blur(8px)"', 'opacity:1,y:0,filter:"blur(0px)"')
    lock = f'<div class="mini" id="{sid}-ml"><div class="bmark"><span>N</span></div><div><div class="wmk ltr">NA<i class=gd></i>RESUME</div><small class="ltr">CV &amp; LINKEDIN STUDIO</small></div></div>'
    return h[:-len('</div>')] + lock + '</div>'
