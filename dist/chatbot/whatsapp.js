/* Builds the WhatsApp messages. The customer always reviews and sends them in WhatsApp. */
import {T} from './i18n.js';
import site from './data.js';
import {FLOWS, relevant, fieldText, labelOf, diskText} from './flows.js';

/** Remove control characters and line breaks, collapse spaces, limit length. */
export const clean = (v, max) => String(v || '').normalize('NFC').replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** [label, value] rows, used by both the on-screen summary and the message. */
export function summaryRows(d, typed, t) {
  const rows = [];
  if (d.service) rows.push([t(T('Service')), t(d.service)]);
  if (FLOWS[d.flow]?.fixed?.property) rows.push([t(T('Property')), fieldText('property', d, t)]);
  for (const f of relevant(d)) if (f !== 'service' && f !== 'details' && d[f] !== undefined) rows.push([t(labelOf(f, d)), fieldText(f, d, t)]);
  if (d.storageFor) rows.push([t(T('Storage estimate')), diskText(d, t) + ' (' + t(T('{x} cameras, {y} days'), {x: d.storageFor[0], y: d.storageFor[1]}) + ')']);
  if (typed.name) rows.push([t(T('Name')), typed.name]);
  if (typed.location) rows.push([t(T('Location')), typed.location]);
  if (typed.notes) rows.push([t(T('Additional requirements')), typed.notes]);
  return rows;
}

export function message(spec, d, typed, t) {
  const lines = [t(T('Hello YashaCAM,')), ''];
  if (spec.kind === 'product') lines.push(t(T('I would like information and a quotation for {x}.'), {x: t(spec.item)}));
  else if (spec.kind === 'question') lines.push(t(T('I have a question: {x}'), {x: t(spec.item)}));
  else if (spec.kind === 'general') lines.push(t(T('I would like to discuss my security requirements.')));
  else {
    lines.push(t(spec.kind === 'technician' ? T('I would like to request a technician.') : FLOWS[d.flow].opening), '');
    for (const [k, v] of summaryRows(d, typed, t)) lines.push(k + ': ' + v);
  }
  lines.push('', t(T('Enquiry Source: YashaCAM Website Assistant')));
  return lines.join('\n');
}
export const waLink = text => 'https://wa.me/' + site.business.whatsapp + '?text=' + encodeURIComponent(text);
