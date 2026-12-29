/* The public catalogue behind pdc.tv, and the playback check that needs the viewer's own session. */
(function () {
  var B = 'https://streamline.web.gc.pdcservices.co.uk/v2', IMG = 'https://images.gc.pdcservices.co.uk/';
  function fail(code) { var e = new Error(code); e.code = code; return e; }

  function get(url, opt) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    opt = Object.assign({}, opt, ctl ? { signal: ctl.signal } : {});
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(timer); return { status: r.status, body: j }; });
    }, function () { clearTimeout(timer); throw fail('eNet'); });
  }
  function list(q, page, size) {
    return get(B + '/search?q=' + encodeURIComponent(q) + '&sort=publicationData.startAt:desc&page.size=' + (size || 20) + '&page.number=' + (page || 1))
      .then(function (r) {
        if (r.status !== 200 || !r.body.data) throw fail('eNet');
        return { items: r.body.data.map(U.video), pages: (r.body.meta && r.body.meta.totalPages) || 1, total: (r.body.meta && r.body.meta.totalCount) || 0 };
      });
  }
  var CODES = {
    ERR_3684853_1: 'eLogin', ERR_3684853_3: 'ePremium', ERR_56882466_2: 'eCountry', ERR_56882466_1: 'eBlocked', ERR_54648_1: 'eLimit'
  };

  window.API = {
    latest: function (p) { return list('(_exists_:publicationData.startAt)', p); },
    category: function (name, p) { return list('(tagData.categories:"' + name + '") AND (_exists_:publicationData.startAt)', p); },
    /* Quotes and operators would be read as query syntax by the search engine. */
    find: function (text, p) { var q = U.query(text); return q ? list(q, p, 40) : Promise.resolve({ items: [], pages: 1, total: 0 }); },
    categories: function () {
      return get('https://videos.cms.web.gc.pdcservices.co.uk/v2/categories').then(function (r) {
        if (!r.body.data) throw fail('eNet');
        return r.body.data.sort(function (a, b) { return a.attributes.orderPosition - b.attributes.orderPosition; })
          .map(function (c) { return c.attributes.name; });
      });
    },
    schedule: function () {
      return get(B + '/scheduler?page.size=12&excludePastEvents=true').then(function (r) {
        if (!r.body.data) throw fail('eNet');
        return r.body.data.map(U.event).filter(function (e) { return e.start; });
      });
    },
    img: function (v, w, h) { return v.img ? IMG + w + 'x' + h + '/' + v.img : v.thumb || ''; },
    entitlements: function () {
      return Auth.session().then(function (s) {
        if (!s) return [];
        return get(B + '/users/entitlements/' + encodeURIComponent(s.sub), { headers: { Authorization: s.token } }).then(function (r) {
          if (r.status !== 200 && r.status !== 404) throw fail('eNet');
          return (r.body.data && r.body.data.attributes && r.body.data.attributes.entitlements) || [];
        });
      });
    },
    /* Asks PDCTV whether this viewer may play it. Their answer holds the signed address. */
    play: function (id, live) {
      return Auth.session().then(function (s) {
        var a = { videoID: id, mediaType: live ? 'live-stream' : 'video', dvrMode: !!live };
        if (s) { a.userID = s.sub; a.userEmail = s.email; }
        return get(B + '/session/check', { method: 'POST', headers: s ? { Authorization: s.token } : {}, body: JSON.stringify({ data: { attributes: a } }) });
      }).then(function (r) {
        var tok = r.body.data && r.body.data.attributes && r.body.data.attributes.token;
        if (tok) return 'https://stream.mux.com/' + U.jwt(tok).sub + '.m3u8?token=' + tok;
        var c = r.body.errors && r.body.errors[0] && r.body.errors[0].code;
        throw fail(CODES[c] || (r.status >= 500 ? 'eNet' : 'eVideo'));
      });
    }
  };
})();
