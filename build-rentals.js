#!/usr/bin/env node
'use strict';
/**
 * build-rentals.js: regenerates the static rental cards + JSON-LD on
 * rentals.html, and the featured home cards on index.html, from properties.json.
 *
 * WHY: the gallery used to render client-side (fetch + JS), so crawlers saw
 * an empty page. This bakes the property content into the HTML so Google
 * indexes names, descriptions, locations, and images, and adds LodgingBusiness
 * structured data. properties.json stays the single source of truth.
 *
 * properties.json fields used here:
 *   name, location (label on rentals.html), area (short label on the home page),
 *   locality (town for structured data), bedrooms (optional), facts (short list),
 *   blurb, petFriendly, featured (shown on the home page), image,
 *   bookDirectUrl, airbnbUrl.
 * Town-level only: never a street address.
 *
 * WORKFLOW to add/rename a property:
 *   1. edit properties.json (+ drop a photo in images/properties/)
 *   2. run: node build-rentals.js
 *   3. commit + push
 */
const fs = require('fs');
const path = require('path');
const props = require('./properties.json');
const SITE = 'https://desertsagerentals.com';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugOf = p => path.basename(p.image || '', path.extname(p.image || '')) || String(p.id);
const facts = p => (Array.isArray(p.facts) ? p.facts : []).join(' · ');

// Real pixel size of each photo, so width/height match and nothing jumps on load.
function jpegSize(file) {
  try {
    const b = fs.readFileSync(file);
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch (e) { /* fall through */ }
  return { w: 900, h: 600 };
}

// --- rentals.html cards. The two buttons are separate actions, so this card is
// not one big link (the home page cards are).
const cards = props.map((p, i) => {
  const slug = slugOf(p);
  const size = jpegSize(p.image);
  const town = p.locality || 'Prineville';
  return `          <article class="rental-card" id="${esc(slug)}">
            <img class="rental-card__img" src="/${esc(p.image)}" alt="${esc(p.name)}, a vacation rental in ${esc(p.area || town)}, Oregon" width="${size.w}" height="${size.h}"${i < 3 ? '' : ' loading="lazy"'} decoding="async">
            <div class="rental-card__body">
              ${p.location ? `<p class="rental-card__loc">${esc(p.location)}</p>` : ''}
              <h2 class="rental-card__name">${esc(p.name)}</h2>
              ${facts(p) ? `<p class="rental-card__facts">${esc(facts(p))}</p>` : ''}
              ${p.petFriendly ? `<p class="rental-card__chips"><span class="chip">Pet friendly</span></p>` : ''}
              <p class="rental-card__blurb">${esc(p.blurb)}</p>
              <div class="rental-card__actions">
                <a class="btn btn--primary" href="${esc(p.bookDirectUrl)}">Book direct<span class="sr-only">: ${esc(p.name)}</span></a>
                ${p.airbnbUrl ? `<a class="btn btn--outline" href="${esc(p.airbnbUrl)}" target="_blank" rel="noopener">View on Airbnb<span class="sr-only">: ${esc(p.name)} (opens in a new tab)</span></a>` : ''}
              </div>
            </div>
          </article>`;
}).join('\n');

// --- index.html featured cards: the whole card links to that home on /rentals.
// The photo's alt is empty because the card already says the name.
const featured = props.filter(p => p.featured).map(p => {
  const size = jpegSize(p.image);
  return `          <a class="card" href="/rentals#${esc(slugOf(p))}">
            <img class="card__img" src="/${esc(p.image)}" alt="" width="${size.w}" height="${size.h}" loading="lazy" decoding="async">
            <div class="card__body">
              <span class="card__place">${esc(p.area || p.locality || '')}</span>
              <h3 class="card__name">${esc(p.name)}</h3>
              ${facts(p) ? `<span class="card__facts">${esc(facts(p))}</span>` : ''}
            </div>
          </a>`;
}).join('\n');

// --- JSON-LD: ItemList of LodgingBusiness (no ratings: we do not have per-home ones here)
const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Desert Sage Rentals vacation homes in Central Oregon',
  url: SITE + '/rentals',
  numberOfItems: props.length,
  itemListElement: props.map((p, i) => {
    const slug = slugOf(p);
    const item = {
      '@type': 'LodgingBusiness',
      '@id': SITE + '/rentals#' + slug,
      name: p.name,
      description: p.blurb,
      image: SITE + '/' + p.image,
      url: SITE + '/rentals#' + slug,
      telephone: '+1-541-362-1879',
      address: {
        '@type': 'PostalAddress',
        addressLocality: p.locality || 'Prineville',
        addressRegion: 'OR',
        addressCountry: 'US'
      },
      petsAllowed: !!p.petFriendly,
      parentOrganization: { '@id': SITE + '/#business' }
    };
    if (p.bedrooms) item.numberOfRooms = p.bedrooms;
    if (p.airbnbUrl) item.sameAs = [p.airbnbUrl];
    return { '@type': 'ListItem', position: i + 1, item };
  })
};
const ld = '<script type="application/ld+json">\n' + JSON.stringify(itemList, null, 2) + '\n  </script>';

// --- Inject between markers (fails loudly if a marker went missing)
function inject(file, pairs) {
  let html = fs.readFileSync(file, 'utf8');
  for (const [re, val, label] of pairs) {
    if (!re.test(html)) throw new Error(label + ' markers not found in ' + file);
    html = html.replace(re, val);
  }
  fs.writeFileSync(file, html);
}
inject('rentals.html', [
  [/<!-- CARDS:START -->[\s\S]*?<!-- CARDS:END -->/, '<!-- CARDS:START -->\n' + cards + '\n          <!-- CARDS:END -->', 'CARDS'],
  [/<!-- LD:START -->[\s\S]*?<!-- LD:END -->/, '<!-- LD:START -->\n  ' + ld + '\n  <!-- LD:END -->', 'LD']
]);
inject('index.html', [
  [/<!-- FEATURED:START -->[\s\S]*?<!-- FEATURED:END -->/, '<!-- FEATURED:START -->\n' + featured + '\n          <!-- FEATURED:END -->', 'FEATURED'],
  [/See all \d+ homes/, 'See all ' + props.length + ' homes', 'See all N homes']
]);
console.log('Built ' + props.length + ' rental cards + LodgingBusiness JSON-LD into rentals.html, ' +
  props.filter(p => p.featured).length + ' featured cards into index.html');
