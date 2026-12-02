/**
 * Fetches and renders guest reviews (Airbnb + Google) from Desert Sage
 * Tasks' public API (replaced the broken TrustIndex embed). Shared across
 * pages the same way styles.css is (one file, no build step).
 *
 * Three hooks, any page can use any of them:
 *   [data-reviews-widget]  review cards; data-reviews-limit="N" caps the count
 *   [data-reviews-summary] one line: average rating and review count
 *   [data-reviews-band]    the home page band: a heading built from the real
 *                          aggregate plus the first three reviews. It starts
 *                          hidden and stays hidden if the feed fails.
 *
 * Reviews are shown in the order the API returns them. Nothing is filtered by
 * rating here, ever (FTC rule on review suppression).
 */
(function () {
  'use strict';
  var API_URL = 'https://tasks.desertsagerentals.com/api/public/reviews';
  var widgets = document.querySelectorAll('[data-reviews-widget]');
  var summaries = document.querySelectorAll('[data-reviews-summary]');
  var band = document.querySelector('[data-reviews-band]');
  if (!widgets.length && !summaries.length && !band) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stars(r) {
    var n = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
    return '<span class="review-card__stars" role="img" aria-label="Rated ' + n + ' out of 5">' +
      '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n) + '</span>';
  }

  function relativeTime(iso) {
    if (!iso) return '';
    var days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (days < 1) return 'Today';
    if (days < 30) return days + ' day' + (days === 1 ? '' : 's') + ' ago';
    var months = Math.floor(days / 30);
    if (months < 12) return months + ' month' + (months === 1 ? '' : 's') + ' ago';
    var years = Math.floor(months / 12);
    return years + ' year' + (years === 1 ? '' : 's') + ' ago';
  }

  function monthYear(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Los_Angeles' });
    } catch (e) { return ''; }
  }

  function renderCard(r) {
    var name = r.reviewer_name || 'Guest';
    var initials = name.trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
    var photo = r.reviewer_photo_url
      ? '<img class="review-card__avatar" src="' + esc(r.reviewer_photo_url) + '" alt="" loading="lazy" width="48" height="48">'
      : '<div class="review-card__avatar review-card__avatar--fallback" aria-hidden="true">' + esc(initials) + '</div>';
    var badge = r.source === 'google'
      ? '<span class="review-card__badge">Google</span>'
      : '<span class="review-card__badge">Airbnb</span>';
    // property_name/source_url are only populated for Airbnb reviews (Google
    // reviews are business-wide, not tied to one listing); source_url is
    // already the exact Airbnb listing URL the guest stayed at.
    var stayLine = (r.property_name && r.source_url)
      ? '<a class="review-card__property" href="' + esc(r.source_url) + '" target="_blank" rel="noopener">Stayed at ' + esc(r.property_name) + '<span class="sr-only"> (opens in a new tab)</span></a>'
      : '';
    return '<article class="review-card">' +
      '<div class="review-card__head">' +
        photo +
        '<div class="review-card__id">' +
          '<div class="review-card__name">' + esc(name) + '</div>' +
          '<div class="review-card__meta">' + stars(r.rating) + ' <span class="review-card__date">' + esc(relativeTime(r.review_date)) + '</span></div>' +
        '</div>' +
        badge +
      '</div>' +
      stayLine +
      '<p class="review-card__text">' + esc(r.review_text) + '</p>' +
    '</article>';
  }

  function avgText(agg) {
    return (Math.round(Number(agg.avg_rating) * 100) / 100).toFixed(2);
  }

  function summaryText(agg) {
    if (!agg || !agg.count || agg.avg_rating == null) return '';
    return 'Rated ' + avgText(agg) + ' out of 5 across ' + Number(agg.count).toLocaleString('en-US') + ' guest reviews on Airbnb and Google.';
  }

  // ---- Home band helpers: our own home names for Airbnb listings, first names only.
  function roomId(url) {
    var m = /airbnb\.[a-z.]+\/rooms\/(\d+)/.exec(String(url || ''));
    return m ? m[1] : null;
  }
  function homeName(r, rooms) {
    var id = roomId(r.source_url);
    if (id && rooms[id]) return rooms[id];
    if (r.property_name) return String(r.property_name).split('|')[0].trim();
    return r.source === 'google' ? 'Google review' : '';
  }
  function firstName(n) { return String(n || 'Guest').trim().split(/\s+/)[0]; }
  function clip(text, max) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    var cut = text.slice(0, max);
    var sp = cut.lastIndexOf(' ');
    return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,.;:!?\s]+$/, '') + '…';
  }

  function renderBand(data, rooms) {
    var reviews = Array.isArray(data.reviews) ? data.reviews : [];
    var agg = data.aggregate;
    if (!band || !reviews.length || !agg || !agg.count || agg.avg_rating == null) return;
    var title = band.querySelector('[data-reviews-band-title]');
    var list = band.querySelector('[data-reviews-band-list]');
    if (!title || !list) return;
    title.textContent = avgText(agg) + ' average from ' + Number(agg.count).toLocaleString('en-US') + ' guest reviews';
    list.innerHTML = reviews.slice(0, 3).map(function (r) {
      var cite = [firstName(r.reviewer_name), homeName(r, rooms), monthYear(r.review_date)].filter(Boolean).join(' · ');
      return '<figure class="quote">' +
        '<blockquote class="quote__text"><p>' + esc(clip(r.review_text, 230)) + '</p></blockquote>' +
        '<figcaption class="quote__cite">' + esc(cite) + '</figcaption>' +
      '</figure>';
    }).join('');
    band.hidden = false;
  }

  function loadRooms() {
    if (!band) return Promise.resolve({});
    return fetch('/properties.json')
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (list) {
        var map = {};
        (Array.isArray(list) ? list : []).forEach(function (p) { var id = roomId(p && p.airbnbUrl); if (id && p.name) map[id] = p.name; });
        return map;
      })
      .catch(function () { return {}; });
  }

  Array.prototype.forEach.call(widgets, function (el) {
    el.innerHTML = '<p class="reviews-loading" role="status">Loading reviews…</p>';
  });

  Promise.all([
    fetch(API_URL).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); }),
    loadRooms()
  ])
    .then(function (both) {
      var data = both[0] || {};
      var reviews = Array.isArray(data.reviews) ? data.reviews : [];
      Array.prototype.forEach.call(widgets, function (el) {
        var limit = parseInt(el.getAttribute('data-reviews-limit') || '0', 10) || reviews.length;
        var slice = reviews.slice(0, limit);
        el.innerHTML = slice.length
          ? '<div class="review-grid">' + slice.map(renderCard).join('') + '</div>'
          : '<p class="reviews-empty">Reviews are on their way. Check back soon.</p>';
      });
      var line = summaryText(data.aggregate);
      Array.prototype.forEach.call(summaries, function (el) { el.textContent = line; });
      renderBand(data, both[1] || {});
    })
    .catch(function () {
      Array.prototype.forEach.call(widgets, function (el) {
        el.innerHTML = '<p class="reviews-empty">We couldn’t load reviews right now. Please check back shortly.</p>';
      });
      // The band stays hidden; summaries stay empty.
    });
})();
