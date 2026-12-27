{
const $ = id => document.getElementById(id), $app = $('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const LANGS = {
  'zh-CN': {
    code: 'zh-CN', label: 'Mandarin', native: '中文', title: 'Daily Mandarin',
    voiceRe: /zh[-_]CN/i, voiceFallbackRe: /^zh/i, voiceExcludeRe: /HK|TW/i,
    games: [
      { id: 'say-it-first', name: 'Say It First', mins: 5, what: 'Say today’s words aloud' },
      { id: 'tone-trainer', name: 'Tone Trainer', mins: 3, what: 'One round of Mix-ups' },
      { id: 'photo-market', name: 'Photo Market', mins: 4, what: 'One photo shift' },
      { id: 'mandarin-arcade', name: 'Mandarin Arcade', mins: 4, what: 'One arcade round' },
      { id: 'delivery-run', name: 'Delivery Run', mins: 5, what: 'One shift of deliveries' },
      { id: 'street-talk', name: 'Street Talk', mins: 5, what: 'One Mandarin chapter' },
      { id: 'text-back', name: 'Text Back', mins: 4, what: 'One short text chat' },
      { id: 'mandarin-stories', name: 'Graded Stories', mins: 4, what: 'Hear a story, catch the gist' }
    ],
    slots: [
      ['say-it-first', 'tone-trainer'],
      ['photo-market', 'mandarin-arcade'],
      ['delivery-run', 'street-talk', 'text-back', 'mandarin-stories']
    ]
  },
  'th-TH': {
    code: 'th-TH', label: 'Thai', native: 'ไทย', title: 'Daily Thai',
    voiceRe: /th[-_]TH/i, voiceFallbackRe: /^th/i, voiceExcludeRe: null,
    games: [
      { id: 'say-it-first', name: 'Say It First', mins: 5, what: 'Say today’s Thai words aloud' },
      { id: 'tone-trainer', name: 'Tone Trainer', mins: 3, what: 'Five Thai tones & mix-ups' },
      { id: 'photo-market', name: 'Photo Market', mins: 4, what: 'One Thai photo shift' },
      { id: 'mandarin-arcade', name: 'Thai Night Market', mins: 4, what: 'Night market, numbers & family' },
      { id: 'delivery-run', name: 'Delivery Run', mins: 5, what: 'One Bangkok delivery shift' },
      { id: 'street-talk', name: 'Street Talk', mins: 5, what: 'One Thai chapter' },
      { id: 'text-back', name: 'Text Back', mins: 4, what: 'One short Thai text chat' },
      { id: 'mandarin-stories', name: 'Graded Stories', mins: 4, what: 'Hear a Thai story, catch the gist' }
    ],
    slots: [
      ['say-it-first', 'tone-trainer'],
      ['photo-market', 'mandarin-arcade'],
      ['delivery-run', 'street-talk', 'text-back', 'mandarin-stories']
    ]
  },
  'el-GR': {
    code: 'el-GR', label: 'Greek', native: 'Ελληνικά', title: 'Daily Greek',
    voiceRe: /el[-_]GR/i, voiceFallbackRe: /^el/i, voiceExcludeRe: null,
    games: [
      { id: 'say-it-first', name: 'Say It First', mins: 5, what: 'Say today’s Greek words aloud' },
      { id: 'tone-trainer', name: 'Stress & Script', mins: 3, what: 'Greek stress marks & letters' },
      { id: 'photo-market', name: 'Photo Market', mins: 4, what: 'One Greek photo shift' },
      { id: 'mandarin-arcade', name: 'Greek Taverna', mins: 4, what: 'Taverna, numbers & locals' },
      { id: 'delivery-run', name: 'Delivery Run', mins: 5, what: 'One Athens delivery shift' },
      { id: 'street-talk', name: 'Street Talk', mins: 5, what: 'One Greek chapter' },
      { id: 'text-back', name: 'Text Back', mins: 4, what: 'One short Greek text chat' },
      { id: 'mandarin-stories', name: 'Graded Stories', mins: 4, what: 'Hear a Greek story, catch the gist' }
    ],
    slots: [
      ['say-it-first', 'tone-trainer'],
      ['photo-market', 'mandarin-arcade'],
      ['delivery-run', 'street-talk', 'text-back', 'mandarin-stories']
    ]
  }
};

const LANG_KEY = 'daily-mandarin.lang.v1';
let activeLang = (() => {
  try {
    const qp = new URLSearchParams(location.search).get('lang');
    if (qp && LANGS[qp]) return qp;
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && LANGS[saved]) return saved;
  } catch (e) {}
  return 'zh-CN';
})();

const langMeta = () => LANGS[activeLang] || LANGS['zh-CN'];
const urlMap = () => (SITE.langs && SITE.langs[activeLang]) || SITE.games;
const games = () => langMeta().games.map(s => ({ ...s, ...(urlMap()[s.id] || SITE.games[s.id]) }));
const stop = id => games().find(s => s.id === id);
const stopsForDay = day => {
  const sl = langMeta().slots;
  return [
    sl[0][day % sl[0].length],
    sl[1][Math.floor(day / 2) % sl[1].length],
    sl[2][day % sl[2].length]
  ].map(stop).filter(Boolean);
};
const todayStops = () => stopsForDay(Shared.day());
const bonusStops = () => {
  const todayIds = new Set(todayStops().map(s => s.id));
  return games().filter(s => !todayIds.has(s.id));
};
const session = new Set(); // session covers browsers that refuse to save
const hubKey = (lang = activeLang) => Shared.key('daily-mandarin.days.v1', lang);
function hubDays(lang = activeLang) {
  try {
    const saved = JSON.parse(localStorage.getItem(hubKey(lang)));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch (e) {}
  return {};
}
function days(lang = activeLang) {
  const shared = Shared.read(lang).days, hub = hubDays(lang), result = {};
  const valid = id => LANGS[lang].games.some(g => g.id === id);
  for (const day of new Set([...Object.keys(shared), ...Object.keys(hub)])) {
    result[day] = [...new Set([...(shared[day] || []), ...(Array.isArray(hub[day]) ? hub[day] : [])].filter(valid))];
  }
  const day = Shared.day();
  result[day] = [...new Set([...(result[day] || []), ...LANGS[lang].games.filter(s => session.has(`${lang}:${day}:${s.id}`)).map(s => s.id)])];
  return result;
}
function record(id, lang = activeLang) {
  const day = Shared.day(), saved = hubDays(lang);
  const valid = gid => LANGS[lang].games.some(g => g.id === gid);
  const list = Array.isArray(saved[day]) ? saved[day].filter(valid) : [];
  if (!list.includes(id)) list.push(id);
  saved[day] = list;
  try { localStorage.setItem(hubKey(lang), JSON.stringify(saved)); } catch (e) {}
  session.add(`${lang}:${day}:${id}`);
}
const doneIn = list => { const saved = days()[Shared.day()] || []; return list.filter(s => saved.includes(s.id)).map(s => s.id); };
const doneToday = () => doneIn(todayStops()), doneBonus = () => doneIn(bonusStops());
const nextStop = () => { const d = doneToday(); return todayStops().find(s => !d.includes(s.id)); };
function canSave() { try { localStorage.setItem('daily-mandarin.test', '1'); localStorage.removeItem('daily-mandarin.test'); return true; } catch (e) { return false; } }

function setLang(code) {
  if (!LANGS[code] || code === activeLang) return;
  activeLang = code;
  try { localStorage.setItem(LANG_KEY, code); } catch (e) {}
  if (location.hash) location.hash = '';
  else route();
}

function hush() { try { speechSynthesis.cancel(); } catch (e) {} }
function say(text) {
  hush(); if (!('speechSynthesis' in window)) return;
  const meta = langMeta(), vs = speechSynthesis.getVoices();
  const v = vs.find(v => meta.voiceRe.test(v.lang)) || vs.find(v => meta.voiceFallbackRe.test(v.lang) && (!meta.voiceExcludeRe || !meta.voiceExcludeRe.test(v.lang)));
  const u = new SpeechSynthesisUtterance(text); u.lang = meta.code; if (v) u.voice = v; u.rate = .8; speechSynthesis.speak(u);
}
const missed = () => Object.entries(Shared.read(activeLang).words).map(([hz, w]) => ({ hz, ...w })).sort((a, b) => b.n - a.n || b.at - a.at);
const daysDone = () => Object.values(days()).filter(list => list.length).length;
const seal = '<svg class="seal" aria-hidden="true" viewBox="0 0 32 32"><use href="#seal"/></svg>';
const row = (s, done, next) => `<button class="stop${s.id === next?.id ? ' upcoming' : ''}" data-act="go" data-id="${s.id}">
  <img src="${ART[s.id]}" alt=""><span>${s.name}<small>${s.what}</small></span>
  ${done.includes(s.id) ? `<em class="done">${seal}Done</em>` : `<em>${s.mins} min</em>`}
</button>`;
function home() {
  const now = new Date(), today = Shared.day(), stops = todayStops(), bonus = bonusStops(), d = doneToday(), dx = doneBonus(), to = nextStop(), words = missed(), saved = days(), n = daysDone(), meta = langMeta();
  const left = stops.filter(s => !d.includes(s.id)).reduce((t, s) => t + s.mins, 0);
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => { const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back), was = saved[today - back] || [], c = stopsForDay(today - back).filter(s => was.includes(s.id)).length, all = c === 3 || was.length >= 3, any = was.length;
    const mark = all ? seal : c || (any ? '+' : '');
    return `<li class="${all ? 'all' : any ? 'some' : ''}" data-count="${c}" ${back === 0 ? 'aria-current="date"' : ''} aria-label="${dt.toLocaleDateString('en', { weekday: 'long' })}: ${c} of 3 scheduled games${any && !c ? ', bonus practice' : ''}">${dt.toLocaleDateString('en', { weekday: 'short' })}<i aria-hidden="true">${mark}</i></li>`; }).join('');
  const langPicker = `<div class="langbar" role="group" aria-label="Language">${Object.values(LANGS).map(l =>
    `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${l.code === activeLang}"><small>${l.native}</small> ${l.label}</button>`
  ).join('')}</div>`;
  $app.innerHTML = `<div class="topbar">${SITE.back ? `<a href="${SITE.back}">All games</a>` : ''}${langPicker}</div>
  <section class="sheet">
    <svg class="binding" aria-hidden="true" width="100%" height="32"><use href="#ring" x="17%"/><use href="#ring" x="83%"/></svg>
    <b>${now.getDate()}</b>
    <h1>${now.toLocaleDateString('en', { weekday: 'long' })}</h1>
    <img class="rooftop" src="${ART.rooftop}" alt="">
    <p>${to ? `${d.length ? `${d.length} of 3 done. ` : `${activeLang === 'zh-CN' ? '' : `${meta.label} · `}Three games. `}About ${left} minutes${d.length ? ' left' : ''}.` : `All three done. ${n === 1 ? 'That’s your first day.' : `${n} days practised.`}`}</p>
    <ul class="week">${week}</ul>
  </section>
  ${canSave() ? '' : '<p class="note">This browser is not saving progress, so missed words can’t be shared. Private browsing can cause that.</p>'}
  ${to ? `<button class="main" data-act="go" data-id="${to.id}">${d.length ? 'Next: ' : 'Start with '}${to.name}</button>` : ''}
  ${stops.map(s => row(s, d, to)).join('')}
  <h2 class="more">Bonus rounds</h2>${bonus.map(s => row(s, dx)).join('')}
  <section class="card"><h2>Missed words${words.length ? `: ${words.length}` : ''}</h2>${words.length ? `<p class="soft">These come up more in the other ${meta.label} games. Right answers clear them. Tap to hear one.</p>${words.slice(0, 8).map((w, i) => `<button class="word" data-act="say" data-i="${i}"><span>${esc(w.py)}<small>${esc(w.en)}</small></span><small>${esc(stop(w.from)?.name || Shared.NAMES[w.from] || '')}</small></button>`).join('')}${words.length > 8 ? `<p class="soft">And ${words.length - 8} more.</p>` : ''}`
    : `<p class="soft">Nothing here yet. A ${meta.label} word you miss in one game appears here and comes up more in the others.</p>`}</section>
  ${n ? '<button data-act="copy">Copy my progress</button><div id="copied"></div>' : ''}`;
  const on = (a, fn) => $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b));
  on('lang', b => setLang(b.dataset.lang));
  on('go', b => { location.hash = b.dataset.id; });
  on('say', b => say(words[b.dataset.i].hz));
  on('copy', copy);
}

let frame = null, current = null;
function offer() {
  const to = nextStop(), b = $('next'), ready = current && (days()[Shared.day()] || []).includes(current.id) && (!to || to.id !== current.id);
  b.hidden = !ready; if (ready) { b.textContent = to ? `Next: ${to.name}` : 'All done'; b.onclick = () => { location.hash = to ? to.id : ''; }; }
}
function route() {
  hush(); if (frame) { try { frame.contentWindow.speechSynthesis.cancel(); } catch (e) {} frame.remove(); frame = null; }
  const meta = langMeta();
  current = stop(location.hash.slice(1)) || null; $('play').hidden = !current; $app.hidden = !!current;
  if (!current) { document.title = meta.title; home(); scrollTo(0, 0); return; }
  document.title = `${current.name}, ${meta.title}`; $('name').textContent = `${current.name}${activeLang === 'zh-CN' ? '' : ` · ${meta.label}`}`;
  frame = document.createElement('iframe'); frame.title = current.name; frame.allow = 'autoplay; microphone'; frame.src = current.url;
  frame.onload = () => { try { frame.focus(); } catch (e) {} }; $('play').append(frame); offer();
}
$('back').onclick = () => { location.hash = ''; };
addEventListener('hashchange', route);
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || !e.data || e.data.mandarinDone !== current?.id) return;
  const msgLang = e.data.lang || 'zh-CN';
  if (msgLang !== activeLang) return;
  record(current.id, msgLang); offer(); const to = nextStop(); $('live').textContent = to ? `Round finished. Next is ${to.name}.` : 'All three games are done for today.';
});
const refresh = () => { if (current) offer(); else home(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else refresh(); });
addEventListener('storage', e => {
  if (e.key === Shared.key('mandarin-shared.v1', activeLang) || e.key === hubKey(activeLang)) refresh();
});
addEventListener('pageshow', e => { if (e.persisted) refresh(); });

async function copy() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, box = $('copied'), words = missed(), meta = langMeta();
  const text = `### ${iso}: ${meta.title}\n- Done today: ${[...doneToday(), ...doneBonus()].map(i => stop(i).name).join(', ') || 'none yet'}\n- Days practised: ${daysDone()}\n- Missed words: ${words.map(w => `${w.hz} ${w.py} (${w.en}, ${stop(w.from)?.name || Shared.NAMES[w.from]})`).join('; ') || 'none'}`;
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="6" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
route();
}
