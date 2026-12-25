# -*- coding: utf-8 -*-
"""NA·RESUME — LinkedIn profile before/after ad (v11). Edit persona.json + assets/img/avatar.jpg to change the person. Writes index.html + sfx.json."""
import json, os, html, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape
P = json.load(open('persona.json', encoding='utf8'))
T1, T2, T3, T4 = 0.0, 3.8, 10.4, 16.0
DUR = 18.8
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
        banner = '<div class="bn bn-b"><svg viewBox="0 0 24 24" width="54" height="54"><path d="M9 4l-1.5 2H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.500L15 4zm3 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" fill="#b9b4aa"/></svg></div>'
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
inner = f"""<div id="dots"></div>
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
<div id="sbs"><div class="sbc" id="sbc-a">{profile('after', 'sa')}</div><div class="sbc" id="sbc-b">{profile('before', 'sb')}</div>
 <span class="tg2 ta" id="sta">بعد</span><span class="tg2 tb" id="stb">قبل</span></div>
<div class="brandend" id="bre"><span class="mk">N</span><b class="ltr">NA<i class="gd"></i>RESUME</b></div>"""
scenes.append(f'<div id="s0" class="clip" data-start="0" data-duration="{DUR}" style="z-index:10"><div class="stage" id="s0-st">{inner}</div></div>')
CAM = '#cam'
X('tl.set("#cam",{transformOrigin:"0 0"},0);')
for h in ('h2', 'h3', 'h4'): X(f'tl.set("#{h}",{{opacity:0}},0);')
X('tl.set("#bre,#ring,#stp,#bt,#slw,#tga,#tgb",{opacity:0},0);')
for k in SEC: X(f'tl.set("#pa-{k}",{{clipPath:"inset(0% 0% 100% 0%)"}},0);')

X('tl.set("#camw",{"--mt":"300px"},0);')
X('tl.set("#sbs",{opacity:0},0);')
FULL = focus(975, .7, 1195)
# ---- 1 · before: one full, readable view of the original account
X(f'tl.fromTo("{CAM}",{{opacity:0,y:200,scale:.7,x:{540 - 540 * .7:.1f}}},{{opacity:1,{FULL},duration:.7,ease:"power3.out",immediateRender:false}},0);')
hl_in('h1', .15, .7); S(.05, 'paper.wav', -26)
X(f'tl.to("{CAM}",{{{focus(975, .72, 1195)},duration:{T2 - .8:.2f},ease:"none"}},.8);')
hl_out('h1', T2 - .3)

# ---- 2 · real edits, one shot per change (no blur, no hiding)
def shot(t, yc, s, yscr, secs, d, rows=None, chips=False, wipe='x'):
    X(f'tl.to("{CAM}",{{{focus(yc, s, yscr)},duration:.5,ease:"power3.inOut"}},{t:.3f});')
    top = min(SEC[k][0] for k in secs); bot = max(SEC[k][0] + SEC[k][1] for k in secs)
    X(f'tl.set("#ring",{{left:-14,top:{top - 10},width:968,height:{bot - top + 20}}},{t + .45:.3f});')
    X(f'tl.fromTo("#ring",{{opacity:0,scale:.985}},{{opacity:1,scale:1,duration:.2,ease:"power2.out",immediateRender:false}},{t + .45:.3f});')
    X(f'tl.to("#ring",{{opacity:0,duration:.25}},{t + d - .2:.3f});')
    for k in secs:
        if k == 'media': X(f'tl.to("#pa-{k}",{{clipPath:"inset(0% 0% 0% 0%)",duration:.7,ease:"power3.inOut"}},{t + .55:.3f});')
        else: X(f'tl.to("#pa-{k}",{{clipPath:"inset(0% 0% 0% 0%)",duration:.45,ease:"power3.inOut"}},{t + .5:.3f});')
    if rows:
        X(f'tl.fromTo("#pa-exp .er",{{opacity:0,x:60}},{{opacity:1,x:0,duration:.4,ease:"back.out(1.6)",stagger:.2,immediateRender:false}},{t + .95:.3f});')
        X(f'tl.set("#pa-exp .er",{{opacity:0}},0);')
    if chips:
        X(f'tl.fromTo("#pa-skills .ch2",{{opacity:0,scale:.6}},{{opacity:1,scale:1,duration:.3,ease:"back.out(2.4)",stagger:.07,immediateRender:false,transformOrigin:"50% 50%"}},{t + .9:.3f});')
        X(f'tl.set("#pa-skills .ch2",{{opacity:0}},0);')
    S(t + .5, 'tick.wav', -22); S(t + .62, 'light.wav', -26)

X(f'tl.set("#h2",{{opacity:1}},{T2 - .1:.3f});'); hl_in('h2', T2 + .0, .7)
X(f'tl.to("#camw",{{"--mt":"560px",duration:.4}},{T2 - .2:.3f});')
t = T2 + .2
shot(t, 170, 1.0, 880, ['media'], 1.4)
shot(t + 1.4, 500, 1.0, 900, ['ident'], 1.1)
shot(t + 2.5, 775, 1.02, 900, ['about'], 1.5)
shot(t + 4.0, 1280, .92, 1000, ['exp'], 2.0, rows=True)
shot(t + 6.0, 1800, 1.0, 1000, ['skills'], 1.3, chips=True)
hl_out('h2', T3 - .45)

# ---- 3 · the full result, then old and new side by side
X(f'tl.to("#camw",{{"--mt":"300px",duration:.4}},{T3 - .5:.3f});')
X(f'tl.to("{CAM}",{{{FULL},duration:.7,ease:"power3.inOut"}},{T3 - .5:.3f});')
X(f'tl.set("#h3",{{opacity:1}},{T3 - .1:.3f});'); hl_in('h3', T3 + .0, .7)
S(T3 + .1, 'ding.wav', -22)
TS = T3 + 2.4                              # side-by-side
X(f'tl.to("#camw",{{opacity:0,duration:.35}},{TS:.3f});')
X(f'tl.fromTo("#sbs",{{opacity:0,y:30}},{{opacity:1,y:0,duration:.45,ease:"power3.out",immediateRender:false}},{TS:.3f});')
S(TS + .05, 'light.wav', -24)
X(f'tl.fromTo("#sbs",{{scale:1}},{{scale:1.03,transformOrigin:"50% 1100px",duration:{T4 - TS - .5:.2f},ease:"none"}},{TS + .45:.3f});')
hl_out('h3', T4 - .45)
X(f'tl.to("#sbs",{{opacity:0,duration:.3}},{T4 - .5:.3f});')

# ---- 4 · delivery
X(f'tl.set("{CAM}",{{{FULL}}},{T4 - .5:.3f});')
X(f'tl.to("#camw",{{opacity:1,duration:.3}},{T4 - .5:.3f});')
X(f'tl.set("#h4",{{opacity:1}},{T4 - .1:.3f});'); hl_in('h4', T4 + .0, .8); S(T4 + .05, 'tick.wav', -22)
X(f'tl.to("{CAM}",{{{focus(300, .92, 1000)},duration:{DUR - T4 - .1:.2f},ease:"power2.inOut"}},{T4 + .1:.3f});')
X(f'tl.to("#camw",{{"--mt":"560px",duration:.8}},{T4 + .1:.3f});')
X(f'tl.to("#camw",{{"--mb":"1380px",duration:1.0,ease:"power2.inOut"}},{T4 + .9:.3f});')
fm('#bre', 'opacity:0,y:30,scale:.9', 'opacity:1,y:0,scale:1', T4 + 1.5, .6, 'back.out(2)'); S(T4 + 1.55, 'ding.wav', -22)

HUD = '<div id="hud" class="ltr"><span class="mk">N</span>NA<i class="gd"></i>RESUME</div>'
X(f'tl.to("#hud",{{opacity:0,duration:.4}},{T4 - .2:.3f});')
X(f'tl.to("#dots",{{x:-60,y:-40,duration:{DUR},ease:"none"}},0);')
X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')

CSS = open('v11.css', encoding='utf8').read()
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
