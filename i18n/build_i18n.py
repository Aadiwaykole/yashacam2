"""Build the Marathi (/mr/) and Hindi (/hi/) pages from the English pages in dist/.

Run from the repo root:   python i18n/build_i18n.py
Safe to run again after editing the English pages or the translation files
(i18n/strings-*.tsv, columns: English, Marathi, Hindi). Text that has no
translation stays in English, so names, places and phone numbers are never changed.
"""
import glob
import html
import json
import os
import re
import sys
import urllib.parse

import build_chatbot

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
LANGS = {'mr': 'मराठी', 'hi': 'हिंदी'}
# English path -> file. Only these pages get translated copies.
PAGES = {'/': 'index.html', '/services/': 'services/index.html', '/solutions/': 'solutions/index.html',
         '/contact/': 'contact/index.html', '/about/': 'about/index.html', '/projects/': 'projects/index.html'}
ATTRS = ('alt', 'placeholder', 'aria-label', 'title')
META_KEYS = ('name="description"', 'property="og:title"', 'property="og:description"',
             'name="twitter:title"', 'name="twitter:description"')
SPLIT = re.compile(r'(<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<!--.*?-->|<[^>]+>)', re.S)


def load():
    words = {'mr': {}, 'hi': {}}
    patterns = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'i18n', 'strings-*.tsv'))):
        for n, line in enumerate(open(path, encoding='utf-8').read().split('\n'), 1):
            line = line.rstrip('\r')
            if not line.strip() or line.startswith('#'):
                continue
            cols = line.split('\t')
            if len(cols) != 3:
                sys.exit(f'{os.path.basename(path)} line {n}: needs 3 columns (English, Marathi, Hindi)')
            en, mr, hi = cols
            if en.startswith('~ '):
                rx = '^' + re.escape(en[2:]).replace(re.escape('{x}'), '(.+)') + '$'
                patterns.append((re.compile(rx), mr, hi))
            else:
                words['mr'][en] = mr
                words['hi'][en] = hi
    return words, patterns


WORDS, PATTERNS = load()
MISSING = {}


def tr(text, lang):
    """Translate one string, keeping surrounding spaces. None if no translation."""
    key = text.strip()
    if not key:
        return None
    out = WORDS[lang].get(key)
    if out is None:
        for rx, mr, hi in PATTERNS:
            m = rx.match(key)
            if m:
                out = (mr if lang == 'mr' else hi).replace('{x}', m.group(1))
                break
    if out is None:
        return None
    lead = text[:len(text) - len(text.lstrip())]
    trail = text[len(text.rstrip()):]
    return lead + out + trail


MONTHS = {
    'mr': ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
    'hi': ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
}
MONTH_RX = re.compile(r'\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{4})\b')
MONTH_KEYS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


def months(text, lang):
    """'Feb 2025' -> 'फेब्रुवारी 2025' (review dates)."""
    return MONTH_RX.sub(lambda m: MONTHS[lang][MONTH_KEYS.index(m.group(1))] + ' ' + m.group(2), text)


def local_href(href, lang):
    path = re.split(r'[?#]', href, maxsplit=1)[0]
    return '/' + lang + href if path in PAGES else href


def lang_switch(path, current):
    has = path in PAGES
    links = [('en', 'English', path)] + [(l, name, ('/' + l + path) if has else '/' + l + '/') for l, name in LANGS.items()]
    items = ''.join(f'<a href="{href}" lang="{l}" hreflang="{l}"' + (' aria-current="page"' if l == current else '') + f'>{name}</a>'
                    for l, name, href in links)
    return f'<nav class="lang-switch" aria-label="Language / भाषा">{items}</nav>'


def add_switch(doc, path, current):
    doc = re.sub(r'<nav class="lang-switch".*?</nav>', '', doc, flags=re.S)
    # last child of the dark utility bar
    i = doc.find('<div class="utility">')
    if i < 0:
        return doc
    j = doc.find('</div></div>', i)
    return doc[:j] + lang_switch(path, current) + doc[j:]


def add_alternates(doc, path, origin):
    doc = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]*">', '', doc)
    if path not in PAGES:
        return doc
    tags = f'<link rel="alternate" hreflang="en" href="{origin}{path}">'
    tags += ''.join(f'<link rel="alternate" hreflang="{l}" href="{origin}/{l}{path}">' for l in LANGS)
    tags += f'<link rel="alternate" hreflang="x-default" href="{origin}{path}">'
    m = re.search(r'<link rel="canonical"[^>]*>', doc)
    return doc[:m.end()] + tags + doc[m.end():] if m else doc


def translate_tag(tag, lang):
    def attr(m):
        name, value = m.group(1), m.group(2)
        out = tr(html.unescape(value), lang)
        if out is None:
            MISSING.setdefault(lang, {}).setdefault(html.unescape(value), name)
            return m.group(0)
        return f' {name}="{html.escape(out, quote=True)}"'
    if tag.startswith('<meta'):
        if any(k in tag for k in META_KEYS):
            tag = re.sub(r'\s(content)="([^"]*)"', attr, tag)
        return tag
    tag = re.sub(r'\s(' + '|'.join(ATTRS) + r')="([^"]*)"', lambda m: attr(m) if re.search('[A-Za-z]{2}', m.group(2)) else m.group(0), tag)
    if not tag.startswith(('<link', '<script')):
        tag = re.sub(r'\shref="(/[^"]*)"', lambda m: f' href="{local_href(m.group(1), lang)}"', tag)
        tag = re.sub(r'(wa\.me/\d+\?text=)([^"&]+)', lambda m: wa_text(m, lang), tag)
    return tag


def wa_text(m, lang):
    """Pre-filled WhatsApp message on a button: translate it if we have the text."""
    text = urllib.parse.unquote(m.group(2))
    out = tr(text, lang)
    if out is None:
        MISSING.setdefault(lang, {}).setdefault(text, 'whatsapp')
        return m.group(0)
    return m.group(1) + urllib.parse.quote(out, safe='')


def translate_page(doc, lang, path, origin):
    parts = SPLIT.split(doc)
    for k, part in enumerate(parts):
        if not part:
            continue
        if part.startswith('<'):
            if part.startswith(('<script', '<style', '<svg', '<!--')):
                continue
            parts[k] = translate_tag(part, lang)
            continue
        text = html.unescape(part)
        if not re.search('[A-Za-z]', text):
            continue
        out = tr(text, lang)
        if out is None:
            dated = months(text, lang)
            if dated != text:
                parts[k] = html.escape(dated, quote=False)
            MISSING.setdefault(lang, {}).setdefault(text.strip(), 'text')
            continue
        parts[k] = html.escape(months(out, lang), quote=False)
        prev = parts[k - 1] if k else ''
        # keep option values in English so the form logic and WhatsApp message stay the same
        if prev.startswith('<option') and 'value=' not in prev:
            parts[k - 1] = prev[:-1] + f' value="{html.escape(text.strip(), quote=True)}">'
    doc = ''.join(parts)
    doc = doc.replace('<html lang="en"', f'<html lang="{lang}"', 1)
    doc = re.sub(r'(<link rel="canonical" href=")[^"]*', rf'\g<1>{origin}/{lang}{path}', doc)
    doc = re.sub(r'(<meta property="og:url" content=")[^"]*', rf'\g<1>{origin}/{lang}{path}', doc)
    doc = doc.replace('<meta property="og:locale" content="en_IN">', '')
    doc = add_alternates(doc, path, origin)  # alternates point at every language
    doc = add_switch(doc, path, lang)
    return doc


# Quote-form field names: app.js uses them as labels in the WhatsApp message.
FORM_FIELDS = ('Name', 'Phone', 'Property type', 'Service', 'Camera count', 'Problem', 'Society', 'Timeline',
               'Location', 'Additional requirements')


def js_block():
    """Dictionary for strings that app.js puts on the page."""
    src = open(os.path.join(DIST, 'app.js'), encoding='utf-8').read()
    src = re.sub(r'/\* i18n:start \*/.*?/\* i18n:end \*/\n?', '', src, flags=re.S)
    table = {}
    for lang in LANGS:
        table[lang] = {en: t for en, t in WORDS[lang].items() if ("'" + en + "'") in src or en in FORM_FIELDS}
    pages = json.dumps(list(PAGES))
    block = ('/* i18n:start */\n'
             'const __LANG=(document.documentElement.lang||"en").slice(0,2);\n'
             f'const __I18N={json.dumps(table, ensure_ascii=False)};\n'
             'const __t=s=>(__I18N[__LANG]&&__I18N[__LANG][s])||s;\n'
             f'const __L=h=>__LANG!=="en"&&{pages}.includes(h.split(/[?#]/)[0])?"/"+__LANG+h:h;\n'
             '/* i18n:end */\n')
    return src, block


# Exact snippets in app.js that should go through the translator. Each is applied once.
JS_WRAPS = [
    ("const lines=['Hello YashaCAM, I would like to request a quotation.'];", "const lines=[__t('Hello YashaCAM, I would like to request a quotation.')];"),
    ("lines.push((k==='service'?'Service':k)+': '+v)", "lines.push(__t(k==='service'?'Service':k)+': '+v)"),
    ("status.textContent='Your enquiry is ready in WhatsApp. Review and send it there.'", "status.textContent=__t('Your enquiry is ready in WhatsApp. Review and send it there.')"),
    ("'Please enter a valid 10-digit Indian mobile number, for example 98765 43210.'", "__t('Please enter a valid 10-digit Indian mobile number, for example 98765 43210.')"),
    ("el.textContent=open?'Open now · until 10 PM':'Closed now · opens 8 AM'", "el.textContent=__t(open?'Open now · until 10 PM':'Closed now · opens 8 AM')"),
    ("more.textContent=open?'Show fewer photos':'Show all site photos'", "more.textContent=__t(open?'Show fewer photos':'Show all site photos')"),
    ("(index+1)+' of '+active.length", "(index+1)+__t(' of ')+active.length"),
    ("pauseBtn.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');pauseBtn.title=paused?'Play slideshow':'Pause slideshow'",
     "pauseBtn.setAttribute('aria-label',__t(paused?'Play slideshow':'Pause slideshow'));pauseBtn.title=__t(paused?'Play slideshow':'Pause slideshow')"),
    ("tip.querySelector('p').innerHTML='<b>Install YashaCAM</b>Open your browser menu (<b>⋮</b>) and choose <b>Install app</b> or <b>Add to Home screen</b>.'",
     "tip.querySelector('p').innerHTML=__t('<b>Install YashaCAM</b>Open your browser menu (<b>⋮</b>) and choose <b>Install app</b> or <b>Add to Home screen</b>.')"),
    ("  {headline:['Smarter homes.','Secure entrances.','Simpler living.'],desc:'Video door phones and intelligent security solutions for modern residences.',link:'/services/video-door-phones/',label:'Explore Home Security'}\n ];",
     "  {headline:['Smarter homes.','Secure entrances.','Simpler living.'],desc:'Video door phones and intelligent security solutions for modern residences.',link:'/services/video-door-phones/',label:'Explore Home Security'}\n ];\n content.forEach(c=>{c.headline=c.headline.map(__t);c.desc=__t(c.desc);c.label=__t(c.label);c.link=__L(c.link)});"),
]


def patch_js():
    src, block = js_block()
    for old, new in JS_WRAPS:
        if new in src:
            continue
        if src.count(old) < 1:
            print('  ! app.js snippet not found:', old[:70])
            continue
        src = src.replace(old, new)
    # theme toggle labels, society portfolio messages: wrap every remaining literal of these
    for s in ['Open navigation', 'Close navigation', 'Switch to light mode', 'Switch to dark mode', 'Loading society portfolio…', 'Portfolio unavailable',
              'The portfolio is temporarily unavailable. Contact our team for society references.']:
        src = re.sub(r"(?<!__t\()'" + re.escape(s) + "'", "__t('" + s + "')", src)
    open(os.path.join(DIST, 'app.js'), 'w', encoding='utf-8', newline='\n').write(block + src)


CSS_MARK = '/* ===================== i18n (Marathi / Hindi) ===================== */'
CSS = CSS_MARK + '''
.lang-switch{display:flex;align-items:center;gap:2px;margin-left:18px}
.lang-switch a{padding:2px 8px;border-radius:5px;color:#cbdcdf;font-size:12.5px;line-height:1.5;white-space:nowrap}
.lang-switch a:hover{color:#fff;background:#ffffff14}
.lang-switch a[aria-current]{background:#ffffff26;color:#fff;font-weight:700}
@media(max-width:600px){.lang-switch{margin-left:10px}.lang-switch a{padding:2px 6px;font-size:12px}}
@media(max-width:380px){.utility .wrap{flex-wrap:wrap;row-gap:4px}.utility-contact{gap:10px!important;flex-wrap:nowrap!important;font-size:12px;width:100%}.lang-switch{margin:0 auto}}
html[lang=mr] body,html[lang=hi] body{font-family:Manrope,"Noto Sans Devanagari","Nirmala UI",Mangal,Arial,sans-serif}
html[lang=mr] :is(h1,h2,h3,h4,.eyebrow,.metric b,.btn,blockquote),html[lang=hi] :is(h1,h2,h3,h4,.eyebrow,.metric b,.btn,blockquote){letter-spacing:0!important}
html[lang=mr] .hero h1,html[lang=hi] .hero h1{line-height:1.2;font-size:clamp(38px,4.6vw,68px)}
html[lang=mr] :is(.section h2,.pagehero h1,.cta h2),html[lang=hi] :is(.section h2,.pagehero h1,.cta h2){line-height:1.3}
html[lang=mr] p,html[lang=hi] p{line-height:1.75}
@media(max-width:600px){html[lang=mr] .hero h1,html[lang=hi] .hero h1{font-size:36px}}
'''


def patch_css():
    path = os.path.join(DIST, 'style.css')
    css = open(path, encoding='utf-8').read()
    css = css.split(CSS_MARK)[0].rstrip('\n') + '\n\n'
    open(path, 'w', encoding='utf-8', newline='\n').write(css + CSS)


def patch_sitemap(origin):
    path = os.path.join(DIST, 'sitemap.xml')
    sm = open(path, encoding='utf-8').read()
    add = ''
    for lang in LANGS:
        for p in PAGES:
            url = f'{origin}/{lang}{p}'
            if f'<loc>{url}</loc>' not in sm:
                add += f'<url><loc>{url}</loc></url>\n'
    if add:
        sm = sm.replace('</urlset>', add + '</urlset>')
        open(path, 'w', encoding='utf-8', newline='\n').write(sm)


def main():
    build_chatbot.build(WORDS, list(PAGES))  # chat assistant data, before the pages are copied
    home = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()
    origin = re.search(r'<link rel="canonical" href="(https?://[^/"]+)', home).group(1)
    # English pages: language switch everywhere, alternates on the translated ones
    for f in glob.glob(os.path.join(DIST, '**', 'index.html'), recursive=True):
        rel = os.path.relpath(f, DIST).replace('\\', '/')
        if rel.split('/')[0] in LANGS:
            continue
        path = '/' + rel[:-len('index.html')]
        doc = open(f, encoding='utf-8').read()
        new = add_alternates(add_switch(doc, path, 'en'), path, origin)
        if new != doc:
            open(f, 'w', encoding='utf-8', newline='\n').write(new)
    for lang in LANGS:
        for path, rel in PAGES.items():
            doc = open(os.path.join(DIST, rel), encoding='utf-8').read()
            out = os.path.join(DIST, lang, rel)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8', newline='\n').write(translate_page(doc, lang, path, origin))
    patch_js()
    patch_css()
    patch_sitemap(origin)
    with open(os.path.join(ROOT, 'i18n', 'untranslated.txt'), 'w', encoding='utf-8') as fh:
        fh.write('# Text left in English (names, places, quotes, or not yet translated). Regenerated on every build.\n')
        for t, where in sorted(MISSING.get('mr', {}).items()):
            if re.search('[A-Za-z]{2}', t):
                fh.write(f'{where}\t{t}\n')
    print('built', len(PAGES) * len(LANGS), 'pages;', len(MISSING.get('mr', {})), 'strings left in English (see i18n/untranslated.txt)')


if __name__ == '__main__':
    main()
