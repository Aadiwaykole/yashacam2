/* Conversation state.
   A conversation is a list of steps: {n: node id, at: time, b: answers known before this step, a: what was chosen}.
   Everything on screen is drawn from it, which is why Back, Edit and changing language never lose anything.
   Only button choices go to sessionStorage (cleared when the tab closes). Typed text – name, area,
   notes – stays in memory and is never stored. */
const KEY = 'yashacam-chat', VERSION = 1, MAX_STEPS = 60;

export const session = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode: chat still works, it just will not be remembered */ } },
  remove(k) { try { sessionStorage.removeItem(k); } catch { /* same */ } }
};

export function createState({home, isValidNode, lang, pageLang, pageHasTranslations}) {
  const fresh = () => [{n: home, at: Date.now(), b: {}}];
  let s = read() || {lang, pageLang: lang, steps: fresh()};
  let typed = {};

  function read() {
    try {
      const v = JSON.parse(session.get(KEY));
      if (v?.v !== VERSION || !Array.isArray(v.steps) || !v.steps.length) return null;
      const ok = v.steps.every(x => x && typeof x.n === 'string' && x.b && typeof x.b === 'object' && isValidNode(x.n, x.b));
      return ok ? {lang: v.lang, pageLang: v.pageLang, steps: v.steps} : null;
    } catch { return null; }
  }
  // Follow the website's language switch. Pages that exist only in English must not reset a Marathi or Hindi chat.
  if (pageLang !== s.pageLang && (pageLang !== 'en' || pageHasTranslations)) { s.lang = pageLang; s.pageLang = pageLang; }
  if (!['en', 'mr', 'hi'].includes(s.lang)) s.lang = pageLang;
  const save = () => session.set(KEY, JSON.stringify({v: VERSION, ...s}));
  save();

  const last = () => s.steps[s.steps.length - 1];
  return {
    get lang() { return s.lang; }, set lang(l) { s.lang = l; save(); },
    get steps() { return s.steps; }, get last() { return last(); }, get typed() { return typed; },
    setTyped(v) { typed = v; },
    /** Keep half-finished multi-select choices. */
    draft(ids) { last().m = ids; save(); },
    /** Record the answer to the current step and move on. */
    advance(answer, node, data) {
      last().a = answer; delete last().m;
      s.steps.push({n: node, at: Date.now(), b: data});
      if (s.steps.length > MAX_STEPS) s.steps = s.steps.slice(-MAX_STEPS);
      save();
    },
    canGoBack: () => s.steps.length > 1,
    back() {
      if (s.steps.length < 2) return;
      s.steps.pop();
      const step = last();
      if (Array.isArray(step.a?.o)) step.m = step.a.o;
      delete step.a; save();
    },
    reset() { s.steps = fresh(); typed = {}; save(); },
    inProgress: () => !!last().b.flow
  };
}
