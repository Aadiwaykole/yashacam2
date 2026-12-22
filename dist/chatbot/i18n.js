/* Language handling. English text is the key; Marathi and Hindi come from the generated strings.*.js files. */
export const LANGS = [['en', 'English', 'EN'], ['mr', 'मराठी', 'मरा'], ['hi', 'हिंदी', 'हिं']];
const tables = {en: {}};

/** Marks a text for translation. i18n/build_chatbot.py finds every T(…) call and checks it is translated. */
export const T = s => s;

export const pageLang = () => { const l = (document.documentElement.lang || 'en').slice(0, 2); return LANGS.some(x => x[0] === l) ? l : 'en'; };

export async function load(lang) {
  if (!tables[lang]) tables[lang] = (await import(`./strings.${lang}.js`)).default;
}

/** Translate `text` and fill {placeholders}. Unknown text (names, places) is returned as it is. */
export function t(text, lang, values) {
  const s = tables[lang]?.[text] || text;
  return values ? s.replace(/\{(\w+)\}/g, (m, k) => k in values ? values[k] : m) : s;
}
