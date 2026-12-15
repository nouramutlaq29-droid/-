# -*- coding: utf-8 -*-
"""NA·RESUME — 2027 ad, v4. Editorial typography motion + real CV pages. Writes index.html and sfx.json.
Reviews: put the client's ORIGINAL screenshots in assets/reviews/ (png/jpg/webp, sorted by name). Nothing is generated."""
import glob, json, os, html, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape

# ---------------------------------------------------------------- reviews + timeline
REV = sorted(f for f in glob.glob('assets/reviews/*') if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))
NREV = len(REV) if REV else 3
PER = 1.9 if NREV <= 3 else 1.6 if NREV == 4 else 1.4
CONTACT = os.environ.get('CONTACT', '')           # contact line for the closing card (handle / WhatsApp)
T1, T2, T3, T4 = 0.0, 3.6, 7.4, 12.7
T5 = round(T4 + .5 + PER * NREV + .3, 2)           # closing card starts
T6 = T5
DUR = round(T5 + 5.2, 2)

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

# ---------------------------------------------------------------- CV pages (real content, sample person)
def page_ar():
    return '''<div class="page ar" dir="rtl">
<div class="ats"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#B08D57" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>ATS</div>
<div class="hd"><div class="hl"></div><div class="nm">ريم السبيعي</div><div class="tt">مديرة مشاريع · تقنية المعلومات</div>
<div class="ct"><span>الرياض، المملكة العربية السعودية</span><i></i><span dir="ltr">name@email.com</span><i></i><span dir="ltr">linkedin.com/in/name</span></div></div>
<div class="sec"><h4>الملخص المهني<b class="u"></b></h4><p>مديرة مشاريع بخبرة 8 سنوات في قيادة المشاريع الرقمية وتسليمها ضمن الوقت والميزانية، مع سجل واضح في تحسين الكفاءة التشغيلية وبناء فرق عالية الأداء.</p></div>
<div class="sec"><h4>الخبرات المهنية<b class="u"></b></h4>
<div class="jr"><b>مديرة مشاريع أولى</b><span>2021 – الآن</span></div><div class="co">شركة التقنية المتقدمة</div>
<ul><li>قيادة 12 مشروعاً رقمياً بميزانيات تتجاوز 20 مليون ريال.</li><li>خفض زمن التسليم بنسبة 25% عبر تطبيق منهجية Agile.</li></ul>
<div class="jr"><b>مديرة مشاريع</b><span>2018 – 2021</span></div><div class="co">مجموعة الأفق للاستشارات</div>
<ul><li>إدارة محفظة مشاريع التحول الرقمي لعملاء من القطاعين الحكومي والخاص.</li><li>تدريب وتطوير فريق من 9 مختصين.</li></ul></div>
<div class="sec"><h4>التعليم<b class="u"></b></h4><div class="jr"><b>بكالوريوس نظم المعلومات الإدارية</b><span>2017</span></div><div class="co">جامعة الملك سعود</div></div>
<div class="sec"><h4>المهارات<b class="u"></b></h4><p>إدارة المشاريع (PMP) · Agile / Scrum · تحليل البيانات · إدارة أصحاب المصلحة · Microsoft Project</p></div>
<div class="sec"><h4>اللغات<b class="u"></b></h4><p>العربية (لغة أم) · الإنجليزية (طلاقة)</p></div></div>'''

def page_en():
    return '''<div class="page en" dir="ltr">
<div class="hd"><div class="nm">Reem Alsubaie</div><div class="tt">Project Manager · Information Technology</div>
<div class="ct"><span>Riyadh, Saudi Arabia</span><i></i><span>name@email.com</span><i></i><span>linkedin.com/in/name</span></div></div>
<div class="sec"><h4>PROFILE<b class="u"></b></h4><p>Project manager with 8 years of experience leading digital programmes and delivering them on time and on budget, with a clear record of improving operational efficiency and building high-performing teams.</p></div>
<div class="sec"><h4>EXPERIENCE<b class="u"></b></h4>
<div class="jr"><b>Senior Project Manager</b><span>2021 – Present</span></div><div class="co">Advanced Technology Company</div>
<ul><li>Led 12 digital projects with combined budgets above SAR 20M.</li><li>Cut delivery time by 25% by introducing an Agile delivery model.</li></ul>
<div class="jr"><b>Project Manager</b><span>2018 – 2021</span></div><div class="co">Horizon Consulting Group</div>
<ul><li>Managed a digital-transformation portfolio for government and private-sector clients.</li><li>Coached and developed a team of 9 specialists.</li></ul></div>
<div class="sec"><h4>EDUCATION<b class="u"></b></h4><div class="jr"><b>B.Sc. Management Information Systems</b><span>2017</span></div><div class="co">King Saud University</div></div>
<div class="sec"><h4>SKILLS<b class="u"></b></h4><p>Project Management (PMP) · Agile / Scrum · Data Analysis · Stakeholder Management · Microsoft Project</p></div>
<div class="sec"><h4>LANGUAGES<b class="u"></b></h4><p>Arabic (native) · English (fluent)</p></div></div>'''

def page_letter():
    return '''<div class="page ar letter" dir="rtl">
<div class="hd"><div class="nm" style="font-size:38px">ريم السبيعي</div><div class="ct" style="margin-top:10px"><span>الرياض</span><i></i><span dir="ltr">name@email.com</span></div></div>
<p class="dt">15 يناير 2027</p>
<p class="to">السادة / إدارة الموارد البشرية المحترمين</p>
<p class="sub"><b>الموضوع:</b> التقدم لوظيفة مدير مشاريع</p>
<p>تحية طيبة وبعد،</p>
<p>يسرّني التقدم لوظيفة مدير مشاريع لديكم، وأرفق سيرتي الذاتية التي تعكس خبرتي في قيادة المشاريع الرقمية وتسليمها بنجاح.</p>
<p>على مدى ثماني سنوات، قدت فرقاً متعددة التخصصات وحققت نتائج قابلة للقياس، من تقليص مدة التسليم إلى رفع رضا أصحاب المصلحة، وأتطلع إلى نقل هذه الخبرة إلى مؤسستكم.</p>
<p>يسعدني أن أحظى بفرصة لقائكم لمناقشة كيف يمكنني الإسهام في أهدافكم خلال المرحلة القادمة. شاكرة لكم وقتكم واهتمامكم.</p>
<p class="cl">وتفضلوا بقبول فائق التحية والتقدير،</p><p class="sg">ريم السبيعي</p></div>'''


scenes, sid_i = [], 0
def scene(t0, t1, kind, inner, fade=True, z=None, photo=None):
    global sid_i
    sid = f's{sid_i}'; sid_i += 1
    z = z if z is not None else 10 + sid_i
    cls = 'dk' if kind == 'dark' else 'pp' if kind == 'paper' else 'pa'
    ph = f'<div class="ph" id="{sid}-ph" style="background-image:url(assets/photos/{photo[0]})"></div><div class="shade" style="background:{photo[1]}"></div>' if photo else ''
    scenes.append(f'<div id="{sid}" class="clip {cls}" data-start="{t0:.2f}" data-duration="{t1 - t0:.2f}" style="z-index:{z}"><div class="bg">{ph}</div><div class="stage"><div class="drift" id="{sid}-dr">{inner}</div></div></div>')
    if fade and t0 > 0:
        X(f'tl.fromTo("#{sid} .stage",{{opacity:0,scale:.975}},{{opacity:1,scale:1,duration:.55,ease:"power2.out",immediateRender:false}},{t0:.3f});')
        X(f'tl.fromTo("#{sid} .bg",{{opacity:0}},{{opacity:1,duration:.55,ease:"power1.out",immediateRender:false}},{t0:.3f});')
        X(f'tl.set("#{sid} .stage,#{sid} .bg",{{opacity:0}},0);')
    X(f'tl.fromTo("#{sid}-dr",{{scale:1,y:0}},{{scale:1.04,y:-14,duration:{t1 - t0:.2f},ease:"none",immediateRender:false}},{t0:.3f});')
    if photo: X(f'tl.fromTo("#{sid}-ph",{{scale:1.14,xPercent:0}},{{scale:1.0,xPercent:-2,duration:{t1 - t0:.2f},ease:"none",immediateRender:false}},{t0:.3f});')
    return sid

# ---- 1 · hook (dark, real desk photo pushing in)
s = 's0'
inner = f"""<div class="blk" style="top:560px">{lines(s + 'a', [('سنة جديدة..', 'bold128 sm110'), ('فرص وظيفية جديدة', 'mid300')])}</div>
<div class="blk" style="top:1010px">{lines(s + 'b', [('هل سيرتك الذاتية', 'mid300 sm76'), ('*جاهزة؟*', 'bold180')])}</div>
<i class="hair" id="{s}-h" style="top:965px;left:480px;width:120px"></i>"""
scene(T1, T2, 'dark', inner, fade=False, photo=('desk3.jpg', 'linear-gradient(180deg,rgba(11,11,10,.72),rgba(11,11,10,.86))'))
rev('#s0a', .25, 1.0, .1); S(.3, 'paper.wav', -26)
draw('#s0-h', 1.4, .7, 'center')
rev('#s0b', 1.5, 1.0, .1); S(1.65, 'tick.wav', -20)
out('#s0a', T2 - .7, .5); out('#s0b', T2 - .7, .5); X(f'tl.to("#s0-h",{{opacity:0,duration:.3}},{T2 - .7:.3f});')

# ---- 2 · the need (paper, real desk photo)
s = 's1'
inner = f"""<div class="blk" style="top:540px">
{lines(s + 'a', [('مع بداية السنة، الشركات', 'sm400'), ('تستعد لاحتياجاتها الوظيفية', 'sm400')])}
<div style="height:80px"></div>
{lines(s + 'b', [('لا تخلي سيرتك', 'mid300'), ('آخر شيء', 'bold128'), ('*تفكر فيه*', 'mid300')])}</div>
<i class="hair" id="{s}-h" style="top:1330px;left:480px;width:120px"></i>"""
scene(T2, T3, 'paper', inner, photo=('desk1.jpg', 'linear-gradient(180deg,rgba(236,229,216,.82),rgba(228,220,205,.88))'))
t = T2
rev('#s1a', t + .45, .9, .08); rev('#s1b', t + 1.4, 1.0, .1); S(t + 1.5, 'tick.wav', -20)
draw('#s1-h', t + 2.5, .7, 'center')
for k in 'ab': out(f'#s1{k}', T3 - .7, .5)
X(f'tl.to("#s1-h",{{opacity:0,duration:.3}},{T3 - .7:.3f});')

# ---- 3+4 · one laptop scene: CV on screen, then the client reviews on the same screen
s = 's2'
cards = ''
for i in range(NREV):
    body = f'<img src="{REV[i]}" alt=""/>' if REV else f'<div class="rvph ltr"><span>REVIEW 0{i + 1}</span></div>'
    cards += f'<div class="rvm" id="{s}-r{i}">{body}</div>'
inner = f"""<div class="glow"></div>
<div class="persp"><div class="rig" id="{s}-rig">
 <div class="lid"><i class="cam-dot"></i>
  <div class="scr" id="{s}-scr">
   <div class="vw" id="{s}-vw"><div class="tb"><i></i><i></i><i></i><span class="ltr">CV.pdf</span></div>
     <div class="pgv" id="{s}-pa"><div class="pgi" id="{s}-pai">{page_ar()}</div></div>
     <div class="pgv" id="{s}-pe"><div class="pgi" id="{s}-pei">{page_en()}</div></div>
   </div>
   <div class="chat" id="{s}-chat"><div class="ch"><span class="av">N</span><div><b class="ltr">NA·RESUME</b><small>آراء العملاء</small></div><em class="ltr" id="{s}-c"></em></div>
     <div class="cb">{cards}</div></div>
   <div class="gl"></div>
  </div></div>
 <div class="base"><i></i></div><div class="shd"></div>
</div></div>
<div class="blk" style="top:262px" id="{s}-ta">{lines(s + 'a', [('خلّ سيرتك الذاتية', 'mid300 sm76'), ('تعكس *خبراتك* باحترافية', 'mid300 sm76')])}</div>
<div class="blk" style="top:262px" id="{s}-tb">{lines(s + 'b', [('ومتوافقة مع أنظمة', 'mid300 sm76'), ('*ATS*', 'bold150')])}</div>
<div class="blk" style="top:262px" id="{s}-tc">{lines(s + 'c', [('آراء عملائنا', 'mid300 sm90')])}</div>"""
scene(T3, T5 + .6, 'dark', inner, z=20)
rig = f'#{s}-rig'
t = T3
# laptop rises into place
fm(rig, 'opacity:0,y:340,rotationX:26,scale:.94,transformPerspective:1700', 'opacity:1,y:0,rotationX:0,scale:1', t + .1, 1.5, 'expo.out'); S(t + .2, 'place.wav', -20)
fm(f'#{s}-pa', 'opacity:1', 'opacity:1', 0, .01)
X(f'tl.set("#{s}-pe,#{s}-chat",{{opacity:0}},0);')
rev(f'#{s}a', t + .55, .95, .08); S(t + .65, 'tick.wav', -22)
# camera pushes into the screen while the page scrolls
X(f'tl.to("{rig}",{{scale:1.42,y:-20,duration:1.9,ease:"power2.inOut"}},{t + 1.3:.3f});')
X(f'tl.fromTo("#{s}-pai",{{y:0}},{{y:-280,duration:2.6,ease:"power1.inOut",immediateRender:false}},{t + 1.4:.3f});')
# ATS
t2 = t + 2.7
out(f'#{s}a', t2 - .35, .5)
rev(f'#{s}b', t2 + .3, .95, .12); S(t2 + .35, 'tick.wav', -22)
X(f'tl.set("#{s}-pai .u",{{scaleX:0,transformOrigin:"right 50%"}},0);')
X(f'tl.to("#{s}-pai .u",{{scaleX:1,duration:.6,ease:"power3.inOut",stagger:.1}},{t2 + .6:.3f});')
S(t2 + .9, 'light.wav', -26)
# Arabic CV -> English CV (same screen)
t3 = t + 3.5
X(f'tl.to("#{s}-pa",{{opacity:0,duration:.45}},{t3:.3f});')
X(f'tl.fromTo("#{s}-pe",{{opacity:0}},{{opacity:1,duration:.45,immediateRender:false}},{t3:.3f});')
X(f'tl.fromTo("#{s}-pei",{{y:-80}},{{y:-300,duration:1.4,ease:"power1.inOut",immediateRender:false}},{t3:.3f});')
# switch the screen to the messages window
tr = T4 - .15
out(f'#{s}b', tr - .1, .5)
X(f'tl.to("#{s}-vw",{{opacity:0,duration:.35}},{tr:.3f});')
X(f'tl.to("#{s}-chat",{{opacity:1,duration:.45}},{tr + .05:.3f});')
X(f'tl.to("{rig}",{{scale:1.12,y:0,duration:1.2,ease:"power2.inOut"}},{tr - .2:.3f});')
rev(f'#{s}c', tr + .35, .9); S(tr + .4, 'tick.wav', -22)
for i in range(NREV):
    ti = T4 + .5 + i * PER
    fm(f'#{s}-r{i}', 'opacity:0,y:110,scale:.96', 'opacity:1,y:0,scale:1', ti, .8, 'expo.out'); S(ti + .05, 'paper.wav', -26)
    if i + 1 < NREV: X(f'tl.to("#{s}-r{i}",{{opacity:0,y:-60,duration:.4,ease:"power2.in"}},{ti + PER - .4:.3f});')
    X(f'tl.set("#{s}-c",{{textContent:"0{i + 1} / 0{NREV}"}},{ti:.3f});')
    X(f'tl.fromTo("#{s}-r{i} > *",{{scale:1}},{{scale:1.035,duration:{PER:.2f},ease:"none",immediateRender:false}},{ti:.3f});')
X(f'tl.to("#{s}-r{NREV - 1}",{{opacity:0,duration:.35}},{T5 - .35:.3f});')
out(f'#{s}c', T5 - .6, .45)

# ---- 5 · call to action (paper, wipes up)
s = 's3'
WORD = 'NA·RESUME'
wl = ''.join(f'<span class="wm"><span class="wi" id="{s}-w{i}">{"<i class=gd></i>" if ch == "·" else ch}</span></span>' for i, ch in enumerate(WORD))
ctext = E(CONTACT) if CONTACT else 'وسيلة التواصل هنا'
inner = f"""<svg class="sqo" viewBox="0 0 250 250"><rect id="{s}-ol" x="1.5" y="1.5" width="247" height="247" fill="none" stroke="#B08D57" stroke-width="3"/></svg>
<div class="sq" id="{s}-sq"><span id="{s}-n">N</span></div>
<div class="wmk ltr">{wl}</div>
<div class="tag ltr"><span id="{s}-tg"></span></div>
<div class="blk" style="top:1000px">{lines(s + 'c', [('استعد لفرصتك القادمة..', 'mid300 sm64'), ('وابدأ بسيرة ذاتية تليق بطموحك', 'bold68')])}</div>
<div class="pill" id="{s}-pl"><span class="{'' if CONTACT else 'phc'}">{ctext}</span></div>"""
scene(T5, DUR, 'paper2', inner, fade=False, z=60)
X(f'tl.set("#{s}",{{clipPath:"inset(100% 0 0 0)"}},0);')
X(f'tl.to("#{s}",{{clipPath:"inset(0% 0 0 0)",duration:.9,ease:"power3.inOut"}},{T5:.3f});')
X(f'tl.fromTo("#{s}-dr",{{y:90}},{{y:0,duration:1.1,ease:"power3.out",immediateRender:false}},{T5:.3f});')
t = T5 + .35
X(f'tl.set("#{s}-ol",{{strokeDasharray:1000,strokeDashoffset:1000}},0);')
X(f'tl.to("#{s}-ol",{{strokeDashoffset:0,duration:.55,ease:"power2.inOut"}},{t:.3f});')
fm(f'#{s}-sq', 'opacity:0', 'opacity:1', t + .45, .35, 'power2.out'); S(t + .45, 'place.wav', -20)
fm(f'#{s}-n', 'opacity:0,y:36', 'opacity:1,y:0', t + .65, .65, 'expo.out')
X(f'tl.to("#{s}-ol",{{opacity:0,duration:.35}},{t + .9:.3f});')
for i, ch in enumerate(WORD):
    if ch == '·': fm(f'#{s}-w{i}', 'opacity:0,scale:0', 'opacity:1,scale:1', t + 1.15, .3, 'back.out(3)')
    else: fm(f'#{s}-w{i}', 'yPercent:115', 'yPercent:0', t + .9 + i * .045, .65, 'power4.out')
S(t + 1.15, 'ding.wav', -20)
tag = 'CV & LINKEDIN STUDIO'
X(f'const tgT={json.dumps(tag)};const tgQ={{v:0}};tl.fromTo(tgQ,{{v:0}},{{v:{len(tag)},duration:.7,ease:"none",immediateRender:false,onUpdate:()=>{{document.getElementById("{s}-tg").textContent=tgT.slice(0,Math.round(tgQ.v))}}}},{t + 1.4:.3f});')
rev(f'#{s}c', t + 1.9, .95, .1)
fm(f'#{s}-pl', 'opacity:0,y:30', 'opacity:1,y:0', t + 2.8, .8, 'expo.out'); S(t + 2.85, 'tick.wav', -20)

HUD = '<div id="hud" class="ltr">NA<i class="gd"></i>RESUME<span> — 2027</span></div>'
X(f'tl.set("#hud",{{color:"#B08D57"}},0);')
for tt, col in ((T2 - .1, '#6B5638'), (T3 - .1, '#B08D57')):
    X(f'tl.to("#hud",{{color:"{col}",duration:.5}},{tt:.3f});')
X(f'tl.to("#hud",{{opacity:0,duration:.4}},{T5:.3f});')
X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')
CSS = open('v4.css', encoding='utf8').read()
page = f'''<!doctype html>
<html lang="ar" dir="rtl" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/vendor/gsap.min.js"></script>
<style>
@font-face {{ font-family:"Main"; src:url("assets/fonts/Alexandria.ttf"); font-weight:100 1000; }}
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
<div id="vig" style="z-index:190"></div>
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
print('DUR', DUR, '| reviews:', f'{len(REV)} real images' if REV else '3 empty slots', '| sfx', len(sfx))
print('scenes at', [round(x, 2) for x in (T1, T2, T3, T4, T5, T6)])
