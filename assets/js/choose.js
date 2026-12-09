/* Acknowledge AI — the chooser. Runs entirely in the browser; nothing is sent anywhere. */
(function () {
  'use strict';
  var A = window.AAI;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var PRESETS = {
    text:   ['Planning & ideas', 'Research & reading', 'Drafting', 'Editing & revising', 'Final review'],
    visual: ['Concept & ideas', 'Creating the artwork', 'Editing & refining'],
    media:  ['Concept & planning', 'Scripting', 'Production', 'Editing & finishing'],
    code:   ['Planning & design', 'Writing code', 'Debugging & refactoring', 'Documentation'],
    other:  ['Planning & ideas', 'Creating the work', 'Editing & refining']
  };

  var state = {
    work: 'text',
    mode: 'simple',
    levels: [],           // simple mode: stacked contributions (or ['HG'])
    stages: [],           // {id, name, level, custom}
    tools: '',
    notes: '',
    useDate: true,
    date: todayISO(),
    credit: true,
    out: { color: 'black', bg: 'transparent', labels: false, size: 1200 },
    submitted: false,
    fmt: 'text'
  };
  var nextId = 1;

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function prettyDate(iso) {
    if (!iso) return '';
    var p = iso.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  /* ---------- build static pieces ---------- */
  function buildCards() {
    var box = $('#level-cards');
    box.innerHTML = A.LEVELS.map(function (l) {
      return '<label class="card"><input type="checkbox" name="level" value="' + l.code + '">' +
        '<span data-stamp="' + l.code + '"></span>' +
        '<span><strong>' + l.name + '<span class="code">' + l.code + '</span></strong>' +
        '<span class="plain">' + A.esc(l.plain) + '</span>' +
        '<small>' + A.esc(l.def) + '</small></span></label>';
    }).join('');
    A.hydrate(box);
  }

  function levelOptions(selected) {
    var o = '<option value="">Not included</option>';
    A.LEVELS.forEach(function (l) {
      o += '<option value="' + l.code + '"' + (selected === l.code ? ' selected' : '') + '>' + l.name + ' (' + l.code + ')</option>';
    });
    return o;
  }

  function setPresets(work) {
    var old = {};
    state.stages.forEach(function (s) { old[s.name] = s.level; });
    var custom = state.stages.filter(function (s) { return s.custom; });
    state.stages = PRESETS[work].map(function (n) { return { id: nextId++, name: n, level: old[n] || '', custom: false }; }).concat(custom);
  }

  function renderStages() {
    var ul = $('#stage-list');
    ul.innerHTML = state.stages.map(function (s) {
      var id = 'stage-' + s.id;
      return '<li class="stage' + (s.level ? ' on' : '') + '" data-id="' + s.id + '">' +
        '<span class="mini-wrap">' + (s.level ? A.miniSVG(s.level) : A.miniSVG('AS')) + '</span>' +
        '<label for="' + id + '">' + A.esc(s.name) + '</label>' +
        '<select id="' + id + '">' + levelOptions(s.level) + '</select>' +
        (s.custom ? '<button type="button" class="btn secondary small" data-remove="' + s.id + '" aria-label="Remove stage ' + A.esc(s.name) + '">Remove</button>' : '<span></span>') +
        '</li>';
    }).join('');
  }

  /* ---------- derived data ---------- */
  function items() {
    if (state.mode === 'simple') return state.levels.length ? [{ level: state.levels[0], levels: state.levels.slice(), label: null }] : [];
    return state.stages.filter(function (s) { return s.level; }).map(function (s) { return { level: s.level, label: s.name }; });
  }
  function valid() { return items().length > 0; }

  function siteURL() { return new URL('./', location.href).href; }

  function creditLine() { return 'Stamps: Acknowledge AI by Kristin Moskalyk, licensed CC BY 4.0 (' + siteURL() + ').'; }

  function altText(its) {
    if (state.mode === 'simple') {
      var ls = its[0].levels;
      if (ls.length === 1 && ls[0] === 'HG') return 'Acknowledge AI stamp: ' + A.BY.HG.name + ' (HG). ' + A.BY.HG.def;
      return 'Acknowledge AI stamp: AI was used. Contributions: ' + ls.map(function (c) { return A.BY[c].name + ' (' + c + ')'; }).join(', ') + '.';
    }
    return 'Acknowledge AI stamps by stage: ' + its.map(function (i) { var l = A.BY[i.level]; return i.label + ', ' + l.name + ' (' + l.code + ')'; }).join('; ') + '.';
  }

  function anyAI(its) { return its.some(function (i) { return i.level !== 'HG'; }); }

  function fullText(its) {
    var out = [];
    if (state.mode === 'simple') {
      var ls = its[0].levels;
      if (ls.length === 1) {
        var l = A.BY[ls[0]];
        out.push('AI acknowledgement: ' + l.name + ' (' + l.code + '). ' + l.def);
      } else {
        out.push('AI acknowledgement: AI was used in this work in the following ways:');
        ls.forEach(function (c) { var l = A.BY[c]; out.push('- ' + l.name + ' (' + l.code + '): ' + l.def); });
      }
    } else {
      out.push('AI acknowledgement, by stage of the work:');
      its.forEach(function (i) { var l = A.BY[i.level]; out.push('- ' + i.label + ': ' + l.name + ' (' + l.code + '). ' + l.def); });
    }
    if (state.tools.trim() && anyAI(its)) out.push('AI tools used: ' + state.tools.trim() + '.');
    if (state.notes.trim()) out.push('Notes: ' + state.notes.trim());
    if (state.useDate && state.date) out.push('Date: ' + prettyDate(state.date) + '.');
    if (state.credit) out.push(creditLine());
    return out.join('\n');
  }

  function shortText(its) {
    var s;
    if (state.mode === 'simple') { s = 'AI use: ' + its[0].levels.map(function (c) { return A.BY[c].name + ' (' + c + ')'; }).join(', '); }
    else s = 'AI use by stage: ' + its.map(function (i) { return i.label + ' (' + i.level + ')'; }).join('; ');
    if (state.tools.trim() && anyAI(its)) s += '. Tools: ' + state.tools.trim();
    if (state.useDate && state.date) s += '. ' + prettyDate(state.date);
    return s + '.';
  }

  function stampURL(code) { return new URL('assets/stamps/' + A.BY[code].slug + '-' + state.out.color + '.svg', location.href).href; }

  function stackedFile() { return filename('svg'); }
  function markdownText(its) {
    if (state.mode === 'simple') return '![' + altText(its).replace(/[\[\]]/g, '') + '](' + stackedFile() + ')\n\n' + fullText(its);
    var imgs = its.map(function (i) { var l = A.BY[i.level]; return '![' + (i.label ? i.label + ': ' : '') + l.name + ' (' + l.code + ')](' + stampURL(i.level) + ')'; }).join(' ');
    return imgs + '\n\n' + fullText(its).replace(/\n- /g, '\n- ');
  }

  function htmlText(its) {
    if (state.mode === 'simple') return '<p class="ai-acknowledgement">\n  <img src="' + stackedFile() + '" alt="' + A.esc(altText(its)) + '" width="240"><br>\n  ' + A.esc(shortText(its)) + ' <a href="' + siteURL() + '">Acknowledge AI</a> (CC BY 4.0)\n</p>';
    var imgs = its.map(function (i) {
      var l = A.BY[i.level];
      return '  <img src="' + stampURL(i.level) + '" alt="' + A.esc((i.label ? i.label + ': ' : '') + 'Acknowledge AI ' + l.name + ' (' + l.code + ')') + '" width="120">';
    }).join('\n');
    return '<p class="ai-acknowledgement">\n' + imgs + '<br>\n  ' + A.esc(shortText(its)) + ' <a href="' + siteURL() + '">Acknowledge AI</a> (CC BY 4.0)\n</p>';
  }

  /* ---------- render ---------- */
  function svgOptions(its) {
    return { color: state.out.color, bg: state.out.bg, labels: state.out.labels && state.mode === 'stage', title: altText(its) };
  }

  function render() {
    var its = items();
    $('#make').disabled = !valid();
    $('#make').setAttribute('aria-disabled', String(!valid()));
    $('#need').hidden = valid();
    var lp = $('#live-preview');
    if (lp) {
      lp.hidden = !(state.mode === 'simple' && state.levels.length);
      if (!lp.hidden) lp.querySelector('.live-stamp').innerHTML = A.buildSVG(its, { color: 'black', bg: 'transparent' });
    }
    if (!state.submitted) return;
    var res = $('#results');
    if (!valid()) { res.hidden = true; return; }
    res.hidden = false;

    var svg = A.buildSVG(its, svgOptions(its));
    var pv = $('#preview');
    pv.innerHTML = svg;
    pv.classList.toggle('checker', state.out.bg === 'transparent');
    pv.style.background = '';
    if (state.out.bg === 'white') pv.style.background = '#fff';
    if (state.out.bg === 'black') pv.style.background = '#000';
    $('#preview-note').textContent = (state.out.bg === 'transparent' ? 'The checkerboard shows where the background is transparent. ' : '') +
      (state.mode === 'simple' ? (its[0].levels.length > 1 ? 'One stamp with ' + its[0].levels.length + ' contributions.' : 'One stamp.') : its.length + (its.length === 1 ? ' stamp.' : ' stamps.'));

    var warn = $('#color-warn');
    var clash = (state.out.color === 'white' && state.out.bg === 'white') || (state.out.color === 'black' && state.out.bg === 'black');
    warn.hidden = !clash;
    warn.textContent = clash ? 'The stamp and the background are the same colour, so the stamp will be invisible. Pick a different colour or background.' : '';

    $('#labels-wrap').hidden = state.mode !== 'stage';

    var txt;
    if (state.fmt === 'short') txt = shortText(its);
    else if (state.fmt === 'md') txt = markdownText(its);
    else if (state.fmt === 'html') txt = htmlText(its);
    else txt = fullText(its);
    var pre = $('#out-text');
    pre.textContent = txt;
    pre.classList.toggle('prose', state.fmt === 'text' || state.fmt === 'short');
    $$('#fmt-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fmt === state.fmt)); });
    $('#out-alt').textContent = altText(its);
    $('#embed-note').hidden = state.fmt !== 'html' && state.fmt !== 'md';
    $('#embed-note').textContent = state.mode === 'simple'
      ? 'Download the stamp (SVG) first and keep it in the same folder as this file, or change the image address to wherever you save it.'
      : 'Markdown and HTML link to the stamp images hosted on this site, so they work once this site is published online.';
  }

  /* ---------- helpers: copy / download ---------- */
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function copy(text, label) {
    function done() { toast((label || 'Text') + ' copied'); }
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, fallback); }
    else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Press Ctrl/Cmd+C to copy'); }
      document.body.removeChild(ta);
    }
  }
  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function filename(ext) { return 'acknowledge-ai-' + (state.mode === 'simple' ? 'stamp-' + state.levels.join('-').toLowerCase() : 'stamps') + '.' + ext; }

  function downloadSVG() {
    var its = items(); if (!its.length) return;
    save(new Blob([A.buildSVG(its, svgOptions(its))], { type: 'image/svg+xml' }), filename('svg'));
  }
  function downloadPNG() {
    var its = items(); if (!its.length) return;
    var svg = A.buildSVG(its, svgOptions(its));
    var m = svg.match(/viewBox="0 0 (\d+) (\d+)"/); var vw = +m[1], vh = +m[2];
    var w = state.out.size, h = Math.round(w * vh / vw);
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      c.toBlob(function (b) { save(b, filename('png')); }, 'image/png');
    };
    img.onerror = function () { toast('Could not make the PNG — try SVG instead'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ---------- wiring ---------- */
  function init() {
    buildCards();
    setPresets(state.work);
    renderStages();
    $('#date').value = state.date;

    $$('input[name=work]').forEach(function (r) {
      r.addEventListener('change', function () { state.work = r.value; setPresets(state.work); renderStages(); render(); });
    });
    $$('input[name=mode]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.mode = r.value;
        $('#simple-panel').hidden = state.mode !== 'simple';
        $('#stage-panel').hidden = state.mode !== 'stage';
        if (state.mode === 'stage') state.out.labels = true; else state.out.labels = false;
        $('#opt-labels').checked = state.out.labels;
        render();
      });
    });
    $('#level-cards').addEventListener('change', function (e) {
      if (e.target.name !== 'level') return;
      var v = e.target.value;
      if (e.target.checked) {
        if (v === 'HG') state.levels = ['HG'];
        else state.levels = state.levels.filter(function (c) { return c !== 'HG'; }).concat(v);
      } else state.levels = state.levels.filter(function (c) { return c !== v; });
      var order = A.LEVELS.map(function (l) { return l.code; });
      state.levels.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
      $$('#level-cards input').forEach(function (i) { i.checked = state.levels.indexOf(i.value) > -1; });
      render();
    });
    $('#stage-list').addEventListener('change', function (e) {
      var li = e.target.closest('.stage'); if (!li) return;
      var s = state.stages.filter(function (x) { return String(x.id) === li.dataset.id; })[0];
      s.level = e.target.value;
      li.classList.toggle('on', !!s.level);
      li.querySelector('.mini-wrap').innerHTML = A.miniSVG(s.level || 'AS');
      render();
    });
    $('#stage-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-remove]'); if (!b) return;
      state.stages = state.stages.filter(function (x) { return String(x.id) !== b.dataset.remove; });
      renderStages(); render(); $('#custom-stage').focus();
    });
    function addStage() {
      var inp = $('#custom-stage'); var v = inp.value.trim(); if (!v) return;
      state.stages.push({ id: nextId++, name: v.slice(0, 60), level: '', custom: true });
      inp.value = ''; renderStages(); render();
      var last = $$('#stage-list select').pop(); if (last) last.focus();
    }
    $('#add-stage-btn').addEventListener('click', addStage);
    $('#custom-stage').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addStage(); } });

    $('#tools').addEventListener('input', function (e) { state.tools = e.target.value; render(); });
    $('#notes').addEventListener('input', function (e) { state.notes = e.target.value; render(); });
    $('#use-date').addEventListener('change', function (e) { state.useDate = e.target.checked; $('#date').disabled = !state.useDate; render(); });
    $('#date').addEventListener('change', function (e) { state.date = e.target.value; render(); });
    $('#credit').addEventListener('change', function (e) { state.credit = e.target.checked; render(); });

    $('#opt-color').addEventListener('change', function (e) { state.out.color = e.target.value; render(); });
    $('#opt-bg').addEventListener('change', function (e) { state.out.bg = e.target.value; render(); });
    $('#opt-size').addEventListener('change', function (e) { state.out.size = +e.target.value; });
    $('#opt-labels').addEventListener('change', function (e) { state.out.labels = e.target.checked; render(); });

    $('#fmt-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; state.fmt = b.dataset.fmt; render();
    });
    $('#copy-text').addEventListener('click', function () { copy($('#out-text').textContent, 'Text'); });
    $('#copy-alt').addEventListener('click', function () { copy($('#out-alt').textContent, 'Alt text'); });
    $('#dl-svg').addEventListener('click', downloadSVG);
    $('#dl-png').addEventListener('click', downloadPNG);

    $('#chooser').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid()) { $('#need').hidden = false; return; }
      state.submitted = true; render();
      var h = $('#results-title'); h.setAttribute('tabindex', '-1'); h.focus(); h.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#reset').addEventListener('click', function () { location.reload(); });
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
