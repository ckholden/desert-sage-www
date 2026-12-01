// Weather area chooser (Dec 1 2026; Dec 2026 redesign): fills the chip on each
// area photo with "46°F · Sunny" (temp now + today's forecast words).
// Same public API as the area pages. The chip stays hidden if a fetch fails, and
// the cards still work as plain links. localhost or ?dev=1 reads the saved sample
// (production CORS only admits desertsagerentals.com).
// Cost: one small JSON GET per area per page view, no polling.
(function () {
  'use strict';
  var API = 'https://tasks.desertsagerentals.com/api/public/weather';
  var dev = new URLSearchParams(location.search).get('dev') === '1' || location.protocol === 'file:' || location.hostname === 'localhost';
  var cards = document.querySelectorAll('.wx-area[data-area]');
  Array.prototype.forEach.call(cards, function (card) {
    var area = card.getAttribute('data-area');
    var chip = card.querySelector('.wx-area-now');
    if (!chip || !/^[a-z-]+$/.test(area)) return;
    var url = dev ? '/weather/_dev-sample.json' : API + '?area=' + encodeURIComponent(area);
    fetch(url, { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (d) {
        var t = d.now && typeof d.now.temp_f === 'number' ? Math.round(d.now.temp_f) + '°F' : '';
        var today = d.daily && d.daily[0] && d.daily[0].text ? d.daily[0].text : '';
        var text = [t, today].filter(Boolean).join(' · ');
        if (!text) return;
        chip.textContent = text;
        chip.hidden = false;
      })
      .catch(function () { /* leave the chip hidden */ });
  });
})();
