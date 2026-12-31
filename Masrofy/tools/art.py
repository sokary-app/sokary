#!/usr/bin/env python3
"""Makes everything drawn or heard from one source: the icons, the launcher
icon and the coin sound. Usage: tools/art.py <lucide icons folder>"""
import math, os, re, struct, sys, wave
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app/src/main')
ICONS = dict(home='house', list='receipt-text', stats='chart-column', set='settings-2', plus='plus', check='check',
  x='x', trash='trash-2', edit='pencil', search='search', next='chevron-left', prev='chevron-right', cal='calendar-days',
  wallet='wallet', user='user-round', mars='mars', venus='venus', look='sun-moon', sound='volume-2', feel='vibrate', sun='sun', moon='moon', mute='bell-off', up='arrow-up', down='arrow-down', same='equal', left='hourglass', warn='triangle-alert', avg='gauge', cart='shopping-cart', often='repeat', six='calendar-range', phone='smartphone', save='download', load='upload', table='table-2',
  bubble='message-circle', clock='clock', hide='eye-off', repeat='repeat', info='info', full='maximize-2', today='hand-coins',
  groc='shopping-basket', veg='carrot', meat='drumstick', bread='croissant', clean='spray-can', bills='zap', rent='key-round',
  move='bus', health='pill', edu='graduation-cap', eat='utensils', wear='shirt', fix='wrench', fun='gift', other='shapes',
  bill='calendar-clock', limit='gauge', bell='bell', daily='cloud-upload', lock='fingerprint', widget='layout-grid', want='clipboard-list')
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
# A shopping bag with the house's sleepy eyes, in a 108 box.
def bag(mono=False):
    hang, body = 'M42.5 45V37.5A11.5 11.5 0 0 1 65.5 37.5V45', 'M35.5 42H72.5A3.5 3.5 0 0 1 76 45.2L79 78.2A4.5 4.5 0 0 1 74.5 83H33.5A4.5 4.5 0 0 1 29 78.2L32 45.2A3.5 3.5 0 0 1 35.5 42Z'
    eye = lambda x, r: circle(x, 62, r)
    if mono: return p(hang, None, '#ffffff', 5) + f'    <path android:fillColor="#ffffff" android:fillType="evenOdd" android:pathData="{body}{eye(44.5, 7.5)}{eye(63.5, 7.5)}"/>\n' + p(eye(45.5, 3.6) + eye(64.5, 3.6), '#ffffff')
    o = p(hang, None, '#fff0dc', 5) + p(body, '#ffcf57') + p('M69 42H72.5A3.5 3.5 0 0 1 76 45.2L79 78.2A4.5 4.5 0 0 1 74.5 83H71.5Z', '#efb63a')
    for x in (44.5, 63.5):
        o += p(eye(x, 8.5), '#ffffff') + p(circle(x, 64, 5), '#2a1a2e') + p(circle(x+1.8, 62.2, 1.6), '#ffffff')
        o += p(f'M{x-8.5} 60A8.5 8.5 0 0 1 {x+8.5} 60Z', '#d8432f')
    return o
def vec(name, size, box, body, folder='drawable'):
    open(f'{ROOT}/res/{folder}/{name}.xml', 'w').write(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{box}" android:viewportHeight="{box}">\n{body}</vector>\n')
g = lambda s, x, y, b: f'  <group android:scaleX="{s}" android:scaleY="{s}" android:translateX="{x}" android:translateY="{y}">\n{b}  </group>\n'
vec('ic_fg', 108, 108, g(.8, 10.8, 10.2, bag()))
vec('ic_mono', 24, 24, g(.37, -7.98, -8.4, bag(True)))
vec('ic_monofg', 108, 108, g(.8, 10.8, 10.2, bag(True)))
vec('ic_add', 48, 48, p(circle(24,24,22), '#d8432f') + p('M24 15V33M15 24H33', None, '#ffffff', 4))
vec('ic_plus', 48, 48, p(circle(24,24,22), '#ffcf57') + p('M24 15V33M15 24H33', None, '#3b1420', 4))
vec('ic_bin', 64, 64, p(circle(32,32,30), '#E6C92A4C') + p('M23 23L41 41M41 23L23 41', None, '#ffffff', 4))
open(f'{ROOT}/res/mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/icon" />\n    <foreground android:drawable="@drawable/ic_fg" />\n    <monochrome android:drawable="@drawable/ic_monofg" />\n</adaptive-icon>\n')

# Two quick strikes of a small coin.
R, N = 22050, 11025
hit = lambda t, f: 0 if t < 0 else math.exp(-t*14) * sum(a*math.sin(2*math.pi*f*k*t) for k, a in ((1,.5),(2.76,.28),(5.4,.12))) * min(1, t*900)
with wave.open(f'{ROOT}/res/raw/coin.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b''.join(struct.pack('<h', int(17000*(.7*hit(i/R, 1568) + .9*hit(i/R-.08, 2093)))) for i in range(N)))
