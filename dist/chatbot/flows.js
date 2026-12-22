/* The conversation, as data. To change what the assistant says or asks, edit this file.

   nodes['id'] = {
     say:     c => ['text', …]          messages (c = context: c.t, c.d answers, c.open office hours)
     card:    c => ({type, …})          optional block under the messages (drawn in cards.js)
     options: c => [option, …]          buttons
     multi / form                       tick several options / small form
   }
   An option is a reply   {id, label, icon, go: 'node'}            or {…, start: 'flow', preset: {…}}
   or an action           {id, label, icon, link|url|tel|mail|file|wa: …}   (wa: a message built in whatsapp.js)

   Every visible text is wrapped in T(…); its Marathi and Hindi go in i18n/chatbot.tsv. */
import {T} from './i18n.js';
import site from './data.js';

const {business: biz, planner} = site;
const planPage = '/cctv-planner/';

/* ---------- questions used by the enquiry flows ---------- */
const o = (id, label, icon) => ({id, label, icon});
export const FIELDS = {
  service: {label: T('Service'), ask: () => T('Which service do you need?'), options: site.quoteServices.map(s => o(s, s))},
  property: {
    label: T('Property'), ask: d => d.flow === 'install' ? T('Where would you like to install CCTV cameras?') : T('What type of property is it for?'),
    options: [o('home', T('Home / Apartment')), o('bungalow', T('Independent Bungalow')), o('shop', T('Shop / Showroom')), o('office', T('Office')),
      o('society', T('Housing Society')), o('factory', T('Factory / Warehouse')), o('school', T('School / Institution')), o('other', T('Other'))]
  },
  cameras: {
    label: T('Camera requirement'), ask: () => T('How many cameras are you planning to install?'),
    when: d => /CCTV|Camera|DVR|NVR|\bAI\b|Society|Upgrade|Not sure/i.test(d.service) && !/Repair/.test(d.service),
    options: [o('1-2', T('1–2 Cameras')), o('3-4', T('3–4 Cameras')), o('5-8', T('5–8 Cameras')), o('9-16', T('9–16 Cameras')), o('16+', T('More than 16 Cameras')),
      {...o('unsure', T('Not sure, help me decide'), 'calc'), go: 'camera-help'}],
    show: (d, t) => d.cameras === 'est' ? t(T('{x}–{y} cameras (planner estimate)'), {x: d.est[0], y: d.est[1]}) : d.cameras === 'guide' ? t(T('Not sure, please suggest')) : null
  },
  features: {
    label: T('Features'), ask: () => T('Which features are you interested in? You can choose more than one.'), multi: true,
    when: d => FIELDS.cameras.when(d),
    options: [o('night', T('Night Vision')), o('mobile', T('Mobile Viewing')), o('human', T('AI Human Detection')), o('vehicle', T('Vehicle Detection')), o('audio', T('Audio Recording')),
      o('wifi', T('Wi-Fi Connectivity')), o('outdoor', T('Outdoor Surveillance')), o('storage', T('Recording Storage')), o('guide', T('Need Expert Guidance'))]
  },
  timeline: {
    label: T('Timeline'), ask: d => d.flow === 'install' ? T('When do you need installation?') : T('When do you need it?'),
    options: [o('asap', T('As soon as possible')), o('week', T('Within a week')), o('month', T('Within a month')), o('explore', T('Just exploring'))]
  },
  problem: {
    label: T('Problem'), ask: () => T('What problem are you facing with your CCTV system?'),
    options: [o('dead', T('Camera Not Working')), o('norec', T('No Recording')), o('dvr', T('DVR / NVR Problem')), o('mobile', T('Mobile Viewing Problem')), o('quality', T('Poor Video Quality')),
      o('night', T('Night Vision Problem')), o('disk', T('Hard Disk Problem')), o('offline', T('Camera Offline')), o('wiring', T('Wiring Problem')), o('amc', T('Annual Maintenance Contract')), o('other', T('Other Technical Problem'))]
  },
  affected: {
    label: T('Cameras affected'), ask: d => d.problem === 'amc' ? T('How many cameras does the system have?') : T('How many cameras are affected?'),
    options: [o('one', T('One Camera')), o('many', T('Multiple Cameras')), o('all', T('Entire System')), o('unsure', T('Not Sure'))]
  },
  urgency: {
    label: T('Urgency'), ask: () => T('How urgent is it?'),
    options: [o('today', T('Urgent, as soon as possible')), o('days', T('In the next few days')), o('later', T('Not urgent'))]
  },
  needs: {
    label: T('Requirements'), ask: () => T('What does your housing society require? You can choose more than one.'), multi: true,
    options: [o('gate', T('Entrance Gate Surveillance')), o('parking', T('Parking Surveillance')), o('lift', T('Lift Lobby Cameras')), o('common', T('Common Area Monitoring')), o('boom', T('Boom Barrier')),
      o('auto', T('Automatic Gate Access')), o('bio', T('Biometric Access')), o('plate', T('Number Plate Recognition')), o('upgrade', T('Existing System Upgrade')), o('amc', T('Annual Maintenance')), o('all', T('Complete Security Setup'))]
  },
  buildings: {
    label: T('Buildings'), ask: () => T('How many buildings are in your society?'),
    options: [o('1', T('1 Building')), o('2-5', T('2–5 Buildings')), o('6-10', T('6–10 Buildings')), o('10+', T('More than 10')), o('unsure', T('Not Sure'))]
  }
};
/* Problem-specific question about the number of cameras uses different choices. */
FIELDS.affected.labelFor = d => d.problem === 'amc' ? T('Number of cameras') : T('Cameras affected');
FIELDS.affected.optionsFor = d => d.problem === 'amc' ? FIELDS.cameras.options.slice(0, 5).concat(o('unsure', T('Not Sure'))) : FIELDS.affected.options;

/* ---------- enquiry flows: which questions, in which order ---------- */
export const FLOWS = {
  install: {service: 'CCTV Installation', steps: ['property', 'cameras', 'features', 'timeline'], opening: T('I would like to request a quotation.')},
  quote: {steps: ['service', 'property', 'cameras', 'features', 'timeline', 'details'], opening: T('I would like to request a quotation.')},
  repair: {service: 'CCTV Repair & Maintenance', steps: ['problem', 'affected', 'urgency'], opening: T('I need help with my CCTV system.')},
  society: {service: 'Housing Society Security', fixed: {property: 'society'}, steps: ['needs', 'buildings'], opening: T('We would like a security quotation for our housing society.')}
};
export const startFlow = (flow, preset = {}) => ({flow, ...(FLOWS[flow].service && {service: FLOWS[flow].service}), ...FLOWS[flow].fixed, ...preset});
export const relevant = d => FLOWS[d.flow] ? FLOWS[d.flow].steps.filter(f => f === 'details' || !FIELDS[f].when || FIELDS[f].when(d)) : [];
const choices = (name, d) => FIELDS[name].optionsFor?.(d) || FIELDS[name].options;
export const labelOf = (name, d) => FIELDS[name].labelFor?.(d) || FIELDS[name].label;
/** Answered, and still a valid choice after other answers were edited. */
const answered = (f, d) => d[f] !== undefined && (f === 'details' || !FIELDS[f].optionsFor || choices(f, d).some(x => x.id === d[f]));
/** First question that still needs an answer, otherwise the summary. */
export function nextStep(d) {
  const f = relevant(d).find(x => !answered(x, d));
  return !f ? 'summary' : f === 'details' ? 'details' : 'field:' + f;
}
export function fieldText(name, d, t) {
  const f = FIELDS[name], v = d[name];
  if (v === undefined) return '';
  const own = f.show?.(d, t);
  if (own) return own;
  const list = choices(name, d);
  return [].concat(v).map(id => list.find(x => x.id === id)).filter(Boolean).map(x => t(x.label)).join(', ');
}

/* ---------- shared buttons ---------- */
const menu = {id: 'menu', label: T('Main menu'), icon: 'home', go: 'home'};
const expert = {id: 'expert', label: T('Talk to an Expert'), icon: 'phone', go: 'expert'};
const call = (label = T('Call Now')) => ({id: 'call', label, icon: 'phone', tel: biz.phones[0][0]});
const wa = (label, message, primary) => ({id: 'wa-' + (message.kind || 'enquiry'), label, icon: 'wa', wa: message, primary});
const link = (id, label, href, icon = 'arrow') => ({id, label, icon, link: href});
const quote = (label, preset, primary) => ({id: 'quote', label, icon: 'doc', start: 'quote', preset, primary});

/* ---------- AI features (explanations only) ---------- */
const AI = {
  human: {name: T('Human Detection'), what: T('Tells people apart from moving leaves, rain or shadows, so you get fewer false alerts.'), where: T('Homes, shops, godowns and society gates'), example: T('Someone enters your shop at night and you get an alert on your phone.'), benefit: T('You look only at alerts that matter.')},
  vehicle: {name: T('Vehicle Detection'), what: T('Recognises cars, bikes and trucks in the camera view.'), where: T('Parking areas, gates and factory yards'), example: T('A truck reaches the factory gate and the guard is alerted.'), benefit: T('Easier control of vehicle movement.')},
  intrusion: {name: T('Intrusion Detection'), what: T('You mark an area on the screen. If someone enters it, the system gives an alert.'), where: T('Store rooms, terraces and restricted areas'), example: T('A person enters the godown after closing time and an alert is sent.'), benefit: T('You can act early, not just see the recording later.')},
  line: {name: T('Virtual Line Crossing'), what: T('You draw a line on the screen. Crossing it gives an alert.'), where: T('Compound walls, driveways and entrances'), example: T('Someone climbs over the compound wall at night and crosses the line.'), benefit: T('Protects long boundaries with fewer guards watching screens.')},
  plate: {name: T('Number Plate Recognition'), what: T('Reads vehicle number plates and keeps a record of them.'), where: T('Society gates, parking and factories'), example: T('The society checks which vehicle entered at 10 PM yesterday.'), benefit: T('A clear vehicle record, and it can work with a boom barrier.')},
  search: {name: T('Smart Video Search'), what: T('Finds recordings by type, such as people or vehicles, within a time period.'), where: T('Shops, societies and offices'), example: T('An item goes missing and you see only the clips with people in them.'), benefit: T('Saves hours of watching footage.')},
  alerts: {name: T('Mobile Security Alerts'), what: T('Sends a notification to your phone with a picture of what happened.'), where: T('Homes, shops and offices that are closed at night'), example: T('You are travelling and get a photo alert from your front door.'), benefit: T('You know what is happening wherever you are.')},
  count: {name: T('People Counting'), what: T('Counts how many people enter and leave.'), where: T('Shops, showrooms and malls'), example: T('A showroom compares visitors on weekdays and weekends.'), benefit: T('Helps you plan staff and timings.')}
};

/* ---------- benefits of catalogue products that have no service page ---------- */
const PRODUCT_BENEFITS = {
  'bullet-cameras': [T('Clearly visible, which can discourage trespassers'), T('Good for watching one fixed area such as a gate or wall')],
  'dome-cameras': [T('Compact look that suits ceilings and interiors'), T('Harder to notice which way the camera is pointing')],
  'ptz-cameras': [T('Can turn and zoom to follow activity'), T('One camera can look over a large area')],
  'wi-fi-cameras': [T('Needs less cabling'), T('Mobile viewing on compatible models')],
  'solar-cameras': [T('Useful where there is no regular power supply'), T('Can suit farms, open plots and construction sites')],
  'dvr-nvr-systems': [T('Keeps recordings from all cameras in one place'), T('Mobile viewing on compatible models')]
};
const CAT_ICON = {cameras: 'camera', recording: 'grid', access: 'lock', alarms: 'help'};
const product = id => site.products.find(p => p.id === id);

/* ---------- FAQ ---------- */
const FAQ = {
  cost: {q: T('How much does CCTV installation cost?'), a: T('The cost depends on camera count, camera type, recording storage, wiring and the property requirements. Contact us for a tailored quotation.'), more: [quote(T('Get a Quotation'))]},
  mobile: {q: T('Can I watch CCTV footage on my mobile?'), a: T('Compatible systems can support remote mobile monitoring. We can help you choose and configure an appropriate system.')},
  repair: {q: T('Do you repair existing CCTV cameras?'), a: T('Yes. YashaCAM offers repair, troubleshooting and maintenance services.'), more: [{id: 'repair', label: T('Report a Problem'), icon: 'wrench', start: 'repair'}]},
  hdip: {q: T('What is the difference between HD and IP cameras?'), a: T('HD analogue cameras typically connect to a DVR; IP cameras connect through a network and commonly use an NVR. The right choice depends on the installation.')},
  night: {q: T('Do cameras work at night?'), a: T('Most security cameras have infrared night vision, and some models offer colour night vision. We suggest cameras that suit the lighting at your property.')},
  count: {q: T('How many cameras do I need?'), a: T('It depends on the entrances, floors, parking and areas you want covered. The calculator gives a starting estimate, and we confirm the exact number after seeing the property.'), more: [{id: 'calc', label: T('Open the Calculator'), icon: 'calc', go: 'calc-cameras'}]},
  storage: {q: T('How much recording storage is required?'), a: T('It depends on the number of cameras, their resolution and how many days of footage you want to keep. Our CCTV planner gives a quick estimate.'), more: [{id: 'calc', label: T('Open the Calculator'), icon: 'calc', go: 'calc-storage'}]},
  amc: {q: T('Do you provide maintenance services?'), a: T('Yes, we maintain existing CCTV systems. Please ask us for current maintenance contract terms.'), more: [{id: 'amc', label: T('Ask About Maintenance'), icon: 'wrench', start: 'repair', preset: {problem: 'amc'}}]},
  society: {q: T('Do you install cameras in housing societies?'), a: T('Yes. We have worked with housing societies across Pune and PCMC.'), more: [{id: 'society', label: T('Housing Society Security'), icon: 'building', start: 'society'}, {id: 'sites', label: T('View Previous Society Projects'), icon: 'photo', go: 'work:0'}]},
  ai: {q: T('What is AI surveillance?'), a: T('AI-capable cameras can recognise people and vehicles and alert you, instead of only recording. Features depend on the camera and recorder model.'), more: [{id: 'ai', label: T('See AI Features'), icon: 'spark', go: 'ai'}]},
  visit: {q: T('Do you provide site visits?'), a: T('Yes, we may suggest a site visit to recommend the right setup. Please confirm timing and any visit charges with our team.'), more: [expert]},
  warranty: {q: T('What warranty is available?'), a: T('Warranty depends on the brand and product. Please confirm the exact warranty with our team before you buy.'), more: [expert]},
  areas: {q: T('Which locations do you serve?'), a: T('Our offices are in Pimple Saudagar (Pune) and Wai. We work in Pune, PCMC and Wai. For any other place, please ask our team.'), more: [{id: 'office', label: T('Office Locations'), icon: 'pin', go: 'contact'}]},
  upgrade: {q: T('Can I upgrade my existing CCTV system?'), a: T('In many cases, yes. For example, cameras or the recorder can be replaced step by step. Tell us what you have and we will suggest a practical upgrade.'), more: [quote(T('Request an Upgrade Quotation'), {service: 'Security System Upgrades'})]},
  quote: {q: T('How do I request a quotation?'), a: T('Answer a few questions here and send them to us on WhatsApp, or call us. We may suggest a site visit to recommend the right setup.'), more: [quote(T('Get a Quotation'))]}
};

/* ---------- calculators: the formulas are the website planner's own (window.YashaPlanner in app.js) ---------- */
const TYPE_FROM_PROPERTY = {home: 'flat', bungalow: 'house', shop: 'shop', office: 'office', society: 'society', factory: 'factory'};
const PROPERTY_FROM_TYPE = Object.fromEntries(Object.entries(TYPE_FROM_PROPERTY).map(([a, b]) => [b, a]));
const pick = (list, v) => list.find(x => x[0] === String(v)) || list[0];
const calculators = {
  'calc-cameras': {
    fields: d => [
      {id: 'type', label: T('Property type'), options: planner.types, value: TYPE_FROM_PROPERTY[d.property] || 'flat'},
      {id: 'entrances', label: T('Entrances / gates'), number: [1, 20], value: 1}, {id: 'floors', label: T('Floors to cover'), number: [1, 30], value: 1},
      {id: 'parking', label: T('Parking area'), options: planner.parking, value: '0'},
      {id: 'extra', label: T('Also cover'), checks: planner.extras.map(x => [x[0], x[2]])}],
    run(v, d) {
      const extra = planner.extras.filter(x => v.extra.includes(x[0])).reduce((s, x) => s + +x[1], 0);
      const r = window.YashaPlanner.cameras({type: v.type, entrances: v.entrances, floors: v.floors, parking: +v.parking, extra});
      return {...d, est: [r.low, r.high, r.channels], calc: v.type, calcText: [pick(planner.types, v.type)[1], v.entrances, v.floors]};
    },
    echo: (d, t) => `${t(d.calcText[0])} · ${t(T('Entrances'))}: ${d.calcText[1]} · ${t(T('Floors'))}: ${d.calcText[2]}`,
    result: 'calc-cameras-result'
  },
  'calc-storage': {
    fields: d => [
      {id: 'cameras', label: T('Number of cameras'), number: [1, 128], value: d.est?.[1] || 4}, {id: 'res', label: T('Camera resolution'), options: planner.res, value: '2'},
      {id: 'codec', label: T('Video compression'), options: planner.codec, value: 'h265'}, {id: 'days', label: T('Days of recording to keep'), options: planner.days, value: '15'},
      {id: 'mode', label: T('Recording mode'), options: planner.mode, value: '1'}],
    run(v, d) {
      const r = window.YashaPlanner.storage({cameras: v.cameras, res: +v.res, codec: v.codec, days: +v.days, duty: +v.mode});
      return {...d, disk: r.disk || 0, tb: Math.round(r.tb * 1000) / 1000, storageFor: [v.cameras, +v.days]};
    },
    echo: (d, t) => t(T('{x} cameras, {y} days'), {x: d.storageFor[0], y: d.storageFor[1]}),
    result: 'calc-storage-result'
  }
};
export const diskText = (d, t) => d.disk ? (d.disk < 1 ? '500 GB' : d.disk + ' TB') : t(T('more than 16 TB'));

/* ---------- nodes ---------- */
const nodes = {
  home: {
    say: c => c.first ? [T('Hello! Welcome to YashaCAM CCTV Services.'), c.t(T('We have been providing CCTV and security solutions since {x}. How can we help you today?'), {x: biz.since})] : [T('What else can I help you with?')],
    grid: true, visible: 6,
    options: () => [
      {id: 'install', label: T('CCTV Installation'), icon: 'camera', start: 'install'},
      {id: 'products', label: T('Explore Products'), icon: 'grid', go: 'products'},
      {id: 'repair', label: T('Repair & Maintenance'), icon: 'wrench', start: 'repair'},
      {id: 'society', label: T('Housing Society Security'), icon: 'building', start: 'society'},
      {id: 'quote', label: T('Get a Quotation'), icon: 'doc', start: 'quote'},
      {id: 'expert', label: T('Talk to an Expert'), icon: 'phone', go: 'expert'},
      {id: 'ai', label: T('AI Smart Surveillance'), icon: 'spark', go: 'ai'},
      {id: 'access', label: T('Smart Access & Automation'), icon: 'lock', go: 'access'},
      {id: 'calc', label: T('CCTV Calculator'), icon: 'calc', go: 'calc'},
      {id: 'projects', label: T('Our Previous Projects'), icon: 'photo', go: 'projects'},
      {id: 'contact', label: T('Office Locations'), icon: 'pin', go: 'contact'},
      {id: 'faq', label: T('Frequently Asked Questions'), icon: 'help', go: 'faq'}]
  },

  'camera-help': {
    say: () => [T('No problem. A quick calculator can suggest a starting number, or our team can advise you.')],
    options: () => [
      {id: 'calc', label: T('Use the Camera Calculator'), icon: 'calc', go: 'calc-cameras', primary: true},
      {id: 'guide', label: T('Let the team suggest'), icon: 'check', set: {cameras: 'guide'}, go: d => nextStep(d)}]
  },

  details: {
    say: () => [T('You can add these details if you like. All of them are optional.')],
    note: T('What you type here is only used in your WhatsApp message. It is not stored.'),
    form: {
      typed: true, submit: T('Continue'), skip: T('Skip'),
      fields: () => [
        {id: 'name', label: T('Your name'), text: 60, auto: 'name'}, {id: 'location', label: T('Area and city'), text: 80, hint: T('Example: Wakad, Pune'), auto: 'address-level2'},
        {id: 'notes', label: T('Anything else we should know?'), text: 300, area: true}]
    }
  },

  summary: {
    say: c => [T('Here is your enquiry. Please check it before you continue.')],
    card: () => ({type: 'summary'}),
    note: T('Nothing is sent automatically. WhatsApp opens with this message, and you press send.'),
    options: c => {
      const edit = {id: 'edit', label: T('Edit Requirements'), icon: 'edit', go: 'edit'}, add = {id: 'add', label: T('Add Name, Area or Notes'), icon: 'edit', go: 'details'};
      const restart = {id: 'restart', label: T('Start Again'), icon: 'refresh', restart: true}, message = {kind: 'enquiry'};
      if (c.d.flow === 'repair') return [wa(T('Request Technician'), {kind: 'technician'}, true), wa(T('WhatsApp Support'), message), call(T('Call Technician')), link('repair-page', T('Explore Repair Services'), '/services/cctv-repair/'), edit, add, restart];
      if (c.d.flow === 'society') return [wa(T('Request Society Quotation'), message, true), {id: 'sites', label: T('View Previous Society Projects'), icon: 'photo', go: 'work:0'}, link('society-page', T('Explore Society Solutions'), '/solutions/housing-societies/'), expert, edit, add, restart];
      return [wa(T('Continue on WhatsApp'), message, true), call(), edit, add, restart];
    }
  },

  edit: {
    say: () => [T('What would you like to change?')],
    options: c => [
      ...relevant(c.d).filter(f => f !== 'details').map(f => ({id: 'e-' + f, label: labelOf(f, c.d), value: fieldText(f, c.d, c.t), icon: 'edit', go: 'field:' + f})),
      {id: 'e-details', label: T('Name, area or notes'), icon: 'edit', go: 'details'}, {id: 'e-done', label: T('Back to Summary'), icon: 'check', go: 'summary'}]
  },

  products: {
    say: () => [T('Which type of product would you like to see?')],
    options: () => [...site.categories.map(([id, label]) => ({id, label, icon: CAT_ICON[id], go: 'category:' + id})), link('catalogue', T('View Product Catalogue'), '/products/'), menu]
  },

  access: {
    say: () => [T('Which solution would you like to know about?')],
    options: () => [...Object.entries(site.services).map(([id, s]) => ({id, label: s.name, icon: 'lock', go: 'service:' + id})), menu]
  },

  ai: {
    say: () => [T('These features are found in AI-capable CCTV cameras and recorders. Choose one to learn more.')],
    note: T('This chat assistant is not AI. It works with ready-made answers.'),
    options: () => [...Object.entries(AI).map(([id, a]) => ({id, label: a.name, icon: 'spark', go: 'ai:' + id})), menu]
  },

  calc: {
    say: () => [T('Which calculation would you like to perform?')],
    options: () => [
      {id: 'cams', label: T('How many cameras do I need?'), icon: 'camera', go: 'calc-cameras'}, {id: 'store', label: T('How much recording storage do I need?'), icon: 'grid', go: 'calc-storage'},
      link('planner', T('Open Complete CCTV Planner'), planPage, 'calc'), menu]
  },
  'calc-cameras': {say: () => [T('Tell me about the property. The answer is a starting estimate, not a final plan.')], form: {calc: 'calc-cameras', submit: T('Calculate')}, options: () => [link('planner', T('Open Complete CCTV Planner'), planPage + '#camera-planner', 'calc')]},
  'calc-storage': {say: () => [T('Tell me about the recording you need. The answer is an estimate.')], form: {calc: 'calc-storage', submit: T('Calculate')}, options: () => [link('planner', T('Open Complete CCTV Planner'), planPage + '#storage-planner', 'calc')]},
  'calc-cameras-result': {
    valid: d => Array.isArray(d.est),
    say: c => [c.t(T('You may need about {x}–{y} cameras. A recorder (DVR/NVR) with {z} channels would suit this setup.'), {x: c.d.est[0], y: c.d.est[1], z: c.d.est[2]}), T('This is a starting estimate. Our team confirms the exact number and camera positions after a site visit.')],
    options: c => [
      FLOWS[c.d.flow] && relevant(c.d).includes('cameras')
        ? {id: 'use', label: T('Use This and Continue'), icon: 'check', primary: true, set: {cameras: 'est'}, go: d => nextStep(d)}
        : {id: 'use', label: T('Get a Quotation for This'), icon: 'doc', primary: true, start: 'install', preset: {cameras: 'est', est: c.d.est, property: PROPERTY_FROM_TYPE[c.d.calc]}},
      {id: 'again', label: T('Calculate Again'), icon: 'refresh', go: 'calc-cameras'}, {id: 'store', label: T('Calculate Storage'), icon: 'grid', go: 'calc-storage'}, menu]
  },
  'calc-storage-result': {
    valid: d => d.tb !== undefined && Array.isArray(d.storageFor),
    say: c => [c.t(T('You may need about {x} of storage. Suggested hard disk: {y}.'), {x: c.d.tb < 1 ? Math.round(c.d.tb * 1000) + ' GB' : c.d.tb.toFixed(1) + ' TB', y: diskText(c.d, c.t)}), T('This is an estimate. Real usage depends on scene activity and recorder settings.')],
    options: c => [
      FLOWS[c.d.flow] ? {id: 'use', label: T('Use This and Continue'), icon: 'check', primary: true, go: d => nextStep(d)}
        : {id: 'use', label: T('Get a Quotation for This'), icon: 'doc', primary: true, start: 'quote', preset: {service: 'DVR / NVR Configuration', disk: c.d.disk, storageFor: c.d.storageFor}},
      {id: 'again', label: T('Calculate Again'), icon: 'refresh', go: 'calc-storage'}, {id: 'cams', label: T('Calculate Cameras'), icon: 'camera', go: 'calc-cameras'}, menu]
  },

  projects: {
    say: () => [T('What would you like to see?')],
    options: () => [
      {id: 'w0', label: T('Housing Society Projects'), icon: 'building', go: 'work:0'}, {id: 'w1', label: T('Commercial Projects'), icon: 'grid', go: 'work:1'}, {id: 'w2', label: T('Industrial Projects'), icon: 'wrench', go: 'work:2'},
      link('photos', T('Installation Photographs'), '/projects/#sites-we-secured', 'photo'), {id: 'reviews', label: T('Customer Reviews'), icon: 'star', go: 'reviews'}, {id: 'clients', label: T('Corporate Clients'), icon: 'check', go: 'clients'},
      {id: 'profile', label: T('Download Company Profile'), icon: 'download', file: biz.profile}, menu]
  },
  reviews: {
    say: () => [T('Here is what customers have written. Reviews are shown in their own words.')],
    card: () => ({type: 'reviews', ratings: biz.ratings, items: site.reviews.slice(0, 4)}),
    options: () => [{id: 'google', label: T('Reviews on Google'), icon: 'star', url: biz.google}, {id: 'jd', label: T('Reviews on Justdial'), icon: 'star', url: biz.justdial}, link('all', T('See All Reviews'), '/projects/#customer-feedback'), {id: 'back', label: T('More Projects'), icon: 'photo', go: 'projects'}, menu]
  },
  clients: {
    say: () => [T('Organizations where YashaCAM has delivered security work include:')],
    card: () => ({type: 'list', items: site.clients.map(n => [n])}),
    options: () => [{id: 'back', label: T('More Projects'), icon: 'photo', go: 'projects'}, quote(T('Get a Quotation')), menu]
  },

  contact: {
    say: () => [T('Here are our offices and contact details.')],
    card: c => ({type: 'contact', open: c.open}),
    options: () => [
      wa(T('WhatsApp Us'), {kind: 'general'}, true), call(), {id: 'mail', label: T('Send Email'), icon: 'mail', mail: biz.email}, {id: 'insta', label: T('Instagram'), icon: 'photo', url: biz.instagram},
      {id: 'vcard', label: T('Save Contact'), icon: 'download', file: biz.vcard}, menu]
  },

  expert: {
    say: c => [T('You can call our team or send a WhatsApp message.'), c.open ? T('Our office is open now (8 AM – 10 PM, every day).') : T('Our office is closed now. It opens at 8 AM. You can still send a WhatsApp message.')],
    options: () => [wa(T('WhatsApp Us'), {kind: 'general'}, true), call(), {id: 'mail', label: T('Send Email'), icon: 'mail', mail: biz.email}, quote(T('Get a Quotation')), {id: 'office', label: T('Office Locations'), icon: 'pin', go: 'contact'}, menu]
  },

  faq: {say: () => [T('Choose a question.')], options: () => [...Object.entries(FAQ).map(([id, f]) => ({id, label: f.q, icon: 'help', go: 'faq:' + id})), menu]}
};

/* ---------- nodes made from lists: 'field:cameras', 'product:dome-cameras', … ---------- */
const families = {
  field: name => FIELDS[name] && ({
    say: c => [FIELDS[name].ask(c.d)], multi: FIELDS[name].multi, compact: true,
    options: c => choices(name, c.d).map(x => x.go ? x : {...x, set: {[name]: x.id}, go: d => nextStep(d)}),
    commit: (ids, d) => ({...d, [name]: ids})
  }),
  category: id => site.categories.some(c => c[0] === id) && ({
    say: () => [T('Choose a product to see the details.')],
    options: () => [...site.products.filter(p => p.cat === id).map(p => ({id: p.id, label: p.name, icon: CAT_ICON[id], go: 'product:' + p.id})), {id: 'back', label: T('Explore Other Products'), icon: 'grid', go: 'products'}, menu]
  }),
  product: id => product(id) && ({
    card: () => ({type: 'product', product: product(id), benefits: PRODUCT_BENEFITS[id] || site.services[product(id).service]?.benefits.slice(0, 3) || []}),
    options: () => [
      quote(T('Request Product Quotation'), {service: product(id).name}, true), wa(T('Enquire on WhatsApp'), {kind: 'product', item: product(id).name}),
      link('catalogue', T('View Product Catalogue'), '/products/?category=' + product(id).cat), {id: 'back', label: T('Explore Other Products'), icon: 'grid', go: 'products'}, menu]
  }),
  service: id => site.services[id] && ({
    card: () => ({type: 'service', service: site.services[id]}),
    options: () => [
      wa(T('Enquire on WhatsApp'), {kind: 'product', item: site.services[id].name}, true), quote(T('Get a Quotation'), {service: site.services[id].name}),
      link('page', T('View Service Page'), site.services[id].url), {id: 'back', label: T('Other Access Solutions'), icon: 'lock', go: 'access'}, menu]
  }),
  ai: id => AI[id] && ({
    card: () => ({type: 'facts', title: AI[id].name, rows: [[T('What it does'), AI[id].what], [T('Where it is used'), AI[id].where], [T('Example'), AI[id].example], [T('Benefit'), AI[id].benefit]]}),
    note: T('Availability and accuracy depend on compatible equipment, settings and site conditions.'),
    options: () => [
      quote(T('Request AI Camera Quotation'), {service: 'AI Smart Surveillance'}, true), link('page', T('Explore AI Cameras'), '/services/ai-smart-surveillance/'), expert,
      {id: 'back', label: T('Other AI Features'), icon: 'spark', go: 'ai'}, menu]
  }),
  work: i => site.work[i] && ({
    say: c => [c.t(T('We have {x} sites on our list in this group. Some of them:'), {x: site.work[i].count})],
    card: () => ({type: 'list', items: site.work[i].items.slice(0, 8)}),
    options: () => [
      link('all', T('See the Full List'), '/projects/#where-we-worked'), link('photos', T('Installation Photographs'), '/projects/#sites-we-secured', 'photo'),
      i === '0' ? {id: 'society', label: T('Request Society Quotation'), icon: 'building', start: 'society'} : quote(T('Get a Quotation')), {id: 'back', label: T('More Projects'), icon: 'photo', go: 'projects'}, menu]
  }),
  faq: id => FAQ[id] && ({
    say: () => [FAQ[id].a],
    options: () => [...(FAQ[id].more || []), ...(FAQ[id].more?.includes(expert) ? [] : [wa(T('Ask on WhatsApp'), {kind: 'question', item: FAQ[id].q})]), {id: 'back', label: T('More Questions'), icon: 'help', go: 'faq'}, menu]
  })
};

export function getNode(id) {
  const i = id.indexOf(':');
  return (i < 0 ? Object.hasOwn(nodes, id) && nodes[id] : Object.hasOwn(families, id.slice(0, i)) && families[id.slice(0, i)](id.slice(i + 1))) || null;
}
/** Can this saved step still be shown? (protects against old or damaged saved chats) */
export function isValidNode(id, d) {
  const n = getNode(id);
  if (!n || (d.flow && !FLOWS[d.flow]) || (n.valid && !n.valid(d))) return false;
  return !(/^(field:|summary$|edit$|details$|camera-help$)/.test(id) && !d.flow);
}
export const allNodeIds = () => [...Object.keys(nodes), ...Object.keys(FIELDS).map(x => 'field:' + x), ...site.categories.map(x => 'category:' + x[0]), ...site.products.map(x => 'product:' + x.id),
  ...Object.keys(site.services).map(x => 'service:' + x), ...Object.keys(AI).map(x => 'ai:' + x), ...site.work.map((x, i) => 'work:' + i), ...Object.keys(FAQ).map(x => 'faq:' + x)];
export {calculators};
