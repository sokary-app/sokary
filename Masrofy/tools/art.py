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
# The house of house.js, in a 300 x 320 box. The launcher shows it awake at sunset.
def house(mono=False):
    if mono:
        eye = lambda x: f'M{x-29} 190V146A29 29 0 0 1 {x+29} 146V190Z'
        return p('M222 18H252V70H222Z', '#ffffff') + p('M20 104L62 34H238L280 104Z', '#ffffff', '#ffffff', 12) + (
            '    <path android:fillColor="#ffffff" android:fillType="evenOdd" android:pathData="M40 116H260V292H178V246A28 28 0 0 0 122 246V292H40Z' + eye(100) + eye(200) + '"/>\n')
    o = p('M222 22H252V82H222Z', '#b53222') + p('M216 16H258V29H216Z', '#d8432f') + p('M40 92H260V292H40Z', '#fff0dc') + p('M216 92H260V292H216Z', '#f3d8b8', a='.5')
    o += p('M20 104L62 34H238L280 104Z', '#d8432f', '#d8432f', 12) + p('M36 84H264M50 62H250', None, '#b53222', 5)
    for x in (100, 200):
        o += p(f'M{x-38} 196V146A38 38 0 0 1 {x+38} 146V196Z', '#f3d8b8') + p(f'M{x-31} 192V146A31 31 0 0 1 {x+31} 146V192Z', '#fff6cf')
        o += p(circle(x, 158, 17), '#2a1a2e') + p(circle(x+6, 151, 5.5), '#ffffff') + p(f'M{x-42} 192H{x+42}V202H{x-42}Z', '#ffffff')
        for k, d in enumerate((-24, -8, 8, 24)): o += p(circle(x+d, 190, 8), '#ff6f91' if k % 2 else '#ffc93d')
    return o + p('M122 292V246A28 28 0 0 1 178 246V292Z', '#7a2b1c') + p('M128 292V248A22 22 0 0 1 172 248V292Z', '#ffcf57')
def vec(name, size, box, body, folder='drawable'):
    open(f'{ROOT}/res/{folder}/{name}.xml', 'w').write(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{box}" android:viewportHeight="{box}">\n{body}</vector>\n')
g = lambda s, x, y, b: f'  <group android:scaleX="{s}" android:scaleY="{s}" android:translateX="{x}" android:translateY="{y}">\n{b}  </group>\n'
vec('ic_fg', 108, 108, p('M0 77H108V108H0Z', '#437f4a') + p('M0 77A26 9 0 0 1 40 77Z', '#5a9a5c') + p('M70 77A24 8 0 0 1 108 77Z', '#5a9a5c') + p(circle(30, 36, 8), '#fff1b8') + g(.19, 25.5, 22, house()))
vec('ic_mono', 24, 24, g(.075, .75, .6, house(True)))
vec('ic_monofg', 108, 108, g(.19, 25.5, 24, house(True)))
vec('ic_add', 48, 48, p(circle(24,24,22), '#d8432f') + p('M24 15V33M15 24H33', None, '#ffffff', 4))
vec('ic_bin', 64, 64, p(circle(32,32,30), '#E6C92A4C') + p('M23 23L41 41M41 23L23 41', None, '#ffffff', 4))
open(f'{ROOT}/res/mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/sky" />\n    <foreground android:drawable="@drawable/ic_fg" />\n    <monochrome android:drawable="@drawable/ic_monofg" />\n</adaptive-icon>\n')

# Two quick strikes of a small coin.
R, N = 22050, 11025
hit = lambda t, f: 0 if t < 0 else math.exp(-t*14) * sum(a*math.sin(2*math.pi*f*k*t) for k, a in ((1,.5),(2.76,.28),(5.4,.12))) * min(1, t*900)
with wave.open(f'{ROOT}/res/raw/coin.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b''.join(struct.pack('<h', int(17000*(.7*hit(i/R, 1568) + .9*hit(i/R-.08, 2093)))) for i in range(N)))
