{
const LABS = window.LABS, SP = window.SPECIMENS, ST = window.STAGES, SRC = window.SRC, TERMS = window.TERMS, SUMS = window.SUMMARIES;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const img = n => 'img/' + n + '.jpg';
const byId = Object.fromEntries(SP.map(s => [s.id, s]));
const labName = n => LABS.find(l => l.n === n);
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- speech ----------
let voice = null;
function findVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  voice = vs.find(v => /en[-_]US/i.test(v.lang) && /Samantha|Google US|Aria|Jenny|Ava|Allison/i.test(v.name))
    || vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /en[-_]GB/i.test(v.lang)) || vs[0] || null;
}
if ('speechSynthesis' in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
function say(text, slow) {
  if (!('speechSynthesis' in window)) { toast('متصفحك ما بيدعم الصوت، اقرا التهجئة المكتوبة'); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : 'en-US'; if (voice) u.voice = voice;
    u.rate = slow ? 0.5 : 0.82;
    speechSynthesis.speak(u);
  } catch { toast('ما قدرت شغّل الصوت'); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) { e.preventDefault(); say(b.dataset.say, b.dataset.slow === '1'); }
});
const sayBtn = (t, label, small) => `<button class="say${small ? ' s' : ''}" data-say="${esc(t)}" aria-label="${esc(label)}">${ICON}</button>`;
const slowBtn = t => `<button class="slow" data-say="${esc(t)}" data-slow="1">بطيء</button>`;

// ---------- all images flattened ----------
const IMGS = SP.flatMap(s => s.imgs.map(([f, src]) => ({ f, src, s })));

// ---------- hero ----------
$('#stats').innerHTML = [[SP.length, 'عينة'], [IMGS.length, 'صورة'], [LABS.length, 'لابات']]
  .map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('');
let heroCur;
function heroNext() {
  heroCur = pick(IMGS);
  $('#heroImg').src = img(heroCur.f);
  $('#heroAns').innerHTML = '';
  $('#heroReveal').hidden = false;
}
$('#heroReveal').onclick = () => {
  const s = heroCur.s, st = ST[s.st];
  $('#heroAns').innerHTML = `<div class="sci">${esc(s.sci)}</div><div>${esc(st.t)} · ${esc(st.ar)}</div>`;
  $('#heroReveal').hidden = true;
  say(s.tts + '. ' + st.tts);
};
$('#heroNext').onclick = heroNext;
$('#heroImg').onclick = () => openLb(heroCur.f, '');
heroNext();

// ---------- lightbox ----------
const lb = $('#lb');
function openLb(f, cap) { $('#lbImg').src = img(f); $('#lbCap').textContent = cap; try { lb.showModal(); } catch { lb.setAttribute('open', ''); } }
$('#lbClose').onclick = () => lb.close();
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

// ---------- study ----------
let labFilter = store.get('para-lab', 0), query = '';
function renderChips() {
  $('#labChips').innerHTML = [{ n: 0, ar: 'الكل' }, ...LABS].map(l =>
    `<button class="chip" data-lab="${l.n}" aria-pressed="${l.n === labFilter}">${l.n ? 'لاب ' + l.n + ' · ' : ''}${esc(l.ar)}</button>`).join('');
}
$('#labChips').addEventListener('click', e => {
  const b = e.target.closest('[data-lab]'); if (!b) return;
  labFilter = +b.dataset.lab; store.set('para-lab', labFilter); renderChips(); renderLabs();
});
$('#q').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); renderLabs(); });

function card(s) {
  const st = ST[s.st];
  const shots = s.imgs.map(([f, src], i) =>
    `<figure><img src="${img(f)}" alt="${esc(s.sci + ' ' + st.t)}" loading="lazy" data-zoom="${f}" data-cap="${esc(s.sci + ' · ' + st.t + ' · ' + SRC[src][0])}"><figcaption>${esc(SRC[src][0])}</figcaption></figure>`).join('');
  const dots = s.imgs.length > 1 ? `<div class="shots-nav">${s.imgs.map((_, i) => `<button data-dot="${i}" aria-label="صورة ${i + 1}" aria-current="${i === 0}"></button>`).join('')}</div>` : '';
  return `<article class="card" id="c-${s.id}">
    <div class="shots" data-shots>${shots}</div>${dots}
    <div class="cb">
      <div class="name"><span class="sci">${esc(s.sci)}</span>${sayBtn(s.tts, 'اسمع ' + s.sci)}</div>
      <div class="pron"><span class="ltr">${esc(s.en)}</span><span>${esc(s.ar)}</span>${slowBtn(s.tts)}</div>
      <div class="stage">${esc(st.t)} · ${esc(st.ar)} ${sayBtn(st.tts, 'اسمع ' + st.t, true)}</div>
      <div class="feat">
        <ul>${s.fa.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <details><summary>English</summary><div class="ltr" dir="ltr"><ul>${s.fe.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>
      </div>
      ${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
    </div></article>`;
}
function renderLabs() {
  const out = LABS.filter(l => !labFilter || l.n === labFilter).map(l => {
    const list = SP.filter(s => s.lab === l.n && (!query || (s.sci + ' ' + s.ar + ' ' + ST[s.st].t + ' ' + ST[s.st].ar).toLowerCase().includes(query)));
    if (!list.length) return '';
    return `<section class="lab"><h3><span class="n">لاب ${l.n === 9 ? 'أخير' : l.n}</span>${esc(l.ar)}<small>${esc(l.en)}</small></h3><div class="grid">${list.map(card).join('')}</div></section>`;
  }).join('');
  $('#labs').innerHTML = out || '<p>ما في نتيجة. جرّب اسم تاني.</p>';
}
$('#labs').addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]'); if (z) { openLb(z.dataset.zoom, z.dataset.cap); return; }
  const d = e.target.closest('[data-dot]');
  if (d) { const sh = d.closest('.card').querySelector('[data-shots]'); sh.scrollTo({ left: +d.dataset.dot * sh.clientWidth, behavior: 'smooth' }); }
});
$('#labs').addEventListener('scroll', e => {
  const sh = e.target; if (!sh.matches || !sh.matches('[data-shots]')) return;
  const i = Math.round(sh.scrollLeft / sh.clientWidth);
  sh.closest('.card').querySelectorAll('[data-dot]').forEach((b, k) => b.setAttribute('aria-current', k === i));
}, true);
renderChips(); renderLabs();

// ---------- summaries ----------
function renderSums() {
  $('#sums').innerHTML = SUMS.map(sm => {
    const l = labName(sm.lab);
    const specs = SP.filter(s => s.lab === sm.lab);
    const tbl = sm.cmp ? `<div class="scroll"><table class="stack"><thead><tr>${sm.cmp.h.map((h, i) => `<th>${i ? `<span class="sci">${esc(h)}</span>` : 'المقارنة · Compare'}</th>`).join('')}</tr></thead><tbody>${sm.cmp.r.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    return `<section class="lab"><h3><span class="n">لاب ${sm.lab === 9 ? 'أخير' : sm.lab}</span>${esc(l.ar)}<small>${esc(l.en)}</small></h3>
      <div class="sum"><div class="ar"><ul>${sm.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="ltr" dir="ltr"><ul>${sm.e.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>${tbl}
      <div class="mini">${specs.map(s => `<a href="#study" data-jump="${s.id}"><img src="${img(s.imgs[0][0])}" alt="" loading="lazy"><span class="sci">${esc(s.sci.split(' ')[0])}</span> ${esc(ST[s.st].ar)}</a>`).join('')}</div></section>`;
  }).join('');
}
renderSums();
document.querySelector('.seg').addEventListener('click', e => {
  const b = e.target.closest('[data-lang]'); if (!b) return;
  document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const v = $('#v-summary'); v.classList.remove('lang-ar', 'lang-en'); if (b.dataset.lang !== 'both') v.classList.add('lang-' + b.dataset.lang);
});
$('#sums').addEventListener('click', e => {
  const a = e.target.closest('[data-jump]'); if (!a) return;
  e.preventDefault(); labFilter = 0; query = ''; $('#q').value = ''; renderChips(); renderLabs();
  location.hash = 'study'; show('study');
  setTimeout(() => document.getElementById('c-' + a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
});

// ---------- sounds ----------
const names = [...new Map(SP.map(s => [s.sci, s])).values()];
const termRow = (t, tts, en, ar, m) => `<div class="term"><div class="t"><div class="ltr">${esc(t)}</div><small class="ltr">${esc(en)}</small><small>${esc(ar)}${m ? ' · ' + esc(m) : ''}</small></div>${slowBtn(tts)}${sayBtn(tts, 'اسمع ' + t)}</div>`;
$('#namesList').innerHTML = names.map(s => termRow(s.sci, s.tts, s.en, s.ar, '')).join('');
$('#stagesList').innerHTML = Object.values(ST).filter(s => s.m).map(s => termRow(s.t, s.tts, s.en, s.ar, s.m)).join('');
$('#termsList').innerHTML = TERMS.map(([t, en, ar, m]) => termRow(t, t, en, ar, m)).join('');

// ---------- quiz ----------
const MODES = [
  { k: 'img', t: 'شو هاي العينة؟', d: 'بتطلعلك صورة وبتختار الاسم والطور، متل امتحان العملي.' },
  { k: 'listen', t: 'اسمع واختار', d: 'بتسمع الاسم وبتختار كيف بينكتب.' },
  { k: 'clue', t: 'من المعلومة', d: 'بتقرا الميزة وبتعرف مين الطفيلي.' },
  { k: 'mix', t: 'امتحان شامل', d: 'خليط من الأنواع التلاتة.' }
];
let qs = { mode: 'img', labs: new Set(LABS.map(l => l.n)), count: 15 };
let run = null;
const label = s => `<span class="sci">${esc(s.sci)}</span><small>${esc(ST[s.st].t)} · ${esc(ST[s.st].ar)}</small>`;

function distractors(s, n, pool, key) {
  const k = key || (x => x.id);
  const same = shuffle(pool.filter(x => k(x) !== k(s) && x.lab === s.lab));
  const other = shuffle(pool.filter(x => k(x) !== k(s) && x.lab !== s.lab));
  const out = [], seen = new Set([k(s)]);
  for (const x of [...same, ...other]) { if (out.length >= n) break; if (!seen.has(k(x))) { seen.add(k(x)); out.push(x); } }
  return out;
}
function makeQ(kind, pool) {
  if (kind === 'img') {
    const im = pick(IMGS.filter(i => qs.labs.has(i.s.lab)));
    const opts = shuffle([im.s, ...distractors(im.s, 3, SP)]);
    return { kind, s: im.s, f: im.f, opts, prompt: 'شو هاي العينة؟', sub: 'اختار الاسم والطور. الصورة: ' + SRC[im.src][0] };
  }
  if (kind === 'listen') {
    const s = pick(pool);
    const uniq = [...new Map(SP.map(x => [x.sci, x])).values()];
    const opts = shuffle([s, ...distractors(s, 3, uniq, x => x.sci)]);
    return { kind, s, f: s.imgs[0][0], opts, prompt: 'اسمع الاسم واختار كيف بينكتب', sub: 'اضغط الزر لتسمع مرة تانية' };
  }
  const s = pick(pool);
  const opts = shuffle([s, ...distractors(s, 3, SP)]);
  return { kind, s, f: s.imgs[0][0], opts, prompt: s.ca, sub: s.ce };
}
function buildRun() {
  const pool = SP.filter(s => qs.labs.has(s.lab));
  if (!pool.length) return null;
  const list = [], used = new Set();
  for (let i = 0; i < qs.count; i++) {
    const kind = qs.mode === 'mix' ? pick(['img', 'img', 'listen', 'clue']) : qs.mode;
    let q, tries = 0;
    do { q = makeQ(kind, pool); tries++; } while (used.has(kind + q.s.id + q.f) && tries < 20);
    used.add(kind + q.s.id + q.f); list.push(q);
  }
  return { list, i: 0, score: 0, wrong: [], answered: false };
}
function setup() {
  const best = store.get('para-best', null);
  $('#quizRoot').innerHTML = `<div class="head"><div><h2>الاختبار</h2><p>اختار النوع واللابات وعدد الأسئلة.${best ? ` أحسن نتيجة إلك: ${best.p}%` : ''}</p></div></div>
  <div class="qsetup">
    <div><h3>نوع الأسئلة</h3><div class="modes">${MODES.map(m => `<button class="mode" data-mode="${m.k}" aria-pressed="${m.k === qs.mode}"><b>${m.t}</b><span>${m.d}</span></button>`).join('')}</div></div>
    <div><h3>اللابات</h3><div class="chips" style="flex-wrap:wrap">${LABS.map(l => `<button class="chip" data-qlab="${l.n}" aria-pressed="${qs.labs.has(l.n)}">لاب ${l.n === 9 ? 'أخير' : l.n} · ${esc(l.ar)}</button>`).join('')}</div></div>
    <div><h3>عدد الأسئلة</h3><div class="seg">${[10, 15, 25, 40].map(n => `<button data-count="${n}" aria-pressed="${n === qs.count}">${n}</button>`).join('')}</div></div>
    <div><button class="btn y" id="qStart">ابدأ</button></div>
  </div>`;
}
function renderQ() {
  const q = run.list[run.i], n = run.list.length;
  const pic = q.kind === 'listen'
    ? `<div style="text-align:center"><button class="big-say" data-say="${esc(q.s.tts)}" aria-label="اسمع">${ICON}</button>${slowBtn(q.s.tts)}</div>`
    : `<div class="qpic"><img src="${img(q.f)}" alt="صورة السؤال" data-zoomq="${q.f}"></div>`;
  $('#quizRoot').innerHTML = `<div class="bar"><i style="width:${(run.i / n) * 100}%"></i></div>
  <div class="qbox">${pic}
    <div><p class="qsub">سؤال ${run.i + 1} من ${n} · العلامة ${run.score}</p>
      <p class="qprompt">${esc(q.prompt)}</p>${q.kind === 'clue' ? `<p class="qsub ltr" dir="ltr">${esc(q.sub)}</p>` : `<p class="qsub">${esc(q.sub)}</p>`}
      <div class="opts">${q.opts.map((o, i) => `<button class="opt" data-opt="${i}">${q.kind === 'listen' ? `<span class="sci">${esc(o.sci)}</span>` : label(o)}</button>`).join('')}</div>
      <div class="fb" id="fb"></div>
      <div class="qnav"><button class="btn" id="qQuit">إنهاء</button></div>
    </div></div>`;
  run.answered = false;
  if (q.kind === 'listen') setTimeout(() => say(q.s.tts), 250);
}
function answer(i) {
  if (run.answered) return; run.answered = true;
  const q = run.list[run.i], o = q.opts[i];
  const right = q.kind === 'listen' ? o.sci === q.s.sci : o.id === q.s.id;
  if (right) run.score++; else run.wrong.push(q);
  document.querySelectorAll('[data-opt]').forEach((b, k) => {
    const x = q.opts[k], ok = q.kind === 'listen' ? x.sci === q.s.sci : x.id === q.s.id;
    if (ok) b.classList.add('ok'); else if (k === i) b.classList.add('no');
    b.disabled = true;
  });
  const st = ST[q.s.st];
  const fb = $('#fb');
  fb.innerHTML = `<b>${right ? 'صح، برافو' : 'غلط'}</b> · <span class="sci">${esc(q.s.sci)}</span> ${sayBtn(q.s.tts, 'اسمع', true)} · ${esc(st.t)} (${esc(st.ar)})<br><span class="ltr" dir="ltr">${esc(q.s.en)}</span><br>${esc(q.s.fa[0])}${q.kind === 'listen' ? `<br><img src="${img(q.f)}" alt="" style="width:120px;height:120px;object-fit:cover;border-radius:12px;margin-top:8px">` : ''}
  <div class="qnav"><button class="btn y" id="qNext">${run.i + 1 < run.list.length ? 'السؤال الجاي' : 'شوف النتيجة'}</button></div>`;
  fb.classList.add('on');
  $('#qNext').focus();
}
function results() {
  const n = run.list.length, p = Math.round(run.score / n * 100);
  const best = store.get('para-best', null);
  if (!best || p > best.p) store.set('para-best', { p });
  $('#quizRoot').innerHTML = `<div class="head"><div><h2>النتيجة</h2><p>${p >= 85 ? 'ممتاز، جاهز للعملي.' : p >= 60 ? 'منيح، راجع الغلطات تحت.' : 'بدها مراجعة، ارجع عالعينات وجرّب كمان مرة.'}</p></div><div class="score">${run.score}/${n}</div></div>
  <div class="qnav">${run.wrong.length ? '<button class="btn y" id="qRetry">عيد الأسئلة الغلط</button>' : ''}<button class="btn" id="qAgain">اختبار جديد</button></div>
  ${run.wrong.length ? `<h3 style="margin-top:24px">الأسئلة اللي غلطت فيها</h3><div class="review">${run.wrong.map(q => `<div class="rv"><img src="${img(q.f)}" alt=""><div style="flex:1"><span class="sci">${esc(q.s.sci)}</span> · ${esc(ST[q.s.st].ar)}<br><small>${esc(q.s.fa[0])}</small></div>${sayBtn(q.s.tts, 'اسمع', true)}</div>`).join('')}</div>` : ''}`;
}
$('#quizRoot').addEventListener('click', e => {
  const t = e.target;
  const m = t.closest('[data-mode]'); if (m) { qs.mode = m.dataset.mode; setup(); return; }
  const l = t.closest('[data-qlab]'); if (l) { const n = +l.dataset.qlab; qs.labs.has(n) ? qs.labs.delete(n) : qs.labs.add(n); l.setAttribute('aria-pressed', qs.labs.has(n)); return; }
  const c = t.closest('[data-count]'); if (c) { qs.count = +c.dataset.count; setup(); return; }
  if (t.closest('#qStart')) { run = buildRun(); if (!run) { toast('اختار لاب وحد على الأقل'); return; } renderQ(); $('#v-quiz').scrollIntoView({ block: 'start' }); return; }
  const o = t.closest('[data-opt]'); if (o) { answer(+o.dataset.opt); return; }
  if (t.closest('#qNext')) { run.i++; run.i < run.list.length ? renderQ() : results(); $('#v-quiz').scrollIntoView({ block: 'start' }); return; }
  if (t.closest('#qQuit') || t.closest('#qAgain')) { run = null; setup(); return; }
  if (t.closest('#qRetry')) { run = { list: shuffle(run.wrong), i: 0, score: 0, wrong: [], answered: false }; renderQ(); return; }
  const z = t.closest('[data-zoomq]'); if (z) openLb(z.dataset.zoomq, '');
});
document.addEventListener('keydown', e => {
  if (!run || !$('#v-quiz').classList.contains('on') || lb.open) return;
  if (/^[1-4]$/.test(e.key) && !run.answered) answer(+e.key - 1);
  else if (e.key === 'Enter' && run.answered && $('#qNext')) $('#qNext').click();
});
setup();

// ---------- routing ----------
const VIEWS = ['study', 'summary', 'sounds', 'quiz'];
function show(v) {
  if (!VIEWS.includes(v)) v = 'study';
  VIEWS.forEach(x => $('#v-' + x).classList.toggle('on', x === v));
  document.querySelectorAll('nav.tabs a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
addEventListener('hashchange', () => { show(location.hash.slice(1)); $('nav.tabs').scrollIntoView({ block: 'start' }); });
show(location.hash.slice(1));
}
