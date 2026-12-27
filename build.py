"""Write the public hub and a single-file offline hub with sibling game links."""
from base64 import b64encode
import json
from pathlib import Path

r = Path(__file__).parent
IDS = ('say-it-first', 'tone-trainer', 'delivery-run', 'text-back', 'mandarin-stories', 'mandarin-arcade', 'street-talk', 'photo-market')
URLS = {g: f'../{g}/' for g in IDS}
URLS.update({'street-talk': '../street-talk/?lang=zh-CN', 'photo-market': '../photo-market/mandarin/'})


def webp(name):
    data = (r / 'assets' / f'{name}.webp').read_bytes()
    return 'data:image/webp;base64,' + b64encode(data).decode('ascii')


art = {g: webp(f'icons/{g}') for g in IDS}
art['rooftop'] = webp('rooftop')


def page(urls, back=''):
    site = {'back': back, 'games': {g: {'url': url} for g, url in urls.items()}}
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


head = '''<meta name="description" content="A short daily Mandarin practice: speaking, tones and listening, with one shared list of missed words.">
<meta property="og:title" content="Daily Mandarin">
<meta property="og:description" content="Three short Mandarin games a day that share the words you miss.">
<meta property="og:image" content="https://0xroshii.github.io/daily-mandarin/icon.png">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
offline_games = {g: f'./{g}.html' for g in IDS}
offline_games.update({
    'street-talk': './street-talk-mandarin.html?lang=zh-CN',
    'photo-market': './mandarin-photo-match.html',
})
(r/'dist').mkdir(exist_ok=True)
for path, html in [
    (r/'index.html', page(URLS).replace('<title>', head + '<title>', 1)),
    (r/'dist/daily-mandarin.html', page(offline_games, './index.html')),
]:
    path.write_text(html, encoding='utf-8')
    print(path.relative_to(r), path.stat().st_size, 'bytes')
