/* Small DOM helpers. Text always goes in as text, never as HTML. */
const NS = 'http://www.w3.org/2000/svg';
const PATHS = {
  robot: 'M12 3v3M10.5 3h3M7 6.5h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-2.2L12 21l-2.8-2.5H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM9 11v1.5M15 11v1.5M9.5 15.2c1.5 1 3.5 1 5 0M4 11.5H2.5M21.5 11.5H20',
  camera: 'M3 8.5 14.5 5l4 6.5L6 15zM15.5 10l4 .5M6.5 15l1.5 4.5H3.5M3.5 17v5',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.2 5.2L3.5 17.5a2.1 2.1 0 0 0 3 3l6-6a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.7-.6-.6-2.7z',
  building: 'M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21M15 9h3a1.5 1.5 0 0 1 1.5 1.5V21M3 21h18M8.5 7.5h3M8.5 11.5h3M8.5 15.5h3',
  spark: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M12 7.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 17c.4-2.5 2-3.7 4-3.7s3.6 1.2 4 3.7',
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7.5a4 4 0 0 1 8 0V11M12 15v2.5',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01',
  doc: 'M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M8.5 13h7M8.5 17h5',
  photo: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5zM3.5 17l5-5 4 4 2.5-2.5 5.5 4.5M15.5 9h.01',
  pin: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 7.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',
  help: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9.5 9.3a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.2-2.5 3.9M12 17h.01',
  phone: 'M21 16.5v3a1.8 1.8 0 0 1-2 1.8A17.8 17.8 0 0 1 2.7 5a1.8 1.8 0 0 1 1.8-2h3a1.8 1.8 0 0 1 1.8 1.5l.5 2.8a1.8 1.8 0 0 1-.5 1.7L8 10.3a14 14 0 0 0 5.7 5.7l1.3-1.3a1.8 1.8 0 0 1 1.7-.5l2.8.5a1.8 1.8 0 0 1 1.5 1.8z',
  back: 'M15 5l-7 7 7 7', home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20', refresh: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5',
  minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', chevron: 'M6 9l6 6 6-6', arrow: 'M5 12h14M13 6l6 6-6 6',
  mail: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5zM3.5 6.5L12 13l8.5-6.5',
  download: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', chat: 'M20.5 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.5a8 8 0 1 1 15-4z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z', clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5V12l3 2'
};

export function icon(name, size = 20) {
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  const attrs = {viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'};
  for (const k in attrs) svg.setAttribute(k, attrs[k]);
  path.setAttribute('d', PATHS[name] || PATHS.arrow);
  svg.append(path);
  return svg;
}

/** el('p', {class: 'x', onclick: fn}, 'text', childNode) */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
