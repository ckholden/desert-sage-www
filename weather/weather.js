// Guest weather pages (Nov 30 2026; Dec 2026 redesign). One page per AREA: /weather/<area>/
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
  var ICON_ALERT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
  var ICON_OK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';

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
  // Fixed, local SVG strings only (never data from the API).
  function icon(svg) { var s = el('span'); s.innerHTML = svg; return s.firstChild; }
  function show(i) { $(i).hidden = false; }
  function compass(deg) {
    if (deg == null) return '';
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
  }

  if (area) {
    $('wx-title').textContent = AREAS[area] + ', Oregon';
    document.title = 'Weather near ' + AREAS[area] + ' | Desert Sage Rentals';
    $('wx-cams-title').textContent = 'Road cams near ' + AREAS[area];
  }

  function render(d) {
    var when = d.fetched ? new Date(d.fetched) : null;
    var sub = $('wx-sub');
    sub.textContent = when ? 'Updated ' + when.toLocaleString('en-US', Object.assign({ weekday: 'short', hour: 'numeric', minute: '2-digit' }, TZ)) : '';
    if (when && Date.now() - when.getTime() > 3 * 3600 * 1000) {
      sub.classList.add('wx-stale');
      sub.textContent += ' · may be out of date';
    }

    var days = d.daily || [];
    var n = d.now || {};
    if (n.temp_f != null) {
      var t = $('wx-temp');
      t.textContent = String(Math.round(n.temp_f));
      t.appendChild(el('span', 'wx-unit', '°F'));
      // Today's forecast words sit next to the temperature (the feed has no "sky now" field).
      if (days[0] && days[0].text) $('wx-cond').textContent = days[0].text;
      var facts = $('wx-facts');
      var add = function (label, val) {
        if (val == null || val === '') return;
        facts.appendChild(el('span', null, label + ' ' + val));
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
        div.appendChild(icon(ICON_ALERT));
        var txt = el('div');
        txt.appendChild(el('strong', null, a.event || a.headline || 'Weather alert'));
        if (a.headline && a.event) txt.appendChild(el('p', null, a.headline));
        div.appendChild(txt);
        box.appendChild(div);
      });
    } else {
      var ok = el('div', 'wx-ok');
      ok.appendChild(icon(ICON_OK));
      ok.appendChild(el('span', null, 'No weather alerts right now.'));
      box.appendChild(ok);
    }
    show('wx-alerts-card');

    if (days.length) {
      $('wx-days-title').textContent = days.length === 5 ? 'Next five days' : 'Next few days';
      days.forEach(function (x) {
        var row = el('div', 'wx-day');
        var dt = el('div', 'dt');
        dt.appendChild(el('div', 'd', x.label || x.day));
        var t = el('div', 't');
        t.appendChild(el('span', null, x.text || ''));
        var extra = [];
        if (x.pop) extra.push(x.pop + '% chance of precipitation');
        if (x.snow_in) extra.push(x.snow_in + ' in snow');
        if (extra.length) t.appendChild(el('span', null, extra.join(' · ')));
        dt.appendChild(t);
        row.appendChild(dt);
        var hl = el('div', 'hl');
        if (x.hi != null) hl.appendChild(el('strong', null, x.hi + '°'));
        if (x.lo != null) hl.appendChild(el('span', null, ' / ' + x.lo + '°'));
        row.appendChild(hl);
        $('wx-days').appendChild(row);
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
        rbox.appendChild(el('p', null, 'No road problems reported nearby.'));
      }
      show('wx-roads-card');
    }

    function camFigure(c, note) {
      var f = el('figure');
      var img = el('img');
      img.src = c.img; img.alt = c.t || 'Camera image'; img.loading = 'lazy'; img.width = 400; img.height = 300;
      f.appendChild(img);
      var cap = el('figcaption');
      cap.appendChild(el('strong', null, c.t || 'Camera'));
      if (note) cap.appendChild(el('span', null, ' · ' + note));
      f.appendChild(cap);
      return f;
    }

    var cams = d.cams || [];
    var shown = 0;
    cams.forEach(function (c) {
      if (!/^https:\/\/(www\.)?tripcheck\.com\//.test(c.img || '')) return;
      $('wx-cams').appendChild(camFigure(c, c.mi != null ? c.mi + ' mi away' : ''));
      shown++;
    });
    if (shown) show('wx-cams-card');

    var wx = d.wxcams || [];
    var shownWx = 0;
    wx.forEach(function (c) {
      if (!/^https:\/\/img\.cdn\.prod\.alertwest\.com\//.test(c.img || '')) return;
      $('wx-wxcams').appendChild(camFigure(c, c.provider || ''));
      shownWx++;
    });
    if (shownWx) show('wx-wxcams-card');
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
