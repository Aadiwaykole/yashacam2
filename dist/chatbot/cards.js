/* The richer blocks shown inside a message: enquiry summary, product, contact details, lists. */
import {T} from './i18n.js';
import {el, icon} from './dom.js';
import {summaryRows} from './whatsapp.js';
import site from './data.js';

const rows = list => el('dl', {class: 'yc-rows'}, list.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v))));
const points = list => el('ul', {class: 'yc-points'}, list.map(x => el('li', {}, icon('check', 16), el('span', {}, x))));
const out = (href, label, name, attrs) => el('a', {class: 'yc-inline', href, ...attrs}, icon(name, 16), label);
const newTab = {target: '_blank', rel: 'noopener noreferrer'};

const cards = {
  summary: (card, c) => el('div', {class: 'yc-card'}, rows(summaryRows(c.d, c.typed, c.t))),

  product: ({product: p, benefits}, c) => el('div', {class: 'yc-card'},
    el('div', {class: 'yc-art'}, el('img', {src: p.img, width: p.w, height: p.h, alt: c.t(p.name), decoding: 'async'})),
    el('small', {class: 'yc-tag'}, c.t(p.tag)), el('strong', {class: 'yc-title'}, c.t(p.name)), el('p', {}, c.t(p.desc)),
    points(benefits.map(x => c.t(x))), el('p', {class: 'yc-use'}, el('b', {}, c.t(T('Suitable for:')) + ' '), c.t(p.use))),

  service: ({service: s}, c) => el('div', {class: 'yc-card'},
    el('strong', {class: 'yc-title'}, c.t(s.name)), el('p', {}, c.t(s.desc)), points(s.benefits.map(x => c.t(x)))),

  facts: ({title, rows: list}, c) => el('div', {class: 'yc-card'}, el('strong', {class: 'yc-title'}, c.t(title)), rows(list.map(([k, v]) => [c.t(k), c.t(v)]))),

  list: ({items}) => el('div', {class: 'yc-card'}, el('ul', {class: 'yc-list'}, items.map(([a, b]) => el('li', {lang: 'en'}, el('b', {}, a), b && el('small', {}, b))))),

  reviews: ({ratings, items}, c) => el('div', {class: 'yc-card'},
    el('div', {class: 'yc-ratings'}, ratings.map(([a, b]) => el('div', {}, el('b', {}, a), el('small', {}, c.t(b))))),
    items.map(([quote, by]) => el('figure', {class: 'yc-quote', lang: 'en'}, el('blockquote', {}, quote), el('figcaption', {}, by)))),

  contact({open}, c) {
    const b = site.business;
    return el('div', {class: 'yc-card'},
      b.offices.map(o => el('div', {class: 'yc-office'}, el('strong', {}, c.t(o.name)), el('p', {lang: 'en'}, o.address), out(o.map, c.t(T('Get directions')), 'pin', newTab))),
      el('div', {class: 'yc-office'}, el('strong', {}, c.t(T('Business hours'))),
        el('p', {}, c.t(T('Every day, 8 AM – 10 PM (India time)'))), el('span', {class: 'yc-hours ' + (open ? 'is-open' : 'is-closed')}, c.t(open ? T('Open now') : T('Closed now')))),
      el('div', {class: 'yc-office'}, el('strong', {}, c.t(T('Contact numbers'))), b.phones.map(([tel, label]) => out('tel:' + tel, label, 'phone'))),
      el('div', {class: 'yc-office'}, el('strong', {}, c.t(T('Email'))), out('mailto:' + b.email, b.email, 'mail')));
  }
};
export const drawCard = (card, c) => cards[card.type](card, c);
