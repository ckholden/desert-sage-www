/**
 * site.js: shared behavior for the main pages (Dec 2026 redesign).
 *  - Phone menu: the Menu button folds the nav open and shut (Escape closes it).
 *  - Forms marked data-ajax-form post to Formspree without leaving the page and
 *    show the result in the element named by data-status.
 * Every page keeps working without it: the nav wraps under the logo and the
 * forms post normally.
 */
(function () {
  'use strict';

  // ---- Phone menu
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    // Leaving phone width with the menu open would leave it stuck open.
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 861px)');
      var onChange = function () { if (wide.matches) setOpen(false); };
      if (wide.addEventListener) wide.addEventListener('change', onChange);
      else if (wide.addListener) wide.addListener(onChange);
    }
  }

  // ---- Deep links (/rentals#home-name from the home page cards): the browser
  // jumps before web fonts load, then text above reflows and the card ends up
  // under the sticky header. Jump again once everything has loaded.
  if (location.hash.length > 1) {
    window.addEventListener('load', function () {
      var target = null;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* bad hash */ }
      if (target && window.scrollY > 0) target.scrollIntoView({ block: 'start' });
    });
  }

  // ---- Contact and rental-analysis forms
  Array.prototype.forEach.call(document.querySelectorAll('form[data-ajax-form]'), function (form) {
    var status = document.getElementById(form.getAttribute('data-status') || '');
    var okText = form.getAttribute('data-ok') || 'Thank you! We will be in touch shortly.';
    var errText = 'Something went wrong. Please try again, or email contact@desertsagerentals.com.';
    var button = form.querySelector('[type="submit"]');
    // Spam check: DSR Tasks gets how many seconds the form was open. A person
    // takes well over a few seconds; a bot that fills it instantly does not.
    var loadedAt = Date.now();
    function say(text, ok) {
      if (!status) return;
      status.textContent = text;
      status.className = 'form-status ' + (ok ? 'form-status--ok' : 'form-status--error');
      status.hidden = false;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button) button.disabled = true;
      // Forms post to DSR Tasks (urlencoded, so the browser sends no preflight).
      // If Tasks can't be reached or errors, the same form goes to data-fallback
      // (Formspree), so a message is never lost. A 400 (bad field) or 429 (too
      // many) is an answer, not an outage, so it shows instead of retrying.
      var fallback = form.getAttribute('data-fallback');
      function post(url, encoded) {
        var data = new FormData(form);
        if (encoded) data.append('form_secs', String(Math.round((Date.now() - loadedAt) / 1000)));
        return fetch(url, { method: 'POST', body: encoded ? new URLSearchParams(data) : data, headers: { Accept: 'application/json' } })
          .then(function (res) {
            if (res.ok) return;
            return res.json().catch(function () { return {}; }).then(function (j) {
              var err = new Error('HTTP ' + res.status);
              err.status = res.status;
              err.text = j && j.error;
              throw err;
            });
          });
      }
      post(form.action, form.hasAttribute('data-urlencoded'))
        .catch(function (err) {
          if (!fallback || err.status === 400 || err.status === 429) throw err;
          return post(fallback, false);
        })
        .then(function () {
          say(okText, true);
          form.reset();
        })
        .catch(function (err) { say((err && (err.status === 400 || err.status === 429) && err.text) || errText, false); })
        .then(function () { if (button) button.disabled = false; });
    });
  });
})();
