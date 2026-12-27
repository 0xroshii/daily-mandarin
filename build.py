"""Write the public hub and a single-file offline hub with sibling game links for Mandarin, Thai, and Greek."""
from base64 import b64encode
import json
from pathlib import Path

r = Path(__file__).parent
IDS = ('say-it-first', 'tone-trainer', 'delivery-run', 'text-back', 'mandarin-stories', 'mandarin-arcade', 'street-talk', 'photo-market')


def make_urls(offline=False):
    if not offline:
        zh = {g: {'url': f'../{g}/'} for g in IDS}
        zh['street-talk'] = {'url': '../street-talk/?lang=zh-CN'}
        zh['photo-market'] = {'url': '../photo-market/mandarin/'}
        th = {g: {'url': f'../{g}/?lang=th-TH'} for g in IDS}
        th['photo-market'] = {'url': '../photo-market/thai/'}
        th['mandarin-arcade'] = {'url': '../mandarin-arcade/thai-arcade.html'}
        el = {g: {'url': f'../{g}/?lang=el-GR'} for g in IDS}
        el['photo-market'] = {'url': '../photo-market/greek/'}
        el['mandarin-arcade'] = {'url': '../mandarin-arcade/greek-arcade.html'}
        return {'zh-CN': zh, 'th-TH': th, 'el-GR': el}
    zh = {g: {'url': f'./{g}.html'} for g in IDS}
    zh['street-talk'] = {'url': './street-talk-mandarin.html?lang=zh-CN'}
    zh['photo-market'] = {'url': './mandarin-photo-match.html'}
    th = {g: {'url': f'./{g}.html?lang=th-TH'} for g in IDS}
    th['street-talk'] = {'url': './street-talk-mandarin.html?lang=th-TH'}
    th['photo-market'] = {'url': './thai-photo-match.html'}
    th['mandarin-arcade'] = {'url': './thai-arcade.html'}
    el = {g: {'url': f'./{g}.html?lang=el-GR'} for g in IDS}
    el['street-talk'] = {'url': './street-talk-mandarin.html?lang=el-GR'}
    el['photo-market'] = {'url': './greek-photo-match.html'}
    el['mandarin-arcade'] = {'url': './greek-arcade.html'}
    return {'zh-CN': zh, 'th-TH': th, 'el-GR': el}


def webp(name):
    data = (r / 'assets' / f'{name}.webp').read_bytes()
    return 'data:image/webp;base64,' + b64encode(data).decode('ascii')


art = {g: webp(f'icons/{g}') for g in IDS}
art['rooftop'] = webp('rooftop')


def page(offline=False, back=''):
    langs = make_urls(offline=offline)
    site = {'back': back, 'games': langs['zh-CN'], 'langs': langs}
    scripts = {
        'SITE': f'const SITE = {json.dumps(site)};',
        'ART': 'const ART = ' + json.dumps(art, separators=(',', ':')) + ';',
        'SHARED': (r/'shared.js').read_text(),
        'MAIN': (r/'main.js').read_text(),
    }
    s = (r/'app.html').read_text()
    for mark, text in scripts.items():
        assert s.count(f'/*{mark}*/') == 1
        s = s.replace(f'/*{mark}*/', text)
    return s


head = '''<meta name="description" content="A short daily language practice in Mandarin, Thai, and Greek: speaking, tones/stress, vocabulary and listening, with per-language missed words.">
<meta property="og:title" content="Daily Mandarin · Thai · Greek">
<meta property="og:description" content="Three short language games a day that share the words you miss.">
<meta property="og:image" content="https://0xroshii.github.io/daily-mandarin/icon.png">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
(r/'dist').mkdir(exist_ok=True)
for path, html in [
    (r/'index.html', page(False).replace('<title>', head + '<title>', 1)),
    (r/'dist/daily-mandarin.html', page(True, './index.html')),
]:
    path.write_text(html, encoding='utf-8')
    print(path.relative_to(r), path.stat().st_size, 'bytes')
