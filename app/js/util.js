/* Pure helpers, shared with the tests. */
(function () {
  var U = {
    /* PDC titles are full of pictograms: they render as boxes on older TVs. */
    clean: function (s) {
      return String(s || '')
        .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[☀-➿⬀-⯿⌀-⏿]|[︎️‍⃣]/g, '')
        .replace(/\s+/g, ' ').replace(/^[\s|]+|[\s|]+$/g, '').replace(/\s+([!?])/g, '$1');
    },
    /* The search service matches any one word unless told otherwise: ask for all of them, the last possibly unfinished. */
    query: function (s) {
      s = String(s).toLowerCase().replace(/[\u2018\u2019]/g, "'");
      if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      var w = s.replace(/[^0-9a-z']+/g, ' ').split(' ').map(function (x) { return x.replace(/^'+|'+$/g, ''); }).filter(Boolean), last = w.pop();
      return last ? w.concat('(' + last + ' OR ' + last + '*)').join(' AND ') : '';
    },
    jwt: function (t) {
      try {
        var p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(decodeURIComponent(escape(atob(p))));
      } catch (e) { return {}; }
    },
    clock: function (s) {
      s = Math.max(0, Math.floor(s || 0));
      var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
      return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
    },
    /* Search results nest the record under _source; every other endpoint does not. */
    video: function (d) {
      var a = d.attributes || {}; a = a._source || a;
      var as = a.assetData || {}, im = (a.imageData && a.imageData.landscape) || {};
      var pid = as.playbackIds && as.playbackIds[0] && as.playbackIds[0].id;
      return {
        kind: 'video', id: d.id, title: U.clean(a.title), img: im.imageKey || '',
        thumb: pid && as.thumbnailToken ? 'https://image.mux.com/' + pid + '/thumbnail.jpg?token=' + as.thumbnailToken : '',
        board: pid && as.storyboardToken ? 'https://image.mux.com/' + pid + '/storyboard.vtt?token=' + as.storyboardToken : '',
        dur: as.duration || 0, need: ((a.accessData && a.accessData.entitlements) || [])[0] || 'free',
        date: (a.publicationData && a.publicationData.startAt) || ''
      };
    },
    event: function (d) {
      var a = d.attributes || {}, im = (a.imageData && a.imageData[0] && a.imageData[0].landscape) || {};
      return {
        kind: 'event', id: d.id, title: U.clean(a.title), img: im.imageKey || '',
        start: Date.parse(a.startAt), end: Date.parse(a.finishAt) || Date.parse(a.startAt) + 6 * 36e5, early: (parseInt(a.offset, 10) || 0) * 60000,
        streams: ((d.relationships && d.relationships.streamline) || []).map(function (s) {
          var x = s.attributes || {}, parts = U.clean(x.title).split('|');
          return { id: s.id, name: parts[parts.length - 1].trim(), on: !x.assetData || x.assetData.status !== 'disabled', idle: !!x.assetData && x.assetData.status === 'idle' };
        }).filter(function (s) { return s.on; })
      };
    },
    /* A commentary that is not broadcasting would only fail. Before a session all of them can be silent: then offer all. */
    streams: function (e) { var l = e.streams.filter(function (s) { return !s.idle; }); return l.length ? l : e.streams; },
    /* The viewer's last choice, else the language on screen, else English. */
    stream: function (e, saved, lang) {
      var l = U.streams(e), names = [saved, lang === 'fr' ? 'French' : '', 'English'];
      for (var i = 0; i < names.length; i++) for (var j = 0; j < l.length; j++) if (names[i] && l[j].name === names[i]) return l[j];
      return l[0];
    },
    /* Finals overrun: PDCTV's list says when a session is over, the announced end is only a guess. */
    over: function (e, now) { return now > e.end + 90 * 60000; },
    isLive: function (e, now) { return e.streams.length > 0 && now >= e.start - e.early && !U.over(e, now); },
    /* Holding an arrow seeks faster and faster: a full session lasts over four hours. */
    step: function (n) { return n < 5 ? 10 : n < 12 ? 30 : n < 25 ? 60 : 180; },
    vtt: function (txt, base) {
      var out = [], re = /([\d:.]+)\s+-->\s+([\d:.]+)[^\n]*\n([^\n]+)/g, m;
      function sec(s) { return s.split(':').reduce(function (a, b) { return a * 60 + parseFloat(b); }, 0); }
      while ((m = re.exec(txt))) {
        var x = /^(.*)#xywh=(\d+),(\d+),(\d+),(\d+)/.exec(m[3].trim());
        if (x) out.push({ a: sec(m[1]), b: sec(m[2]), url: /^http/.test(x[1]) ? x[1] : base + x[1], x: +x[2], y: +x[3], w: +x[4], h: +x[5] });
      }
      return out;
    }
  };
  if (typeof module === 'object') module.exports = U; else window.U = U;
})();
