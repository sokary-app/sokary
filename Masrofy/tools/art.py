#!/usr/bin/env python3
"""Makes everything drawn or heard from one source: the icons, the launcher
icon and the coin sound. Usage: tools/art.py <lucide icons folder>"""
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

circle = lambda x, y, r: f'M{x-r} {y}A{r} {r} 0 1 0 {x+r} {y}A{r} {r} 0 1 0 {x-r} {y}Z'
open(f'{ROOT}/assets/art.js', 'w').write(f'''// Made by tools/art.py. Edit that, not this. Icons: Lucide (ISC).
const ICONS='{sym}';
''')

def p(d, fill=None, stroke=None, w=0, a=None):
    if not d: return ''
    o = f'    <path android:pathData="{d}"'
    if fill: o += f' android:fillColor="{fill}"'
    if a: o += f' android:fillAlpha="{a}"'
    if stroke: o += f' android:strokeColor="{stroke}" android:strokeWidth="{w}" android:strokeLineCap="round"'
    return o + '/>\n'
def bitten(cx, cy, r, bites):
    """A disc without its bites, as one polygon, so nothing has to be painted over it."""
    f = lambda a: (cx + r*math.cos(a), cy + r*math.sin(a))
    into = lambda q: next((b for b in bites if math.hypot(q[0]-b[0], q[1]-b[1]) < b[2]), None)
    pts = []
    for i in range(720):
        q = f(i*math.pi/360)
        for _ in range(3):                       # pull a bitten rim point back to the edge of the bite, towards the middle
            while into(q): q = (q[0] + (cx-q[0])*.01, q[1] + (cy-q[1])*.01)
        pts.append(q)
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for i, (x, y) in enumerate(pts) if i % 2 == 0) + 'Z'
BITES = [(158, 34, 34), (120, 10, 24), (188, 74, 22)]
def coin():
    o = p(bitten(100, 100, 88, BITES), '#f5a800') + p(bitten(100, 96, 84, BITES), '#ffcf33')
    for d in (-1, 1): o += p(circle(100+d*50, 129, 9), '#ff7b72', a='.75') + p(circle(100+d*27, 108, 15), '#ffffff') + p(circle(100+d*25, 109, 8.6), '#4a2a00') + p(circle(103+d*25, 105.5, 3), '#ffffff')
    return o + p('M84 126H116C116 139 108 145 100 145S84 139 84 126Z', '#7a1f16')
def vec(name, size, box, body, folder='drawable'):
    open(f'{ROOT}/res/{folder}/{name}.xml', 'w').write(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{box}" android:viewportHeight="{box}">\n{body}</vector>\n')
g = lambda s, x, y, b: f'  <group android:scaleX="{s}" android:scaleY="{s}" android:translateX="{x}" android:translateY="{y}">\n{b}  </group>\n'
vec('ic_fg', 108, 108, g(.33, 21, 21, coin()))
mono = p(bitten(100, 100, 88, BITES), '#ffffff')
vec('ic_mono', 24, 24, g(.115, .5, .5, mono))
vec('ic_monofg', 108, 108, g(.33, 21, 21, mono))
vec('ic_add', 48, 48, p(circle(24,24,22), '#4b3bd6') + p('M24 15V33M15 24H33', None, '#ffffff', 4))
vec('ic_bin', 64, 64, p(circle(32,32,30), '#E6C92A4C') + p('M23 23L41 41M41 23L23 41', None, '#ffffff', 4))
open(f'{ROOT}/res/mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/brand" />\n    <foreground android:drawable="@drawable/ic_fg" />\n    <monochrome android:drawable="@drawable/ic_monofg" />\n</adaptive-icon>\n')

# Two quick strikes of a small coin.
R, N = 22050, 11025
hit = lambda t, f: 0 if t < 0 else math.exp(-t*14) * sum(a*math.sin(2*math.pi*f*k*t) for k, a in ((1,.5),(2.76,.28),(5.4,.12))) * min(1, t*900)
with wave.open(f'{ROOT}/res/raw/coin.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b''.join(struct.pack('<h', int(17000*(.7*hit(i/R, 1568) + .9*hit(i/R-.08, 2093)))) for i in range(N)))
