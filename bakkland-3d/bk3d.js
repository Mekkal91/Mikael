/* Bakkland 3D-print: fjerde valg i designverktøyet og 3D-deler i den samme handlekurven. */
(function () {
  'use strict';
  var CFG = window.BK3D_CFG;
  if (!CFG) return;
  window.BK3D_HOST = true;
  function q(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kr(n) { return Math.round(n).toLocaleString('nb-NO') + ' kr'; }
  function val(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }

  /* ---------- Handlekurven for 3D-deler lagres i nettleseren (IndexedDB, STL-filene kan være store) ---------- */
  var dbp = null, items = [];
  function db() {
    if (!dbp) dbp = new Promise(function (ok, bad) {
      var r = indexedDB.open('bk3d', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('items', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { bad(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, bad) {
        var t = d.transaction('items', mode), req = fn(t.objectStore('items'));
        t.oncomplete = function () { ok(req ? req.result : null); };
        t.onerror = function () { bad(t.error); };
      });
    });
  }
  function save(it) { return tx('readwrite', function (s) { return s.put(it); }).catch(function () {}); }
  function drop(id) { return tx('readwrite', function (s) { return s.delete(id); }).catch(function () {}); }
  function clearAll() { return tx('readwrite', function (s) { return s.clear(); }).catch(function () {}); }
  function load() {
    return tx('readonly', function (s) { return s.getAll(); }).then(function (all) {
      items = (all || []).sort(function (a, b) { return a.added - b.added; });
      render();
    }).catch(function () {});
  }
  function count3d() { return items.reduce(function (n, i) { return n + i.quantity; }, 0); }
  function vinylCount() {
    if (window.bkBadgeHold != null) return window.bkBadgeHold;
    var s = q('#sumQuantity');
    return s ? parseInt(s.textContent, 10) || 0 : 0;
  }

  /* ---------- Merket på handlekurven viser vinyl + 3D ---------- */
  var writing = false;
  function badge() {
    var b = q('.bk-cart-badge'); if (!b) return;
    var n = vinylCount() + count3d();
    writing = true;
    if (b.textContent !== String(n)) b.textContent = n;
    var btn = b.closest('.bk-cart-btn');
    if (btn) { btn.classList.toggle('has-items', n > 0); btn.setAttribute('aria-label', 'Åpne handlekurven (' + n + ' stk)'); }
    var mb = q('.bk3d-cartn'); if (mb && mb.textContent !== String(n)) mb.textContent = n;
    writing = false;
  }

  /* ---------- 3D-delene i handlekurven: samme utseende som vinylmotivene, i samme liste ---------- */
  var sec = null, sum = null;
  function parseKr(t) { var m = String(t || '').replace(/\s/g, '').match(/([\d.]+(?:,\d+)?)kr/); return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : null; }
  function section() {
    var cart = q('#bk-cart'); if (!cart) return null;
    var ov = q('#orderOverview', cart);
    if (!sec) { sec = document.createElement('div'); sec.className = 'bk3d-cart'; }
    if (!sum) { sum = document.createElement('div'); sum.className = 'order-price-summary bk3d-sum'; }
    var host = ov || cart, vsum = ov && q('.order-price-summary:not(.bk3d-sum)', ov);
    if (vsum) { if (sec.nextSibling !== vsum || sec.parentNode !== host) host.insertBefore(sec, vsum); if (vsum.nextSibling !== sum) host.insertBefore(sum, vsum.nextSibling); }
    else { if (sec.parentNode !== host) host.appendChild(sec); if (sec.nextSibling !== sum) host.insertBefore(sum, sec.nextSibling); }
    return sec;
  }
  function setHTML(el, h) { if (el.getAttribute('data-h') !== h) { el.innerHTML = h; el.setAttribute('data-h', h); } }
  function render() {
    badge();
    var s = section(); if (!s) return;
    writing = true;
    document.body.classList.toggle('bk3d-has-items', items.length > 0);
    if (!items.length) { s.hidden = true; sum.hidden = true; setHTML(s, ''); setHTML(sum, ''); writing = false; return; }
    s.hidden = false; sum.hidden = false;
    var ov = q('#orderOverview'), first = ov ? ov.querySelectorAll('.order-motif:not(.bk3d-item)').length : 0;
    var total = 0, open = false, h = '';
    items.forEach(function (it, n) {
      if (it.price != null) total += it.price * it.quantity; else open = true;
      var nm = esc(it.name);
      h += '<div class="order-motif bk3d-item" data-id="' + esc(it.id) + '">' +
        '<div class="order-motif-preview">' + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="">' : '') + '</div>' +
        '<div><strong>' + (first + n + 1) + '. ' + nm + ' <span class="bk3d-tag">3D-print</span></strong><p>' + esc(it.line) + '</p>' +
        '<p class="order-motif-price">' + (it.price != null ? 'ca. ' + kr(it.price) + ' per stk · ca. ' + kr(it.price * it.quantity) + ' totalt' : 'Pris etter avtale') + '</p></div>' +
        '<div class="order-motif-row"><button type="button" class="order-edit" data-act="edit" aria-label="Endre ' + nm + '">Endre</button>' +
        '<div class="order-qty" role="group" aria-label="Antall for ' + nm + '">' +
        (it.quantity > 1 ? '<button type="button" data-act="minus" aria-label="Én færre">−</button>'
          : '<button type="button" class="is-trash" data-act="remove" aria-label="Fjern ' + nm + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button>') +
        '<input type="number" inputmode="numeric" min="1" max="1000" step="1" value="' + it.quantity + '" aria-label="Antall">' +
        '<button type="button" data-act="plus" aria-label="Én til">+</button></div></div></div>';
    });
    setHTML(s, h);
    var vs = ov && q('.order-price-summary:not(.bk3d-sum) strong', ov), vin = vs ? parseKr(vs.textContent) : null;
    var t = '<strong>3D-print, veiledende: ca. ' + kr(total) + (open ? ' + pris etter avtale' : '') + '</strong>';
    if (vin != null) t += '<small>Til sammen ca. ' + kr(vin + total) + ' inkl. mva. Prisen på 3D-delene bekreftes før vi printer.</small>';
    else t += '<small>Prisen på 3D-delene bekreftes før vi printer.</small>';
    setHTML(sum, t);
    writing = false;
  }
  function find(el) { var row = el.closest('.bk3d-item'); return row && items.filter(function (i) { return i.id === row.getAttribute('data-id'); })[0]; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.bk3d-item [data-act]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var it = find(b); if (!it) return;
    var act = b.getAttribute('data-act');
    if (act === 'edit') { editId = it.id; var c = q('.bk-drawer-close'); if (c && document.body.classList.contains('bk-cart-open')) c.click(); open3d(it.design || '', it.src || null); return; }
    if (act === 'remove') { items = items.filter(function (i) { return i !== it; }); drop(it.id); render(); return; }
    it.quantity = Math.max(1, Math.min(1000, it.quantity + (act === 'plus' ? 1 : -1)));
    save(it); render();
  }, true);
  ['input', 'keydown'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target.closest && e.target.closest('.bk3d-item')) e.stopPropagation(); }, true); });
  document.addEventListener('change', function (e) {
    var inp = e.target.closest && e.target.closest('.bk3d-item .order-qty input'); if (!inp) return;
    e.stopPropagation();
    var it = find(inp); if (!it) return;
    it.quantity = Math.max(1, Math.min(1000, parseInt(inp.value, 10) || 1));
    save(it); render();
 }, true);

  /* Kalles fra 3D-verktøyet (samme nettsted) når kunden trykker «Legg i handlekurv» */
  var editId = null;
  window.BK3D_ADD = function (d) {
    var old = d.replace && editId ? items.filter(function (i) { return i.id === editId; })[0] : null;
    editId = null;
    var it = {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), added: Date.now(),
      name: d.name, line: [d.material, d.color, (d.dims || []).map(function (v) { return String(v).replace('.', ','); }).join(' × ') + ' mm'].join(' · '),
      summary: d.summary, price: d.price, quantity: 1, design: d.design, fileName: d.fileName, stl: d.stl, thumb: d.thumb, mf3: d.mf3 || '', photo: d.photo || '', src: d.src || null
    };
    if (old) {
      it.id = old.id; it.added = old.added; it.quantity = old.quantity;
      if (!it.photo && old.photo) { it.photo = old.photo; it.thumb = old.thumb; }
      if (!it.src && old.src && old.src.shape === (d.src && d.src.shape || old.src.shape)) it.src = old.src;
      items[items.indexOf(old)] = it;
    } else items.push(it);
    save(it); render();
    var btn = q('.bk-cart-btn');
    if (btn && !document.body.classList.contains('bk-cart-open')) btn.click();
    setTimeout(function () { var s = section(); if (s) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 350);
  };

  /* ---------- Sende bestillingen: samme skjema og samme knapp ---------- */
  var sending = false, follow = false, lastFp = '', rid = '';
  function customer() {
    var t = val('customerType') === 'company' ? 'company' : 'private';
    return { name: val('customer'), phone: val('phone'), email: val('orderEmail'), type: t,
      companyName: t === 'company' ? val('companyName') : '', organizationNumber: t === 'company' ? val('organizationNumber').replace(/\s/g, '') : '' };
  }
  function feedback() { return q('#sendBtn ~ p[role="status"]'); }
  function send(vinylId) {
    if (sending || !items.length) return;
    var f = feedback(), btn = q('#sendBtn'), c = customer(), prefix = vinylId && f ? f.textContent + ' ' : '';
    function say(t) { if (f) f.textContent = prefix + t; }
    if (!vinylId) {
      if (!CFG.loggedIn) { say('Logg inn for å sende bestillingen.'); return; }
      if (!c.name || (!c.phone && !c.email)) { say('Oppgi navn og telefonnummer eller e-post.'); return; }
      var em = document.getElementById('orderEmail');
      if (c.email && em && !em.checkValidity()) { say('Kontroller e-postadressen.'); return; }
      if (c.type === 'company' && !c.companyName) { say('Oppgi firmanavn.'); return; }
    }
    var payload = { customer: c, notes: val('notes'), vinylOrderId: vinylId || 0,
      items: items.map(function (i) { return { name: i.name, summary: i.summary, quantity: i.quantity, price: i.price, fileName: i.fileName, design: i.design, stl: i.stl, mf3: i.mf3 || '', photo: i.photo || '' }; }) };
    var fp = JSON.stringify([c, payload.notes, payload.vinylOrderId, items.map(function (i) { return [i.id, i.quantity]; })]);
    if (fp !== lastFp) { lastFp = fp; rid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2); }
    payload.requestId = rid;
    sending = true; if (btn) btn.disabled = true;
    say(vinylId ? 'Sender 3D-delene …' : 'Sender bestillingen …');
    var nonce = (window.BakklandAccount && window.BakklandAccount.nonce) || CFG.nonce;
    fetch(CFG.orders, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce }, body: JSON.stringify(payload) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 || r.status === 403) throw new Error('Innloggingen er utløpt. Logg inn igjen og send på nytt. 3D-delene ligger fortsatt i handlekurven.');
          if (!r.ok || !j.received) throw new Error((j && j.message) || 'Kunne ikke sende 3D-delene. Prøv igjen.');
          return j;
        });
      })
      .then(function (j) {
        items = []; clearAll(); render();
        say(vinylId ? '3D-delene er mottatt som bestilling #' + j.id + '.' : 'Bestilling #' + j.id + ' er mottatt. Vi kontrollerer 3D-delene og bekrefter pris før vi printer.');
      })
      .catch(function (err) { say(err.message || 'Kunne ikke sende 3D-delene. Prøv igjen.'); })
      .then(function () { sending = false; if (btn) btn.disabled = false; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#sendBtn');
    if (!b || !items.length) return;
    if (vinylCount() > 0) { follow = true; return; } // vinylen sendes som før, 3D-delene sendes rett etterpå
    e.preventDefault(); e.stopImmediatePropagation();
    send(0);
  }, true);
  window.addEventListener('bakkland:order-received', function (e) {
    if (!follow || !items.length) return;
    follow = false;
    var id = e.detail && e.detail.id;
    setTimeout(function () { send(id || 0); }, 50);
  });

  /* ---------- Fjerde valg i «Hva vil du lage?» ---------- */
  var panel = null, frame = null;
  var pendingSrc = null;
  function open3d(design, src) {
    var builder = q('.builder');
    if (!panel) {
      panel = document.createElement('section');
      panel.className = 'bk3d-panel';
      panel.innerHTML = '<div class="bk3d-bar"><button type="button" class="bk3d-back">← Tilbake til valg</button><strong>3D-print</strong><button type="button" class="bk3d-cartbtn" aria-label="Åpne handlekurven">🛒 <span class="bk3d-cartn">0</span></button></div>';
      frame = document.createElement('iframe');
      frame.title = 'Design for 3D-print';
      frame.setAttribute('allow', 'fullscreen; clipboard-write');
      panel.appendChild(frame);
      builder.parentNode.insertBefore(panel, builder);
      q('.bk3d-back', panel).addEventListener('click', close3d);
      q('.bk3d-cartbtn', panel).addEventListener('click', function () { var b = q('.bk-cart-btn'); if (b) b.click(); });
    }
    if (design) {
      var w = null; try { w = frame.src && frame.contentWindow; } catch (e) {}
      if (w && typeof w.BK3D_EDIT === 'function') w.BK3D_EDIT(design, src);
      else {
        // Opplastet fil (STL/SVG/bilde) kan ikke gå i lenken: gis til verktøyet når det er lastet
        pendingSrc = src || null;
        frame.src = CFG.app + '#design=' + encodeURIComponent(design) + '&edit=1';
        if (pendingSrc) {
          var tries = 0, t = setInterval(function () {
            var cw = null; try { cw = frame.contentWindow; } catch (e) {}
            if (cw && typeof cw.BK3D_SRC === 'function' && cw.document.readyState === 'complete') { clearInterval(t); var s = pendingSrc; pendingSrc = null; setTimeout(function () { cw.BK3D_SRC(s); }, 300); }
            else if (++tries > 100) clearInterval(t);
          }, 150);
        }
      }
    } else {
      editId = null;
      if (!frame.src) frame.src = CFG.app;
      else { try { if (frame.contentWindow.BK3D_NEW) frame.contentWindow.BK3D_NEW(); } catch (e) {} }
    }
    panel.hidden = false;
    document.body.classList.add('bk3d-open');
    badge();
    if (!matchMedia('(max-width: 760px)').matches) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function close3d() {
    var builder = q('.builder');
    if (panel) panel.hidden = true;
    document.body.classList.remove('bk3d-open');
    var ch = q('.bk-chooser'); if (ch) ch.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function addChoice() {
    var ch = q('.bk-chooser');
    if (!ch || q('.bk-choice-3d', ch)) return !!ch;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bk-choice bk-choice-3d';
    b.innerHTML = '<strong>3D-print</strong><span>Velg en ferdig mal, tilpass mål og farge, og se delen i 3D før du legger den i handlekurven.</span>';
    b.addEventListener('click', function (e) { e.stopPropagation(); open3d(''); });
    ch.appendChild(b);
    ch.classList.add('bk3d-four');
    return true;
  }

  /* ---------- Oppstart ---------- */
  var tries = 0, watching = false;
  function boot() {
    tries++;
    var ok = addChoice();
    if (q('#bk-cart') && !watching) {
      watching = true;
      render();
      setInterval(badge, 600); /* merket kan bli tegnet på nytt av handlekurven */
      var sq = q('#sumQuantity'), bd = q('.bk-cart-badge');
      var mo = new MutationObserver(function () { if (!writing) render(); });
      if (sq) mo.observe(sq, { childList: true, characterData: true, subtree: true });
      if (bd) mo.observe(bd, { childList: true, characterData: true, subtree: true });
      new MutationObserver(function (recs) {
        var mine = function (n) { return n === sec || n === sum || (sec && sec.contains(n)) || (sum && sum.contains(n)); };
        if (!sec || !q('#bk-cart').contains(sec) || !q('#bk-cart').contains(sum)) { render(); return; }
        if (recs.some(function (r) { return !mine(r.target) && ![].slice.call(r.addedNodes).concat([].slice.call(r.removedNodes)).every(mine) || (!r.addedNodes.length && !r.removedNodes.length && !mine(r.target)); })) render();
      }).observe(q('#bk-cart'), { childList: true, subtree: true, characterData: true });
    }
    if ((ok && q('#bk-cart')) || tries > 120) return;
    setTimeout(boot, 200);
  }
  load();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
