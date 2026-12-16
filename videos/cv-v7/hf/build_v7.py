# -*- coding: utf-8 -*-
"""NA·RESUME — 2027 ad, v5. Editorial typography motion + real CV pages. Writes index.html and sfx.json.
Reviews: put the client's ORIGINAL screenshots in assets/reviews/ (png/jpg/webp, sorted by name). Nothing is generated."""
import glob, json, os, html, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape

# ---------------------------------------------------------------- reviews + timeline
REV = sorted(f for f in glob.glob('assets/reviews/*') if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))
NREV = len(REV) if REV else 3
PER = 1.6 if NREV <= 3 else 1.3
CONTACT = os.environ.get('CONTACT', 'اطلبي الآن عبر الخاص')           # contact line for the closing card (handle / WhatsApp)
T1, T2, T3, T4 = 0.0, 2.8, 10.0, 13.6
T5 = round(T4 + .5 + PER * NREV + .2, 2)           # closing card starts
T6 = T5
DUR = round(T5 + 4.9, 2)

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
def scene(t0, t1, inner, z=None, fade=True):
    global sid_i
    sid = f's{sid_i}'; sid_i += 1
    z = z if z is not None else 10 + sid_i
    scenes.append(f'<div id="{sid}" class="clip" data-start="{t0:.2f}" data-duration="{t1 - t0:.2f}" style="z-index:{z}"><div class="stage" id="{sid}-st">{inner}</div></div>')
    if fade and t0 > 0:
        X(f'tl.set("#{sid}-st",{{opacity:0}},0);')
        X(f'tl.fromTo("#{sid}-st",{{opacity:0,scale:.97,filter:"blur(8px)"}},{{opacity:1,scale:1,filter:"blur(0px)",duration:.5,ease:"power2.out",immediateRender:false}},{t0:.3f});')
    return sid

def hl(sid, rows):
    """headline rows [(text)] ; *word* gets the gold highlighter swash that grows from the right"""
    o = ''
    for txt in rows:
        ws = ' '.join(
            (f'<span class="w hlw"><i class="sw"></i><b>{E(w[1:-1])}</b></span>' if w.startswith('*') else f'<span class="w{" ltr" if w.isascii() else ""}">{E(w)}</span>')
            for w in grp(txt.replace('* ', '*').replace(' *', ' *')) ) if False else ' '.join(
            (f'<span class="w hlw"><i class="sw"></i><b>{E(w[1:-1])}</b></span>' if w.startswith('*') else f'<span class="w{" ltr" if w.isascii() else ""}">{E(w)}</span>') for w in txt.split())
        o += f'<div class="ln hd1">{ws}</div>'
    return f'<div class="blk" id="{sid}" style="top:250px">{o}</div>'
def hl_in(sid, t, d=.8):
    rev('#' + sid, t, d, .07)
    X(f'tl.set("#{sid} .sw",{{scaleX:0,transformOrigin:"right 50%"}},0);')
    X(f'tl.to("#{sid} .sw",{{scaleX:1,duration:.55,ease:"power3.inOut"}},{t + .55:.3f});')
def hl_out(sid, t): out('#' + sid, t, .45)
def pill(i, txt): return f'<div class="pl" id="{i}"><span>{txt}</span></div>'

# ---- one laptop scene for the whole first part: hook -> 3 mistakes -> reviews
s = 's0'
TIPS = [(['تصميم معقّد', 'بأعمدة وجداول'], 'خلّيه بسيط يقرأه <b class="ltr">ATS</b>', 'hb1'),
        (['ملخص عام', 'بدون إنجازات'], 'اكتبي إنجازاتك <b>بالأرقام</b>', 'hb2'),
        (['نفس السيرة', 'لكل الوظائف'], 'عدّلي الكلمات <b>حسب الوظيفة</b>', 'hb3')]
TS = [2.8, 6.4, 10.0]
cards = ''
for i in range(NREV):
    body = f'<img src="{REV[i]}" alt=""/>' if REV else f'<div class="rvph ltr"><span>REVIEW 0{i + 1}</span></div>'
    cards += f'<div class="rvm" id="{s}-r{i}">{body}</div>'
heads = hl(s + 'h', ['3 أخطاء في سيرتك', 'تخلي *التوظيف* يتجاوزها'])
for k, (h, p, _) in enumerate(TIPS):
    heads += hl(s + f'm{k}', h) + f'<div class="stp" id="{s}-st{k}"><span>الخطأ <b>{k + 1}</b> / 3</span></div>' + pill(s + f'-p{k}', p)
heads += hl(s + 'c', ['آراء *عملائنا*'])
inner = f"""{heads}
<div class="persp"><div class="rig" id="{s}-rig">
 <div class="lid"><div class="scr" id="{s}-scr">
   <div class="vw" id="{s}-vw"><div class="tb"><i></i><i></i><i></i><span class="ltr">CV.pdf</span></div>
     <div class="pgv" id="{s}-pa"><div class="pgi" id="{s}-pai">{page_ar()}<i class="hb hb1"></i><i class="hb hb2"></i><i class="hb hb3"></i></div></div></div>
   <div class="chat" id="{s}-chat"><div class="ch"><span class="av">N</span><div><b class="ltr">NA·RESUME</b><small>آراء العملاء</small></div><em class="ltr" id="{s}-c"></em></div><div class="cb">{cards}</div></div>
 </div></div>
 <div class="base"></div></div></div>"""
scene(T1, T5 + .4, inner, z=20, fade=False)
rig = f'#{s}-rig'
X(f'tl.set("#{s}-chat",{{opacity:0}},0);')
for k in range(3): X(f'tl.set("#{s}m{k},#{s}-st{k},#{s}-p{k}",{{opacity:0}},0);')
X(f'tl.set("#{s}c",{{opacity:0}},0);')
# HOOK — text is on screen from the very first frame; only the highlighter draws
X(f'tl.set("#{s}h .sw",{{scaleX:0,transformOrigin:"right 50%"}},0);')
X(f'tl.to("#{s}h .sw",{{scaleX:1,duration:.5,ease:"power3.inOut"}},.25);')
fm(rig, 'scale:.94,y:60', 'scale:1,y:0', 0, 1.0, 'expo.out'); S(.05, 'place.wav', -20)
X(f'tl.fromTo("#{s}-pai",{{y:0}},{{y:-40,duration:2.4,ease:"power1.inOut",immediateRender:false}},.3);')
S(.3, 'tick.wav', -22)
X(f'tl.to("{rig}",{{scale:1.17,y:-20,duration:1.2,ease:"power2.inOut"}},1.6);')
X(f'tl.to("#{s}h .w",{{yPercent:-150,duration:.45,ease:"power3.in",stagger:.04}},{TS[0] - .5:.3f});')
# MISTAKES
scroll = [0, 0, -190]
for k, (h, p, hb) in enumerate(TIPS):
    t = TS[k]
    X(f'tl.set("#{s}m{k}",{{opacity:1}},{t:.3f});')
    rev(f'#{s}m{k}', t, .7, .06)
    X(f'tl.set("#{s}m{k} .sw",{{scaleX:0,transformOrigin:"right 50%"}},0);')
    X(f'tl.to("#{s}m{k} .sw",{{scaleX:1,duration:.5,ease:"power3.inOut"}},{t + .45:.3f});')
    fm(f'#{s}-st{k}', 'opacity:0,y:20,scale:.94', 'opacity:1,y:0,scale:1', t + .2, .5, 'back.out(1.4)'); S(t + .25, 'tick.wav', -22)
    X(f'tl.to("#{s}-pai",{{y:{scroll[k]},duration:.7,ease:"power2.inOut"}},{t:.3f});')
    X(f'tl.set("#{s}-pai .{hb}",{{opacity:0,scale:.96}},0);')
    X(f'tl.to("#{s}-pai .{hb}",{{opacity:1,scale:1,duration:.5,ease:"power2.out"}},{t + .8:.3f});'); S(t + .85, 'light.wav', -26)
    fm(f'#{s}-p{k}', 'opacity:0,y:30,scale:.94', 'opacity:1,y:0,scale:1', t + 1.5, .55, 'back.out(1.4)'); S(t + 1.55, 'ding.wav', -26)
    te = t + 3.1
    out(f'#{s}m{k}', te, .4)
    X(f'tl.to("#{s}-st{k},#{s}-p{k},#{s}-pai .{hb}",{{opacity:0,duration:.3}},{te:.3f});')
# REVIEWS — same screen turns into the messages window
tr = T4 - .1
X(f'tl.to("#{s}-vw",{{opacity:0,duration:.3}},{tr:.3f});')
X(f'tl.to("#{s}-chat",{{opacity:1,duration:.4}},{tr + .05:.3f});')
X(f'tl.to("{rig}",{{scale:1.2,y:-10,duration:.9,ease:"power2.inOut"}},{tr - .2:.3f});')
X(f'tl.set("#{s}c",{{opacity:1}},{tr + .1:.3f});'); hl_in(s + 'c', tr + .15, .7); S(tr + .2, 'tick.wav', -22)
for i in range(NREV):
    ti = T4 + .5 + i * PER
    fm(f'#{s}-r{i}', 'opacity:0,y:90,scale:.96', 'opacity:1,y:0,scale:1', ti, .6, 'expo.out'); S(ti + .05, 'paper.wav', -26)
    if i + 1 < NREV: X(f'tl.to("#{s}-r{i}",{{opacity:0,y:-50,duration:.2,ease:"power2.in"}},{ti + PER - .15:.3f});')
    X(f'tl.set("#{s}-c",{{textContent:"0{i + 1} / 0{NREV}"}},{ti:.3f});')
    X(f'tl.fromTo("#{s}-r{i} > *",{{scale:1}},{{scale:1.03,duration:{PER:.2f},ease:"none",immediateRender:false}},{ti:.3f});')
X(f'tl.to("#{s}-r{NREV - 1}",{{opacity:0,duration:.3}},{T5 - .3:.3f});')
hl_out(s + 'c', T5 - .4)
X(f'tl.to("{rig}",{{opacity:0,y:40,scale:.96,filter:"blur(8px)",duration:.4,ease:"power2.in"}},{T5 - .1:.3f});')

# ---- 4 · logo + call to action
s = 's1'
WORD = 'NA·RESUME'
wl = ''.join(f'<span class="wm"><span class="wi" id="{s}-w{i}">{"<i class=gd></i>" if ch == "·" else ch}</span></span>' for i, ch in enumerate(WORD))
inner = f"""<svg class="sqo" viewBox="0 0 250 250"><rect id="{s}-ol" x="1.5" y="1.5" width="247" height="247" fill="none" stroke="#B08D57" stroke-width="3"/></svg>
<div class="sq" id="{s}-sq"><span id="{s}-n">N</span></div>
<div class="wmk ltr">{wl}</div>
<div class="tag ltr"><span id="{s}-tg"></span></div>
{hl(s + 'c', ['جهّزي سيرتك', 'للفرصة *القادمة*'])}
<div class="cpill" id="{s}-pl"><span>{E(CONTACT)}</span></div>"""
scene(T5, DUR, inner, z=60)
X(f'tl.set("#{s}c",{{top:1010}},0);')
t = T5 + .15
X(f'tl.set("#{s}-ol",{{strokeDasharray:1000,strokeDashoffset:1000}},0);')
X(f'tl.to("#{s}-ol",{{strokeDashoffset:0,duration:.4,ease:"power2.inOut"}},{t:.3f});')
fm(f'#{s}-sq', 'opacity:0', 'opacity:1', t + .3, .25, 'power2.out'); S(t + .3, 'place.wav', -20)
fm(f'#{s}-n', 'opacity:0,y:36', 'opacity:1,y:0', t + .45, .5, 'expo.out')
X(f'tl.to("#{s}-ol",{{opacity:0,duration:.3}},{t + .6:.3f});')
for i, ch in enumerate(WORD):
    if ch == '·': fm(f'#{s}-w{i}', 'opacity:0,scale:0', 'opacity:1,scale:1', t + .85, .25, 'back.out(3)')
    else: fm(f'#{s}-w{i}', 'yPercent:115', 'yPercent:0', t + .6 + i * .035, .5, 'power4.out')
S(t + .85, 'ding.wav', -20)
tag = 'CV & LINKEDIN STUDIO'
X(f'const tgT={json.dumps(tag)};const tgQ={{v:0}};tl.fromTo(tgQ,{{v:0}},{{v:{len(tag)},duration:.5,ease:"none",immediateRender:false,onUpdate:()=>{{document.getElementById("{s}-tg").textContent=tgT.slice(0,Math.round(tgQ.v))}}}},{t + .95:.3f});')
hl_in(s + 'c', t + 1.2, .8); S(t + 1.3, 'tick.wav', -22)
fm(f'#{s}-pl', 'opacity:0,y:30', 'opacity:1,y:0', t + 1.9, .6, 'expo.out'); S(t + 1.95, 'ding.wav', -22)

HUD = '<div id="hud" class="ltr"><span class="mk">N</span>NA<i class="gd"></i>RESUME</div>'
X(f'tl.to("#hud",{{opacity:0,duration:.35}},{T5:.3f});')
X(f'tl.to("#dots",{{x:-60,y:-40,duration:{DUR},ease:"none"}},0);')

X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')
CSS = open('v7.css', encoding='utf8').read()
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
<div id="dots"></div>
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
print('DUR', DUR, '| reviews:', f'{len(REV)} real images' if REV else '3 empty slots', '| sfx', len(sfx))
print('scenes at', [round(x, 2) for x in (T1, T2, T3, T4, T5, T6)])
