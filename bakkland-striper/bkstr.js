/* Bakkland dekorstriper: knapp «Striper» i designverktøyet. Lager stripen som SVG (mål i mm)
   og legger den inn gjennom designverktøyets egen filopplasting (#dc-file), så farger,
   flytting, speilvending og bestilling virker som for andre motiver. */
(function () {
  'use strict';
  var S = window.BKStripes;
  if (!S || window.BKSTR_UI) return;
  window.BKSTR_UI = true;
  var COLORS = [
    ['070G Black', '#0d0e11'], ['010G White', '#e6e9ee'], ['031G Red', '#b0000d'], ['030G Dark red', '#900e16'],
    ['047G Orange red', '#d33100'], ['036G Light orange', '#ea6700'], ['021G Yellow', '#fec500'], ['020G Golden yellow', '#fbaa00'],
    ['050G Dark blue', '#1b2e5d'], ['052G Azure blue', '#005dab'], ['053G Light blue', '#0089c3'], ['062G Light green', '#00873c'],
    ['613G Forest green', '#005236'], ['073G Dark grey', '#4b4c4c'], ['090G Silver grey', '#9da3a9'], ['091G Gold', '#b99a55']
  ];
  var st = { id: S[0].id, c1: '#0d0e11', c2: '#b0000d', len: 150, thick: 1, flip: false };
  function q(s, r) { return (r || document).querySelector(s); }
  function opts(o) { return { c1: o.c1, c2: o.c2, len: o.len * 10, thick: o.thick, flip: o.flip }; }
  function shape(id) { for (var i = 0; i < S.length; i++) if (S[i].id === id) return S[i]; return S[0]; }
  function sizeOf(svg) { var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg); return m ? { w: +m[1] / 10, h: +m[2] / 10 } : null; }
  // Mål slik designverktøyet ser dem (det beskjærer til selve figuren)
  function realSize(svg) {
    try { var p = window.BakklandVectorColors && window.BakklandVectorColors.parse(svg); if (p && p.w > 0) return { w: p.w / 10, h: p.h / 10 }; } catch (e) {}
    return sizeOf(svg);
  }
  function cm(n) { return (Math.round(n * 10) / 10).toLocaleString('nb-NO') + ' cm'; }

  var dlg = null;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'bkstr';
    dlg.setAttribute('aria-label', 'Dekorstriper');
    var sw = function (key) {
      return '<div class="bkstr-colors" role="radiogroup" data-key="' + key + '">' + COLORS.map(function (c) {
        return '<button type="button" role="radio" data-hex="' + c[1] + '" title="Oracal 651 ' + c[0] + '" aria-label="' + c[0] + '"><i style="background:' + c[1] + '"></i></button>';
      }).join('') + '</div>';
    };
    dlg.innerHTML = '<div class="bkstr-head"><h3>Dekorstriper</h3><button type="button" class="bkstr-x" aria-label="Lukk">×</button></div>' +
      '<div class="bkstr-body"><div class="bkstr-grid" role="radiogroup" aria-label="Velg stripe"></div>' +
      '<div class="bkstr-side"><div class="bkstr-prev" aria-hidden="true"></div><p class="bkstr-size" role="status"></p>' +
      '<label>Lengde <output data-o="len"></output><input type="range" min="20" max="300" step="5" data-f="len"></label>' +
      '<label>Kraftighet <output data-o="thick"></output><input type="range" min="0.4" max="2" step="0.05" data-f="thick"></label>' +
      '<label class="bkstr-chk"><input type="checkbox" data-f="flip"> Speilvend (pek andre veien)</label>' +
      '<p class="bkstr-lbl">Farge 1</p>' + sw('c1') + '<p class="bkstr-lbl">Farge 2 <small>(velg samme farge for én farge)</small></p>' + sw('c2') +
      '</div></div><div class="bkstr-foot"><button type="button" class="bkstr-cancel">Avbryt</button><button type="button" class="bkstr-add">Legg til i designet</button></div>';
    document.body.appendChild(dlg);
    var grid = q('.bkstr-grid', dlg);
    S.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.id = s.id; b.setAttribute('role', 'radio');
      b.innerHTML = '<span class="bkstr-th"></span><span>' + s.name + '</span>';
      grid.appendChild(b);
    });
    grid.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st.id = b.dataset.id; render(); } });
    dlg.addEventListener('click', function (e) {
      var c = e.target.closest('.bkstr-colors button');
      if (c) { st[c.parentNode.dataset.key] = c.dataset.hex; render(true); }
      if (e.target.closest('.bkstr-x,.bkstr-cancel')) dlg.close();
      if (e.target.closest('.bkstr-add')) add();
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('input', function (e) {
      var f = e.target.dataset.f; if (!f) return;
      st[f] = f === 'flip' ? e.target.checked : Number(e.target.value);
      render();
    });
  }
  function render(thumbs) {
    var o = opts(st);
    [].forEach.call(dlg.querySelectorAll('.bkstr-grid button'), function (b) {
      b.setAttribute('aria-checked', String(b.dataset.id === st.id));
      if (thumbs || !b.dataset.done) { q('.bkstr-th', b).innerHTML = shape(b.dataset.id).make({ c1: st.c1, c2: st.c2, len: 1000, thick: 1, flip: false }); b.dataset.done = 1; }
    });
    [].forEach.call(dlg.querySelectorAll('.bkstr-colors button'), function (b) { b.setAttribute('aria-checked', String(st[b.parentNode.dataset.key] === b.dataset.hex)); });
    q('[data-f=len]', dlg).value = st.len; q('[data-f=thick]', dlg).value = st.thick; q('[data-f=flip]', dlg).checked = st.flip;
    q('[data-o=len]', dlg).textContent = st.len + ' cm';
    q('[data-o=thick]', dlg).textContent = Math.round(st.thick * 100) + ' %';
    var svg = shape(st.id).make(o), sz = sizeOf(svg);
    q('.bkstr-prev', dlg).innerHTML = svg;
    q('.bkstr-size', dlg).textContent = sz ? 'Ferdig mål: ' + cm(sz.w) + ' × ' + cm(sz.h) + (sz.w > 300 || sz.h > 300 ? ' – for stort, gjør stripen kortere' : '') : '';
    q('.bkstr-add', dlg).disabled = !!(sz && (sz.w > 300 || sz.h > 300));
  }
  function setNum(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(inp, String(v));
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function add() {
    var s = shape(st.id), svg = s.make(opts(st)), sz = realSize(svg), inp = document.getElementById('dc-file');
    if (!inp) { alert('Fant ikke designverktøyet. Last siden på nytt og prøv igjen.'); return; }
    var file = new File([svg], s.name + '.svg', { type: 'image/svg+xml' }), dt = new DataTransfer();
    dt.items.add(file); inp.files = dt.files;
    dlg.close();
    var status = document.getElementById('dc-status');
    if (status) status.textContent = '';
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    // Når verktøyet melder «Elementet er lagt til»: sett riktig bredde (nye elementer starter på 6 cm).
    var tries = 0;
    (function wait() {
      var t = status ? status.textContent : '', w = document.getElementById('dc-width'), lock = document.getElementById('dc-proportions');
      if (!/lagt til/i.test(t) || !w) { if (tries++ < 80 && (!t || /Leser|kontroll/i.test(t))) setTimeout(wait, 150); return; }
      if (lock && !lock.checked) { lock.checked = true; lock.dispatchEvent(new Event('change', { bubbles: true })); }
      setNum(w, Math.round(sz.w * 10) / 10);
      if (status) status.textContent = s.name + ' er lagt til, ' + cm(sz.w) + ' lang. Flytt den på plass, eller dra i hjørnene for å endre størrelsen.';
    })();
  }
  function open() { if (!dlg) build(); render(true); dlg.showModal(); }
  window.BakklandStripes = { open: open };

  // Knappene: «Legg til»-panelet på PC (.dc-pro-add) og «Legg til»-menyen på telefon (#dc-add-menu .dc-tools)
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 16 9 8h12l-6 8z"/><path d="M3 20h18"/></svg>';
  function inject() {
    var pro = q('#designComposer .dc-pro-add');
    if (pro && !q('[data-pro-add=stripes]', pro)) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'dc-pro-tile'; t.dataset.proAdd = 'stripes';
      t.innerHTML = ICON + '<span>Striper</span>';
      t.addEventListener('click', function (e) { e.stopPropagation(); open(); });
      var lib = q('[data-pro-add=library]', pro); lib ? lib.after(t) : pro.appendChild(t);
    }
    var tools = q('#dc-add-menu .dc-tools');
    if (tools && !q('[data-dc=stripes]', tools)) {
      var m = document.createElement('button');
      m.type = 'button'; m.dataset.dc = 'stripes'; m.setAttribute('aria-label', 'Dekorstriper');
      m.innerHTML = ICON + '<span><strong>Dekorstriper</strong><small>Rallystriper, flammer, fartsstriper og mer</small></span><span class="dc-choice-arrow" aria-hidden="true">›</span>';
      m.addEventListener('click', function (e) { e.stopPropagation(); open(); });
      var lb = q('[data-dc=library]', tools); lb ? lb.after(m) : tools.appendChild(m);
    }
  }
  inject();
  var queued = false;
  new MutationObserver(function () {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; if (q('#designComposer') && (!q('[data-pro-add=stripes]') || !q('[data-dc=stripes]'))) inject(); });
  })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
