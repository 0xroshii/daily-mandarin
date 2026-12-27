"""Write index.html (public page, next to the games' own pages) and dist/daily-mandarin.html (for a folder that holds every game as one file)."""
import json
from pathlib import Path
r = Path(__file__).parent
IDS = ('say-it-first', 'tone-trainer', 'delivery-run', 'text-back', 'mandarin-stories', 'mandarin-arcade', 'street-talk', 'photo-market')
URLS = {g: f'../{g}/' for g in IDS}
URLS.update({'street-talk': '../street-talk/?lang=zh-CN', 'photo-market': '../photo-market/mandarin/'})
def page(site):
    s = (r/'app.html').read_text()
    for mark, text in (('SITE', f'const SITE = {json.dumps(site)};'), ('SHARED', (r/'shared.js').read_text()), ('MAIN', (r/'main.js').read_text())):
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
public = page({'back': '', 'games': {g: {'url': URLS[g], 'icon': f'../{g}/icon.png'} for g in IDS}})
(r/'index.html').write_text(public.replace('<title>', head + '<title>', 1))
(r/'dist').mkdir(exist_ok=True)
offline_games = {g: {'url': f'./{g}.html', 'icon': f'icons/{g}.png'} for g in IDS}
offline_games.update({
    'street-talk': {'url': './street-talk-mandarin.html?lang=zh-CN', 'icon': 'icons/street-talk-mandarin.png'},
    'photo-market': {'url': './mandarin-photo-match.html', 'icon': 'icons/mandarin-photo-match.png'},
})
(r/'dist/daily-mandarin.html').write_text(page({'back': './index.html', 'games': offline_games}))
print(len(public), 'characters')
