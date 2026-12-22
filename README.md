# YashaCAM CCTV Services

Static multi-page business website built with HTML, CSS and JavaScript. The editable source is in `dist/`; no Node.js dependency or build command is needed.

## Local preview
From the project directory, run `python -m http.server 5510 --directory dist`, then visit http://localhost:5510/. On Windows, `py -m http.server 5510 --directory dist` also works if Python is installed. Alternatively open the dist directory using the VS Code Live Server extension. Serve the dist directory as the web root (links are absolute).

## Where to edit
- dist/index.html — homepage
- dist/services/, dist/products/, dist/solutions/, dist/projects/, dist/about/, dist/contact/ — individual pages
- dist/style.css — styling, theme and responsiveness
- dist/app.js — hero slideshow, theme, gallery, quote form
- dist/assets/ — photographs, logo, product visuals and brochure

## Netlify
Import this repository, use the main branch, leave the build command empty, and publish `dist`. The netlify.toml file already specifies the output directory.

## Before public launch
Keep the repository and staging preview private. Confirm the business address, phone, latest reviews, service details, permissions for client logos and project photographs, and privacy of CCTV monitoring images. Confirm final mobile and desktop rendering. The current robots.txt prevents search indexing during review; update it only when the public site is approved. Verify all website links and integrations after deployment. The WhatsApp enquiry form prepares a message; no backend stores enquiries.

## v2 changes (local copy only — not deployed)
This folder is a separate copy of the live repo with no git remote, so nothing here reaches the client's GitHub or Render site.

- **Images:** all photos converted to WebP (assets went from 22 MB to about 4 MB plus the new project photos); every `<img>` has width/height.
- **Installation gallery** (`/projects/`): 44 real photos from Google and Justdial in `assets/projects/`, with filters for Commercial, Shops, Homes, Outdoor, Industrial, On-site installation and Monitoring. Live footage on monitors is blurred.
- **Where we have worked:** a list of 40 societies, shops and companies with their areas (home page shows 6 per group, `/projects/#where-we-worked` shows all).
- **Reviews:** 4 Justdial reviews added next to the Google ones, plus links to both listings. The trust strip shows 4.9★ Google (672) and 4.9★ Justdial (1,099).
- **Client logo wall** (Army, Navy, Tata etc.) is hidden with `hidden data-pending-approval="client-logos"`. Remove that attribute only after written permission.
- **Contact:** "Open now / Closed now" badge (India time, 8 AM–10 PM), labelled Call/WhatsApp bar on phones, directions for both offices, "Save our contact" vCard (`assets/yashacam-contact.vcf`).
- **Quote form:** proper 10-digit Indian mobile check, new optional "When do you need it?" field.
- **New page `/cctv-planner/`:** camera-count and storage estimators that end in a WhatsApp message. No prices.
- **SEO (ready for launch):** share image (`assets/og-image.jpg`), LocalBusiness data on home and contact, `sitemap.xml`. `robots.txt` still blocks Google until launch.

### To update later
- Add a gallery photo: put a WebP in `dist/assets/projects/` and copy one `installation-card` button in `dist/projects/index.html`.
- Add a site to "Where we have worked": add an `<li>` in the matching group (home page and projects page).
- Change opening hours: the text in the pages plus the `8*60` / `22*60` values in `app.js`, and `openingHoursSpecification` in the JSON-LD.

## v3 changes
- Header/footer: logo icon (`assets/logo-mark.webp`, cut from the client's logo) with the full name "YashaCAM CCTV SERVICES"; hero shows "YashaCAM CCTV Services · Your Safety. Our Priority."
- Housing society list replaced with the client's 22 societies (home, projects, housing-societies page, `assets/society-clients.json`).
- Client logo wall shown again (client gave permission) with a note that logos belong to their owners.
- Google and Justdial ratings side by side; review cards alternate Google / Justdial.
- New page `/services/ai-smart-surveillance/` and an AI section on the home page (illustrated detection alerts, no product or price claims).
- "Dependable security" section uses real YashaCAM installation photos instead of the stock image; buttons restyled with an arrow hover effect.

## v4 redesign
- Header: Services and Solutions dropdowns (hover, click, keyboard, Esc), "Request a Quote" button on wide screens, shadow on scroll; phone menu with expandable sections, call/WhatsApp/quote links and background scroll lock.
- Home: first slide now says who and where ("Intelligent security. Professional protection."), slides change every 6.5 s, swipe and arrow-key support, "How we work" 6-step process, 3 more FAQs, smooth FAQ open/close, gentle scroll-in animations (off for reduced motion).
- Service pages (12): benefits, "Suitable for", how it works, FAQ, service-specific WhatsApp button; CCTV pages also show real installation photos.
- Products: search, reset, empty state, `?category=` links, "Suitable for" line and a WhatsApp link per product.
- Solutions: anchors (#homes, #retail, #offices, #industrial, #institutions), typical needs and suitable equipment per property type, quote links with the property preselected.
- Quote form: required markers; "Describe the problem" for repair/maintenance/upgrades; "Society / building name" for societies; hidden questions are left out of the WhatsApp message.
- Phone bar: Call now | WhatsApp | Quote. Desktop WhatsApp button has a tooltip. Footer: more services and "Back to top".
- SEO: canonical + og:url on every page, BreadcrumbList data on inner pages, Service data on service pages.
- Protected and verified unchanged: "Where we have worked" (home and projects), the home AI section and the AI Smart Surveillance page.

## v5 changes
- Solutions page: a photo at the top of every property card (`assets/solutions/*.webp`). These are free Unsplash photos (Unsplash licence), marked on the page as illustrative, not YashaCAM work.
- Housing society section (home, Solutions, Housing Societies page): new realistic photo `assets/housing-society-towers.webp` (Unsplash).
- Home hero: the second logo/name badge was removed; the full name stays in the header.
- "Install app" button above the WhatsApp button. Files: `manifest.webmanifest`, `sw.js` (pages always load fresh; only when offline is the saved home page shown), `assets/icons/`. Chrome/Edge/Android get a real install prompt; iPhone and other browsers get short instructions.
- Projects page: new "Sites we've secured" section with 47 labelled handover photos from YashaCAM's Justdial listing (`assets/work/site-NN.webp`, NN = Justdial photo number). Shows 9 first, filters for Societies / Shops & businesses / Homes, opens in the photo viewer. To add one: drop a webp into `assets/work/` and copy one `work-card` button in `projects/index.html`.

## Marathi and Hindi pages

Six key pages also exist in Marathi (`/mr/`) and Hindi (`/hi/`): Home, Services, Solutions, Contact, About and Projects.
A language switch (English | मराठी | हिंदी) sits in the dark bar at the top of every page.

- **Translations** live in `i18n/strings-*.tsv` (columns: English, Marathi, Hindi). Open them in Excel or Google Sheets to review or correct wording.
- **Rebuild** after changing a translation or an English page: `python i18n/build_i18n.py`. It regenerates `dist/mr/` and `dist/hi/`, the language switch, the Google language tags, the sitemap entries and the script text in `app.js`.
- **Kept in English on purpose:** company, client, society and place names, addresses, phone numbers, emails, and customers' own review quotes. `i18n/untranslated.txt` lists everything left in English after each build.
- **WhatsApp:** the quote form message uses Marathi/Hindi labels; the chosen options (service, property type) stay in English so the owner sees the same values from every page.
- Pages not yet translated (service detail pages, products, planner, privacy) link from the switch to the Marathi/Hindi home page.


## Chat assistant (YashaCAM Assistant)

A button-based assistant on every page (no AI, no API key, no server, no running cost). Files are in `dist/chatbot/`:

| File | Purpose |
|---|---|
| `flows.js` | **The conversation**: questions, answers, buttons, FAQ. Edit this to change what it says. |
| `whatsapp.js` | WhatsApp messages and the enquiry summary |
| `ui.js`, `cards.js`, `form.js`, `dom.js`, `chatbot.css` | The chat window |
| `state.js` | Remembers choices for the current tab only; typed name/area/notes are never stored |
| `index.js` | Floating button and greeting; the rest loads only when the chat is opened |
| `data.js`, `strings.*.js`, `launcher-text.js` | **Generated, do not edit** |

After any change run `python i18n/build_i18n.py`. It stops and lists the text if a translation is missing.

- **Add an FAQ:** in `flows.js`, add a line to `FAQ`: `parking: {q: T('Question?'), a: T('Answer.')},`. Add both texts to `i18n/chatbot.tsv` (English, Marathi, Hindi, separated by tabs). Run the build.
- **Add a question to an enquiry:** add it to `FIELDS`, then put its name in the `steps` of the right flow in `FLOWS`. It appears in the summary, the Edit list and the WhatsApp message by itself.
- **Change phone, email, address or hours, add a product or a client site:** change the website page as usual and run the build. The assistant reads them from the pages (contact, footer, home business data, products, services, projects, CCTV planner).
- **Calculators:** the formulas are in `YashaPlanner` in `app.js`, shared by the planner page and the assistant.
- **Adding a language:** add it to `LANGS` in `i18n.js` and to the build scripts.
- **Adding AI later:** keep the key on a small server, never in these files. Add a text box in `ui.js` that sends the question to that server and shows the reply as a normal message; the button conversation stays as the fallback.
