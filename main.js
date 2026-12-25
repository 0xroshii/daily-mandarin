{
const $ = id => document.getElementById(id), $app = $('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const full = s => ({ ...s, name: Shared.NAMES[s.id], ...SITE.games[s.id] });
const STOPS = [
  { id: 'say-it-first', mins: 5, what: 'Say today’s words aloud' },
  { id: 'tone-trainer', mins: 3, what: 'One round of Mix-ups' },
  { id: 'delivery-run', mins: 5, what: 'One shift of deliveries' }
].map(full);
// Optional games. They share missed words and can be ticked off, but the day is complete without them.
const EXTRAS = [
  { id: 'text-back', mins: 4, what: 'One short text chat' },
  { id: 'mandarin-stories', mins: 4, what: 'Hear a story, catch the gist' }
].map(full);
const stop = id => [...STOPS, ...EXTRAS].find(s => s.id === id), session = new Set(); // session covers browsers that refuse to save
const doneIn = list => { const saved = Shared.read().days[Shared.day()] || []; return list.filter(s => saved.includes(s.id) || session.has(Shared.day() + s.id)).map(s => s.id); };
const doneToday = () => doneIn(STOPS), doneExtras = () => doneIn(EXTRAS);
const nextStop = () => { const d = doneToday(); return STOPS.find(s => !d.includes(s.id)); };
function canSave() { try { localStorage.setItem('daily-mandarin.test', '1'); localStorage.removeItem('daily-mandarin.test'); return true; } catch (e) { return false; } }

function hush() { try { speechSynthesis.cancel(); } catch (e) {} }
function say(text) {
  hush(); if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices(), v = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && !/HK|TW/i.test(v.lang));
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (v) u.voice = v; u.rate = .8; speechSynthesis.speak(u);
}
const missed = () => Object.entries(Shared.read().words).map(([hz, w]) => ({ hz, ...w })).sort((a, b) => b.n - a.n || b.at - a.at);
const daysDone = () => new Set([...Object.entries(Shared.read().days).filter(([, l]) => l.length).map(([d]) => +d), ...(doneToday().length + doneExtras().length ? [Shared.day()] : [])]).size;

const row = (s, done) => `<button class="stop" data-act="go" data-id="${s.id}"><img src="${s.icon}" alt=""><span>${s.name}<small>${s.what}</small></span>${done.includes(s.id) ? '<em class="done">Done</em>' : `<em>${s.mins} min</em>`}</button>`;
function home() {
  const now = new Date(), today = Shared.day(), d = doneToday(), dx = doneExtras(), to = nextStop(), words = missed(), days = Shared.read().days, n = daysDone();
  const left = STOPS.filter(s => !d.includes(s.id)).reduce((t, s) => t + s.mins, 0);
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => { const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back), was = days[today - back] || [], c = back ? STOPS.filter(s => was.includes(s.id)).length : d.length, any = c || (back ? was.length : dx.length);
    return `<li class="${c >= 3 ? 'all' : any ? 'some' : ''}" aria-label="${dt.toLocaleDateString('en', { weekday: 'long' })}: ${c} of 3 games${any && !c ? ', extra practice' : ''}">${dt.toLocaleDateString('en', { weekday: 'short' })}<i aria-hidden="true">${c >= 3 ? '✓' : c || (any ? '+' : '')}</i></li>`; }).join('');
  $app.innerHTML = `${SITE.back ? `<a href="${SITE.back}">All games</a>` : ''}
  <section class="sheet"><b>${now.getDate()}</b><h1>${now.toLocaleDateString('en', { weekday: 'long' })}</h1><p>${to ? `${d.length ? `${d.length} of 3 done. ` : 'Three games. '}About ${left} minutes${d.length ? ' left' : ''}.` : `All three done. ${n === 1 ? 'That’s your first day.' : `${n} days practised.`}`}</p><ul class="week">${week}</ul></section>
  ${canSave() ? '' : '<p class="note">This browser is not saving progress, so missed words can’t be shared. Private browsing can cause that.</p>'}
  ${to ? `<button class="main" data-act="go" data-id="${to.id}">${d.length ? 'Next: ' : 'Start with '}${to.name}</button>` : ''}
  ${STOPS.map(s => row(s, d)).join('')}
  <h2 class="more">If you have more time</h2>${EXTRAS.map(s => row(s, dx)).join('')}
  <section class="card"><h2>Missed words${words.length ? `: ${words.length}` : ''}</h2>${words.length ? `<p class="soft">These come up more in the other games. Right answers clear them. Tap to hear one.</p>${words.slice(0, 8).map((w, i) => `<button class="word" data-act="say" data-i="${i}"><span>${esc(w.py)}<small>${esc(w.en)}</small></span><small>${Shared.NAMES[w.from]}</small></button>`).join('')}${words.length > 8 ? `<p class="soft">And ${words.length - 8} more.</p>` : ''}`
    : '<p class="soft">Nothing here yet. A word you miss in one game appears here and comes up more in the others.</p>'}</section>
  ${n ? '<button data-act="copy">Copy my progress</button><div id="copied"></div>' : ''}`;
  const on = (a, fn) => $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b));
  on('go', b => { location.hash = b.dataset.id; }); on('say', b => say(words[b.dataset.i].hz)); on('copy', copy);
}

/* ---------- playing a game inside the page ---------- */
let frame = null, current = null;
function offer() {
  const to = nextStop(), b = $('next'), ready = current && [...doneToday(), ...doneExtras()].includes(current.id) && (!to || to !== current);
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
  if (!frame || e.source !== frame.contentWindow || !e.data || !stop(e.data.mandarinDone)) return;
  session.add(Shared.day() + e.data.mandarinDone); offer(); const to = nextStop(); $('live').textContent = to ? `Round finished. Next is ${to.name}.` : 'All three games are done for today.';
});
const refresh = () => { if (current) offer(); else home(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else refresh(); });
addEventListener('storage', e => { if (e.key === Shared.KEY) refresh(); }); addEventListener('pageshow', e => { if (e.persisted) refresh(); });

async function copy() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, box = $('copied'), words = missed();
  const text = `### ${iso}: Daily Mandarin\n- Done today: ${[...doneToday(), ...doneExtras()].map(i => stop(i).name).join(', ') || 'none yet'}\n- Days practised: ${daysDone()}\n- Missed words: ${words.map(w => `${w.hz} ${w.py} (${w.en}, ${Shared.NAMES[w.from]})`).join('; ') || 'none'}`;
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="6" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
route();
}
