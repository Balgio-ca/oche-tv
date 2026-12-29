/* Remote control focus. A [data-row] is a line of .f elements: left/right moves inside it, up/down between lines. */
(function () {
  var cur = null, N;
  function vis(e) { return e.offsetParent !== null || e === document.activeElement; }
  function all(sel, root) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  N = window.Nav = {
    root: document.body, onfocus: null,
    get cur() { return cur; },
    focus: function (el) {
      if (!el) return;
      if (cur) cur.classList.remove('on');
      if (document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement !== el) document.activeElement.blur();
      cur = el; el.classList.add('on');
      var row = el.closest('[data-row]');
      if (row) row._last = el;
      if (N.onfocus) N.onfocus(el, row);
    },
    first: function (root) { N.focus(all('.f', root || N.root).filter(vis)[0]); },
    move: function (dir) {
      if (!cur || !document.body.contains(cur) || !vis(cur)) return N.first();
      var row = cur.closest('[data-row]'), fs = all('.f', row).filter(vis), i = fs.indexOf(cur);
      if (dir === 'left' || dir === 'right') return N.focus(fs[i + (dir === 'left' ? -1 : 1)]);
      var rows = all('[data-row]', N.root).filter(function (r) { return all('.f', r).some(vis); });
      var to = rows[rows.indexOf(row) + (dir === 'up' ? -1 : 1)];
      if (!to) return;
      var tf = all('.f', to).filter(vis);
      if (to._last && tf.indexOf(to._last) >= 0 && !to.hasAttribute('data-grid')) return N.focus(to._last);
      if (!to.hasAttribute('data-grid')) return N.focus(tf[0]);
      N.focus(tf[Math.min(i, tf.length - 1)]);
    }
  };
})();
