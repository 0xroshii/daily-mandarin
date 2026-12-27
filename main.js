{
const $ = id => document.getElementById(id), $app = $('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GAMES = [
  { id: 'say-it-first', name: 'Say It First', mins: 5, what: 'Say today’s words aloud' },
  { id: 'tone-trainer', name: 'Tone Trainer', mins: 3, what: 'One round of Mix-ups' },
  { id: 'photo-market', name: 'Photo Market', mins: 4, what: 'One photo shift' },
  { id: 'mandarin-arcade', name: 'Mandarin Arcade', mins: 4, what: 'One arcade round' },
  { id: 'delivery-run', name: 'Delivery Run', mins: 5, what: 'One shift of deliveries' },
  { id: 'street-talk', name: 'Street Talk', mins: 5, what: 'One Mandarin chapter' },
  { id: 'text-back', name: 'Text Back', mins: 4, what: 'One short text chat' },
  { id: 'mandarin-stories', name: 'Graded Stories', mins: 4, what: 'Hear a story, catch the gist' }
].map(s => ({ ...s, ...SITE.games[s.id] }));
const stop = id => GAMES.find(s => s.id === id);
const slots = [
  ['say-it-first', 'tone-trainer'],
  ['photo-market', 'mandarin-arcade'],
  ['delivery-run', 'street-talk', 'text-back', 'mandarin-stories']
];
const stopsForDay = day => [slots[0][day % 2], slots[1][Math.floor(day / 2) % 2], slots[2][day % 4]].map(stop);
const todayStops = () => stopsForDay(Shared.day());
const bonusStops = () => GAMES.filter(s => !todayStops().includes(s));
const session = new Set(); // session covers browsers that refuse to save
const HUB_KEY = 'daily-mandarin.days.v1';
function hubDays() {
  try {
    const saved = JSON.parse(localStorage.getItem(HUB_KEY));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch (e) {}
  return {};
}
function days() {
  const shared = Shared.read().days, hub = hubDays(), result = {};
  for (const day of new Set([...Object.keys(shared), ...Object.keys(hub)])) {
    result[day] = [...new Set([...(shared[day] || []), ...(Array.isArray(hub[day]) ? hub[day] : [])].filter(id => stop(id)))];
  }
  const day = Shared.day();
  result[day] = [...new Set([...(result[day] || []), ...GAMES.filter(s => session.has(day + s.id)).map(s => s.id)])];
  return result;
}
function record(id) {
  const day = Shared.day(), saved = hubDays(), list = Array.isArray(saved[day]) ? saved[day].filter(s => stop(s)) : [];
  if (!list.includes(id)) list.push(id);
  saved[day] = list;
  try { localStorage.setItem(HUB_KEY, JSON.stringify(saved)); } catch (e) {}
  session.add(day + id);
}
const doneIn = list => { const saved = days()[Shared.day()] || []; return list.filter(s => saved.includes(s.id)).map(s => s.id); };
const doneToday = () => doneIn(todayStops()), doneBonus = () => doneIn(bonusStops());
const nextStop = () => { const d = doneToday(); return todayStops().find(s => !d.includes(s.id)); };
function canSave() { try { localStorage.setItem('daily-mandarin.test', '1'); localStorage.removeItem('daily-mandarin.test'); return true; } catch (e) { return false; } }

function hush() { try { speechSynthesis.cancel(); } catch (e) {} }
function say(text) {
  hush(); if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices(), v = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && !/HK|TW/i.test(v.lang));
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (v) u.voice = v; u.rate = .8; speechSynthesis.speak(u);
}
const missed = () => Object.entries(Shared.read().words).map(([hz, w]) => ({ hz, ...w })).sort((a, b) => b.n - a.n || b.at - a.at);
const daysDone = () => Object.values(days()).filter(list => list.length).length;
const seal = '<svg class="seal" aria-hidden="true" viewBox="0 0 32 32"><use href="#seal"/></svg>';
const row = (s, done, next) => `<button class="stop${s === next ? ' upcoming' : ''}" data-act="go" data-id="${s.id}">
  <img src="${ART[s.id]}" alt=""><span>${s.name}<small>${s.what}</small></span>
  ${done.includes(s.id) ? `<em class="done">${seal}Done</em>` : `<em>${s.mins} min</em>`}
</button>`;
function home() {
  const now = new Date(), today = Shared.day(), stops = todayStops(), bonus = bonusStops(), d = doneToday(), dx = doneBonus(), to = nextStop(), words = missed(), saved = days(), n = daysDone();
  const left = stops.filter(s => !d.includes(s.id)).reduce((t, s) => t + s.mins, 0);
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => { const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back), was = saved[today - back] || [], c = stopsForDay(today - back).filter(s => was.includes(s.id)).length, all = c === 3 || was.length >= 3, any = was.length;
    const mark = all ? seal : c || (any ? '+' : '');
    return `<li class="${all ? 'all' : any ? 'some' : ''}" data-count="${c}" ${back === 0 ? 'aria-current="date"' : ''} aria-label="${dt.toLocaleDateString('en', { weekday: 'long' })}: ${c} of 3 scheduled games${any && !c ? ', bonus practice' : ''}">${dt.toLocaleDateString('en', { weekday: 'short' })}<i aria-hidden="true">${mark}</i></li>`; }).join('');
  $app.innerHTML = `${SITE.back ? `<a href="${SITE.back}">All games</a>` : ''}
  <section class="sheet">
    <svg class="binding" aria-hidden="true" width="100%" height="32"><use href="#ring" x="17%"/><use href="#ring" x="83%"/></svg>
    <b>${now.getDate()}</b>
    <h1>${now.toLocaleDateString('en', { weekday: 'long' })}</h1>
    <img class="rooftop" src="${ART.rooftop}" alt="">
    <p>${to ? `${d.length ? `${d.length} of 3 done. ` : 'Three games. '}About ${left} minutes${d.length ? ' left' : ''}.` : `All three done. ${n === 1 ? 'That’s your first day.' : `${n} days practised.`}`}</p>
    <ul class="week">${week}</ul>
  </section>
  ${canSave() ? '' : '<p class="note">This browser is not saving progress, so missed words can’t be shared. Private browsing can cause that.</p>'}
  ${to ? `<button class="main" data-act="go" data-id="${to.id}">${d.length ? 'Next: ' : 'Start with '}${to.name}</button>` : ''}
  ${stops.map(s => row(s, d, to)).join('')}
  <h2 class="more">Bonus rounds</h2>${bonus.map(s => row(s, dx)).join('')}
  <section class="card"><h2>Missed words${words.length ? `: ${words.length}` : ''}</h2>${words.length ? `<p class="soft">These come up more in the other games. Right answers clear them. Tap to hear one.</p>${words.slice(0, 8).map((w, i) => `<button class="word" data-act="say" data-i="${i}"><span>${esc(w.py)}<small>${esc(w.en)}</small></span><small>${esc(stop(w.from)?.name || Shared.NAMES[w.from] || '')}</small></button>`).join('')}${words.length > 8 ? `<p class="soft">And ${words.length - 8} more.</p>` : ''}`
    : '<p class="soft">Nothing here yet. A word you miss in one game appears here and comes up more in the others.</p>'}</section>
  ${n ? '<button data-act="copy">Copy my progress</button><div id="copied"></div>' : ''}`;
  const on = (a, fn) => $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b));
  on('go', b => { location.hash = b.dataset.id; }); on('say', b => say(words[b.dataset.i].hz)); on('copy', copy);
}

let frame = null, current = null;
function offer() {
  const to = nextStop(), b = $('next'), ready = current && (days()[Shared.day()] || []).includes(current.id) && (!to || to !== current);
  b.hidden = !ready; if (ready) { b.textContent = to ? `Next: ${to.name}` : 'All done'; b.onclick = () => { location.hash = to ? to.id : ''; }; }
}
function route() {
  hush(); if (frame) { try { frame.contentWindow.speechSynthesis.cancel(); } catch (e) {} frame.remove(); frame = null; }
  current = stop(location.hash.slice(1)) || null; $('play').hidden = !current; $app.hidden = !!current;
  if (!current) { document.title = 'Daily Mandarin'; home(); scrollTo(0, 0); return; }
  document.title = `${current.name}, Daily Mandarin`; $('name').textContent = current.name;
  frame = document.createElement('iframe'); frame.title = current.name; frame.allow = 'autoplay; microphone'; frame.src = current.url;
  frame.onload = () => { try { frame.focus(); } catch (e) {} }; $('play').append(frame); offer();
}
$('back').onclick = () => { location.hash = ''; };
addEventListener('hashchange', route);
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || !e.data || e.data.mandarinDone !== current?.id) return;
  record(current.id); offer(); const to = nextStop(); $('live').textContent = to ? `Round finished. Next is ${to.name}.` : 'All three games are done for today.';
});
const refresh = () => { if (current) offer(); else home(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else refresh(); });
addEventListener('storage', e => { if (e.key === Shared.KEY || e.key === HUB_KEY) refresh(); }); addEventListener('pageshow', e => { if (e.persisted) refresh(); });

async function copy() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, box = $('copied'), words = missed();
  const text = `### ${iso}: Daily Mandarin\n- Done today: ${[...doneToday(), ...doneBonus()].map(i => stop(i).name).join(', ') || 'none yet'}\n- Days practised: ${daysDone()}\n- Missed words: ${words.map(w => `${w.hz} ${w.py} (${w.en}, ${stop(w.from)?.name || Shared.NAMES[w.from]})`).join('; ') || 'none'}`;
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="6" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
route();
}
