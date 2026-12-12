"""Generate the static, isometric cache illustration. No external assets."""
from pathlib import Path
import random
random.seed(37)
svg = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 530" fill="none">
<defs>
<linearGradient id="top" x2=".96" y2=".58"><stop stop-color="#128986"/><stop offset=".35" stop-color="#0e4856"/><stop offset=".71" stop-color="#112e46"/><stop offset="1" stop-color="#0f5f65"/></linearGradient>
<linearGradient id="die" x1=".1" y1=".1" x2=".88" y2=".9"><stop stop-color="#177779"/><stop offset=".5" stop-color="#07293b"/><stop offset="1" stop-color="#20475b"/></linearGradient>
<linearGradient id="edge"><stop stop-color="#3ab9ad"/><stop offset=".04" stop-color="#113949"/><stop offset=".47" stop-color="#0b3442"/><stop offset=".50" stop-color="#32a49e"/><stop offset=".503" stop-color="#128886"/><stop offset=".59" stop-color="#0b5661"/><stop offset=".94" stop-color="#082333"/><stop offset="1" stop-color="#237372"/></linearGradient>
<linearGradient id="lit"><stop stop-color="#118583"/><stop offset=".18" stop-color="#56ffe7"/><stop offset=".45" stop-color="#20d8c7"/><stop offset=".55" stop-color="#a3fff1"/><stop offset=".81" stop-color="#1dadae"/><stop offset="1" stop-color="#49f9e3"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#22edd4" stop-opacity=".32"/><stop offset=".55" stop-color="#0aaeaa" stop-opacity=".10"/><stop offset="1" stop-color="#0f938c" stop-opacity="0"/></radialGradient>
<radialGradient id="fade"><stop offset=".4" stop-color="white"/><stop offset="1"/></radialGradient>
<mask id="mask"><ellipse cx="400" cy="284" rx="416" ry="265" fill="url(#fade)"/></mask>
<pattern id="grid" width="42" height="22" patternUnits="userSpaceOnUse"><path d="M0 11L21 0L42 11L21 22Z" stroke="#76e3db" stroke-opacity=".13" stroke-width=".85"/><circle cx="21" r="1.1" fill="#8ce5e0" opacity=".25"/></pattern>
<pattern id="cells" width="12" height="12" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="9.5" height="9.5" fill="#071e2b" stroke="#68d9c9" stroke-opacity=".58" stroke-width=".6"/></pattern>
<filter id="blur" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.2" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<g id="light"><circle r="13" fill="#08e5b8" opacity=".65" filter="url(#blur)"/><circle r="3.3" fill="#a6fff4"/><circle r="1.8" fill="white"/></g>
<g id="small"><path d="M-5 0H5M0 -5V5" stroke="#60d1c7" stroke-width="1.3"/></g>
</defs>
<ellipse cx="409" cy="277" rx="350" ry="247" fill="url(#halo)"/>
<g mask="url(#mask)"><path fill="url(#grid)" d="M0 0H800V530H0z"/>''']
a=svg.append
def circle(x,y,r,c,opacity=1):
    a(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity="{opacity}"/>')
def path(d,c,w=1,o=1,extra=''):
    a(f'<path d="{d}" stroke="{c}" stroke-width="{w}" opacity="{o}" {extra}/>')
def square(w,r=6):
    return f'M{-w+r} {-w}H{w-r}L{w} {-w+r}V{w-r}L{w-r} {w}H{-w+r}L{-w} {w-r}V{-w+r}Z'
# Traces radiate out from the substrate on the oblique grid
for sx in (1,-1):
    for sy in (1,-1):
        a(f'<g transform="translate(403 316) scale({sx} {sy})">')
        for i in range(17):
            x=169-i*10
            y=19+i*5
            c=random.randint(58,205)
            l=random.randint(18,107)
            k=random.choice([-1,1]) if i>7 else -1
            v=random.randint(45,178)
            d=f'M{x} {y}l{c} {c*.52:.1f}l{l} {k*.52*l:.1f}l{v} {v*.52:.1f}'
            path(d,'#22caca',1.25,random.uniform(.25,.72).__round__(2))
            if i%4==1:
                path(d,'#55ffe0',1.5,.73,'filter="url(#glow)"')
                a(f'<use href="#light" x="{x+c+l}" y="{y+c*.52+l*.52*k:.1f}"/>')
            circle(x+c,y+c*.52,2.3,'#5cf7da',.8)
            circle(x+c+l+v,y+c*.52+k*l*.52+v*.52,3,'#8ddada')
        a('</g>')
for i in range(155):
    circle(random.randrange(50,750),random.randrange(50,470),random.choice([.9,1.4,2]),'#37ebd6',.54)
a('</g>')
for x,y in [(103,187),(641,74),(289,76),(664,396),(164,363),(325,467),(674,209),(511,440)]:
    a(f'<use href="#small" x="{x}" y="{y}" opacity=".62"/>')
for i in range(25):
    x=random.randrange(220,580)
    y=random.randrange(44,206)
    path(f'M{x} {y}V327','#3deddd',.8,.36,'stroke-dasharray="2 5"')
    circle(x,y,1.6,'#72ffe9',.84)
# Laminated cache, connector pads & glowing separators
for j,y in enumerate([313,257,201]):
    a(f'<g transform="translate(403 {y})">')
    a('<path d="M-198 18L0 -71L198 18L0 146Z" fill="#001318" opacity=".8" filter="url(#blur)"/>')
    for off,sw,op in [(34,16,.45),(31,5,.85),(29,2,1)]:
        path(f'M-189 {off}l181 95h16l181 -95','url(#lit)',sw,op,'filter="url(#blur)"' if sw>5 else '')
    body='M-199 -4V19L-192 26L-8 122H8L193 26L199 19V-4Z'
    a(f'<path d="{body}" fill="url(#edge)" stroke="#60dfcf" stroke-width="1.4"/>')
    for s in [-1,1]:
        a(f'<g transform="scale({s} 1)">')
        for k in range(28):
            x=14+k*6.4
            b=(199-x)*.52+2
            path(f'M{x:.1f} {b:.1f}v12','#021f2a',4.2)
            path(f'M{x:.1f} {b:.1f}v10','#69dace' if k%6<3 else '#2f999e',2)
        path('M8 118L193 21','#90fff6',1,.74)
        a('</g>')
    a('<g transform="matrix(1 .52 -1 .52 0 0)">')
    for w,fill,stroke,sw in [(104,'url(#top)','#9ffff0',2),(99,'#0e3f51','#37d3c1',1.5),(94,'url(#cells)','#58b5bb',.9)]:
        a(f'<path d="{square(w,9)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
    for i in range(4):
        a(f'<g transform="rotate({i*90})">')
        for q in range(-12,13):
            x=q*7
            if q%3==0: circle(x,-98,1.6,'#adfff0')
            if j==2:
                x0=round(x*.57,1)
                d=f'M{x} -91v8L{x0} -60v14'
                path(d,'#124350',4)
                path(d,'#40d1c6',1.2,.9)
                circle(x,-90,1.6,'#8effe7')
        a('</g>')
    a('</g>')
    path('M-198 -4L-190 4L-9 99H9L190 4L198 -4','#abfff5',2,.9,'filter="url(#glow)"')
    a('<use href="#light" x="7" y="100"/><use href="#light" x="-192" y="4"/>')
    a('</g>')
a('''<g transform="translate(403 190)">
<path d="M-107 0V12L-6 65H6L107 12V0" fill="#06202e" stroke="#34ffe9" stroke-width="1.5"/>
<g transform="matrix(1 .52 -1 .52 0 0)">''')
for w,fill,stroke in [(57,'#0c3040','#53b0b5'),(53,'url(#die)','#92fff1'),(49,'none','#35a39e')]:
    a(f'<path d="{square(w)}" fill="{fill}" stroke="{stroke}" stroke-width="1.8"/>')
a('''</g>
<g fill="#80ffea" filter="url(#glow)"><path d="M0 -29L49 -6L0 17L-49 -6Z"/><path d="M-49 3L0 26L49 3V11L0 34L-49 11Z"/></g>
<path d="M0 -19L28 -6L0 7L-28 -6Z" fill="#073441"/>
</g>''')
# Floating notations
for x,y,t,d in [(159,116,"저장 순서","M53 0h31l45 38"),(648,318,"사용 순서","M-53 0h-8l-31 -30")]:
    a(f'<g transform="translate({x} {y})"><path d="{d}" stroke="#68d9d1" stroke-width="1.3"/><circle cx="{129 if x<200 else -92}" cy="{38 if x<200 else -30}" r="4" fill="#c3fff5"/><rect x="-54" y="-19" width="108" height="38" rx="5" stroke="#267677" fill="#0a222f"/><text x="0" y="7" fill="#85fbea" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="600">{t}</text></g>')
a('</svg>')
(Path(__file__).resolve().parents[1]/'public'/'assets'/'cache.svg').write_text(''.join(svg))

