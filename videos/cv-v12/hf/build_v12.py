# -*- coding: utf-8 -*-
"""NA·RESUME — LinkedIn app screen-recording style ad (v12). Edit persona.json + assets/img/avatar.jpg to change the person.
Writes index.html + sfx.json.  Two passes: layout is measured with Playwright so scrolling lands exactly on each section."""
import json, os, re, html, subprocess, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape
P = json.load(open('persona.json', encoding='utf8'))
A, B, C = P['after'], P['before'], P['captions']
DUR = 38.2
T_CUT, T_CVE, T_CVA, T_END = 3.4, 27.6, 32.0, 36.0
js, sfx = [], []
def X(s): js.append(s)
def S(t, f, g=-24): sfx.append((round(t, 3), f, g))
def ltr(s): return re.sub(r'([A-Za-z][A-Za-z0-9&\.\-/ ]*[A-Za-z0-9])', r'<span class="ltr">\1</span>', E(s))

# ---------------------------------------------------------------- icons
def ic(name, c='#5e6670', s=44):
    d = {
     'back': '<path d="M15 5l-7 7 7 7M8 12h13" fill="none" stroke="#222" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
     'home': '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" fill="%s"/>',
     'net': '<circle cx="9" cy="8" r="3.4" fill="%s"/><circle cx="17" cy="9" r="2.6" fill="%s"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6zM15 14c4-.4 7 1.4 7 5h-5z" fill="%s"/>',
     'post': '<rect x="3" y="3" width="18" height="18" rx="3" fill="%s"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
     'bell': '<path d="M12 22a2.600 2.600 0 0 0 2.500-2h-5A2.600 2.600 0 0 0 12 22zM19 17V11a7 7 0 0 0-5-6.700V3.500a2 2 0 0 0-4 0v.8A7 7 0 0 0 5 11v6l-2 2v1h18v-1z" fill="%s"/>',
     'jobs': '<path d="M9 3h6a2 2 0 0 1 2 2v2h4a1 1 0 0 1 1 1v5H2V8a1 1 0 0 1 1-1h4V5a2 2 0 0 1 2-2zm0 2v2h6V5zM2 14h20v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" fill="%s"/>',
     'bello': '<path d="M12 22a2.600 2.600 0 0 0 2.500-2h-5A2.600 2.600 0 0 0 12 22zM19 17V11a7 7 0 0 0-5-6.700V3.500a2 2 0 0 0-4 0v.8A7 7 0 0 0 5 11v6l-2 2v1h18v-1z" fill="none" stroke="#222" stroke-width="1.800"/>',
     'plus': '<path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>',
     'send': '<path d="M3 11.500L21 3l-8.500 18-2.500-7.500z" fill="%s"/>',
     'dots': '<circle cx="5" cy="12" r="1.900" fill="#444"/><circle cx="12" cy="12" r="1.900" fill="#444"/><circle cx="19" cy="12" r="1.900" fill="#444"/>',
     'mag': '<circle cx="10" cy="10" r="6" fill="none" stroke="#56616c" stroke-width="2.400"/><path d="M15 15l6 6" stroke="#56616c" stroke-width="2.400" stroke-linecap="round"/>',
     'arr': '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="#222" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
    }[name]
    if '%s' in d: d = d.replace('%s', c)
    return f'<svg viewBox="0 0 24 24" width="{s}" height="{s}">{d}</svg>'

# ---------------------------------------------------------------- feeds
def hero(after):
    if after:
        banner = ('<div class="bnr a"><svg viewBox="0 0 1080 250" preserveAspectRatio="none"><path d="M0 200 L1080 60" stroke="#B08D57" stroke-width="2" opacity=".7"/><path d="M0 225 L1080 85" stroke="#B08D57" stroke-width="1.2" opacity=".4"/>'
                  '<circle cx="940" cy="125" r="150" fill="none" stroke="#B08D57" stroke-width="1.5" opacity=".25"/><circle cx="940" cy="125" r="96" fill="none" stroke="#B08D57" stroke-width="1.5" opacity=".25"/></svg></div>')
        av = '<div class="av"><img src="assets/img/avatar.jpg" alt=""/></div>'
        hl = (f'<div class="hl">{ltr(A["headline_ar"])}</div><div class="hl en">{E(A["headline_en"])}</div><div class="cl">{E(A["company_line"])}</div>')
    else:
        banner = '<div class="bnr b"></div>'
        av = '<div class="av def"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#cfd8e0"/><circle cx="50" cy="38" r="17" fill="#7b8da0"/><path d="M14 100c0-22 15-34 36-34s36 12 36 34z" fill="#7b8da0"/></svg></div>'
        hl = f'<div class="hl">{E(B["headline_ar"])}</div><div class="cl">{E(B["company_ar"])}</div>'
    btn = (f'<div class="btr"><span class="c">{ic("plus", s=34).replace("<svg", "<svg style=\'margin-top:-2px\'")}Connect</span><span class="m">{ic("send", "#0A66C2", 32)}Message</span><span class="e">{ic("dots", s=40)}</span></div>')
    return (f'<div class="hero" data-anchor="top">{banner}{av}<div class="bell">{ic("bello", s=50)}</div>'
            f'<div class="nmx">{E(P["name"])}</div>{hl}<div class="rg">{E(P["region"])}</div>{btn}</div>')

def activity():
    return (f'<div class="sec" data-anchor="activity"><div class="act"><h2>Activity</h2><span class="fol">+ Follow</span></div><div class="mut" style="margin-top:-8px">0 followers</div>'
            f'<div class="strong">{E(P["short"].split()[0])} has no recent posts</div><div class="mut">Recent posts {E(P["short"].split()[0])} shares will be displayed here.</div>'
            f'<div class="showall">Show all {ic("arr", s=34)}</div></div>')

def entry(e, i, after=True):
    lg = f'<div class="lgo" style="background:{e["color"]}">{e["mono"]}</div>' if after else '<div class="lgo g"></div>'
    bl = ''.join(f'<div>- {E(b)}</div>' for b in e['en']) if after else ''
    ca = f'<div class="xca">{E(e["company_ar"])}</div>' if after else ''
    return (f'<div class="xr" data-anchor="e{i}">{lg}<div><div class="xt">{E(e["title"])}</div><div class="xc">{E(e["company"])}</div>{ca}'
            f'<div class="xd">{E(e["dates"])}</div><div class="xd">{E(e["loc"])}</div><div class="xb">{bl}</div></div></div>')

def feed_before():
    b = B['exp']
    e = dict(title=b['title'], company=b['company'], dates=b['dates'], loc=b['loc'], color='', mono='', company_ar='', en=[])
    return (f'<div class="feed" id="fb">{hero(False)}{activity()}<div class="sec"><h2>Experience</h2>{entry(e, 0, False)}</div></div>')

def feed_after():
    ex = ''.join(entry(e, i) for i, e in enumerate(A['exp']))
    ed = A['edu']
    certs = ''.join(f'<div class="xr"><div class="lgo" style="background:{c["color"]};width:100px;height:100px;font-size:46px;line-height:100px">{c["mono"]}</div><div><div class="xt">{E(c["name"])}</div><div class="xc">{E(c["org"])}</div></div></div>' for c in A['certs'][:3])
    sk = ''.join(f'<div class="sk">{E(s)}</div>' for s in A['skills'])
    return (f'<div class="feed" id="fa">{hero(True)}'
            f'<div class="sec" data-anchor="about"><h2>About</h2><div class="p-ar">{ltr(A["about_ar"])}</div><div class="p-en">{E(A["about_en"])}</div></div>'
            f'{activity()}'
            f'<div class="sec" data-anchor="exp"><h2>Experience <small>(6)</small></h2>{ex}<div class="showall">Show all {ic("arr", s=34)}</div></div>'
            f'<div class="sec" data-anchor="edu"><h2>Education</h2><div class="xr"><div class="lgo" style="background:#2E6B4A">K</div><div><div class="xt">{E(ed["school"])}</div><div class="xc">{E(ed["degree"])}</div><div class="xd">{E(ed["dates"])}</div></div></div></div>'
            f'<div class="sec" data-anchor="lic"><h2>Licenses &amp; certifications <small>(4)</small></h2>{certs}<div class="showall">Show all 4 licenses {ic("arr", s=34)}</div></div>'
            f'<div class="sec" data-anchor="skills"><h2>Skills <small>(25)</small></h2>{sk}<div class="showall">Show all 25 skills {ic("arr", s=34)}</div></div>'
            f'<div style="height:60px"></div></div>')

# ---------------------------------------------------------------- CV pages
def cv_en():
    def ent(e): return (f'<div class="ce"><div class="r"><span>{E(e["title"])}</span><span>{E(e["d_en"])}</span></div><div class="co">{E(e["company"].split(" · ")[0])}, Saudi Arabia</div><ul>' + ''.join(f'<li>{E(b)}</li>' for b in e['en']) + '</ul></div>')
    ex = A['exp']; ed = A['edu']
    head = f'<div class="cvh"><b>{E(P["short"].upper())}</b><div class="ct"></div></div>'
    p1 = (f'<div class="pg"><span class="pgb" style="display:none"></span>{head}<div class="cs">SUMMARY</div><div class="cp">{E(A["summary_en"])}</div><div class="cs">PROFESSIONAL EXPERIENCE</div>' + ''.join(ent(e) for e in ex[:4]) + '</div>')
    certs = ''.join(f'<li>{E(c["name"])}, {E(c["org"])}</li>' for c in A['certs'])
    p2 = (f'<div class="pg">' + ''.join(ent(e) for e in ex[4:]) +
          f'<div class="cs">EDUCATION</div><div class="ce"><div class="r"><span>{E(ed["degree"])}</span><span>{E(ed["dates"])}</span></div><div class="co">{E(ed["school"])}, Saudi Arabia</div></div>'
          f'<div class="cs">CERTIFICATIONS</div><div class="ce"><ul>{certs}</ul></div>'
          f'<div class="cs">SKILLS</div><div class="cp">{E(" · ".join(A["skills_all"]))}</div></div>')
    return f'<div class="cvs" id="cve">{p1}{p2}</div>'

def cv_ar():
    def ent(e): return (f'<div class="ce ar"><div class="r"><span>{E(e["title_ar"])}</span><span>{E(e["d_ar"])}</span></div><div class="co">{E(e["company_ar"])}، المملكة العربية السعودية</div><ul>' + ''.join(f'<li>{ltr(b)}</li>' for b in e['ar']) + '</ul></div>')
    ex = A['exp']; ed = A['edu']
    head = f'<div class="cvh ar"><b>فهد عبدالعزيز الشمري</b><div class="ct"></div></div>'
    p1 = (f'<div class="pg ar">{head}<div class="cs ar">الملخص المهني</div><div class="cp ar">{ltr(A["summary_ar"])}</div><div class="cs ar">الخبرات العملية</div>' + ''.join(ent(e) for e in ex[:4]) + '</div>')
    certs = ''.join(f'<li>{ltr(c)}</li>' for c in A['certs_ar'])
    p2 = (f'<div class="pg ar">' + ''.join(ent(e) for e in ex[4:]) +
          f'<div class="cs ar">المؤهلات العلمية</div><div class="ce ar"><div class="r"><span>{E(ed["degree_ar"])}</span><span>{E(ed["dates"])}</span></div><div class="co">{E(ed["school_ar"])}، المملكة العربية السعودية</div></div>'
          f'<div class="cs ar">الشهادات</div><div class="ce ar"><ul>{certs}</ul></div>'
          f'<div class="cs ar">المهارات</div><div class="cp ar">{E(" · ".join(A["skills_all_ar"]))}</div></div>')
    return f'<div class="cvs" id="cva">{p1}{p2}</div>'

# ---------------------------------------------------------------- captions
def blue(lines): return '<div class="cb">' + ''.join(f'<div>{ltr(l)}</div>' for l in lines) + '</div>'
def lst(lines, dark=False, bullets=True):
    o = ''
    for l in lines:
        nb = l.startswith('-'); t = l[1:] if nb else l
        o += f'<div class="yl{" bl" if dark else ""}"><span>{"" if (nb or not bullets) else "• "}{ltr(t)}</span></div>'
    return o

NAV = ''.join(f'<div class="it{" on" if n == "home" else ""}">{ic(n, "#111" if n == "home" else "#5e6670", 46)}{lab}{"<span class=bd>%s</span>" % bd if bd else ""}</div>'
              for n, lab, bd in (('home', 'Home', ''), ('net', 'My Network', ''), ('post', 'Post', ''), ('bell', 'Notifications', '2'), ('jobs', 'Jobs', '')))

page_body = f'''
<div id="tb"><span class="bk">{ic("back", s=48)}</span><div class="sr">Search</div></div>
<div class="vw" id="vw">{feed_before()}{feed_after()}</div>
<div id="nv">{NAV}</div>
{cv_en()}{cv_ar()}
<div class="pgb" id="pgb">1 of 2</div>
<div class="cap" id="c1" style="top:1010px">{blue(C['c1'])}</div>
<div class="cap" id="c2" style="top:760px"><div class="tagy" id="c2t">{ltr(C['tag'])}</div><div id="c2l">{lst(C['list'])}</div></div>
<div class="cap" id="c3" style="top:1000px">{lst([C['cv_en']], True, False)}</div>
<div class="cap" id="c4" style="top:1000px">{lst(C['ats'], True)}</div>
<div class="cap" id="c5" style="top:1000px">{lst([C['cv_ar']], True, False)}</div>
<div id="endc"><span class="mk">N</span><b class="ltr">NA<i class="gd"></i>RESUME</b><i>CV &amp; LINKEDIN STUDIO</i></div>
<div id="grain"></div>'''

# ---------------------------------------------------------------- timeline
anch = json.load(open('anchors.json')) if os.path.exists('anchors.json') else {}
def a(k, d=0): return anch.get(k, d)
VH = 1655
mx = max(0, a('feedH', 6500) - VH)
def pos(k, off=0): return -min(mx, max(0, a(k) + off))

X('gsap.set(["#fa","#cve","#cva","#pgb","#c1","#c2","#c3","#c4","#c5","#endc"],{opacity:0});')
X('gsap.set("#cve,#cva",{y:0});')
X('gsap.set("#fa",{opacity:0});')
# 0 · before
X(f'tl.fromTo("#fb",{{y:0}},{{y:-60,duration:{T_CUT},ease:"none"}},0);')
X('tl.fromTo("#fb",{opacity:0},{opacity:1,duration:.25,ease:"power2.out",immediateRender:false},0);')
X('tl.fromTo("#c1",{opacity:0,y:40,scale:.9},{opacity:1,y:0,scale:1,duration:.5,ease:"back.out(1.8)",immediateRender:false},.5);')
X(f'tl.to("#c1",{{opacity:0,y:-20,duration:.25}},{T_CUT - .3:.3f});')
S(.5, 'tick.wav', -20); S(.05, 'paper.wav', -26)
# cut to the finished account
X(f'tl.set("#fb",{{opacity:0}},{T_CUT:.3f});')
X(f'tl.fromTo("#fa",{{opacity:0,scale:1.04}},{{opacity:1,scale:1,duration:.3,ease:"power3.out",immediateRender:false}},{T_CUT:.3f});')
S(T_CUT, 'light.wav', -22)
# scroll plan
t = T_CUT
X(f'tl.fromTo("#fa",{{y:0}},{{y:-70,duration:2.8,ease:"none",immediateRender:false}},{t:.3f});')
def go(t0, y, d=.7): X(f'tl.to("#fa",{{y:{y:.0f},duration:{d},ease:"power2.inOut"}},{t0:.3f});')
go(6.4, pos('about', -30), 1.1)
X(f'tl.to("#fa",{{y:{pos("about", -30) - 40:.0f},duration:3.0,ease:"none"}},7.6);')
go(10.8, pos('activity', -30), 1.0)
go(12.4, pos('exp', -30), .8)
for i in range(6): go(13.4 + i * 1.35, pos(f'e{i}', -50), .6)
go(21.6, pos('edu', -30), .8)
go(23.2, pos('lic', -30), .8)
go(25.0, pos('skills', -30), .9)
X('tl.to("#fa",{y:"-=40",duration:1.5,ease:"none"},26.0);')
# captions
X(f'tl.fromTo("#c2",{{opacity:0}},{{opacity:1,duration:.1,immediateRender:false}},8.7);')
X('tl.fromTo("#c2t",{scale:.6},{scale:1,duration:.35,ease:"back.out(2.4)",immediateRender:false},8.7);')
X('tl.fromTo("#c2l .yl",{opacity:0,scale:.82,y:18},{opacity:1,scale:1,y:0,duration:.32,ease:"back.out(2.2)",stagger:.5,immediateRender:false},9.2);')
for i in range(len(C['list'])): S(9.2 + i * .5, 'tick.wav', -23)
X('tl.to("#c2",{opacity:0,y:-30,duration:.35},23.3);')
# CV english
def cut(t0, sel_in, sel_out):
    X(f'tl.set("{sel_out}",{{opacity:0}},{t0:.3f});')
    X(f'tl.fromTo("{sel_in}",{{opacity:0}},{{opacity:1,duration:.2,ease:"power2.out",immediateRender:false}},{t0:.3f});')
X(f'tl.to(["#tb","#nv"],{{opacity:0,duration:.1}},{T_CVE:.3f});')
X(f'tl.set("#fa",{{opacity:0}},{T_CVE:.3f});')
X(f'tl.fromTo("#cve",{{opacity:0,scale:1.04}},{{opacity:1,scale:1,duration:.3,ease:"power3.out",immediateRender:false}},{T_CVE:.3f});')
X(f'tl.fromTo("#pgb",{{opacity:0}},{{opacity:1,duration:.2,immediateRender:false}},{T_CVE + .2:.3f});')
S(T_CVE, 'light.wav', -22)
X(f'tl.to("#cve",{{y:-1250,duration:{T_CVA - T_CVE - .6:.2f},ease:"sine.inOut"}},{T_CVE + .5:.3f});')
X(f'tl.set("#pgb",{{textContent:"2 of 2"}},{T_CVE + 2.2:.3f});')
X(f'tl.fromTo("#c3",{{opacity:0,scale:.85}},{{opacity:1,scale:1,duration:.35,ease:"back.out(2)",immediateRender:false}},{T_CVE + .5:.3f});')
X(f'tl.to("#c3",{{opacity:0,duration:.25}},{T_CVE + 2.0:.3f});'); S(T_CVE + .5, 'tick.wav', -20)
X(f'tl.fromTo("#c4 .yl",{{opacity:0,scale:.82,y:18}},{{opacity:1,scale:1,y:0,duration:.32,ease:"back.out(2.2)",stagger:.45,immediateRender:false}},{T_CVE + 2.3:.3f});')
X(f'tl.set("#c4",{{opacity:1}},{T_CVE + 2.3:.3f});')
for i in range(3): S(T_CVE + 2.3 + i * .45, 'tick.wav', -22)
X(f'tl.to("#c4",{{opacity:0,duration:.25}},{T_CVA - .4:.3f});')
# CV arabic
X(f'tl.set("#cve",{{opacity:0}},{T_CVA:.3f});')
X(f'tl.fromTo("#cva",{{opacity:0,scale:1.04}},{{opacity:1,scale:1,duration:.3,ease:"power3.out",immediateRender:false}},{T_CVA:.3f});')
X(f'tl.set("#pgb",{{textContent:"1 of 2"}},{T_CVA:.3f});'); X(f'tl.set("#pgb",{{textContent:"2 of 2"}},{T_CVA + 2.2:.3f});')
S(T_CVA, 'light.wav', -22)
X(f'tl.to("#cva",{{y:-1250,duration:{T_END - T_CVA - .8:.2f},ease:"sine.inOut"}},{T_CVA + .5:.3f});')
X(f'tl.fromTo("#c5",{{opacity:0,scale:.85}},{{opacity:1,scale:1,duration:.35,ease:"back.out(2)",immediateRender:false}},{T_CVA + .5:.3f});')
X(f'tl.to("#c5",{{opacity:0,duration:.25}},{T_CVA + 2.6:.3f});'); S(T_CVA + .5, 'tick.wav', -20)
# end card
X(f'tl.to("#endc",{{opacity:1,duration:.5,ease:"power2.inOut"}},{T_END:.3f});')
X(f'tl.fromTo("#endc > *",{{y:24,opacity:0}},{{y:0,opacity:1,duration:.6,ease:"back.out(1.6)",stagger:.12,immediateRender:false}},{T_END + .2:.3f});')
S(T_END + .3, 'ding.wav', -22)
X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')

CSS = open('v12.css', encoding='utf8').read()
page = f'''<!doctype html>
<html lang="ar" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/vendor/gsap.min.js"></script>
<style>
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-400.woff2"); font-weight:400; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-500.woff2"); font-weight:500; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-700.woff2"); font-weight:700; }}
@font-face {{ font-family:"Main"; src:url("assets/fonts/Tajawal-800.woff2"); font-weight:800; }}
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
{page_body}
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

if '--nomeasure' not in sys.argv:
    r = subprocess.run(['node', 'measure.js'], capture_output=True, text=True)
    if r.returncode == 0:
        new = json.loads(r.stdout.strip().splitlines()[-1])
        if new != anch:
            json.dump(new, open('anchors.json', 'w'))
            os.execv(sys.executable, [sys.executable, 'build_v12.py', '--nomeasure'])
    else:
        print('measure failed', r.stderr[-300:])
print('DUR', DUR, '| sfx', len(sfx))
print('scenes at', [round(x, 2) for x in (0, T_CUT, T_CVE, T_CVA, T_END, T_END)])
