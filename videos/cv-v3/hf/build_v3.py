# -*- coding: utf-8 -*-
"""NA·RESUME — 2027 ad, v3. Editorial typography motion + real CV pages. Writes index.html and sfx.json.
Reviews: put the client's ORIGINAL screenshots in assets/reviews/ (png/jpg/webp, sorted by name). Nothing is generated."""
import glob, json, os, html, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
E = html.escape

# ---------------------------------------------------------------- reviews + timeline
REV = sorted(f for f in glob.glob('assets/reviews/*') if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))
NREV = len(REV) if REV else 3
PER = 2.2 if NREV <= 3 else 2.0
T1, T2, T3, T4 = 0.0, 4.4, 9.6, 20.6
T5 = T4 + 1.0 + PER * NREV
T6 = T5 + 6.0
DUR = round(T6 + 5.6, 2)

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

# ---------------------------------------------------------------- scenes
scenes, sid_i = [], 0
def scene(t0, t1, kind, inner, fade=True, z=None, photo=None):
    global sid_i
    sid = f's{sid_i}'; sid_i += 1
    z = z if z is not None else 10 + sid_i
    cls = 'dk' if kind == 'dark' else 'pp' if kind == 'paper' else 'pa'
    ph = f'<div class="ph" id="{sid}-ph" style="background-image:url(assets/photos/{photo[0]})"></div><div class="shade" style="background:{photo[1]}"></div>' if photo else ''
    scenes.append(f'<div id="{sid}" class="clip {cls}" data-start="{t0:.2f}" data-duration="{t1 - t0:.2f}" style="z-index:{z}"><div class="bg">{ph}</div><div class="stage"><div class="drift" id="{sid}-dr">{inner}</div></div></div>')
    if fade and t0 > 0:
        X(f'tl.fromTo("#{sid} .stage",{{opacity:0,scale:.975}},{{opacity:1,scale:1,duration:.6,ease:"power2.out",immediateRender:false}},{t0:.3f});')
        X(f'tl.fromTo("#{sid} .bg",{{opacity:0}},{{opacity:1,duration:.6,ease:"power1.out",immediateRender:false}},{t0:.3f});')
        X(f'tl.set("#{sid} .stage,#{sid} .bg",{{opacity:0}},0);')
    X(f'tl.fromTo("#{sid}-dr",{{scale:1,y:0}},{{scale:1.055,y:-22,duration:{t1 - t0:.2f},ease:"none",immediateRender:false}},{t0:.3f});')
    if photo: X(f'tl.fromTo("#{sid}-ph",{{scale:1.12,xPercent:0}},{{scale:1.0,xPercent:-2,duration:{t1 - t0:.2f},ease:"none",immediateRender:false}},{t0:.3f});')
    return sid

HUD = []     # (time, color) changes of the little top wordmark

# ---- S1 · the new year (dark)
s = 's0'
inner = f'''<div class="blk" style="top:470px">{lines(s + 'a', [('عام جديد', 'big300')])}</div>
<div class="yr ltr" id="{s}-yr" style="top:640px">202<span class="dg"><b class="a">6</b><b class="b">7</b></span></div>
<i class="hair" id="{s}-h" style="top:1110px;left:460px;width:160px"></i>
<div class="blk" style="top:1160px">{lines(s + 'b', [('وخطط توظيف *جديدة*', 'mid300')])}</div>'''
scene(T1, T2, 'dark', inner, fade=False, photo=('desk3.jpg','linear-gradient(180deg,rgba(11,11,10,.80),rgba(11,11,10,.88))'))
rev('#s0a', .35, 1.0); S(.4, 'paper.wav', -26)
fm('#s0-yr', 'opacity:0,y:40', 'opacity:1,y:0', .9, 1.0, 'power3.out')
X('tl.fromTo("#s0-yr .a",{yPercent:0},{yPercent:-105,duration:.7,ease:"power3.inOut",immediateRender:false},2.0);')
fm('#s0-yr .b', 'yPercent:105', 'yPercent:0', 2.0, .7, 'power3.inOut')
S(2.05, 'tick.wav', -20)
draw('#s0-h', 2.5, .8, 'center'); rev('#s0b', 2.7, .9)
out('#s0a', 4.0, .5); out('#s0b', 4.0, .5)
X('tl.to("#s0-yr,#s0-h",{opacity:0,duration:.4},4.0);')

# ---- S2 · the need (paper)
s = 's1'
inner = f'''<div class="blk" style="top:560px">
{lines(s + 'a', [('الشركات تستعد لعام جديد', 'sm400')])}
<div style="height:70px"></div>
{lines(s + 'b', [('وأنت.. هل', 'mid300')])}
{lines(s + 'c', [('سيرتك الذاتية', 'bold128')])}
{lines(s + 'd', [('*جاهزة؟*', 'bold210')])}</div>
<i class="hair" id="{s}-h" style="top:1290px;left:480px;width:120px"></i>'''
scene(T2, T3, 'paper', inner, photo=('desk1.jpg','linear-gradient(180deg,rgba(236,229,216,.80),rgba(228,220,205,.86))'))
t = T2
rev('#s1a', t + .55); rev('#s1b', t + 1.5); rev('#s1c', t + 2.1); rev('#s1d', t + 3.0, 1.1)
S(t + 3.05, 'tick.wav', -20)
draw('#s1-h', t + 3.6, .8, 'center')
X(f'tl.fromTo("#s1d .w",{{scale:1}},{{scale:1.04,duration:1.0,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false}},{t + 3.9:.3f});')
for k in 'abcd': out(f'#s1{k}', T3 - .75, .5)
X(f'tl.to("#s1-h",{{opacity:0,duration:.3}},{T3 - .75:.3f});')

# ---- S3 · the CV is the hero (dark) ----
s = 's2'
def lab(i, title, t_en=''):
    dash = ''.join(f'<i class="{"on" if j == i else ""}"></i>' for j in range(4))
    return (f'<div class="lg" id="{s}-g{i}"><div class="lc ltr"><span>0{i + 1}</span><span class="dash">{dash}</span></div>'
            f'<div class="lt"><div class="ln">{title}</div></div></div>')
def lw(txt):   # label words, Latin parts isolated
    return ' '.join(f'<span class="w{" ltr" if w.isascii() else ""}">{w}</span>' for w in grp(txt))
labels = [lab(0, lw('تصميم CV احترافي')), lab(1, lw('سيرة ذاتية متوافقة مع أنظمة ATS')),
          lab(2, lw('تصميم عربي وإنجليزي')), lab(3, lw('كتابة خطاب تعريفي Cover Letter'))]
inner = f'''<div class="cam" id="{s}-cam">
<div class="pgw" id="{s}-p1">{page_ar()}</div>
<div class="pgw" id="{s}-p2">{page_en()}</div>
<div class="pgw" id="{s}-p3">{page_letter()}</div></div>
<div class="lab">{''.join(labels)}</div>
<div class="blk" style="top:262px" id="{s}-cl">{lines(s + 'c', [('خلّ سيرتك الذاتية', 'mid300 sm64'), ('تعكس *خبراتك* وطموحك', 'mid300 sm64')])}</div>'''
scene(T3, T4, 'dark', inner)
t = T3
cam = f'#{s}-cam'
# page 1 arrives
fm(f'#{s}-p1', 'opacity:0,y:200,scale:.95,rotationX:8,transformPerspective:1600', 'opacity:1,y:0,scale:1,rotationX:0', t + .45, 1.3, 'expo.out')
S(t + .5, 'paper.wav', -22)
fm(f'#{s}-p2', 'opacity:0,x:420,scale:.9', 'opacity:0,x:420,scale:.9', 0, .01)
fm(f'#{s}-p3', 'opacity:0,y:260,scale:.92', 'opacity:0,y:260,scale:.92', 0, .01)
# 01 — professional CV: label, then push into the header
rev(f'#{s}-g0 .ln', t + 1.0); fm(f'#{s}-g0 .lc', 'opacity:0', 'opacity:1', t + 1.0, .6, 'power2.out')
S(t + 1.05, 'tick.wav', -22)
X(f'tl.fromTo("#{s}-p1 .hl",{{clipPath:"inset(0 0 100% 0)"}},{{clipPath:"inset(0 0 0% 0)",duration:.8,ease:"power3.inOut",immediateRender:false}},{t + 1.9:.3f});')
X(f'tl.set("#{s}-p1 .hl",{{clipPath:"inset(0 0 100% 0)"}},0);')
X(f'tl.to("{cam}",{{scale:1.32,y:430,duration:1.5,ease:"power2.inOut"}},{t + 1.7:.3f});')
# 02 — ATS
t2 = t + 3.7
out(f'#{s}-g0 .ln', t2 - .55, .5); X(f'tl.to("#{s}-g0 .lc",{{opacity:0,duration:.3}},{t2 - .55:.3f});')
X(f'tl.to("{cam}",{{scale:1.06,y:10,duration:1.4,ease:"power2.inOut"}},{t2 - .2:.3f});')
X(f'tl.to("#{s}-p1 .hl",{{opacity:0,duration:.4}},{t2 - .2:.3f});')
rev(f'#{s}-g1 .ln', t2 + .3); fm(f'#{s}-g1 .lc', 'opacity:0', 'opacity:1', t2 + .3, .6, 'power2.out')
S(t2 + .35, 'tick.wav', -22)
fm(f'#{s}-p1 .ats', 'opacity:0,scale:.7', 'opacity:1,scale:1', t2 + .9, .5, 'back.out(2)'); S(t2 + .9, 'light.wav', -26)
X(f'tl.set("#{s}-p1 .u",{{scaleX:0,transformOrigin:"right 50%"}},0);')
X(f'tl.to("#{s}-p1 .u",{{scaleX:1,duration:.7,ease:"power3.inOut",stagger:.12}},{t2 + 1.0:.3f});')
# 03 — Arabic + English
t3 = t + 6.0
out(f'#{s}-g1 .ln', t3 - .55, .5); X(f'tl.to("#{s}-g1 .lc",{{opacity:0,duration:.3}},{t3 - .55:.3f});')
X(f'tl.to("{cam}",{{scale:1,y:0,duration:1.2,ease:"power2.inOut"}},{t3 - .3:.3f});')
X(f'tl.to("#{s}-p1",{{x:-175,scale:.8,rotation:-3,filter:"brightness(.62)",duration:1.2,ease:"expo.out"}},{t3:.3f});')
X(f'tl.fromTo("#{s}-p2",{{opacity:0,x:420,scale:.9}},{{opacity:1,x:150,scale:.8,rotation:3,duration:1.2,ease:"expo.out",immediateRender:false}},{t3:.3f});')
rev(f'#{s}-g2 .ln', t3 + .3); fm(f'#{s}-g2 .lc', 'opacity:0', 'opacity:1', t3 + .3, .6, 'power2.out')
S(t3 + .05, 'paper.wav', -22); S(t3 + .35, 'tick.wav', -22)
# 04 — cover letter
t4 = t + 8.2
out(f'#{s}-g2 .ln', t4 - .55, .5); X(f'tl.to("#{s}-g2 .lc",{{opacity:0,duration:.3}},{t4 - .55:.3f});')
X(f'tl.to("#{s}-p1",{{x:-250,scale:.72,rotation:-5,duration:1.2,ease:"expo.out"}},{t4:.3f});')
X(f'tl.to("#{s}-p2",{{x:250,scale:.72,rotation:5,filter:"brightness(.62)",duration:1.2,ease:"expo.out"}},{t4:.3f});')
X(f'tl.fromTo("#{s}-p3",{{opacity:0,y:260,scale:.92}},{{opacity:1,y:0,scale:.9,duration:1.2,ease:"expo.out",immediateRender:false}},{t4:.3f});')
rev(f'#{s}-g3 .ln', t4 + .3); fm(f'#{s}-g3 .lc', 'opacity:0', 'opacity:1', t4 + .3, .6, 'power2.out')
S(t4 + .05, 'paper.wav', -22); S(t4 + .35, 'tick.wav', -22)
# closing line over the three pages
t5 = t + 9.9
out(f'#{s}-g3 .ln', t5 - .5, .5); X(f'tl.to("#{s}-g3 .lc",{{opacity:0,duration:.3}},{t5 - .5:.3f});')
rev(f'#{s}-cl', t5, .95, .1)
X(f'tl.to("{cam}",{{scale:1.04,y:60,duration:{T4 - t5:.2f},ease:"sine.inOut"}},{t5:.3f});')
out(f'#{s}-cl', T4 - .7, .5)

# ---- S4 · real reviews (paper) ----
s = 's3'
cards = ''
for i in range(NREV):
    if REV: body = f'<img src="{REV[i]}" alt=""/>'
    else: body = f'<div class="rvph ltr"><span>REVIEW 0{i + 1}</span></div>'
    cards += f'<div class="rv" id="{s}-r{i}">{body}</div>'
inner = f'''<div class="blk" style="top:280px">{lines(s + 't', [('آراء عملائنا', 'big300 sm90')])}</div>
<div class="rvs">{cards}</div>
<div class="cnt ltr" id="{s}-c"></div>'''
scene(T4, T5, 'paper', inner)
t = T4
rev(f'#{s}t', t + .5, 1.0)
for i in range(NREV):
    ti = t + 1.0 + i * PER
    fm(f'#{s}-r{i}', 'opacity:0,y:150,scale:.97', 'opacity:1,y:0,scale:1', ti, .9, 'expo.out'); S(ti + .05, 'paper.wav', -26)
    if i + 1 < NREV: X(f'tl.to("#{s}-r{i}",{{opacity:0,y:-70,duration:.45,ease:"power2.in"}},{ti + PER - .45:.3f});')
    X(f'tl.set("#{s}-c",{{textContent:"0{i + 1} / 0{NREV}"}},{ti:.3f});')
fm(f'#{s}-c', 'opacity:0', 'opacity:1', t + 1.0, .5, 'power2.out')
X(f'tl.to("#{s}-r{NREV - 1}",{{opacity:0,y:-70,duration:.5,ease:"power2.in"}},{T5 - .55:.3f});')
out(f'#{s}t', T5 - .7, .5); X(f'tl.to("#{s}-c",{{opacity:0,duration:.3}},{T5 - .6:.3f});')

# ---- S5 · the next step (dark) ----
s = 's4'
inner = f'''<div class="blk" style="top:640px" id="{s}-A">{lines(s + 'a', [('خطوتك المهنية القادمة', 'mid300 sm76'), ('تبدأ من', 'mid300 sm76'), ('*سيرتك الذاتية*', 'bold128')])}</div>
<div class="blk" style="top:610px" id="{s}-B">{lines(s + 'b', [('ابدأ', 'mid300 sm76')])}
<div class="yr2 ltr" id="{s}-y">2027</div>{lines(s + 'c', [('باستعداد مختلف', 'mid300 sm76')])}</div>
<i class="hair" id="{s}-h" style="top:1290px;left:480px;width:120px"></i>'''
scene(T5, T6 + .9, 'dark', inner)
t = T5
rev(f'#{s}a', t + .4, 1.0, .12); S(t + .45, 'tick.wav', -22)
out(f'#{s}a', t + 3.0, .55, .06)
tb = t + 3.55
rev(f'#{s}b', tb, .9)
fm(f'#{s}-y', 'opacity:0,y:60,scale:.94', 'opacity:1,y:0,scale:1', tb + .3, 1.2, 'expo.out'); S(tb + .35, 'tick.wav', -20)
draw(f'#{s}-h', tb + 1.0, .8, 'center')
rev(f'#{s}c', tb + 1.1, .9)
out(f'#{s}b', T6 - .65, .5); out(f'#{s}c', T6 - .65, .5)
X(f'tl.to("#{s}-y,#{s}-h",{{opacity:0,y:-30,duration:.5,ease:"power2.in"}},{T6 - .65:.3f});')

# ---- S6 · brand + call to action (paper, wipes up from the bottom) ----
s = 's5'
WORD = 'NA·RESUME'
wl = ''.join(f'<span class="wm"><span class="wi" id="{s}-w{i}">{"<i class=gd></i>" if ch == "·" else ch}</span></span>' for i, ch in enumerate(WORD))
inner = f'''<svg class="sqo" viewBox="0 0 250 250"><rect id="{s}-ol" x="1.5" y="1.5" width="247" height="247" fill="none" stroke="#B08D57" stroke-width="3"/></svg>
<div class="sq" id="{s}-sq"><span id="{s}-n">N</span></div>
<div class="wmk ltr">{wl}</div>
<div class="tag ltr"><span id="{s}-tg"></span></div>
<div class="blk" style="top:1215px">{lines(s + 'c', [('اطلب سيرتك الذاتية الآن', 'bold68')])}</div>
<i class="ul" id="{s}-ul"></i>'''
scene(T6, DUR, 'paper2', inner, fade=False, z=60)
X(f'tl.set("#{s}",{{clipPath:"inset(100% 0 0 0)"}},0);')
X(f'tl.to("#{s}",{{clipPath:"inset(0% 0 0 0)",duration:.95,ease:"power3.inOut"}},{T6:.3f});')
X(f'tl.fromTo("#{s}-dr",{{y:90}},{{y:0,duration:1.1,ease:"power3.out",immediateRender:false}},{T6:.3f});')
t = T6 + .4
X(f'tl.set("#{s}-ol",{{strokeDasharray:1000,strokeDashoffset:1000}},0);')
X(f'tl.to("#{s}-ol",{{strokeDashoffset:0,duration:.6,ease:"power2.inOut"}},{t:.3f});')
fm(f'#{s}-sq', 'opacity:0', 'opacity:1', t + .5, .4, 'power2.out'); S(t + .5, 'place.wav', -20)
fm(f'#{s}-n', 'opacity:0,y:36', 'opacity:1,y:0', t + .75, .7, 'expo.out')
X(f'tl.to("#{s}-ol",{{opacity:0,duration:.4}},{t + 1.0:.3f});')
for i, ch in enumerate(WORD):
    if ch == '·': fm(f'#{s}-w{i}', 'opacity:0,scale:0', 'opacity:1,scale:1', t + 1.3, .35, 'back.out(3)')
    else: fm(f'#{s}-w{i}', 'yPercent:115', 'yPercent:0', t + 1.0 + i * .05, .7, 'power4.out')
S(t + 1.3, 'ding.wav', -20)
tag = 'CV & LINKEDIN STUDIO'
X(f'const tgT={json.dumps(tag)};const tgQ={{v:0}};tl.fromTo(tgQ,{{v:0}},{{v:{len(tag)},duration:.8,ease:"none",immediateRender:false,onUpdate:()=>{{document.getElementById("{s}-tg").textContent=tgT.slice(0,Math.round(tgQ.v))}}}},{t + 1.6:.3f});')
rev(f'#{s}c', t + 2.3, .9)
draw(f'#{s}-ul', t + 2.9, .8, 'right')
S(t + 2.9, 'tick.wav', -20)

# ---------------------------------------------------------------- HUD, grain, assemble
HUD = '<div id="hud" class="ltr">NA<i class="gd"></i>RESUME<span> — 2027</span></div>'
X(f'tl.set("#hud",{{color:"#B08D57"}},0);')
for tt, col in ((T2 - .1, '#6B5638'), (T3 - .1, '#B08D57'), (T4 - .1, '#B08D57'), (T4 + 1.0, '#6B5638'), (T5 - .1, '#B08D57')):
    X(f'tl.to("#hud",{{color:"{col}",duration:.5}},{tt:.3f});')
X(f'tl.to("#hud",{{opacity:0,duration:.4}},{T6:.3f});')
X(f'tl.to("#grain",{{x:-220,y:-160,duration:{DUR},ease:"steps({int(DUR * 12)})"}},0);')

CSS = open('v3.css', encoding='utf8').read()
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
