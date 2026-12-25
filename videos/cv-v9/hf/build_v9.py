# -*- coding: utf-8 -*-
"""NA·RESUME — LinkedIn profile before/after ad (v9). Edit persona.json + assets/img/avatar.jpg to change the person. Writes index.html + sfx.json."""
import json, os, html, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape
P = json.load(open('persona.json', encoding='utf8'))
T1, T2, T3, T4 = 0.0, 2.6, 9.8, 13.0
DUR = 16.8
js, sfx = [], []
def X(s): js.append(s)
def S(t, f, g=-24): sfx.append((round(t, 3), f, g))

def fm(sel, frm, to, t, d=.9, ease='power4.out', extra=''):
    X(f'tl.set("{sel}",{{{frm}}},0);')
    X(f'tl.fromTo("{sel}",{{{frm}}},{{{to},duration:{d},ease:"{ease}",immediateRender:false{extra}}},{t:.3f});')

def rev(sel, t, d=.95, st=.07):            # words rise out of a mask
    fm(f'{sel} .w', 'yPercent:150', 'yPercent:0', t, d, 'power4.out', f',stagger:{st}')
def out(sel, t, d=.6, st=.04):
    X(f'tl.to("{sel} .w",{{yPercent:-150,duration:{d},ease:"power3.in",stagger:{st}}},{t:.3f});')
def draw(sel, t, d=.8, origin='right'):    # hairline grows from the reading side
    fm(sel, f'scaleX:0,transformOrigin:"{origin} 50%"', 'scaleX:1', t, d, 'power3.inOut')

def grp(txt):
    """split into display units; consecutive Latin words stay together so RTL does not reverse them"""
    out = []
    for w in txt.split():
        if out and w.replace('*', '').isascii() and out[-1].replace('*', '').isascii(): out[-1] += ' ' + w
        else: out.append(w)
    return out

def lines(sid, rows):
    """rows: [(text, css class)] ; *word* = gold ; words are masked individually (never letters: Arabic must stay joined)"""
    o = ''
    for i, (txt, cl) in enumerate(rows):
        ws = ' '.join(f'<span class="w{" g" if w.startswith("*") else ""}{" ltr" if w.replace("*", "").isascii() else ""}">{E(w.replace("*", ""))}</span>' for w in grp(txt))
        o += f'<div class="ln {cl}">{ws}</div>'
    return f'<div id="{sid}">{o}</div>'


def hl(sid, rows, top=250):
    o = ''
    for txt in rows:
        ws = ' '.join((f'<span class="w hlw"><i class="sw"></i><b>{E(w[1:])}</b></span>' if w.startswith('*') else f'<span class="w{" ltr" if w.isascii() else ""}">{E(w)}</span>')
                      for w in txt.replace('*', ' *').replace('  ', ' ').split() if True) if False else ''
        # *a b* marks a multi-word highlight
        toks, cur, inhl = [], [], False
        for w in txt.split(' '):
            if w.startswith('*') and w.endswith('*') and len(w) > 1: toks.append(('h', w[1:-1])); continue
            if w.startswith('*'): inhl = True; cur = [w[1:]]; continue
            if inhl:
                if w.endswith('*'): cur.append(w[:-1]); toks.append(('h', ' '.join(cur))); inhl = False; cur = []
                else: cur.append(w)
                continue
            toks.append(('p', w))
        ws = ' '.join((f'<span class="w hlw"><i class="sw"></i><b>{E(t)}</b></span>' if k == 'h' else f'<span class="w{" ltr" if t.isascii() else ""}">{E(t)}</span>') for k, t in toks)
        o += f'<div class="ln hd1">{ws}</div>'
    return f'<div class="blk" id="{sid}" style="top:{top}px">{o}</div>'
def hl_in(sid, t, d=.8):
    fm(f'#{sid} .w', 'yPercent:140,rotation:6', 'yPercent:0,rotation:0', t, d * .8, 'back.out(1.8)', ',stagger:.045')
    X(f'tl.set("#{sid} .sw",{{scaleX:0,transformOrigin:"right 50%"}},0);')
    X(f'tl.to("#{sid} .sw",{{scaleX:1,duration:.55,ease:"power3.inOut"}},{t + .55:.3f});')
def hl_out(sid, t): out('#' + sid, t, .3, .03)

# ---------------------------------------------------------------- the LinkedIn-style profile (two states, identical geometry)
SEC = {'media': (0, 350), 'ident': (350, 300), 'about': (650, 250), 'exp': (900, 760), 'skills': (1660, 290)}
CARD_H = 1950
PIN = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.500a2.5 2.500 0 0 1 0 5z" fill="#8a857b"/></svg>'

def profile(state, cid):
    d = P[state]; A = state == 'after'
    cls = 'af' if A else 'bf'
    # --- media: banner + avatar
    if A:
        banner = f'<div class="bn bn-a"><svg class="bl" viewBox="0 0 940 230" preserveAspectRatio="none"><path d="M0 170 L940 70" stroke="#B08D57" stroke-width="1.5" opacity=".6"/><path d="M0 190 L940 90" stroke="#B08D57" stroke-width="1" opacity=".35"/></svg><span class="bt">{E(d["banner"])}</span><span class="bm ltr">NA<i class="gd"></i>RESUME</span></div>'
    else:
        banner = '<div class="bn bn-b"><svg viewBox="0 0 24 24" width="54" height="54"><path d="M9 4l-1.5 2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.500L15 4zm3 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" fill="#b9b4aa"/></svg></div>'
    media = f'<div class="sc" data-s="media">{banner}<div class="avw {cls}"><img src="assets/img/avatar.jpg" alt=""/></div></div>'
    # --- identity
    btn = '<div class="btns"><span class="b1">تواصل</span><span class="b2">رسالة</span><span class="b3">المزيد</span></div>'
    ident = (f'<div class="sc" data-s="ident"><div class="nm"><span class="ltr">{E(P["name"])}</span></div><div class="hd2 {cls}">{E(d["headline"])}</div>'
             f'<div class="lc2">{E(P["location"])} · <u>معلومات الاتصال</u></div>{btn}</div>')
    # --- about
    about = f'<div class="sc" data-s="about"><h3>نبذة عني</h3><p class="ab {cls}">{E(d["about"])}</p></div>'
    # --- experience
    rows = ''
    for e in d['exp']:
        lg = f'<i class="lg2">{E(e["logo"])}</i>' if A else '<i class="lg2 e"></i>'
        bl = f'<div class="bu">• {E(e["bullet"])}</div>' if e.get('bullet') else ''
        dt = f'<div class="dtl">{E(e["dates"])}</div>' if e.get('dates') else ''
        rows += f'<div class="er">{lg}<div><div class="et">{E(e["title"])}</div><div class="ec">{E(e["company"])}</div>{dt}{bl}</div></div>'
    exp = f'<div class="sc" data-s="exp"><h3>{"الخبرات والمؤهلات" if A else "الخبرات"}</h3>{rows}</div>'
    # --- skills
    if d['skills']:
        chips = ''.join(f'<span class="ch2{" ltr" if s.isascii() else ""}">{E(s)}</span>' for s in d['skills'])
    else:
        chips = '<span class="empty">لا توجد مهارات مضافة</span>'
    skills = f'<div class="sc" data-s="skills"><h3>المهارات</h3><div class="chs">{chips}</div></div>'
    secs = {'media': media, 'ident': ident, 'about': about, 'exp': exp, 'skills': skills}
    o = ''
    for k, (top, h) in SEC.items():
        o += secs[k].replace(f'data-s="{k}"', f'id="{cid}-{k}" style="top:{top}px;height:{h}px"')
    return f'<div class="pcard" id="{cid}">{o}</div>'

def focus(yc, s, yscr=1120):
    return f'x:{540 - 540 * s:.1f},y:{yscr - yc * s:.1f},scale:{s}'

# ---------------------------------------------------------------- scene: one continuous composition
scenes = []
T = P['texts']
inner = f"""<div id="bgd"></div><div class="glowA"></div>
{hl('h1', T['h1'])}{hl('h2', T['h2'])}{hl('h3', T['h3'])}{hl('h4', T['h4'])}
<div class="stp" id="stp"><span id="stpt"></span></div>
<div class="camwrap" id="camw"><div class="cam" id="cam"><div class="cardw">
 {profile('before', 'pb')}
 <div class="aflay" id="af">{profile('after', 'pa')}</div>
 <div class="bflay" id="bt">{profile('before', 'pt')}</div>
 <div class="ring" id="ring"></div>
 <div class="slw" id="slw"><i class="sll"></i><i class="slh"><b>‹ ›</b></i></div>
 <span class="tg tgb" id="tgb">قبل</span><span class="tg tga" id="tga">بعد</span>
</div></div></div>
<div class="brandend" id="bre"><span class="mk">N</span><b class="ltr">NA<i class="gd"></i>RESUME</b></div>"""
scenes.append(f'<div id="s0" class="clip" data-start="0" data-duration="{DUR}" style="z-index:10"><div class="stage" id="s0-st">{inner}</div></div>')
CAM = '#cam'
X('tl.set("#cam",{transformOrigin:"0 0"},0);')
for h in ('h2', 'h3', 'h4'): X(f'tl.set("#{h}",{{opacity:0}},0);')
X('tl.set("#bt,#slw,#tga,#tgb,#bre,#ring,#stp",{opacity:0},0);')
for k in SEC: X(f'tl.set("#pa-{k}",{{clipPath:"inset(0% 0% 100% 0%)"}},0);')

# ---- 1 · before
fm('#cam', 'opacity:0,y:120,scale:.9', 'opacity:1', .0, .6, 'back.out(1.4)')
X(f'tl.fromTo("{CAM}",{{y:1300,scale:.95}},{{{focus(430, .95, 1090)},duration:.7,ease:"back.out(1.3)",immediateRender:false}},0);')
hl_in('h1', .1, .7); S(.05, 'paper.wav', -26)
X(f'tl.to("{CAM}",{{{focus(560, 1.03, 1090)},duration:1.8,ease:"power1.inOut"}},.8);')
hl_out('h1', T2 - .35)

# ---- 2 · the development journey
def stage(t, secs, yc, s, label, yscr=1120, move=.45, reveal=True, tilt=1.2):
    X(f'tl.to("{CAM}",{{{focus(yc, s, yscr)},duration:{move},ease:"back.out(1.15)"}},{t:.3f});')
    X(f'tl.fromTo("#cam",{{filter:"blur(0px)"}},{{filter:"blur(7px)",duration:{move / 2:.2f},ease:"power1.in",yoyo:true,repeat:1,immediateRender:false}},{t:.3f});')
    X(f'tl.set("#stpt",{{textContent:{json.dumps(label)}}},{t + .05:.3f});')
    X(f'tl.fromTo("#stp",{{opacity:0,y:24,scale:.8,rotation:{-tilt * 3}}},{{opacity:1,y:0,scale:1,rotation:{-tilt},duration:.4,ease:"back.out(2.6)",immediateRender:false}},{t + .1:.3f});')
    top = min(SEC[k][0] for k in secs); bot = max(SEC[k][0] + SEC[k][1] for k in secs)
    X(f'tl.set("#ring",{{left:-14,top:{top - 10},width:968,height:{bot - top + 20}}},{t + .3:.3f});')
    X(f'tl.fromTo("#ring",{{opacity:0,scale:.98}},{{opacity:1,scale:1,duration:.25,ease:"back.out(2)",immediateRender:false}},{t + .32:.3f});')
    if reveal:
        for i, k in enumerate(secs):
            X(f'tl.to("#pa-{k}",{{clipPath:"inset(0% 0% 0% 0%)",duration:.5,ease:"power3.inOut"}},{t + .4 + i * .2:.3f});')
        S(t + .42, 'light.wav', -26)
    S(t + .12, 'tick.wav', -22)
    X(f'tl.to("#ring",{{opacity:0,duration:.2}},{t + .85:.3f});')

X(f'tl.set("#h2",{{opacity:1}},{T2 - .1:.3f});'); hl_in('h2', T2 + .0, .7)
t0 = T2 + .1
stage(t0 + .3, ['media'], 170, 1.05, '1 · الصورة والغلاف')
stage(t0 + 1.3, ['ident'], 495, 1.08, '2 · المسمى الوظيفي')
stage(t0 + 2.3, ['about'], 780, 1.08, '3 · نبذة مهنية')
stage(t0 + 3.3, ['exp'], 1160, 1.0, '4 · الخبرات والمؤهلات')
stage(t0 + 4.6, ['exp'], 1500, 1.0, '4 · الخبرات والمؤهلات', reveal=False)
stage(t0 + 5.7, ['skills'], 1800, 1.1, '5 · المهارات', 1060)
X(f'tl.to("#stp",{{opacity:0,y:-20,duration:.25}},{T3 - .5:.3f});')
hl_out('h2', T3 - .5)
X(f'tl.to("#bgd",{{opacity:1,duration:.7,ease:"power2.inOut"}},{T3 - .5:.3f});')
X(f'tl.to("#hud",{{color:"#F2F0EE",duration:.4}},{T3 - .4:.3f});')
X(f'tl.to("#hud .mk",{{backgroundColor:"#F2F0EE",color:"#161614",duration:.4}},{T3 - .4:.3f});')

# ---- 3 · before / after
X(f'tl.set("#h3",{{opacity:1}},{T3 - .1:.3f});'); hl_in('h3', T3 + .0, .7)
X(f'tl.to("{CAM}",{{{focus(560, .78, 1240)},duration:.7,ease:"back.out(1.1)"}},{T3 - .5:.3f});')
X(f'tl.set("#bt",{{opacity:1,clipPath:"inset(0% 0% 0% 0%)"}},{T3 + .1:.3f});')
X(f'tl.set("#slw",{{left:940}},0);')
X(f'tl.to("#slw,#tga,#tgb",{{opacity:1,duration:.3}},{T3 + .15:.3f});')
X(f'tl.to("#slw",{{left:470,duration:.8,ease:"power3.inOut"}},{T3 + .6:.3f});')
X(f'tl.to("#bt",{{clipPath:"inset(0% 50% 0% 0%)",duration:.8,ease:"power3.inOut"}},{T3 + .6:.3f});')
S(T3 + .65, 'light.wav', -24)
X(f'tl.to("#slw",{{left:-2,duration:.8,ease:"power3.inOut"}},{T3 + 1.8:.3f});')
X(f'tl.to("#bt",{{clipPath:"inset(0% 100% 0% 0%)",duration:.8,ease:"power3.inOut"}},{T3 + 1.8:.3f});')
X(f'tl.to("#slw,#tgb",{{opacity:0,duration:.3}},{T3 + 2.6:.3f});')
S(T3 + 2.6, 'ding.wav', -22)
hl_out('h3', T4 - .4)

# ---- 4 · final cinematic push-in
X(f'tl.set("#h4",{{opacity:1}},{T4 - .1:.3f});'); hl_in('h4', T4 + .0, .8); S(T4 + .05, 'tick.wav', -22)
X(f'tl.to("#tga",{{opacity:0,duration:.3}},{T4 - .4:.3f});')
X(f'tl.to("{CAM}",{{{focus(300, .92, 1000)},duration:{DUR - T4 - .1:.2f},ease:"back.out(1.05)"}},{T4 - .4:.3f});')
X(f'tl.to("#camw",{{"--mb":"1380px",duration:1.0,ease:"power2.inOut"}},{T4 + .5:.3f});')
fm('#bre', 'opacity:0,y:30,scale:.9', 'opacity:1,y:0,scale:1', T4 + 1.1, .6, 'back.out(2)'); S(T4 + 1.15, 'ding.wav', -22)

HUD = '<div id="hud" class="ltr"><span class="mk">N</span>NA<i class="gd"></i>RESUME</div>'
X(f'tl.to("#hud",{{opacity:0,duration:.4}},{T4 - .2:.3f});')
X(f'tl.to("#glowA",{{x:-80,y:60,duration:{DUR},ease:"none"}},0);')
X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')

CSS = open('v9.css', encoding='utf8').read()
page = f'''<!doctype html>
<html lang="ar" dir="rtl" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/vendor/gsap.min.js"></script>
<style>
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-400.woff2"); font-weight:400; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-500.woff2"); font-weight:500; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-700.woff2"); font-weight:700; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-800.woff2"); font-weight:800; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-900.woff2"); font-weight:900; }}

@font-face {{ font-family:"Brand"; src:url("assets/fonts/Inter-Light.otf"); font-weight:300; }}
@font-face {{ font-family:"Brand"; src:url("assets/fonts/Inter-Regular.otf"); font-weight:400; }}
@font-face {{ font-family:"Brand"; src:url("assets/fonts/Inter-SemiBold.otf"); font-weight:600; }}
@font-face {{ font-family:"Brand"; src:url("assets/fonts/Inter-Bold.otf"); font-weight:700; }}
@font-face {{ font-family:"BMono"; src:url("assets/fonts/JetBrainsMono-400.woff2"); font-weight:400; }}
{CSS}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
{chr(10).join(scenes)}
<div id="hudw" style="position:absolute;inset:0;z-index:150">{HUD}</div>
<div id="grain" style="z-index:200"></div>
</div>
<script>
window.__timelines = window.__timelines || {{}};
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
window.__timelines["main"] = tl;
</script>
</body>
</html>'''
open('index.html', 'w', encoding='utf8').write(page)
json.dump(dict(dur=DUR, sfx=sorted(sfx)), open('sfx.json', 'w', encoding='utf8'), indent=1)
print('DUR', DUR, '| sfx', len(sfx))
print('scenes at', [round(x, 2) for x in (T1, T2, T3, T4, T4, T4)])
