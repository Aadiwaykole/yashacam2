/* The chat window: draws the steps kept in state.js and handles clicks. No wording or business facts live here. */
import {T, t as translate, load, pageLang, LANGS} from './i18n.js';
import {session, createState} from './state.js';
import {getNode, isValidNode, startFlow, nextStep, calculators} from './flows.js';
import {message, waLink} from './whatsapp.js';
import {el, icon} from './dom.js';
import {drawCard} from './cards.js';
import {drawForm} from './form.js';
import site from './data.js';

const OPEN = 'yashacam-chat-open', TYPING_MS = 450;
const phone = matchMedia('(max-width:600px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const newTab = {target: '_blank', rel: 'noopener noreferrer'};

function officeOpen() {
  const p = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false}).formatToParts(new Date());
  const get = k => +p.find(x => x.type === k).value, mins = (get('hour') % 24) * 60 + get('minute');
  return mins >= site.business.opens && mins < site.business.closes;
}

export async function createChat({launcher, onToggle}) {
  const state = createState({home: 'home', isValidNode, lang: pageLang(), pageLang: pageLang(), pageHasTranslations: !!document.querySelector('link[hreflang="mr"]')});
  await load(state.lang).catch(() => { state.lang = 'en'; });

  let open = false, busy = false, timer = 0, showAll = false;
  const t = (s, v) => translate(s, state.lang, v);
  const ctx = (d, i) => ({d, t, first: i === 0, open: officeOpen(), typed: state.typed});
  const href = path => state.lang !== 'en' && site.pages.includes(path.split(/[?#]/)[0]) ? '/' + state.lang + path : path;

  /* ---------- frame ---------- */
  const title = el('strong', {id: 'yc-title'}, 'YashaCAM Assistant'), subtitle = el('span', {class: 'yc-sub'}), status = el('span', {class: 'yc-status'});
  const btn = (name, onclick, cls = 'yc-icon') => el('button', {type: 'button', class: cls, onclick}, icon(name, 20));
  const minBtn = btn('minus', () => minimise()), closeBtn = btn('x', () => askClose());
  const tool = (name, onclick) => { const label = el('span'); const b = el('button', {type: 'button', class: 'yc-tool', onclick}, icon(name, 17), label); b.label = label; return b; };
  const backBtn = tool('back', goBack), menuBtn = tool('home', () => go('home', {}, {o: ['menu']})), againBtn = tool('refresh', restart);
  const langs = el('div', {class: 'yc-langs', role: 'group', 'aria-label': 'Language / भाषा'},
    LANGS.map(([code, name, short]) => el('button', {type: 'button', lang: code, 'data-lang': code, title: name, 'aria-label': name, onclick: () => setLang(code)}, short)));
  const log = el('div', {class: 'yc-log', tabindex: '-1'}), live = el('div', {class: 'yc-sr', 'aria-live': 'polite'});
  const offline = el('p', {class: 'yc-offline', role: 'status', hidden: true});
  const confirm = el('div', {class: 'yc-confirm', hidden: true, role: 'alertdialog', 'aria-labelledby': 'yc-confirm-text'});
  const panel = el('section', {class: 'yc-panel', role: 'dialog', 'aria-labelledby': 'yc-title', tabindex: '-1', hidden: true},
    el('header', {class: 'yc-head'}, el('span', {class: 'yc-avatar'}, icon('robot', 26)), el('div', {class: 'yc-names'}, title, subtitle, status), minBtn, closeBtn),
    el('div', {class: 'yc-tools'}, backBtn, menuBtn, againBtn, langs), offline, log, confirm, live);
  document.body.append(panel);

  function labels() {
    panel.lang = state.lang;
    subtitle.textContent = t(T('CCTV & Security Support'));
    status.textContent = t(T('Automated Assistant'));
    for (const [b, s] of [[minBtn, T('Minimize chat')], [closeBtn, T('Close chat')]]) { b.setAttribute('aria-label', t(s)); b.title = t(s); }
    backBtn.label.textContent = t(T('Back')); menuBtn.label.textContent = t(T('Menu')); againBtn.label.textContent = t(T('Restart'));
    againBtn.title = t(T('Restart conversation')); menuBtn.title = t(T('Main menu'));
    backBtn.title = t(T('Previous question'));
    for (const b of [backBtn, menuBtn, againBtn]) b.setAttribute('aria-label', b.label.textContent);
    langs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    offline.textContent = t(T('You are offline. Answers here still work, but WhatsApp, maps and other pages need internet.'));
    offline.hidden = navigator.onLine;
    backBtn.disabled = !state.canGoBack();
  }

  /* ---------- drawing ---------- */
  const time = at => el('time', {class: 'yc-time', datetime: new Date(at).toISOString()}, new Date(at).toLocaleTimeString(state.lang === 'en' ? 'en-IN' : state.lang + '-IN-u-nu-latn', {hour: 'numeric', minute: '2-digit'}));

  /** What the customer chose, as text in the current language. */
  function echo(step, i) {
    const node = getNode(step.n), a = step.a, next = state.steps[i + 1];
    if (!a) return '';
    if (a.calc) return next ? calculators[a.calc].echo(next.b, t) : '';
    if (a.typed) return t(a.typed === 'skip' ? T('Skip') : T('Details added'));
    const list = node.options?.(ctx(step.b, i)) || [];
    return a.o.map(id => id === 'menu' ? t(T('Main menu')) : list.find(x => x.id === id)).filter(Boolean).map(x => typeof x === 'string' ? x : t(x.label)).join(', ');
  }

  function optionButton(x, step) {
    const body = [x.icon && (x.icon === 'wa' ? waIcon() : icon(x.icon, 18)), el('span', {}, t(x.label), x.value && el('small', {}, x.value))];
    const cls = 'yc-opt' + (x.primary ? ' is-primary' : '') + (x.icon === 'wa' ? ' is-wa' : '');
    if (x.link) return el('a', {class: cls, href: href(x.link), onclick: () => leave(x.link)}, body);
    if (x.url) return el('a', {class: cls, href: x.url, ...newTab}, body);
    if (x.tel) return el('a', {class: cls, href: 'tel:' + x.tel}, body);
    if (x.mail) return el('a', {class: cls, href: 'mailto:' + x.mail}, body);
    if (x.file) return el('a', {class: cls, href: x.file, download: true}, body);
    if (x.wa) return el('a', {class: cls, href: waLink(message(x.wa, step.b, state.typed, t)), ...newTab}, body);
    if (x.restart) return el('button', {type: 'button', class: cls, onclick: restart}, body);
    return el('button', {type: 'button', class: cls, onclick: () => choose(x)}, body);
  }
  const waIcon = () => { const s = document.querySelector('a.floating svg')?.cloneNode(true); if (!s) return icon('chat', 18); s.setAttribute('width', 18); s.setAttribute('height', 18); return s; };

  function controls(node, step, i) {
    const box = el('div', {class: 'yc-controls'}), c = ctx(step.b, i);
    if (node.form) {
      const {calc, typed, submit, skip} = node.form;
      if (calc && !window.YashaPlanner) box.append(el('p', {class: 'yc-note'}, t(T('The calculator could not load. Please open the CCTV planner page.'))));
      else box.append(drawForm({
        t, submit, skip, fields: (calc ? calculators[calc] : node.form).fields(step.b), values: typed ? state.typed : {},
        onSkip: () => move('skip'), onSubmit: v => calc ? go(calculators[calc].result, calculators[calc].run(v, step.b), {calc}) : (state.setTyped(v), move(Object.values(v).some(Boolean) ? 'added' : 'skip'))
      }));
      function move(kind) { const d = {...step.b, details: true}; go(nextStep(d), d, {typed: kind}); }
    }
    const list = node.options?.(c) || [];
    if (node.multi) box.append(multi(node, list, step));
    else if (list.length) {
      const hiddenCount = node.visible && !showAll ? list.length - node.visible : 0;
      const wrap = el('div', {class: 'yc-options' + (node.grid ? ' is-grid' : '') + (node.compact ? ' is-compact' : '')}, list.slice(0, hiddenCount > 0 ? node.visible : undefined).map(x => optionButton(x, step)));
      box.append(wrap);
      if (hiddenCount > 0) wrap.after(el('button', {type: 'button', class: 'yc-more', 'aria-expanded': 'false', onclick(e) {
        showAll = true; e.currentTarget.remove();
        const extra = list.slice(node.visible).map(x => optionButton(x, step));
        wrap.append(...extra); extra[0].focus({preventScroll: true}); scrollDown();
      }}, t(T('Show more options')), icon('chevron', 16)));
    }
    return box;
  }

  function multi(node, list, step) {
    const chosen = new Set(step.m || [].concat(step.b[step.n.slice(6)] ?? []));
    const next = el('button', {type: 'button', class: 'yc-opt is-primary', onclick() {
      if (busy || !chosen.size) return;
      const ids = list.map(x => x.id).filter(id => chosen.has(id)), d = node.commit(ids, step.b);
      go(nextStep(d), d, {o: ids});
    }}, t(T('Continue')), icon('arrow', 17));
    const sync = () => { next.disabled = !chosen.size; };
    const chips = list.map(x => el('button', {type: 'button', class: 'yc-chip', 'aria-pressed': String(chosen.has(x.id)), onclick(e) {
      chosen.has(x.id) ? chosen.delete(x.id) : chosen.add(x.id);
      e.currentTarget.setAttribute('aria-pressed', String(chosen.has(x.id))); state.draft([...chosen]); sync();
    }}, icon('check', 15), el('span', {}, t(x.label))));
    sync();
    return el('div', {}, el('div', {class: 'yc-chips'}, chips), el('div', {class: 'yc-options'}, next));
  }

  function drawStep(step, i, fresh) {
    const node = getNode(step.n), c = ctx(step.b, i), isLast = i === state.steps.length - 1;
    const said = (node.say?.(c) || []).map(s => t(s)), card = node.card?.(c), reply = echo(step, i);
    const bot = el('div', {class: 'yc-bot', role: 'group', 'aria-label': said[0] || 'YashaCAM Assistant'},
      el('span', {class: 'yc-face', 'aria-hidden': 'true'}, icon('robot', 18)),
      el('div', {class: 'yc-said'}, said.map(s => el('p', {class: 'yc-bubble'}, s)), card && drawCard(card, c), node.note && el('p', {class: 'yc-note'}, t(node.note)), time(step.at)));
    const box = el('div', {class: 'yc-step' + (fresh ? ' is-new' : ''), tabindex: '-1'}, bot, isLast && controls(node, step, i),
      reply && el('div', {class: 'yc-me'}, el('p', {class: 'yc-bubble'}, reply), time(state.steps[i + 1]?.at || step.at)));
    box.words = said.join(' ');
    return box;
  }

  function redraw() {
    clearTimeout(timer); busy = false;
    labels();
    log.replaceChildren(...state.steps.map((s, i) => drawStep(s, i, false)));
    scrollDown(true);
  }

  function scrollDown(instant) {
    const step = log.lastElementChild; if (!step) return;
    // show the newest message from its first line, even when its buttons are taller than the window
    const top = Math.min(log.scrollHeight - log.clientHeight, step.offsetTop - 10);
    log.scrollTo({top, behavior: instant || still.matches ? 'auto' : 'smooth'});
  }

  /* ---------- moving through the conversation ---------- */
  function go(node, data, answer) {
    if (busy) return;                        // a second quick click is ignored
    busy = true; showAll = false;
    const i = state.steps.length - 1, before = log.lastElementChild;
    const trimmed = state.steps.length >= 60;
    state.advance(answer, node, data);
    if (trimmed) redraw(), busy = true;
    else before.replaceWith(drawStep(state.steps[i], i, false));
    labels();
    const typing = el('div', {class: 'yc-bot yc-typing', 'aria-hidden': 'true'}, el('span', {class: 'yc-face'}, icon('robot', 18)), el('span', {class: 'yc-bubble'}, el('i'), el('i'), el('i')));
    if (trimmed) log.lastElementChild.remove();
    log.append(typing); scrollDown();
    timer = setTimeout(() => {
      typing.remove(); busy = false;
      const step = drawStep(state.last, state.steps.length - 1, true);
      log.append(step); live.textContent = step.words;
      if (open && (panel.contains(document.activeElement) || document.activeElement === document.body)) step.focus({preventScroll: true});
      scrollDown();
    }, still.matches ? 0 : TYPING_MS);
  }
  function choose(x) {
    const d = {...state.last.b, ...x.set};
    if (x.start) { const f = startFlow(x.start, x.preset); go(nextStep(f), f, {o: [x.id]}); return; }
    go(typeof x.go === 'function' ? x.go(d) : x.go, x.go === 'home' ? {} : d, {o: [x.id]});
  }
  function goBack() { if (busy) { clearTimeout(timer); busy = false; } state.back(); redraw(); log.lastElementChild.focus({preventScroll: true}); }
  function restart() { showAll = false; state.reset(); redraw(); log.lastElementChild.focus({preventScroll: true}); live.textContent = log.lastElementChild.words; }
  async function setLang(code) {
    if (code === state.lang) return;
    try { await load(code); state.lang = code; redraw(); } catch { offline.hidden = false; }
  }
  /** Following a link to another page: on phones get out of the way so the page is visible. */
  function leave() { if (phone.matches) { session.remove(OPEN); minimise(true); } }

  /* ---------- open, minimise, close ---------- */
  function show({restore} = {}) {
    open = true; session.set(OPEN, '1');
    panel.hidden = false; panel.classList.toggle('is-instant', !!restore);
    onToggle(true); fit(); redraw();
    if (!restore) panel.focus({preventScroll: true});
  }
  function minimise(keepFocus) {
    open = false; session.remove(OPEN); panel.hidden = true; confirm.hidden = true;
    onToggle(false);
    if (keepFocus !== true) launcher.focus({preventScroll: true});
  }
  /** Close ends the chat and clears it; ask first if an enquiry is half done. */
  function askClose() {
    const end = () => { state.reset(); showAll = false; minimise(); };
    if (!state.inProgress()) { end(); return; }
    const keep = el('button', {type: 'button', class: 'yc-opt', onclick() { confirm.hidden = true; closeBtn.focus(); }}, t(T('Keep Chatting')));
    confirm.replaceChildren(el('p', {id: 'yc-confirm-text'}, t(T('End this chat? Your answers will be cleared.'))), el('div', {class: 'yc-options'}, keep, el('button', {type: 'button', class: 'yc-opt is-primary', onclick: end}, t(T('End Chat')))));
    confirm.hidden = false; keep.focus();
  }

  /** Phones: fill the space above the Call / WhatsApp bar, or above the keyboard while typing. */
  function fit() {
    if (!open) return;
    if (!phone.matches) { panel.style.removeProperty('--yc-top'); panel.style.removeProperty('--yc-height'); return; }
    const vv = window.visualViewport, keyboard = vv && innerHeight - vv.height > 120;
    const bar = document.querySelector('.mobile-actions')?.offsetHeight || 0, top = keyboard ? vv.offsetTop : 8;
    panel.style.setProperty('--yc-top', top + 'px');
    panel.style.setProperty('--yc-height', (keyboard ? vv.height : innerHeight - bar - top) + 'px');
  }
  addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);
  // the Quote button in the phone bar jumps to the form on the page: move out of its way
  document.querySelector('.mobile-quote')?.addEventListener('click', () => { if (open) leave(); });
  addEventListener('online', labels); addEventListener('offline', labels);
  panel.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (!confirm.hidden) { confirm.hidden = true; closeBtn.focus(); } else minimise();
  });

  return {isOpen: () => open, open: show, minimise};
}
