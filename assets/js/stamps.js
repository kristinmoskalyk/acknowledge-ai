/* Acknowledge AI — shared stamp library (needs stamp-data.js first) */
(function () {
  'use strict';
  var D = window.AAI_PATHS;
  var VB = '-6 14 832 482';

  var LEVELS = [
    { code: 'HG', slug: 'human-generated', name: 'Human Generated',
      def: 'The content was created entirely by humans without any AI assistance.',
      plain: 'I made this myself, with no AI.' },
    { code: 'AS', slug: 'assisted', name: 'Assisted',
      def: 'AI was used in the early planning or conceptual stages to assist humans in generating ideas or organizing thoughts.',
      plain: 'AI helped me brainstorm or organize my ideas at the start.' },
    { code: 'CO', slug: 'collaborative', name: 'Collaborative',
      def: 'AI was used as a tutor or thinking partner, providing suggestions, recommendations, or feedback during the creation process.',
      plain: 'AI was my tutor or sounding board, but I made the work.' },
    { code: 'EN', slug: 'enhanced', name: 'Enhanced',
      def: 'AI and humans worked closely together, with AI playing a significant role in refining, editing, and adding to human-generated content, resulting in a final output that blends human creativity with AI capabilities.',
      plain: 'AI helped refine, edit, and add to content I created.' },
    { code: 'GE', slug: 'generated', name: 'Generated',
      def: 'The creation process was primarily driven by AI, with humans providing oversight, adjustments, and final approval.',
      plain: 'AI did most of the creating; I directed, checked, and approved it.' },
    { code: 'DO', slug: 'dominated', name: 'Dominated',
      def: 'The content was created entirely by AI with no human intervention beyond the initial setup or prompts.',
      plain: 'AI made it; I only set it up and wrote the prompts.' }
  ];
  var BY = {};
  LEVELS.forEach(function (l) { BY[l.code] = l; });

  var COLORS = { black: '#000000', white: '#ffffff', purple: '#8c52ff', green: '#00bf63' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function circleKey(code) { return code === 'HG' ? 'circleNoAI' : 'circleAI'; }

  /* Hidden sprite so pages can show stamps with <svg><use href="#s-AS"/></svg> */
  function injectSprite() {
    if (document.getElementById('aai-sprite')) return;
    var s = '<svg id="aai-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      '<path id="p-circleAI" fill-rule="evenodd" d="' + D.circleAI + '"/>' +
      '<path id="p-circleNoAI" fill-rule="evenodd" d="' + D.circleNoAI + '"/>';
    LEVELS.forEach(function (l) {
      s += '<path id="p-badge' + l.code + '" fill-rule="evenodd" d="' + D['badge' + l.code] + '"/>';
      s += '<symbol id="s-' + l.code + '" viewBox="' + VB + '"><use href="#p-' + circleKey(l.code) + '" fill="currentColor"/><use href="#p-badge' + l.code + '" fill="currentColor"/></symbol>';
    });
    s += '</defs></svg>';
    document.body.insertAdjacentHTML('afterbegin', s);
  }

  /* Fill every <… data-stamp="AS"> with a stamp */
  function miniSVG(code) {
    return '<svg class="mini" viewBox="' + VB + '" aria-hidden="true" focusable="false"><use href="#s-' + code + '"/></svg>';
  }
  function hydrate(root) {
    (root || document).querySelectorAll('[data-stamp]').forEach(function (el) {
      el.innerHTML = miniSVG(el.getAttribute('data-stamp'));
    });
  }

  /* Layout of one stamp. item.levels (optional array) = stacked stamp: one big circle + several small badges.
     Returns {w, parts:[{kind:'c'|'b', key, tf}]} in a 820-high cell (circle spans y 23-490). */
  var BADGE_W = 260, BADGE_H = 335, BX = 560, BY0 = 20, CY0 = 23, CY1 = 490;
  function layoutItem(it) {
    var lv = it.levels && it.levels.length ? it.levels : [it.level];
    var parts = [{ kind: 'c', key: circleKey(lv[0] === 'HG' ? 'HG' : 'AI'), tf: '' }];
    var n = lv.length;
    if (n === 1) {
      parts.push({ kind: 'b', key: lv[0], tf: '' });
      return { w: 820, parts: parts };
    }
    var cols = n, rows = 1;
    var sc = 0.65;
    var gapX = 28, bw = BADGE_W * sc, bh = BADGE_H * sc;
    var gapY = 0;
    var cw = cols * bw + (cols - 1) * gapX;
    var w = BX + cw + 8;
    lv.forEach(function (code, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = BX + col * (bw + gapX), y = (CY0 + CY1) / 2 - bh / 2;
      parts.push({ kind: 'b', key: code, tf: 'translate(' + (x - BX * sc).toFixed(1) + ' ' + (y - BY0 * sc).toFixed(1) + ') scale(' + sc + ')' });
    });
    return { w: Math.round(w), parts: parts };
  }
  function circleKey2(k) { return k === 'HG' ? 'circleNoAI' : 'circleAI'; }

  /* Build a standalone SVG for one or more stamps.
     items: [{level:'CO', levels:['AS','EN'] (optional, stacked), label:'Drafting'|null}]
     opt:   {color:'black', bg:'transparent'|'white'|'black', labels:bool, title:string} */
  function buildSVG(items, opt) {
    opt = opt || {};
    var color = COLORS[opt.color] || COLORS.black;
    var bg = opt.bg || 'transparent';
    var labels = !!opt.labels;
    var lay = items.map(layoutItem);
    var W = Math.max.apply(null, lay.map(function (l) { return l.w; }));
    var H = 470, GX = 110, LABEL_H = labels ? 120 : 0, ROW_GAP = labels ? 60 : 70;
    var n = items.length;
    var c = n <= 3 ? n : (n === 4 ? 2 : (n <= 6 ? 3 : 4));
    var rows = Math.ceil(n / c);
    var pad = bg === 'transparent' ? 24 : 80;
    var cw = c * W + (c - 1) * GX;
    var ch = rows * (H + LABEL_H) + (rows - 1) * ROW_GAP;
    var tw = cw + pad * 2, th = ch + pad * 2;

    var used = {};
    lay.forEach(function (l) { l.parts.forEach(function (pt) {
      if (pt.kind === 'c') used['c:' + pt.key] = 1; else used['b:' + pt.key] = 1; }); });
    var defs = '';
    Object.keys(used).forEach(function (k) {
      var kind = k.charAt(0), v = k.slice(2);
      if (kind === 'c') defs += '<path id="aai-' + v + '" d="' + D[v] + '"/>';
      else defs += '<path id="aai-badge' + v + '" d="' + D['badge' + v] + '"/>';
    });

    var title = opt.title || 'Acknowledge AI stamp';
    var body = '';
    if (bg !== 'transparent') body += '<rect width="' + tw + '" height="' + th + '" fill="' + (bg === 'black' ? '#000000' : '#ffffff') + '"/>';
    body += '<g fill="' + color + '" fill-rule="evenodd">';
    items.forEach(function (it, i) {
      var col = i % c, row = Math.floor(i / c);
      var x = pad + col * (W + GX) + (W - lay[i].w) / 2, y = pad + row * (H + LABEL_H + ROW_GAP);
      body += '<g transform="translate(' + x + ' ' + (y - 20) + ')">';
      lay[i].parts.forEach(function (pt) {
        var href = pt.kind === 'c' ? '#aai-' + pt.key : '#aai-badge' + pt.key;
        body += pt.tf ? '<g transform="' + pt.tf + '"><use xlink:href="' + href + '"/></g>' : '<use xlink:href="' + href + '"/>';
      });
      body += '</g>';
      if (labels && it.label) {
        var t = it.label.length > 26 ? it.label.slice(0, 25) + '…' : it.label;
        body += '<text x="' + (pad + col * (W + GX) + W / 2) + '" y="' + (y + H + 82) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700">' + esc(t) + '</text>';
      }
    });
    body += '</g>';

    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + tw + ' ' + th +
      '" width="' + Math.round(tw / 3) + '" height="' + Math.round(th / 3) + '" role="img" aria-labelledby="aai-t">' +
      '<title id="aai-t">' + esc(title) + '</title><defs>' + defs + '</defs>' + body + '</svg>';
  }

  window.AAI = { LEVELS: LEVELS, BY: BY, COLORS: COLORS, VB: VB, esc: esc, buildSVG: buildSVG, miniSVG: miniSVG, hydrate: hydrate };

  document.addEventListener('DOMContentLoaded', function () { injectSprite(); hydrate(); });
})();
