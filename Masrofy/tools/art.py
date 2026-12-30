#!/usr/bin/env python3
"""Makes everything drawn or heard from one source: assets/art.js, the native
vectors and the coin sound. Usage: tools/art.py <lucide icons folder>"""
import math, os, re, struct, sys, wave
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app/src/main')
ICONS = dict(home='house', list='receipt-text', stats='chart-column', set='settings-2', plus='plus', check='check',
  x='x', trash='trash-2', edit='pencil', search='search', next='chevron-left', prev='chevron-right', cal='calendar-days',
  wallet='wallet', user='user-round', look='sun-moon', sound='volume-2', feel='vibrate', sun='sun', moon='moon', mute='bell-off', up='arrow-up', down='arrow-down', same='equal', left='hourglass', warn='triangle-alert', avg='gauge', cart='shopping-cart', often='repeat', six='calendar-range', phone='smartphone', save='download', load='upload', table='table-2',
  bubble='message-circle', clock='clock', hide='eye-off', repeat='repeat', info='info', full='maximize-2', today='hand-coins',
  groc='shopping-basket', veg='carrot', meat='drumstick', bread='croissant', clean='spray-can', bills='zap', rent='key-round',
  move='bus', health='pill', edu='graduation-cap', eat='utensils', wear='shirt', fix='wrench', fun='gift', other='shapes')
src = sys.argv[1]
sym = ''
for k, f in ICONS.items():
    s = open(f'{src}/{f}.svg').read()
    inner = re.sub(r'\s*\n\s*', '', re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1))
    sym += f'<symbol id="i-{k}" viewBox="0 0 24 24">{inner}</symbol>'

BODY = 'M56 76C28 96 14 126 18 152C21 174 38 184 62 184H138C162 184 179 174 182 152C186 126 172 96 144 76Z'
SHADE = 'M18.500 156C22 175 39 184 62 184H138C162 184 179 174 182 152C182.300 149.500 182.400 147 182.300 144.500C176 160 160 167 138 167H62C40 167 24 164 18.500 156Z'
FOLDS = 'M70 86C66 92 63 98 61.500 103M100 86V97M130 86C134 92 137 98 138.500 103'
CLASP = 'M54 62H146A10 10 0 0 1 146 82H54A10 10 0 0 1 54 62Z'
GLINT = 'M56 67H112'
circle = lambda x, y, r: f'M{x-r} {y}A{r} {r} 0 1 0 {x+r} {y}A{r} {r} 0 1 0 {x-r} {y}Z'
MOUTH = dict(ok='M86 140H114C114 151 108 157 100 157C92 157 86 151 86 140Z', care='M90 148H110', over='M88 153C92 144 108 144 112 153')
BROWS = dict(ok='', care='M64 104L78 101M136 104L122 101', over='M62 106L79 99M138 106L121 99')
P = dict(body='#ff8a4c', shade='#ee6f33', fold='#d95c22', gold='#ffd04f', gold2='#eab02c', ink='#2b1508', blush='#ff6a5c', mouth='#7c2410', tear='#4fb9ec')

js = f'''// Made by tools/art.py. Edit that, not this. Icons: Lucide (ISC).
const ICONS='{sym}';
const PURSE=m=>{{
const mouth={{ok:'<path class="mo" d="{MOUTH['ok']}" fill="{P['mouth']}"/><path d="M92 152C95 149 105 149 108 152C106 155.500 103 157 100 157C97 157 94 155.500 92 152Z" fill="#ff8f86"/>',care:'<path d="{MOUTH['care']}" fill="none" stroke="{P['mouth']}" stroke-width="5" stroke-linecap="round"/>',over:'<path d="{MOUTH['over']}" fill="none" stroke="{P['mouth']}" stroke-width="5" stroke-linecap="round"/>'}}[m];
const brows={{ok:'',care:'{BROWS['care']}',over:'{BROWS['over']}'}}[m];
const arms={{ok:['M24 134C8 126 0 110 4 94','M176 134C192 126 200 110 196 94'],care:['M22 140C8 146 4 156 6 166','M176 138C192 134 196 120 186 108'],over:['M22 142C10 150 8 160 12 170','M178 142C190 150 192 160 188 170']}}[m];
return `<svg class="purse ${{m}}" viewBox="-14 8 228 194" aria-hidden="true"><ellipse class="shd" cx="100" cy="194" rx="66" ry="7" fill="#04231c" opacity=".16"/>
<ellipse cx="74" cy="188" rx="17" ry="9" fill="#c9501b"/><ellipse cx="126" cy="188" rx="17" ry="9" fill="#c9501b"/>
<g class="bd"><path class="a1" d="${{arms[0]}}" fill="none" stroke="#e0662a" stroke-width="12" stroke-linecap="round"/><path class="a2" d="${{arms[1]}}" fill="none" stroke="#e0662a" stroke-width="12" stroke-linecap="round"/>
${{m==='ok'?'<g class="cn"><circle cx="100" cy="34" r="19" fill="{P['gold2']}"/><circle cx="100" cy="32" r="19" fill="{P['gold']}"/><circle cx="100" cy="32" r="12.500" fill="none" stroke="{P['gold2']}" stroke-width="3"/></g>':''}}
<path d="{BODY}" fill="{P['body']}"/><path d="{SHADE}" fill="{P['shade']}"/><path d="{FOLDS}" fill="none" stroke="{P['fold']}" stroke-width="4" stroke-linecap="round"/>
<circle cx="91" cy="55" r="9" fill="{P['gold2']}"/><circle cx="109" cy="55" r="9" fill="{P['gold']}"/><path d="{CLASP}" fill="{P['gold']}"/><path d="M54 77H146" stroke="{P['gold2']}" stroke-width="5" stroke-linecap="round"/><path d="{GLINT}" stroke="#fff" stroke-opacity=".7" stroke-width="3.500" stroke-linecap="round"/>
<circle cx="52" cy="143" r="9" fill="{P['blush']}" opacity=".6"/><circle cx="148" cy="143" r="9" fill="{P['blush']}" opacity=".6"/>
<g class="ey"><circle cx="73" cy="124" r="13" fill="#fff"/><circle cx="127" cy="124" r="13" fill="#fff"/><g class="pu"><circle cx="75" cy="125" r="7.500" fill="{P['ink']}"/><circle cx="125" cy="125" r="7.500" fill="{P['ink']}"/><circle cx="77.500" cy="122" r="2.500" fill="#fff"/><circle cx="127.500" cy="122" r="2.500" fill="#fff"/></g></g>
${{brows?`<path d="${{brows}}" fill="none" stroke="{P['ink']}" stroke-width="5" stroke-linecap="round"/>`:''}}${{mouth}}
${{m==='ok'?'':'<path class="tr" d="M160 92C166 101 169 105 169 110A9 9 0 0 1 151 110C151 105 154 101 160 92Z" fill="{P['tear']}"/>'}}</g></svg>`}};
'''.replace('.500', '.5')
open(f'{ROOT}/assets/art.js', 'w').write(js)

def p(d, fill=None, stroke=None, w=0, a=None):
    if not d: return ''
    o = f'    <path android:pathData="{d}"'
    if fill: o += f' android:fillColor="{fill}"'
    if a: o += f' android:fillAlpha="{a}"'
    if stroke: o += f' android:strokeColor="{stroke}" android:strokeWidth="{w}" android:strokeLineCap="round"'
    return o + '/>\n'
def purse(m):
    o = p(circle(91,55,9), P['gold2']) + p(circle(109,55,9), P['gold'])
    o = p(BODY, P['body']) + p(SHADE, P['shade']) + p(FOLDS, None, P['fold'], 4) + o + p(CLASP, P['gold']) + p('M54 77H146', None, P['gold2'], 5) + p(GLINT, None, '#B3FFFFFF', 3.5)
    for x in (52, 148): o += p(circle(x,143,9), P['blush'], a='.6')
    for x, q in ((73, 75), (127, 125)): o += p(circle(x,124,13), '#ffffff') + p(circle(q,125,7.5), P['ink']) + p(circle(q+2.5,122,2.5), '#ffffff')
    o += p(BROWS[m], None, P['ink'], 5)
    o += p(MOUTH[m], P['mouth']) if m == 'ok' else p(MOUTH[m], None, P['mouth'], 5)
    return o
def vec(name, size, box, body, folder='drawable'):
    open(f'{ROOT}/res/{folder}/{name}.xml', 'w').write(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{box}" android:viewportHeight="{box}">\n{body}</vector>\n')
g = lambda s, x, y, b: f'  <group android:scaleX="{s}" android:scaleY="{s}" android:translateX="{x}" android:translateY="{y}">\n{b}  </group>\n'
for m, ring in (('ok', '#0b8f78'), ('care', '#f0b429'), ('over', '#cf3f5b')):
    vec('purse_' + m, 64, 200, p(circle(100,100,98), '#ffffff') + p(circle(100,100,91), ring) + g(.72, 28, 13, purse(m)))
vec('ic_fg', 108, 108, g(.36, 18, 13, purse('ok')))
mono = p(BODY, '#ffffff') + p(CLASP, '#ffffff') + p(circle(90,52,10), '#ffffff') + p(circle(110,52,10), '#ffffff')
vec('ic_mono', 24, 24, g(.115, .5, -1.3, mono))
vec('ic_monofg', 108, 108, g(.36, 18, 13, mono))
vec('ic_add', 48, 48, p(circle(24,24,22), '#0b8f78') + p('M24 15V33M15 24H33', None, '#ffffff', 4))
vec('ic_bin', 64, 64, p(circle(32,32,30), '#E6CF3F5B') + p('M23 23L41 41M41 23L23 41', None, '#ffffff', 4))
open(f'{ROOT}/res/mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/brand" />\n    <foreground android:drawable="@drawable/ic_fg" />\n    <monochrome android:drawable="@drawable/ic_monofg" />\n</adaptive-icon>\n')

# Two quick strikes of a small coin.
R, N = 22050, 11025
hit = lambda t, f: 0 if t < 0 else math.exp(-t*14) * sum(a*math.sin(2*math.pi*f*k*t) for k, a in ((1,.5),(2.76,.28),(5.4,.12))) * min(1, t*900)
with wave.open(f'{ROOT}/res/raw/coin.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b''.join(struct.pack('<h', int(17000*(.7*hit(i/R, 1568) + .9*hit(i/R-.08, 2093)))) for i in range(N)))
