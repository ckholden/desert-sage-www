// Guest weather pages (Nov 30 2026). One page per AREA: /weather/<area>/
// (Christian: by area, to make it easier when we have new listings).
// Data: the Tasks app's public API, which reads Christian's own weather server.
// localhost or ?dev=1 shows the saved sample instead.
(function () {
  'use strict';
  var API = 'https://tasks.desertsagerentals.com/api/public/weather';
  // Area slug → display name. Town-level only; never a house or address.
  var AREAS = {
    'prineville': 'Prineville',
    'prineville-reservoir': 'Prineville Reservoir',
    'ochoco-lake': 'Ochoco Lake',
    'arlington': 'Arlington'
  };
  var TZ = { timeZone: 'America/Los_Angeles' };

  var qs = new URLSearchParams(location.search);
  var m = location.pathname.match(/\/weather\/([a-z-]+)\/?/);
  var area = m && AREAS[m[1]] ? m[1] : '';
  var dev = qs.get('dev') === '1' || location.protocol === 'file:' || location.hostname === 'localhost';

  function $(i) { return document.getElementById(i); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function show(i) { $(i).hidden = false; }
  function compass(deg) {
    if (deg == null) return '';
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
  }

  if (area) {
    $('wx-title').textContent = 'Weather near ' + AREAS[area];
    document.title = 'Weather near ' + AREAS[area] + ' | Desert Sage Rentals';
  }

  function render(d) {
    var town = AREAS[area] || d.town || 'Central Oregon';
    var when = d.fetched ? new Date(d.fetched) : null;
    var sub = 'Conditions near ' + town + ', Oregon';
    if (when) sub += ' · updated ' + when.toLocaleString('en-US', Object.assign({ weekday: 'short', hour: 'numeric', minute: '2-digit' }, TZ));
    $('wx-sub').textContent = sub;
    if (when && Date.now() - when.getTime() > 3 * 3600 * 1000) $('wx-sub').classList.add('wx-stale');

    var n = d.now || {};
    if (n.temp_f != null) {
      $('wx-temp').textContent = Math.round(n.temp_f) + '°F';
      var facts = $('wx-facts');
      var add = function (label, val) {
        if (val == null || val === '') return;
        var s = el('span'); s.appendChild(document.createTextNode(label + ' ')); s.appendChild(el('b', null, val)); facts.appendChild(s);
      };
      add('Wind', n.wind_mph != null ? Math.round(n.wind_mph) + ' mph ' + compass(n.wind_dir_deg) + (n.wind_gust_mph ? ', gusts ' + Math.round(n.wind_gust_mph) : '') : null);
      add('Humidity', n.humidity_pct != null ? Math.round(n.humidity_pct) + '%' : null);
      add('Rain today', n.rain_today_in != null ? n.rain_today_in.toFixed(2) + ' in' : null);
      show('wx-now-card');
    }

    var alerts = d.alerts || [];
    var box = $('wx-alerts');
    if (alerts.length) {
      alerts.forEach(function (a) {
        var div = el('div', 'wx-alert');
        div.appendChild(el('strong', null, a.event || a.headline || 'Weather alert'));
        if (a.headline && a.event) div.appendChild(el('p', null, a.headline));
        box.appendChild(div);
      });
    } else {
      box.appendChild(el('p', 'wx-ok', 'No weather alerts right now.'));
    }
    show('wx-alerts-card');

    var days = d.daily || [];
    if (days.length) {
      days.forEach(function (x) {
        var c = el('div', 'wx-day');
        c.appendChild(el('div', 'd', x.label || x.day));
        var hl = el('div', 'hl', (x.hi != null ? x.hi + '°' : ''));
        if (x.lo != null) hl.appendChild(el('span', null, ' / ' + x.lo + '°'));
        c.appendChild(hl);
        var t = x.text || '';
        if (x.pop) t += (t ? ' · ' : '') + x.pop + '% chance';
        if (x.snow_in) t += ' · ' + x.snow_in + ' in snow';
        c.appendChild(el('div', 't', t));
        $('wx-days').appendChild(c);
      });
      show('wx-days-card');
    }

    // roads === null: no road-report source for this area (Arlington), so no card at all
    // rather than a "no problems" line we can't back up.
    if (d.roads !== null) {
      var roads = d.roads || [];
      var rbox = $('wx-roads');
      if (roads.length) {
        roads.forEach(function (r) {
          var div = el('div', 'wx-road');
          div.appendChild(el('div', 'r', [r.route, r.where].filter(Boolean).join(': ')));
          div.appendChild(el('div', null, r.headline || ''));
          if (r.impact) div.appendChild(el('div', 'w', r.impact));
          rbox.appendChild(div);
        });
      } else {
        rbox.appendChild(el('p', 'wx-ok', 'No road problems reported nearby.'));
      }
      show('wx-roads-card');
    }

    var cams = d.cams || [];
    if (cams.length) {
      cams.forEach(function (c) {
        if (!/^https:\/\/(www\.)?tripcheck\.com\//.test(c.img || '')) return;
        var f = el('figure');
        var img = el('img'); img.src = c.img; img.alt = c.t; img.loading = 'lazy';
        f.appendChild(img);
        f.appendChild(el('figcaption', null, c.t + (c.mi != null ? ' · ' + c.mi + ' mi away' : '')));
        $('wx-cams').appendChild(f);
      });
      show('wx-cams-card');
    }

    var wx = d.wxcams || [];
    if (wx.length) {
      wx.forEach(function (c) {
        if (!/^https:\/\/img\.cdn\.prod\.alertwest\.com\//.test(c.img || '')) return;
        var f = el('figure');
        var img = el('img'); img.src = c.img; img.alt = c.t; img.loading = 'lazy';
        f.appendChild(img);
        f.appendChild(el('figcaption', null, c.t + (c.provider ? ' · ' + c.provider : '')));
        $('wx-wxcams').appendChild(f);
      });
      show('wx-wxcams-card');
    }
  }

  function fail(e) {
    $('wx-sub').textContent = '';
    if (e && e.message === '404') {
      $('wx-error').textContent = 'Weather for this area is coming soon. In the meantime, see weather.gov.';
    }
    show('wx-error');
  }

  if (!area) { fail(); return; }
  var url = dev ? '/weather/_dev-sample.json' : API + '?area=' + encodeURIComponent(area);
  fetch(url, { credentials: 'omit' })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(render)
    .catch(fail);
})();
