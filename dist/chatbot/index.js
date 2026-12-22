/* YashaCAM Assistant – floating button, one-time greeting, and loading the chat only when it is needed. */
import {T, pageLang} from './i18n.js';
import texts from './launcher-text.js';
import {session} from './state.js';
import {icon, el} from './dom.js';

const GREETING_DELAY = 6000, GREETING_STAYS = 12000;
const GREETED = 'yashacam-chat-greeted', OPENED = 'yashacam-chat-opened';

let ui = null, loading = null;
const lang = pageLang(), say = s => texts[lang]?.[s] || s;

function css() {
  if (document.querySelector('link[data-yc]')) return Promise.resolve();
  return new Promise(done => {
    const link = el('link', {rel: 'stylesheet', href: '/chatbot/chatbot.css', 'data-yc': ''});
    link.onload = link.onerror = done;
    document.head.append(link);
  });
}
const loadChat = () => loading ||= Promise.all([import('./ui.js'), css()])
  .then(([m]) => m.createChat({launcher, onToggle})).then(chat => ui = chat)
  .catch(err => { loading = null; throw err; });

const launcher = el('button', {type: 'button', class: 'chat-launcher', 'aria-expanded': 'false', 'aria-haspopup': 'dialog'},
  icon('robot', 32), el('span', {class: 'chat-dot', 'aria-hidden': 'true'}));

function onToggle(open) {
  launcher.setAttribute('aria-expanded', String(open));
  launcher.classList.toggle('is-open', open);
  document.documentElement.classList.toggle('chat-open', open);
  launcher.replaceChild(icon(open ? 'chevron' : 'robot', open ? 28 : 32), launcher.firstChild);
  if (open) { session.set(OPENED, '1'); launcher.classList.remove('has-news'); hideGreeting(); }
}

async function toggle() {
  hideGreeting();
  try {
    const chat = ui || await loadChat();
    chat.isOpen() ? chat.minimise() : chat.open();
  } catch {
    // The chat could not load (for example no internet): WhatsApp still works.
    launcher.dataset.tip = say(T('Chat could not load. Please try again.'));
  }
}

/* ---- one-time greeting ---- */
let greeting = null;
function hideGreeting() { greeting?.remove(); greeting = null; }
const busy = () => document.hidden || document.documentElement.classList.contains('menu-open') || document.querySelector('dialog[open]')
  || document.querySelector('[data-install-tip]:not([hidden])') || document.activeElement?.matches('input,select,textarea');
function greet() {
  if (ui?.isOpen() || session.get(GREETED) || session.get(OPENED)) return;
  if (busy()) { setTimeout(greet, 4000); return; }
  session.set(GREETED, '1');
  const text = el('button', {type: 'button', class: 'chat-greeting-text'}, say(T('Need help choosing CCTV cameras? Let’s get started!')));
  const close = el('button', {type: 'button', class: 'chat-greeting-close', 'aria-label': say(T('Dismiss message'))}, icon('x', 16));
  text.addEventListener('click', toggle);
  close.addEventListener('click', hideGreeting);
  greeting = el('div', {class: 'chat-greeting', role: 'status'}, text, close);
  document.body.append(greeting);
  const leave = () => { greeting?.matches(':hover,:focus-within') ? setTimeout(leave, 3000) : hideGreeting(); };
  setTimeout(leave, GREETING_STAYS);
}

(function start() {
  const label = say(T('Chat with us'));
  launcher.dataset.tip = label;
  launcher.setAttribute('aria-label', label + ' – YashaCAM Assistant');
  launcher.classList.toggle('has-news', !session.get(OPENED));
  launcher.addEventListener('click', toggle);
  launcher.addEventListener('pointerenter', () => loadChat().catch(() => {}), {once: true});
  // sits right before the WhatsApp button, so keyboard order matches what people see
  const wa = document.querySelector('a.floating');
  wa ? wa.before(launcher) : document.body.append(launcher);
  if (session.get('yashacam-chat-open') === '1') loadChat().then(c => c.open({restore: true})).catch(() => {});
  else setTimeout(greet, GREETING_DELAY);
})();
