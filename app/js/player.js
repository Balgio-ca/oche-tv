(function () {
  var $ = function (i) { return document.getElementById(i); };
  var v, hls, item, stream, onclose, hideT, seekT, saveT, target = null, held = 0, heldT, board = [], tokenRetries = 0, netRetries = 0, mediaRetries = 0, gen = 0, at0 = 0, fresh = 0, failed = false;

  function isLive() { return item && item.kind === 'event'; }
  /* Closing or reloading while a start is pending rejects it: that is not an error. */
  function play() { var p = v.play(); if (p && p.catch) p.catch(function () { if (item && v.paused && !failed) show(true); }); }
  function range() {
    if (v.seekable.length) return { a: v.seekable.start(0), b: v.seekable.end(v.seekable.length - 1) };
    return { a: 0, b: isFinite(v.duration) ? v.duration : 0 };
  }
  /* The last segments are not safe to jump to: hls.js knows where live playback can start. */
  function ahead() {
    for (var i = 0; i < v.buffered.length; i++) if (v.currentTime >= v.buffered.start(i) - 0.5 && v.currentTime <= v.buffered.end(i)) return v.buffered.end(i) - v.currentTime;
    return 0;
  }
  /* Where to pick up after any reload: -1 is the live edge. */
  function spot() { return isLive() && (at0 === -1 || behind() < 60) ? -1 : at0; }
  function edge() { return (hls && hls.liveSyncPosition) || range().b; }
  function behind() { return Math.max(0, edge() - (target === null ? v.currentTime : target)); }
  function saver(off) {
    try { var a = window.webapis.appcommon; a.setScreenSaver(off ? a.AppCommonScreenSaverState.SCREEN_SAVER_OFF : a.AppCommonScreenSaverState.SCREEN_SAVER_ON); } catch (e) { /* not on a TV */ }
  }

  function draw() {
    if (!item) return;
    var r = range(), len = Math.max(1, r.b - r.a), pos = target === null ? v.currentTime : target, live = isLive();
    var pct = Math.min(100, Math.max(0, (pos - r.a) / len * 100));
    $('p-fill').style.width = pct + '%'; $('p-dot').style.left = pct + '%';
    $('p-buf').style.width = v.buffered.length ? Math.min(100, (v.buffered.end(v.buffered.length - 1) - r.a) / len * 100) + '%' : '0';
    $('p-pos').textContent = live ? U.clock(pos - r.a) : U.clock(pos);
    var b = live ? behind() : 0, onAir = live && b < 30;
    $('p-dur').textContent = live ? '' : U.clock(r.b);
    $('p-state').textContent = live ? (onAir ? T('atLive') : T('behind', { t: U.clock(b) })) : (v.paused && target === null ? T('paused') : '');
    $('p-state').className = onAir ? 'air' : '';
    var p = $('preview'), c = target === null ? null : board.filter(function (x) { return target >= x.a && target < x.b; })[0];
    p.hidden = !c;
    if (c) {
      var i = $('preview-img');
      i.style.width = c.w + 'px'; i.style.height = c.h + 'px';
      i.style.backgroundImage = 'url("' + c.url + '")'; i.style.backgroundPosition = -c.x + 'px ' + -c.y + 'px';
      p.style.left = Math.max(96, Math.min(1824 - c.w - 10, 96 + 1728 * pct / 100 - c.w / 2)) + 'px';
    }
  }
  /* Subtitles move above the bar while it shows. */
  function lift(up) {
    Array.prototype.forEach.call(v.textTracks, function (t) {
      if (t.mode === 'showing') Array.prototype.forEach.call(t.cues || [], function (c) { c.snapToLines = !up; c.line = up ? 60 : 'auto'; });
    });
  }
  function show(keep) {
    lift(true); $('osd').classList.add('up'); clearTimeout(hideT); draw();
    if (!keep) hideT = setTimeout(function () { if (!v.paused && target === null) hide(); }, 4500);
  }
  function hide() { lift(false); $('osd').classList.remove('up'); clearTimeout(hideT); if (Nav.cur) Nav.cur.classList.remove('on'); zone = 'bar'; }
  var zone = 'bar', away = null;

  function subsOn() { return hls && hls.subtitleTrack >= 0 && hls.subtitleDisplay; }
  function options() {
    var o = [];
    o.push(['start', T('start'), function () { v.currentTime = range().a + 0.1; play(); }]);
    if (isLive()) {
      o.push(['live', T('goLive'), function () { v.currentTime = edge(); play(); }]);
      var ss = U.streams(item);
      if (ss.length > 1) o.push(['lang', T('commentary', { v: T.word(stream.name) }), function () {
        stream = ss[(ss.indexOf(stream) + 1) % ss.length];
        try { localStorage.setItem('oche.stream', stream.name); } catch (e) { /* full */ }
        load(spot());
      }]);
    }
    if (hls && hls.subtitleTracks.length) o.push(['subs', T('subs', { v: !subsOn() ? T('off') : hls.subtitleTracks.length > 1 ? hls.subtitleTracks[hls.subtitleTrack].name : T('on') }), function () {
      var n = subsOn() ? hls.subtitleTrack + 1 : 0, on = n < hls.subtitleTracks.length;
      hls.subtitleDisplay = on; hls.subtitleTrack = on ? n : -1;
      try { localStorage.setItem('oche.subs', on ? hls.subtitleTracks[n].lang || '1' : ''); } catch (e) { /* full */ }
    }]);
    if (hls && hls.levels.length > 1) {
      var ls = hls.levels.map(function (l, i) { return { i: i, h: l.height }; }).sort(function (a, b) { return b.h - a.h; });
      var at = ls.filter(function (l) { return l.i === hls.manualLevel; })[0];
      o.push(['q', T('quality', { v: at ? at.h + 'p' : T('auto') }), function () {
        var n = at ? ls.indexOf(at) + 1 : 0;
        hls.nextLevel = n < ls.length ? ls[n].i : -1;
      }]);
    }
    return o;
  }
  function drawOptions(keepId) {
    if (!keepId && zone === 'opts' && Nav.cur) keepId = Nav.cur.dataset.k;
    var box = $('p-opts'); box.innerHTML = ''; box._last = null;
    options().forEach(function (o) {
      var b = document.createElement('button');
      b.className = 'f'; b.textContent = o[1]; b.dataset.k = o[0];
      b.onclick = function () { o[2](); drawOptions(o[0]); show(); };
      box.appendChild(b);
      if (o[0] === keepId && zone === 'opts') Nav.focus(b);
    });
  }

  function save() {
    if (!item || isLive() || !v.duration || !isFinite(v.duration)) return;
    Store.progress(item, v.currentTime, v.duration);
  }
  function error(code) {
    var me = gen, back = spot();
    failed = true; $('spin').hidden = true; if (hls) hls.stopLoad(); v.pause();
    App.fail(code, function () { if (me === gen) { tokenRetries = netRetries = mediaRetries = 0; load(back); } }, function () { close(); });
  }

  function load(at) {
    var me = ++gen, live = isLive(), id = live ? stream.id : item.id;
    target = null; failed = false; at0 = at; $('spin').hidden = false;
    if (hls) { hls.destroy(); hls = null; }
    v.removeAttribute('src'); v.load();
    API.play(id, live).then(function (url) {
      if (me !== gen) return;
      if (!window.Hls || !Hls.isSupported()) {
        v.src = url; v.onloadedmetadata = function () { if (at > 0) v.currentTime = at; play(); };
        return;
      }
      /* A four-hour session must not fill the TV's memory, hence the short buffers. */
      hls = new Hls({ startPosition: at, maxBufferLength: 30, maxMaxBufferLength: 60, backBufferLength: 20, maxBufferSize: 60e6, enableWorker: true, renderTextTracksNatively: true, abrEwmaDefaultEstimate: 5e6,
        /* Shorter than the defaults: with nothing left to play, minutes of spinner say nothing. */
        fragLoadPolicy: { default: { maxTimeToFirstByteMs: 10000, maxLoadTimeMs: 60000, timeoutRetry: { maxNumRetry: 2, retryDelayMs: 0, maxRetryDelayMs: 0 }, errorRetry: { maxNumRetry: 4, retryDelayMs: 1000, maxRetryDelayMs: 4000 } } } });
      hls.on(Hls.Events.MANIFEST_PARSED, function () { play(); drawOptions(); });
      hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, function () {
        var on = ''; try { on = localStorage.getItem('oche.subs') || ''; } catch (e) { /* private */ }
        var at = hls.subtitleTracks.map(function (s) { return s.lang; }).indexOf(on);
        hls.subtitleDisplay = !!on; hls.subtitleTrack = on ? Math.max(0, at) : -1; drawOptions();
      });
      hls.on(Hls.Events.FRAG_BUFFERED, function () { netRetries = 0; });
      hls.on(Hls.Events.ERROR, function (_, d) {
        if (!d.fatal || me !== gen) return;
        var st = d.response && d.response.code, back = spot();
        /* The signed address lasts a day: after a long pause a new one is needed. */
        if ((st === 401 || st === 403) && tokenRetries++ < 2) return load(back);
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries++ < 3) return hls.recoverMediaError();
        /* While there is video in hand, keep trying quietly. Once it runs out, a few more tries, then say so. */
        if (d.type === Hls.ErrorTypes.NETWORK_ERROR && (ahead() > 2 || netRetries++ < 2)) return setTimeout(function () {
          if (me !== gen || !hls || document.hidden) return;
          if (d.details === 'manifestLoadError' || d.details === 'manifestLoadTimeOut') load(back); else hls.startLoad();
        }, 2000);
        error(d.type === Hls.ErrorTypes.NETWORK_ERROR ? 'eNet' : 'eVideo');
      });
      hls.loadSource(url); hls.attachMedia(v);
    }, function (e) { if (me === gen) error(e.code || 'eNet'); });
    board = [];
    if (!live && item.board) fetch(item.board).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (me === gen) board = U.vtt(t, 'https://image.mux.com/'); }).catch(function () { board = []; });
  }

  function nudge(dir) {
    var r = range(); if (r.b <= r.a) return;
    held++; clearTimeout(heldT); heldT = setTimeout(function () { held = 0; }, 450);
    var hi = isLive() ? edge() : r.b - 5;
    target = Math.max(r.a, Math.min(hi, (target === null ? v.currentTime : target) + dir * U.step(held)));
    show(true); clearTimeout(seekT); seekT = setTimeout(commit, 700);
  }
  function commit() { clearTimeout(seekT); if (target === null) return; v.currentTime = target; target = null; play(); show(); }
  function toggle() { if (target !== null) return commit(); if (v.paused) play(); else v.pause(); show(); }

  function close() {
    if (!item) return;
    save(); gen++; clearInterval(saveT); clearTimeout(seekT); saver(false); hide();
    if (hls) { hls.destroy(); hls = null; }
    v.pause(); v.removeAttribute('src'); v.load(); $('spin').hidden = true;
    item = null; target = null; var f = onclose; onclose = null; if (f) f();
  }

  window.Player = {
    init: function () {
      v = $('video');
      v.addEventListener('waiting', function () { $('spin').hidden = false; });
      ['playing', 'canplay'].forEach(function (e) { v.addEventListener(e, function () { $('spin').hidden = true; }); });
      v.addEventListener('seeking', function () { if (item && v.currentTime > 0) at0 = v.currentTime; });
      v.addEventListener('pause', function () { saver(false); if (item) show(true); });
      v.addEventListener('play', function () { saver(true); if (item) show(); });
      v.addEventListener('timeupdate', function () {
        if (!item || !v.readyState) return;
        if (v.currentTime > 0) at0 = v.currentTime;
        /* A minute of clean playback earns a fresh set of retries. */
        if (!v.paused && Date.now() - fresh > 60000) { fresh = Date.now(); tokenRetries = mediaRetries = 0; }
        if ($('osd').classList.contains('up')) draw();
      });
      v.addEventListener('ended', function () { if (!item) return; var was = item, live = isLive(); close(); if (!live) Store.done(was); App.refresh(); });
      document.addEventListener('visibilitychange', function () {
        if (!item || failed) return;
        if (document.hidden) { save(); away = spot(); v.pause(); if (hls) hls.stopLoad(); }
        else if (away !== null) { tokenRetries = 0; load(away); away = null; }
      });
    },
    open: function (it, at, done) {
      item = it; onclose = done; tokenRetries = netRetries = mediaRetries = held = 0; fresh = Date.now(); away = null; zone = 'bar';
      if (isLive()) {
        var want = ''; try { want = localStorage.getItem('oche.stream') || ''; } catch (e) { /* private */ }
        stream = U.stream(it, want, T.lang);
      }
      $('p-title').textContent = it.kind === 'event' ? T.title(it.title) : it.title; $('p-opts').innerHTML = '';
      clearInterval(saveT); saveT = setInterval(save, 15000);
      load(isLive() ? -1 : at || 0); show(true);
    },
    get item() { return item; },
    close: close,
    key: function (k) {
      if (k === 'back') { if (target !== null) { clearTimeout(seekT); target = null; return show(); } if (zone === 'opts') return hide(); return close(); }
      if (k === 'stop') return close();
      if (k === 'playpause') return toggle();
      if (k === 'play') { if (target !== null) return commit(); return play(); }
      if (k === 'pause') return v.pause();
      if (k === 'ff') return nudge(1);
      if (k === 'rw') return nudge(-1);
      if (zone === 'opts') {
        if (k === 'up') { zone = 'bar'; Nav.cur.classList.remove('on'); return show(); }
        if (k === 'ok') return Nav.cur.click();
        if (k === 'left' || k === 'right') { Nav.move(k); return show(); }
        return show();
      }
      if (k === 'left') return nudge(-1);
      if (k === 'right') return nudge(1);
      if (k === 'ok') return toggle();
      if (k === 'down' && $('osd').classList.contains('up') && $('p-opts').children.length) { zone = 'opts'; Nav.focus($('p-opts')._last || $('p-opts').children[0]); }
      show();
    }
  };
})();
