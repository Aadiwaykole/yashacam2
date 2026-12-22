/* Small forms inside the chat: calculators and the optional details. */
import {T} from './i18n.js';
import {el} from './dom.js';
import {clean} from './whatsapp.js';

let uid = 0;

export function drawForm({fields, submit, skip, values = {}, t, onSubmit, onSkip}) {
  const read = {}, form = el('form', {class: 'yc-form', novalidate: true});
  for (const f of fields) {
    const id = 'yc-f' + ++uid, start = values[f.id] ?? f.value;
    if (f.checks) {
      const boxes = f.checks.map(([v, label]) => { const box = el('input', {type: 'checkbox', value: v}); return [box, el('label', {class: 'yc-check'}, box, el('span', {}, t(label)))]; });
      form.append(el('fieldset', {}, el('legend', {}, t(f.label)), boxes.map(b => b[1])));
      read[f.id] = () => boxes.filter(b => b[0].checked).map(b => b[0].value);
      continue;
    }
    let input, error = null;
    if (f.options) {
      input = el('select', {id}, f.options.map(([v, label]) => el('option', {value: v}, t(label))));
      input.value = String(start);
      read[f.id] = () => input.value;
    } else if (f.number) {
      const [min, max] = f.number;
      error = el('small', {class: 'yc-error', id: id + '-e', hidden: true}, t(T('Enter a number from {x} to {y}.'), {x: min, y: max}));
      input = el('input', {id, type: 'number', inputmode: 'numeric', min, max, step: 1, 'aria-describedby': id + '-e'});
      input.value = start;
      read[f.id] = () => {
        const n = Number(input.value), ok = input.value.trim() !== '' && Number.isInteger(n) && n >= min && n <= max;
        error.hidden = ok; input.toggleAttribute('aria-invalid', !ok);
        if (!ok) throw input;
        return n;
      };
    } else {
      input = el(f.area ? 'textarea' : 'input', {id, maxlength: f.text, placeholder: f.hint && t(f.hint), autocomplete: f.auto || 'off', rows: f.area && 2, type: f.area ? null : 'text'});
      input.value = start || '';
      read[f.id] = () => clean(input.value, f.text);
    }
    form.append(el('div', {class: 'yc-field'}, el('label', {for: id}, t(f.label)), input, error));
  }
  form.append(el('div', {class: 'yc-options'},
    el('button', {type: 'submit', class: 'yc-opt is-primary'}, t(submit)), skip && el('button', {type: 'button', class: 'yc-opt', onclick: onSkip}, t(skip))));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const out = {}; let bad = null;
    for (const k in read) { try { out[k] = read[k](); } catch (field) { bad ||= field; } }
    bad ? bad.focus() : onSubmit(out);
  });
  return form;
}
