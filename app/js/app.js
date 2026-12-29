(function () {
  var $ = function (i) { return document.getElementById(i); };
  var VERSION = '0.0.0-dev';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  /* ---------- what this TV remembers ---------- */
  window.Store = {
    all: function () { try { return JSON.parse(localStorage.getItem('oche.watch')) || []; } catch (e) { return []; } },
    put: function (l) { try { localStorage.setItem('oche.watch', JSON.stringify(l.slice(0, 20))); } catch (e) { /* full */ } },
    at: function (id) { var x = Store.all().filter(function (w) { return w.v.id === id; })[0]; return x ? x.t : 0; },
    progress: function (v, t, d) {
      if (t < 60) return;
      if (t > d - 90) return Store.done(v);
      Store.put([{ v: v, t: Math.floor(t), d: Math.floor(d) }].concat(Store.all().filter(function (w) { return w.v.id !== v.id; })));
    },
    /* Short lists of words or ids: followed searches, recent searches, reminders. */
    list: function (k) { try { return JSON.parse(localStorage.getItem('oche.' + k)) || []; } catch (e) { return []; } },
    has: function (k, x) { return Store.list(k).indexOf(x) >= 0; },
    add: function (k, x) { Store.keep(k, [x].concat(Store.list(k).filter(function (y) { return y !== x; })).slice(0, 6)); },
    del: function (k, x) { Store.keep(k, Store.list(k).filter(function (y) { return y !== x; })); },
    keep: function (k, l) { try { localStorage.setItem('oche.' + k, JSON.stringify(l)); } catch (e) { /* full */ } },
    done: function (v) { Store.put(Store.all().filter(function (w) { return w.v.id !== v.id; })); }
  };

  /* ---------- views ---------- */
  var view = 'home', stack = [], stale = false, last = null, wanted = null;
  function root(id) { Nav.root = $(id); }
  function show(id) {
    ['home', 'search', 'account', 'player'].forEach(function (x) { $(x).hidden = x !== id; });
    view = id; root(id);
  }
  function go(id) { $('toast').hidden = true; stack.push([view, Nav.cur]); show(id); }
  function back() {
    var p = stack.pop(); if (!p) return;
    if (view === 'account') wanted = null;
    show(p[0]);
    label();
    if (p[1] && document.body.contains(p[1]) && p[1].offsetParent) Nav.focus(p[1]);
    else Nav.first(p[0] === 'home' && !$('hero').hidden ? $('hero') : undefined);
    if (p[0] === 'home') { if (stale) home(); else schedule().catch(function () { /* next minute */ }); }
  }

  var dlg = null, toastT;
  function dialog(text, buttons, onBack) {
    /* A failure can arrive while a reminder is on screen: the newer message replaces it. */
    if (dlg) dlg.shut();
    var was = Nav.cur, r = Nav.root;
    $('d-text').textContent = text; var box = $('d-btns'); box.innerHTML = ''; box._last = null;
    function shut() { dlg = null; $('dialog').hidden = true; Nav.root = r; if (was && document.body.contains(was)) Nav.focus(was); else Nav.first(view === 'home' && !$('hero').hidden ? $('hero') : undefined); }
    dlg = { shut: shut, back: function () { shut(); if (onBack) onBack(); } };
    buttons.forEach(function (b) { var e = el('button', 'f', b[0]); e.onclick = function () { shut(); if (b[1]) b[1](); }; box.appendChild(e); });
    $('dialog').hidden = false; root('dialog'); Nav.first();
  }
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { $('toast').hidden = true; }, 4000); }

  window.App = {
    refresh: function () { if (view === 'home') continueRow(); },
    fail: function (code, retry, leave) {
      if (code === 'eLogin') return dialog(T(code), [[T('signIn'), function () { var v = last; leave(); account(); wanted = v; }], [T('back'), leave]], leave);
      if (code === 'eNet' || code === 'eLimit' || code === 'eVideo') return dialog(T(code), [[T('retry'), retry], [T('back'), leave]], leave);
      dialog(T(code), [[T('back'), leave]], leave);
    }
  };

  /* ---------- cards ---------- */
  function when(ms) {
    var d = new Date(ms), n = new Date(), day = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(n).setHours(0, 0, 0, 0)) / 864e5);
    var h = d.toLocaleTimeString(T.locale, { hour: 'numeric', minute: '2-digit' });
    var w = day === 0 ? T('today') : day === 1 ? T('tomorrow') : d.toLocaleDateString(T.locale, { weekday: 'long', day: 'numeric', month: 'long' });
    return w + (T.lang === 'fr' ? ' à ' : ', ') + h;
  }
  function badge(v) {
    if (v.kind === 'event') return U.isLive(v, Date.now()) ? ['air', T('live')] : Store.has('remind', v.id) ? ['bell', T('reminder')] : null;
    return v.need === 'free' ? ['', T('free')] : v.need === 'freemium' ? ['', T('register')] : ['', T('premium')];
  }
  function card(v, seen) {
    var c = el('button', 'card f'), pic = el('span', 'pic'), b = badge(v);
    pic.dataset.src = API.img(v, 480, 270); c.appendChild(pic);
    if (b && (b[0] || !entitled)) pic.appendChild(el('em', b[0], b[1]));
    if (v.dur) pic.appendChild(el('time', '', U.clock(v.dur)));
    if (seen) { var i = el('i'); i.style.width = Math.min(100, seen.t / seen.d * 100) + '%'; pic.appendChild(i); }
    c.appendChild(el('span', 'name', v.kind === 'event' ? T.title(v.title) : v.title));
    c.appendChild(el('span', 'sub', v.kind === 'event' ? when(v.start) : v.date ? new Date(v.date).toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric' }) : ''));
    c._v = v; c.onclick = function () { play(v); };
    return c;
  }
  function paint(row) {
    if (!row) return;
    var cs = row.querySelectorAll('.pic[data-src]'), at = Nav.cur ? Array.prototype.indexOf.call(row.querySelectorAll('.card'), row._last || null) : 0;
    Array.prototype.forEach.call(cs, function (p) {
      var i = Array.prototype.indexOf.call(row.querySelectorAll('.card'), p.parentNode);
      if (i < Math.max(at, 0) + 8 && p.dataset.src) { p.style.backgroundImage = 'url("' + p.dataset.src + '")'; p.removeAttribute('data-src'); }
    });
  }

  function play(v) {
    if (v.kind === 'event' && !U.isLive(v, Date.now())) {
      var set = Store.has('remind', v.id);
      return dialog(T.title(v.title) + '. ' + T('startsAt', { t: when(v.start) }) + '.', [[T(set ? 'unremind' : 'remind'), function () {
        if (set) Store.del('remind', v.id); else { Store.add('remind', v.id); toast(T('remindOn')); }
        Array.prototype.forEach.call(document.querySelectorAll('#rows .card'), function (c) {
          if (c._v.id !== v.id) return;
          var old = c.querySelector('em'), b = badge(v); if (old) old.remove();
          if (b) c.querySelector('.pic').appendChild(el('em', b[0], b[1]));
        });
      }], [T('back')]]);
    }
    if (view === 'search' && asked) Store.add('recent', asked);
    var at = v.kind === 'video' ? Store.at(v.id) : 0;
    function run(t) { last = v; go('player'); Player.open(v, t, function () { back(); if (view === 'home') continueRow(); }); }
    if (!at) return run(0);
    dialog(T('resumeQ', { t: U.clock(at) }), [[T('resume'), function () { run(at); }], [T('start'), function () { run(0); }], [T('remove'), function () { Store.done(v); App.refresh(); }]]);
  }

  /* ---------- home ---------- */
  var events = [], entitled = false;
  function row(title, items, more) {
    var r = el('section', 'row'), track = el('div', 'track');
    r.setAttribute('data-row', ''); r.appendChild(el('h3', '', title)); r.appendChild(track);
    r._more = more; r._page = 1; r._add = function (l) { l.forEach(function (x) { track.appendChild(x.v ? card(x.v, x) : card(x)); }); };
    r._add(items); return r;
  }
  function more(r) {
    if (!r._more || r._busy) return;
    r._busy = true;
    r._more(r._page + 1).then(function (d) { r._page++; r._add(d.items); if (r._page >= d.pages) r._more = null; r._busy = false; paint(r); }, function () { r._busy = false; });
  }
  function hero() {
    var h = $('hero'), now = Date.now(), live = events.filter(function (e) { return U.isLive(e, now); })[0], e = live || events[0];
    var had = h.contains(Nav.cur); h.innerHTML = ''; h.hidden = !e; if (!e) return;
    h.style.backgroundImage = 'linear-gradient(90deg,#15130f 22%,rgba(21,19,15,.86) 50%,rgba(21,19,15,.12) 82%),linear-gradient(180deg,rgba(21,19,15,.75),rgba(21,19,15,0) 24%),linear-gradient(0deg,#15130f,rgba(21,19,15,0) 45%),url("' + API.img(e, 1600, 900) + '")';
    h.setAttribute('data-row', '');
    h.appendChild(el('p', live ? 'air' : 'soon', live ? T('liveNow') : T('next')));
    var parts = T.title(e.title).split('|');
    h.appendChild(el('h1', '', parts[0].trim())); h.appendChild(el('h2', '', parts.slice(1).join(' ').trim()));
    var b = el('button', 'f main', live ? T('watch') : T('startsAt', { t: when(e.start) })); b._v = e; b.onclick = function () { play(e); }; h.appendChild(b);
    if (had) Nav.focus(b);
  }
  function put(r, order) {
    r.dataset.o = order; var box = $('rows'), next = Array.prototype.filter.call(box.children, function (x) { return +x.dataset.o > order; })[0];
    drop(order); box.insertBefore(r, next || null); paint(r);
    /* A row landing above the focused one pushes it down: scroll back to it. */
    if (view === 'home' && !dlg && Nav.cur && box.contains(Nav.cur)) Nav.focus(Nav.cur);
  }
  function drop(order) { Array.prototype.slice.call($('rows').children).forEach(function (x) { if (+x.dataset.o === order) x.remove(); }); }
  function continueRow() {
    var inside = Nav.cur && Nav.cur.closest('.row') && +Nav.cur.closest('.row').dataset.o === 1;
    drop(1); var w = Store.all();
    if (w.length) put(row(T('cont'), w), 1);
    if (inside && w.length) Nav.first(Array.prototype.filter.call($('rows').children, function (x) { return +x.dataset.o === 1; })[0]);
    else if (inside || !document.body.contains(Nav.cur)) Nav.first($('hero').hidden || !$('hero').firstChild ? undefined : $('hero'));
    else if (Nav.cur) Nav.focus(Nav.cur);
  }
  var sig = '';
  function schedule() {
    return API.schedule().then(function (l) {
      var now = Date.now(); events = l.filter(function (e) { return !U.over(e, now); });
      var s = events.map(function (e) { return e.id + U.isLive(e, now) + e.title + when(e.start); }).join();
      bell();
      if (s === sig) return; sig = s;
      hero(); var inside = Nav.cur && Nav.cur.closest('.row') && +Nav.cur.closest('.row').dataset.o === 0;
      drop(0); if (events.length > 1) put(row(T('liveRow'), events), 0);
      if (view === 'home' && !dlg && (inside || !Nav.cur)) Nav.first($('hero'));
    });
  }
  /* A reminder is only a message inside the app: Samsung gives apps like this one no way to wake the TV. */
  function bell() {
    var now = Date.now(), l = Store.list('remind').filter(function (id) { return events.some(function (e) { return e.id === id; }); });
    Store.keep('remind', l);
    if (dlg || document.hidden || (document.activeElement && document.activeElement.tagName === 'INPUT')) return;
    var e = events.filter(function (x) { return l.indexOf(x.id) >= 0 && now >= x.start - 60000 && U.isLive(x, now); })[0];
    if (!e) return;
    Store.del('remind', e.id);
    if (Player.item && Player.item.id === e.id) return;
    dialog(T('nowOn', { t: T.title(e.title) }), [[T('watch'), function () { Player.close(); play(e); }], [T('later')]]);
  }
  var visit = 0, touched = false;
  function home() {
    var me = ++visit, ok = false;
    stale = false; $('rows').innerHTML = ''; sig = ''; touched = false; continueRow();
    API.entitlements().then(function (e) { var was = entitled; entitled = e.indexOf('pdctv') >= 0; if (me === visit && was !== entitled) continueRow(); }, function () { /* keep the labels */ }).then(function () {
      if (me !== visit) throw 0;
      return Promise.all([schedule().catch(function () { /* tried again within a minute */ }), API.latest(1).then(function (d) { if (me === visit) { ok = true; put(row(T('latest'), d.items, d.pages > 1 ? API.latest : null), 2); } })]);
    }).then(function () {
      if (me !== visit) throw 0;
      if (view === 'home' && !dlg && (!Nav.cur || !Nav.cur.offsetParent || (!touched && Nav.cur.classList.contains('tab')))) Nav.first($('hero').hidden ? $('rows') : $('hero'));
      Store.list('follow').forEach(function (q, i) {
        var f = function (p) { return API.find(q, p); };
        f(1).then(function (d) { if (me === visit && d.items.length) put(row(q, d.items, d.pages > 1 ? f : null), 1.1 + i / 10); }, function () { /* same as below */ });
      });
      return API.categories();
    }).then(function (names) {
      names.forEach(function (n, i) {
        var f = function (p) { return API.category(n, p); };
        f(1).then(function (d) { if (me === visit && d.items.length) put(row(T.word(n), d.items, d.pages > 1 ? f : null), 3 + i); }, function () { /* one row missing is not worth a message */ });
      });
    }).catch(function () { if (me !== visit || ok) return; if (view !== 'home' || dlg) { offline = true; return; } dialog(T('eNet'), [[T('retry'), home], [T('exit'), quit]], quit); });
  }

  var offline = false;

  /* ---------- search ---------- */
  var searchT, asked = '', jump = false;
  function followButton(q) {
    var b = $('follow'); b.hidden = !q; if (!q) return;
    b.textContent = T(Store.has('follow', q) ? 'unfollow' : 'follow');
    b.onclick = function () {
      if (Store.has('follow', q)) Store.del('follow', q); else { Store.add('follow', q); toast(T('followed', { q: q })); }
      stale = true; followButton(q);
    };
  }
  /* Typing with a remote is slow: an empty box offers what was searched before. */
  function tips() {
    var box = $('tips'), l = $('q').value.trim() ? [] : Store.list('follow').concat(Store.list('recent')).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 5);
    box.innerHTML = ''; box._last = null; box.hidden = !l.length;
    l.forEach(function (x) { var b = el('button', 'f', x); b.onclick = function () { $('q').value = x; jump = true; runSearch(); }; box.appendChild(b); });
    return l.length;
  }
  function runSearch() {
    var q = $('q').value.trim(); if (q === asked) return; asked = q;
    if (!U.query(q) || q.length < 2) { jump = false; $('results').innerHTML = ''; followButton(''); $('search-note').textContent = tips() ? T('recent') : ''; return; }
    API.find(q, 1).then(function (d) {
      if (q !== asked) return;
      var box = $('results'); box.innerHTML = ''; $('search-scroll').style.transform = '';
      $('search-note').textContent = d.total ? T('results', { n: d.total }) : T('noResults', { q: q });
      followButton(d.total ? q : ''); tips();
      var page = 1, end = d.pages, busy = false;
      function add(items) { for (var i = 0; i < items.length; i += 4) { var r = el('div', 'grid'); r.setAttribute('data-row', ''); r.setAttribute('data-grid', ''); items.slice(i, i + 4).forEach(function (v) { r.appendChild(card(v)); }); box.appendChild(r); paint(r); } }
      add(d.items);
      if (view === 'search' && !dlg && (jump || !document.body.contains(Nav.cur)) && box.firstChild) Nav.first(box);
      else if (view === 'search' && !dlg && !document.body.contains(Nav.cur)) Nav.focus($('q'));
      jump = false;
      box._more = function () { if (busy || page >= end) return; busy = true; API.find(q, page + 1).then(function (n) { busy = false; if (q === asked) { page++; add(n.items); } }, function () { busy = false; }); };
    }, function () { if (q === asked) { asked = ''; jump = false; $('results').innerHTML = ''; followButton(''); $('search-note').textContent = T('eNet'); } });
  }

  /* ---------- account ---------- */
  function langButton() {
    var b = el('button', 'f', T('lang', { v: T.own ? { en: 'English', fr: 'Français' }[T.own] : T('langAuto').replace(/^./, function (c) { return T.lang === 'fr' ? c.toLowerCase() : c; }) })); b.id = 'lang';
    b.onclick = function () {
      dialog(T('langQ'), [['', T('langAuto')], ['en', 'English'], ['fr', 'Français']].map(function (o) {
        return [o[1], function () {
          try { localStorage.setItem('oche.lang', o[0]); } catch (e) { /* full */ }
          T.set(); relang(); Nav.focus($('lang'));
        }];
      }));
    };
    return b;
  }
  function relang() {
    words(); stale = true;
    if (view === 'home') home(); else if (view === 'account') { var w = wanted; account(); wanted = w; }
  }
  function account() {
    if (view !== 'account') go('account');
    var a = $('account'); a.innerHTML = '';
    if (Auth.signedIn()) return mine(a);
    a.appendChild(el('h1', '', T('signTitle')));
    var msg = el('p', 'msg', ''), fs = [];
    [['email', 'email'], ['password', 'password']].forEach(function (x) {
      var r = el('div', 'field'), l = el('label', '', T(x[0])), i = el('input', 'f'); r.setAttribute('data-row', '');
      i.type = x[1]; i.autocomplete = 'off'; i.oninput = function () { msg.textContent = ''; }; r.appendChild(l); r.appendChild(i); a.appendChild(r); fs.push(i);
    });
    var r = el('div', 'btns'), send = el('button', 'f main', T('signIn')), eye = el('button', 'f', T('showPw')), busy = false;
    r.setAttribute('data-row', ''); r.appendChild(send); r.appendChild(eye); r.appendChild(langButton()); a.appendChild(r); a.appendChild(msg);
    a.appendChild(el('p', 'fine', T('direct'))); a.appendChild(el('p', 'fine', T('about')));
    eye.onclick = function () { var hid = fs[1].type === 'password'; fs[1].type = hid ? 'text' : 'password'; eye.textContent = T(hid ? 'hidePw' : 'showPw'); };
    send.onclick = function () {
      if (busy) return;
      if (!fs[0].value.trim() || !fs[1].value) { msg.textContent = T('eMissing'); return; }
      busy = true; send.textContent = T('signingIn'); msg.textContent = '';
      Auth.signIn(fs[0].value.trim(), fs[1].value).then(function () { fs[1].value = ''; signedIn(); }, function (e) { busy = false; send.textContent = T('signIn'); msg.textContent = T(e.code); });
    };
    Nav.first();
  }
  function signedIn() { var v = wanted; if (dlg) dlg.back(); label(); toast(T('signedIn')); if (view === 'account') back(); stale = true; if (view === 'home') home(); if (v) play(v); }
  function mine(a) {
    a.appendChild(el('h1', '', T('account')));
    var who = el('p', 'who', ''), plan = el('p', 'who', T('plan') + (T.lang === 'fr' ? ' : ' : ': ') + '…'); a.appendChild(who); a.appendChild(plan);
    var r = el('div', 'btns'), b = el('button', 'f', T('signOut')); r.setAttribute('data-row', ''); r.appendChild(b); r.appendChild(langButton()); a.appendChild(r);
    a.appendChild(el('p', 'fine', T('about'))); a.appendChild(el('p', 'fine', T('version', { v: VERSION })));
    b.onclick = function () { dialog(T('signOutQ'), [[T('cancel')], [T('signOut'), function () { Auth.signOut(); entitled = false; label(); back(); home(); }]]); };
    Nav.first();
    function say(k) { plan.textContent = T('plan') + (T.lang === 'fr' ? ' : ' : ': ') + T(k); }
    Auth.session().then(function (s) {
      if (view !== 'account' || !a.contains(who)) return;
      if (!s) { label(); return account(); }
      who.textContent = T('signedAs', { n: s.email });
      return API.entitlements().then(function (e) { say(e.indexOf('pdctv') >= 0 ? 'planYes' : 'planNo'); });
    }).catch(function () { say('planUnknown'); });
  }
  function label() { $('nav-account').textContent = Auth.signedIn() ? T('account') : T('signIn'); }

  /* ---------- scrolling follows focus ---------- */
  Nav.onfocus = function (e, r) {
    if (view === 'home' && r && $('home').contains(e)) {
      var y = r.classList.contains('row') ? Math.max(0, r.offsetTop - 330) : 0;
      $('scroll').style.transform = 'translateY(' + -y + 'px)';
      if (r.classList.contains('row')) {
        var tr = r.querySelector('.track'), cs = tr.children, i = Array.prototype.indexOf.call(cs, e);
        tr.style.transform = 'translateX(' + -Math.max(0, i - 1) * 440 + 'px)';
        paint(r); paint(r.nextElementSibling);
        if (i > cs.length - 7) more(r);
      }
    }
    if (view === 'search' && r && $('search').contains(e)) {
      $('search-scroll').style.transform = 'translateY(' + -(r.classList.contains('grid') ? Math.max(0, r.offsetTop - 330) : 0) + 'px)';
      if (r.classList.contains('grid') && r === $('results').lastElementChild) $('results')._more();
    }
  };

  /* ---------- keys ---------- */
  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 10009: 'back', 27: 'back', 415: 'play', 19: 'pause', 10252: 'playpause', 413: 'stop', 417: 'ff', 412: 'rw' };
  function quit() { try { window.tizen.application.getCurrentApplication().exit(); } catch (e) { /* desktop */ } }
  function onkey(ev) {
    var k = KEYS[ev.keyCode], typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (typing) {
      if (ev.keyCode === 65376 || ev.keyCode === 65385 || k === 'ok') { 
        document.activeElement.blur(); ev.preventDefault();
        if (view !== 'search') return Nav.move('down');
        clearTimeout(searchT);
        /* The old results are about to be replaced: wait for the new ones. */
        if ($('q').value.trim() !== asked) { jump = true; return runSearch(); }
        return Nav.move('down');
      }
      if (k === 'left' || k === 'right' || !k) return;
      document.activeElement.blur();
      if (k === 'back') return ev.preventDefault();
    }
    if (!k) return;
    ev.preventDefault(); touched = true;
    if (ev.repeat && !/left|right|up|down|ff|rw/.test(k)) return;
    if (dlg) { if (k === 'back') return dlg.back(); if (k === 'ok') return Nav.cur.click(); return /left|right/.test(k) ? Nav.move(k) : undefined; }
    if (view === 'player') return Player.key(k);
    if (k === 'back') {
      if (view !== 'home') return back();
      if (!Nav.cur || Nav.cur.closest('.row')) return Nav.first($('hero').hidden ? $('top') : $('hero'));
      return dialog(T('exitQ'), [[T('cancel')], [T('exit'), quit]]);
    }
    if (k === 'ok') { if (!Nav.cur || !document.body.contains(Nav.cur)) return Nav.first(); if (Nav.cur.tagName === 'INPUT') return Nav.cur.focus(); return Nav.cur.click(); }
    if (k === 'playpause' || k === 'play') { if (Nav.cur && Nav.cur._v) play(Nav.cur._v); return; }
    if (/left|right|up|down/.test(k)) Nav.move(k);
  }

  function words() {
    document.documentElement.lang = T.lang; label(); tick();
    $('nav-search').textContent = T('search'); $('q').placeholder = T('searchHint');
    asked = ''; runSearch();
  }
  try { ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop', 'MediaFastForward', 'MediaRewind'].forEach(function (k) { window.tizen.tvinputdevice.registerKey(k); }); } catch (e) { /* desktop */ }
  document.addEventListener('keydown', onkey);
  $('nav-search').onclick = function () { go('search'); if (tips()) $('search-note').textContent = T('recent'); Nav.focus($('q')); $('q').focus(); };
  $('nav-account').onclick = account;
  $('q').addEventListener('input', function () { clearTimeout(searchT); searchT = setTimeout(runSearch, 600); });
  function tick() { $('clock').textContent = new Date().toLocaleTimeString(T.locale, { hour: 'numeric', minute: '2-digit' }); }
  tick(); setInterval(tick, 10000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    tick();
    if (T.set()) return relang();
    if (view === 'home') schedule().catch(function () { /* next minute */ });
  });
  setInterval(function () { if (view === 'home' && offline) { offline = false; return home(); } if (document.hidden) return;
    if (view === 'home') schedule().catch(function () { /* next minute */ });
    else if (Store.list('remind').length) API.schedule().then(function (l) { events = l; bell(); }, function () { /* next minute */ });
  }, 60000);
  window.addEventListener('languagechange', function () { if (T.set()) relang(); });
  words(); Player.init(); root('home'); home();
})();
