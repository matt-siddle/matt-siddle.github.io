/* Pursuit Performance Centre - one script, no dependencies.
   Header state, phone menu, scroll reveal (with a no-observer branch), questions accordion, form checks,
   the phone action bar, campaign tags carried onto the two ways in, and Tag Manager
   (switched off on local and preview addresses). */
(function () {
  'use strict';
  var doc = document, body = doc.body;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* header: solid once the page has moved */
  var hdr = $('#hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('is-stuck', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* phone menu: the burger is a plain link to the footer menu until this runs */
  var burger = $('#burger'), menu = $('#menu'), closeBtn = $('#menu-close'), lastFocus = null;
  function setMenu(open) {
    if (!menu) return;
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.style.overflow = open ? 'hidden' : '';
    if (open) { lastFocus = doc.activeElement; closeBtn.focus(); } else if (lastFocus) { lastFocus.focus(); }
  }
  if (burger && menu) {
    burger.setAttribute('role', 'button');
    burger.addEventListener('click', function (ev) { ev.preventDefault(); setMenu(menu.hidden); });
    closeBtn.addEventListener('click', function () { setMenu(false); });
    doc.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !menu.hidden) setMenu(false); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }

  /* scroll reveal */
  var reveals = $$('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* questions: one open at a time */
  $$('.faq__q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.closest('.faq__item'), wasOpen = item.classList.contains('is-open');
      $$('.faq__item.is-open').forEach(function (o) {
        o.classList.remove('is-open'); $('.faq__a', o).style.maxHeight = null; $('.faq__q', o).setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('is-open'); q.setAttribute('aria-expanded', 'true');
        var a = $('.faq__a', item); a.style.maxHeight = a.scrollHeight + 'px';
      }
    });
  });

  /* forms: check on submit, show an error under each field that needs it and a summary above them.
     A form with no action (data-unwired) sends nothing: it shows its submitted state and stops. */
  $$('form.form').forEach(function (form) {
    var sum = $('.form__sum', form), done = $('.form__done', form);
    function bad(el) {
      var v = (el.value || '').trim();
      if (el.type === 'checkbox') return el.required && !el.checked;
      if (el.required && !v) return true;
      if (v && el.type === 'email') return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
      if (v && el.type === 'tel') return v.replace(/\D/g, '').length < 8;
      return false;
    }
    /* A field is described by its hint (set in the markup). The error line's id (data-err) joins the description
       only while that error shows, so assistive technology is never read an error that has not happened. */
    function describe(el, showErr) {
      if (!el.hasAttribute('data-hint')) el.setAttribute('data-hint', el.getAttribute('aria-describedby') || '');
      var ids = [el.getAttribute('data-hint'), showErr ? el.getAttribute('data-err') : ''].filter(Boolean).join(' ');
      if (ids) el.setAttribute('aria-describedby', ids); else el.removeAttribute('aria-describedby');
    }
    function mark(el) {
      var wrong = bad(el), field = el.closest('.field'), err = $('.field__err', field);
      field.classList.toggle('is-bad', wrong);
      if (wrong) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      if (err) err.hidden = !wrong;
      describe(el, wrong && !!err);
      return wrong;
    }
    var controls = $$('input, select, textarea', form);
    /* an error clears as the field is put right (on input, never on blur: a line that vanishes as the
       pointer goes down elsewhere moves the page under it and the click misses) */
    controls.forEach(function (el) {
      el.addEventListener('input', function () { if (el.closest('.field').classList.contains('is-bad')) mark(el); });
    });
    form.addEventListener('submit', function (ev) {
      var wrong = controls.filter(mark);
      if (wrong.length) {
        ev.preventDefault();
        sum.textContent = wrong.length === 1 ? 'One field needs another look.' : wrong.length + ' fields need another look.';
        sum.hidden = false; wrong[0].focus();
        return;
      }
      sum.hidden = true;
      if (form.hasAttribute('data-unwired')) {
        ev.preventDefault();
        form.classList.add('is-done'); done.hidden = false; done.focus();
      }
    });
    /* a form with no action is built with its button off: it comes on only now, with the check above attached */
    var off = $('button[type="submit"][disabled]', form);
    if (off) off.disabled = false;
  });

  /* real video clips: silent loops that play only while on screen. Below the first screen nothing is fetched
     until the clip nears the view. With reduced motion set, or no observer, the poster stands as a photo. */
  var vids = $$('video[data-vid]');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    vids.forEach(function (v) { v.autoplay = false; try { v.pause(); } catch (err) {} });
  } else {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
      });
    }, { threshold: 0.25, rootMargin: '200px 0px' });
    vids.forEach(function (v) { vo.observe(v); });
  }

  /* phone action bar: shown once the hero buttons have left the screen */
  var bar = $('#bar'), heroCta = $('.hero__cta');
  if (bar) {
    body.classList.add('has-bar');
    if (heroCta && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        bar.classList.toggle('is-on', !entries[0].isIntersecting && window.scrollY > 200);
      }).observe(heroCta);
    } else { bar.classList.add('is-on'); }
  }

  /* campaign tags: carry utm_* and gclid from this address onto the free pass and join links */
  var keep = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'];
  var here = new URLSearchParams(window.location.search), carry = [];
  keep.forEach(function (k) { if (here.get(k)) carry.push(k + '=' + encodeURIComponent(here.get(k))); });
  if (carry.length) {
    $$('a[data-route]').forEach(function (a) {
      a.href += (a.href.indexOf('?') === -1 ? '?' : '&') + carry.join('&');
    });
  }

  /* Tag Manager: never on a file, localhost or a preview address */
  var gtm = body.getAttribute('data-gtm'), host = window.location.hostname;
  var preview = window.location.protocol === 'file:' || host === '' || host === 'localhost' || host === '127.0.0.1' ||
    /(\.pages\.dev|\.github\.io|\.netlify\.app|\.vercel\.app|\.local)$/.test(host);
  window.pcTagManager = preview ? 'off (local or preview address)' : 'on';
  if (gtm && !preview) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = doc.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtm);
    doc.head.appendChild(s);
  }
})();
