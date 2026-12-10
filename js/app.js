/* Cape Town AI Tracker: app logic. No build step, no framework. */
(function () {
  'use strict';

  var D = window.CT_DATA;
  var $ = function (s) { return document.querySelector(s); };
  var status = $('#status');

  if (!D) {
    $('#dataNotice').hidden = false;
    $('#dataNotice').textContent = 'data/data.js did not load, so there is nothing to show.';
    return;
  }

  /* ---------- helpers ---------- */
  var UNCLASSIFIED = 'Unclassified';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Colour-blind-friendly categorical set that reads on both light and dark tiles.
  var PALETTE = ['#2a7fd4', '#e0742b', '#2e9e6a', '#c2449b', '#8a63d2', '#c9a227', '#d64545', '#1aa3b0'];

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k === 'style') n.setAttribute('style', attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function isUrl(u) {
    if (typeof u !== 'string') return false;
    try { var x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch (e) { return false; }
  }
  function usd(n) {
    if (n == null || isNaN(n)) return '—';
    if (n >= 1e6) return '$' + (n / 1e6).toLocaleString('en-US', { maximumFractionDigits: n >= 1e8 ? 0 : 1 }) + 'M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3).toLocaleString('en-US') + 'k';
    return '$' + n.toLocaleString('en-US');
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'source'; } }
  function zar(m) { return m >= 1000 ? 'R' + (m / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'bn' : 'R' + m + 'm'; }
  function monthLabel(d) { return d ? MONTHS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : 'Month unknown'; }
  function announce(msg) { status.textContent = ''; setTimeout(function () { status.textContent = msg; }, 30); }

  /* ---------- validate data (the data rules, enforced) ---------- */
  var issues = [];
  var companies = D.companies.map(function (c) {
    var copy = Object.assign({}, c);
    copy.sectorLabel = c.sector || UNCLASSIFIED;
    if (c.loc === 'approx' || typeof c.lat !== 'number') {
      copy.loc = 'approx'; copy.lat = D.cityCentre.lat; copy.lng = D.cityCentre.lng;
    }
    return copy;
  });
  var byId = {};
  companies.forEach(function (c) { byId[c.id] = c; });

  var rounds = [];
  (D.rounds || []).forEach(function (r, i) {
    var why = [];
    if (!byId[r.company]) why.push('unknown company "' + r.company + '"');
    var undisclosed = r.amountUSD == null && r.undisclosed === true;
    if (!undisclosed && (typeof r.amountUSD !== 'number' || !(r.amountUSD > 0))) why.push('no USD amount (use amountUSD: null with undisclosed: true)');
    if (!isUrl(r.source)) why.push('no source URL');
    if (r.date != null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.date)) why.push('date must be YYYY-MM or null');
    if (why.length) { issues.push('Round #' + (i + 1) + ' (' + (r.company || '?') + ') hidden: ' + why.join(', ') + '.'); return; }
    var c = byId[r.company];
    rounds.push(Object.assign({}, r, {
      name: c.name, sector: c.sectorLabel, loc: c.loc, date: r.date || null,
      undisclosed: undisclosed, amountUSD: undisclosed ? null : r.amountUSD
    }));
  });
  function disclosed(list) { return list.filter(function (r) { return !r.undisclosed; }); }

  if (issues.length) {
    var box = $('#dataNotice');
    box.hidden = false;
    box.appendChild(el('strong', { text: 'Some rows in data/data.js were held back' }));
    box.appendChild(el('ul', null, issues.map(function (t) { return el('li', { text: t }); })));
    issues.forEach(function (t) { console.warn('[data] ' + t); });
  }

  /* ---------- sectors & colours ---------- */
  var sectors = [];
  companies.forEach(function (c) { if (sectors.indexOf(c.sectorLabel) < 0) sectors.push(c.sectorLabel); });
  sectors.sort(function (a, b) { return a === UNCLASSIFIED ? 1 : b === UNCLASSIFIED ? -1 : a.localeCompare(b); });
  var colour = {};
  sectors.forEach(function (s, i) { colour[s] = s === UNCLASSIFIED ? '#7b828c' : PALETTE[i % PALETTE.length]; });

  /* ---------- state <-> URL ---------- */
  var state = { q: '', sectors: [], approx: false, heat: true, sort: 'amountUSD', dir: 'desc', pledge: 0 };
  var SORT_KEYS = ['company', 'sector', 'stage', 'amountUSD', 'date', 'loc'];

  function readUrl() {
    var p = new URLSearchParams(location.hash.slice(1));
    state.q = (p.get('q') || '').slice(0, 80);
    state.sectors = (p.get('s') || '').split(',').filter(function (s) { return sectors.indexOf(s) >= 0; });
    state.approx = p.get('approx') === '1';
    state.heat = p.get('heat') !== '0';
    state.sort = SORT_KEYS.indexOf(p.get('sort')) >= 0 ? p.get('sort') : 'amountUSD';
    state.dir = p.get('dir') === 'asc' ? 'asc' : 'desc';
    var pl = parseInt(p.get('pledge'), 10);
    state.pledge = isNaN(pl) ? 0 : Math.max(0, Math.min(175, Math.round(pl / 5) * 5));
  }
  function writeUrl() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.sectors.length) p.set('s', state.sectors.join(','));
    if (state.approx) p.set('approx', '1');
    if (!state.heat) p.set('heat', '0');
    if (state.sort !== 'amountUSD' || state.dir !== 'desc') { p.set('sort', state.sort); p.set('dir', state.dir); }
    if (state.pledge) p.set('pledge', String(state.pledge));
    var h = p.toString();
    var url = location.pathname + location.search + (h ? '#' + h : '');
    try { history.replaceState(null, '', url); } catch (e) { location.replace('#' + h); }
  }

  /* ---------- filtering ---------- */
  function matchesCompany(c) {
    if (state.sectors.length && state.sectors.indexOf(c.sectorLabel) < 0) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      return (c.name + ' ' + c.sectorLabel + ' ' + (c.address || '')).toLowerCase().indexOf(q) >= 0;
    }
    return true;
  }
  function visibleCompanies() { return companies.filter(matchesCompany); }
  function visibleRounds() { return rounds.filter(function (r) { return matchesCompany(byId[r.company]); }); }

  /* ---------- controls ---------- */
  var chipsBox = $('#chips');
  sectors.forEach(function (s) {
    var b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', 'data-sector': s },
      [el('span', { class: 'dot', style: 'background:' + colour[s], 'aria-hidden': 'true' }), s]);
    b.addEventListener('click', function () {
      var i = state.sectors.indexOf(s);
      if (i >= 0) state.sectors.splice(i, 1); else state.sectors.push(s);
      update();
    });
    chipsBox.appendChild(b);
  });

  var search = $('#search'), searchTimer;
  search.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.q = search.value.trim(); update(); }, 150);
  });
  $('#approxToggle').addEventListener('change', function (e) { state.approx = e.target.checked; update(); });
  $('#heatToggle').addEventListener('change', function (e) { state.heat = e.target.checked; update(); });

  $('#copyLink').addEventListener('click', function () {
    writeUrl();
    var url = location.href;
    function done(ok) {
      var btn = $('#copyLink'), old = 'Copy link to this view';
      btn.textContent = ok ? 'Link copied ✓' : 'Copy failed: link is in the address bar';
      announce(ok ? 'Link to this filtered view copied to clipboard.' : 'Could not copy. The link is in the address bar.');
      setTimeout(function () { btn.textContent = old; }, 2200);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(fallbackCopy(url)); });
    } else done(fallbackCopy(url));
  });
  function fallbackCopy(text) {
    var ta = el('textarea', { readonly: '', style: 'position:fixed;opacity:0' });
    ta.value = text; document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove(); return ok;
  }

  /* ---------- theme ---------- */
  var themeBtn = $('#themeToggle');
  function syncThemeBtn() {
    var dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
  }
  themeBtn.addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('ct-theme', next); } catch (e) {}
    syncThemeBtn(); setTiles();
    announce(next === 'dark' ? 'Dark mode on' : 'Dark mode off');
  });
  syncThemeBtn();

  /* ---------- map ---------- */
  var map = null, tiles = null, confirmedLayer, approxLayer, heatLayer, markerById = {};
  var hasLeaflet = typeof window.L !== 'undefined';

  // OpenStreetMap tiles (no key needed). Dark mode is a CSS filter on the tile pane only,
  // so pins, heat and popups keep their real colours (see .leaflet-tile-pane in styles.css).
  function setTiles() {
    if (!map || tiles) return;
    tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
  }

  function popupHtml(c) {
    var wrap = el('div');
    wrap.appendChild(el('strong', { text: c.name }));
    wrap.appendChild(el('div', { text: c.sectorLabel }));
    if (c.blurb) wrap.appendChild(el('div', { class: 'muted', text: c.blurb }));
    wrap.appendChild(el('div', { text: c.address || '' }));
    var own = rounds.filter(function (r) { return r.company === c.id; });
    var total = disclosed(own).reduce(function (a, r) { return a + r.amountUSD; }, 0);
    wrap.appendChild(el('div', { text: total ? 'Disclosed 2026 funding: ' + usd(total)
      : own.length ? '2026 round: amount undisclosed' : 'No 2026 round found' }));
    if (c.loc === 'approx') wrap.appendChild(el('em', { text: 'Approximate: only "Cape Town" is public, so this is a city-level point.' }));
    return wrap;
  }

  if (hasLeaflet) {
    map = L.map('map', { scrollWheelZoom: false, keyboard: true }).setView([-33.925, 18.43], 13);
    setTiles();
    confirmedLayer = L.layerGroup().addTo(map);
    approxLayer = L.markerClusterGroup
      ? L.markerClusterGroup({
          showCoverageOnHover: false, spiderfyOnMaxZoom: true, maxClusterRadius: 40,
          iconCreateFunction: function (cl) {
            var n = cl.getChildCount();
            return L.divIcon({
              html: '<div class="cluster-approx"><span aria-hidden="true">' + n + '</span><span class="sr-only">' + n +
                ' companies with city-level location only. Press Enter to expand.</span></div>',
              className: '', iconSize: [34, 34]
            });
          }
        })
      : L.layerGroup();
    if (approxLayer.on) approxLayer.on('clusterclick', function (e) { e.layer.spiderfy(); });

    companies.forEach(function (c) {
      var icon = L.divIcon({
        className: '', iconSize: [18, 18], iconAnchor: [9, 9],
        html: '<div class="pin' + (c.loc === 'approx' ? ' approx' : '') + '" style="background:' + colour[c.sectorLabel] + '"></div>'
      });
      var m = L.marker([c.lat, c.lng], {
        icon: icon, keyboard: true,
        title: c.name + (c.loc === 'approx' ? ' (approximate location)' : ''),
        alt: c.name
      }).bindPopup(popupHtml(c));
      markerById[c.id] = m;
    });
    var pts = companies.map(function (c) { return [c.lat, c.lng]; });
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.8), { maxZoom: 14 });
  } else {
    $('#map').appendChild(el('p', { class: 'map-fallback', text: 'The map library could not load (offline?). The locations are listed beside it.' }));
  }

  function renderMap(vis) {
    // Legend
    var legend = $('#legend'); legend.textContent = '';
    sectors.forEach(function (s) {
      legend.appendChild(el('li', null, [el('span', { class: 'dot', style: 'background:' + colour[s], 'aria-hidden': 'true' }), s]));
    });
    legend.appendChild(el('li', null, [el('span', { class: 'swatch-approx', 'aria-hidden': 'true' }), 'Dashed: approximate (city-level only)']));
    if (hasLeaflet && L.heatLayer) legend.appendChild(el('li', { class: 'muted', text: 'Heat layer uses precise locations only.' }));

    // Text list (the accessible equivalent of the map)
    var list = $('#locList'); list.textContent = '';
    var shown = vis.filter(function (c) { return c.loc === 'confirmed' || state.approx; });
    var hiddenApprox = vis.filter(function (c) { return c.loc === 'approx'; }).length;
    shown.forEach(function (c) {
      var btn = el('button', { type: 'button' }, [
        el('span', { class: c.loc === 'approx' ? 'swatch-approx' : 'dot', style: c.loc === 'approx' ? '' : 'background:' + colour[c.sectorLabel], 'aria-hidden': 'true' }),
        c.name
      ]);
      btn.setAttribute('aria-label', 'Show ' + c.name + ' on the map');
      btn.addEventListener('click', function () { focusMarker(c); });
      list.appendChild(el('li', null, [btn, el('span', { class: 'addr', text: c.address + ' · ' + c.sectorLabel })]));
    });
    if (!state.approx && hiddenApprox) list.appendChild(el('li', { class: 'muted', text: hiddenApprox + ' more with city-level location only. Tick "Show approximate locations".' }));
    if (!shown.length && (state.approx || !hiddenApprox)) list.appendChild(el('li', { class: 'muted', text: 'No companies match the filter.' }));

    if (!map) return;
    confirmedLayer.clearLayers(); approxLayer.clearLayers();
    vis.forEach(function (c) {
      if (c.loc === 'confirmed') confirmedLayer.addLayer(markerById[c.id]);
      else approxLayer.addLayer(markerById[c.id]);
    });
    if (state.approx) { if (!map.hasLayer(approxLayer)) map.addLayer(approxLayer); }
    else if (map.hasLayer(approxLayer)) map.removeLayer(approxLayer);

    if (heatLayer) { map.removeLayer(heatLayer); heatLayer = null; }
    if (state.heat && L.heatLayer) {
      var pts = vis.filter(function (c) { return c.loc === 'confirmed'; }).map(function (c) { return [c.lat, c.lng, 1]; });
      if (pts.length) heatLayer = L.heatLayer(pts, { radius: 45, blur: 30, maxZoom: 15, minOpacity: 0.35 }).addTo(map);
    }
  }

  function focusMarker(c) {
    if (!map) return;
    var m = markerById[c.id];
    if (c.loc === 'approx' && approxLayer.zoomToShowLayer) {
      approxLayer.zoomToShowLayer(m, function () { m.openPopup(); });
    } else {
      map.setView(m.getLatLng(), Math.max(map.getZoom(), 15)); m.openPopup();
    }
    document.getElementById('map').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- KPIs ---------- */
  function renderKpis(vr, vc) {
    var dr = disclosed(vr);
    var total = dr.reduce(function (a, r) { return a + r.amountUSD; }, 0);
    var largest = dr.reduce(function (a, r) { return !a || r.amountUSD > a.amountUSD ? r : a; }, null);
    $('#kpiTotal').textContent = dr.length ? usd(total) : '—';
    $('#kpiTotalSub').textContent = dr.length ? 'across ' + dr.length + ' round' + (dr.length > 1 ? 's' : '') + ' with a stated amount' : 'no disclosed amounts match';
    $('#kpiRounds').textContent = String(vr.length);
    var nd = vr.length - dr.length;
    $('#kpiRoundsSub').textContent = nd ? nd + ' with undisclosed amount' : 'all amounts disclosed';
    $('#kpiLargest').textContent = largest ? usd(largest.amountUSD) : '—';
    $('#kpiLargestWho').textContent = largest ? largest.name + ' · ' + (largest.stage || '') : 'no rounds match';
    $('#kpiCompanies').textContent = String(vc.length);
    var approxN = vc.filter(function (c) { return c.loc === 'approx'; }).length;
    $('#kpiCompaniesSub').textContent = (vc.length - approxN) + ' precise · ' + approxN + ' city-level';
  }

  /* ---------- bar charts ---------- */
  function renderBars(box, items, emptyMsg, fmtItem) {
    box.textContent = '';
    if (!items.length) { box.appendChild(el('p', { class: 'empty', text: emptyMsg })); return; }
    var fmt = function (v) { return usd(v); };
    var max = Math.max.apply(null, items.map(function (i) { return i.value; }));
    var ul = el('ul', { class: 'bars' });
    items.forEach(function (i) {
      ul.appendChild(el('li', { class: 'bar-row' }, [
        el('span', { text: i.label }),
        el('span', { class: 'bar-track', 'aria-hidden': 'true' }, [
          el('span', { class: 'bar-fill' + (i.hatched ? ' hatched' : ''), style: 'display:block;width:' + (max ? (i.value / max * 100) : 0) + '%;background:' + i.color })
        ]),
        el('span', { class: 'bar-value', text: fmtItem ? fmtItem(i, i.value) : fmt(i.value) })
      ]));
    });
    box.appendChild(ul);
  }
  function sumBy(vr, keyFn) {
    var m = {};
    vr.forEach(function (r) { var k = keyFn(r); m[k] = (m[k] || 0) + r.amountUSD; });
    return Object.keys(m).map(function (k) { return { key: k, value: m[k] }; }).sort(function (a, b) { return b.value - a.value; });
  }
  function renderCharts(vr) {
    var empty = rounds.length ? 'No disclosed amounts match the current filter.' : 'No sourced rounds entered yet.';
    vr = disclosed(vr);
    renderBars($('#byStartup'), sumBy(vr, function (r) { return r.company; }).map(function (x) {
      var c = byId[x.key]; return { label: c.name, value: x.value, color: colour[c.sectorLabel] };
    }), empty);
    renderBars($('#bySector'), sumBy(vr, function (r) { return r.sector; }).map(function (x) {
      return { label: x.key, value: x.value, color: colour[x.key] };
    }), empty);
  }

  /* ---------- timeline ---------- */
  function renderTimeline(vr) {
    var box = $('#timeline'); box.textContent = '';
    var year = '2026';
    var buckets = MONTHS.map(function () { return { sum: 0, n: 0, nd: 0 }; });
    var unknown = { sum: 0, n: 0, nd: 0 };
    vr.forEach(function (r) {
      var b = r.date && r.date.slice(0, 4) === year ? buckets[+r.date.slice(5, 7) - 1] : (r.date ? null : unknown);
      if (!b) return;
      b.n++;
      if (r.undisclosed) b.nd++; else b.sum += r.amountUSD;
    });
    var max = Math.max.apply(null, buckets.concat(unknown).map(function (b) { return b.sum; })) || 1;
    function col(label, b, extraClass) {
      var h = b.sum ? Math.max(4, b.sum / max * 150) : 0;
      var desc = label + ': ' + (b.n
        ? b.n + ' round' + (b.n > 1 ? 's' : '') + (b.sum ? ', ' + usd(b.sum) + ' disclosed' : '') + (b.nd ? ', ' + b.nd + ' undisclosed' : '')
        : 'no rounds');
      var val = b.n ? (b.sum ? usd(b.sum) : 'n/d') + (b.nd && b.sum ? '+' : '') : '';
      return el('li', { class: 'tl-col' + (extraClass ? ' ' + extraClass : ''), 'aria-label': desc, title: desc }, [
        el('span', { class: 'tl-val', text: val, 'aria-hidden': 'true' }),
        el('span', { class: 'tl-count', text: b.n ? b.n + (b.n > 1 ? ' rounds' : ' round') : '', 'aria-hidden': 'true' }),
        el('span', { class: 'tl-bar' + (b.sum ? '' : (b.n ? ' nd' : ' zero')), style: 'height:' + (h || (b.n ? 10 : 2)) + 'px', 'aria-hidden': 'true' }),
        el('span', { class: 'tl-label', text: label, 'aria-hidden': 'true' })
      ]);
    }
    var ol = el('ol', { class: 'timeline', 'aria-label': 'Disclosed funding per month in 2026' });
    buckets.forEach(function (b, i) { ol.appendChild(col(MONTHS[i], b)); });
    ol.appendChild(el('li', { class: 'tl-gap', 'aria-hidden': 'true' }));
    ol.appendChild(col('Month unknown', unknown, 'unknown'));
    box.replaceWith(ol); ol.id = 'timeline';
  }

  /* ---------- fund ---------- */
  var F = D.fund, rate = F.totalZARm / F.usdM; // ZAR millions per USD million, implied by the brief
  var confirmedPledged = F.pledges.reduce(function (a, p) { return a + p.zarM; }, 0);
  $('#fundTotal').textContent = zar(F.totalZARm);
  $('#fundVc').textContent = zar(F.parts[0].zarM);
  $('#fundUsd').textContent = '$' + F.usdM + 'M';
  F.parts.forEach(function (p) { $('#fundParts').appendChild(el('li', { text: zar(p.zarM) + ' ' + p.label.toLowerCase() })); });
  $('#fundCaveat').textContent = F.caveat || '';
  $('#fundPledges').textContent = 'On record: ' + F.pledges.map(function (p) { return p.who + ' pledged ' + zar(p.zarM) + ' (' + p.note + ')'; }).join('; ') +
    '. No other pledge is on record.';
  $('#fundGov').textContent = F.government || '';
  $('#fundScope').textContent = F.scope;
  var fs = $('#fundSource');
  var fundLinks = (F.sources || []).filter(function (s) { return isUrl(s.url); });
  if (fundLinks.length) {
    fs.appendChild(document.createTextNode('Sources: '));
    fundLinks.forEach(function (s, i) {
      if (i) fs.appendChild(document.createTextNode(' · '));
      fs.appendChild(el('a', { href: s.url, target: '_blank', rel: 'noopener', text: s.name }));
    });
  } else fs.textContent = 'Source link to add in data/data.js.';

  var slider = $('#pledgeSlider');
  slider.max = String(F.totalZARm - confirmedPledged);
  slider.addEventListener('input', function () { state.pledge = +slider.value; renderFund(); writeUrl(); });
  function renderFund() {
    var extra = state.pledge, total = confirmedPledged + extra, pct = total / F.totalZARm * 100;
    slider.value = String(extra);
    $('#pledgeOut').textContent = zar(extra);
    slider.setAttribute('aria-valuetext', zar(extra) + ' extra, hypothetical');
    $('#meterConfirmed').style.width = (confirmedPledged / F.totalZARm * 100) + '%';
    $('#meterHypo').style.width = (extra / F.totalZARm * 100) + '%';
    $('#whatifResult').textContent = zar(total) + ' of ' + zar(F.totalZARm) + ' (' + Math.round(pct) + '%, about $' +
      (total / rate).toFixed(1) + 'M). ' + (extra ? zar(confirmedPledged) + ' on record + ' + zar(extra) + ' hypothetical.' : 'Only the ' + zar(confirmedPledged) + ' on record.');
  }

  /* ---------- comparison ---------- */
  var ctTotal = disclosed(rounds).reduce(function (a, r) { return a + r.amountUSD; }, 0);
  var compItems = D.comparison.rows.map(function (r, i) {
    return { label: r.label, value: r.usdM * 1e6, color: i === 2 ? '#8a63d2' : '#2a7fd4', hatched: i === 1, approx: true };
  });
  if (ctTotal) compItems.push({ label: 'Cape Town, rounds in this tracker (disclosed)', value: ctTotal, color: 'var(--accent)' });
  renderBars($('#compare'), compItems, '', function (i, v) { return (i.approx ? '~' : '') + usd(v); });
  var cs = $('#compareSource');
  cs.textContent = 'National figures: ' + D.comparison.sourceName + '. ';
  if (isUrl(D.comparison.source)) cs.appendChild(el('a', { href: D.comparison.source, target: '_blank', rel: 'noopener', text: 'Source article' }));
  else cs.appendChild(document.createTextNode('Source link to add in data/data.js.'));
  cs.appendChild(document.createTextNode('. The Cape Town bar sums this tracker\'s own sourced rounds. The two datasets were compiled separately, so the bars may not overlap exactly.'));
  if (ctTotal) {
    var sa = D.comparison.rows[0].usdM * 1e6, saEx = D.comparison.rows[1].usdM * 1e6;
    $('#compareInsight').textContent = 'Healthleap\'s single $38M round is about 70% of South Africa\'s disclosed AI funding. The Cape Town rounds tracked here add up to ' +
      usd(ctTotal) + ', about ' + Math.round(ctTotal / sa * 100) + '% of the national figure, or ' + Math.round(ctTotal / saEx * 100) + '% once Healthleap is set aside.';
  }

  /* ---------- table ---------- */
  var ths = document.querySelectorAll('#roundsTable th[data-key]');
  Array.prototype.forEach.call(ths, function (th) {
    th.querySelector('button').addEventListener('click', function () {
      var k = th.dataset.key;
      if (state.sort === k) state.dir = state.dir === 'asc' ? 'desc' : 'asc';
      else { state.sort = k; state.dir = k === 'amountUSD' ? 'desc' : 'asc'; }
      update();
      announce('Sorted by ' + th.textContent.trim() + ', ' + (state.dir === 'asc' ? 'ascending' : 'descending'));
    });
  });
  function renderTable(vr) {
    Array.prototype.forEach.call(ths, function (th) {
      if (th.dataset.key === state.sort) th.setAttribute('aria-sort', state.dir === 'asc' ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    });
    var k = state.sort, mul = state.dir === 'asc' ? 1 : -1;
    var rows = vr.slice().sort(function (a, b) {
      var x = k === 'company' ? a.name : a[k], y = k === 'company' ? b.name : b[k];
      if (x == null && y == null) return 0;
      if (x == null) return 1;            // unknowns (e.g. month) always last
      if (y == null) return -1;
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * mul;
    });
    var tb = $('#roundsTable tbody'); tb.textContent = '';
    if (!rows.length) {
      tb.appendChild(el('tr', null, [el('td', { colspan: '9', class: 'muted', text: rounds.length ? 'No rounds match the current filter.' : 'No sourced rounds entered yet.' })]));
      return;
    }
    rows.forEach(function (r) {
      tb.appendChild(el('tr', null, [
        el('td', { text: r.name }),
        el('td', null, [el('span', { class: 'dot', style: 'background:' + colour[r.sector], 'aria-hidden': 'true' }), ' ' + r.sector]),
        el('td', { text: r.stage || '—' }),
        el('td', { class: 'num' }, r.undisclosed
          ? [el('span', { class: 'tag-nd', text: 'Undisclosed' })]
          : [usd(r.amountUSD), r.amountLocal ? el('span', { class: 'local', text: ' ' + r.amountLocal }) : null]),
        el('td', { text: monthLabel(r.date) }),
        el('td', null, [r.loc === 'approx' ? el('span', { class: 'tag-approx', text: 'City-level' }) : 'Precise']),
        el('td', { class: 'wrap-cell', text: r.lead || '—' }),
        el('td', { class: 'wrap-cell note', text: r.note || '' }),
        el('td', null, [el('a', { href: r.source, target: '_blank', rel: 'noopener', text: hostOf(r.source) + ' ↗', 'aria-label': 'Source article for ' + r.name + ' on ' + hostOf(r.source) + ' (opens in new tab)' })])
      ]));
    });
  }

  /* ---------- exclusions & meta ---------- */
  D.excluded.forEach(function (x) { $('#excluded').appendChild(el('li', null, [el('strong', { text: x.name }), ': ' + x.reason])); });
  (D.gaps || []).forEach(function (g) { $('#gaps').appendChild(el('li', { text: g })); });
  $('#sourceCount').textContent = String(rounds.length + (D.fund.sources || []).length + (isUrl(D.comparison.source) ? 1 : 0));
  ['#updated', '#checkedOn'].forEach(function (s) { $(s).textContent = D.updated; $(s).setAttribute('datetime', D.updated); });

  /* ---------- update loop ---------- */
  function syncControls() {
    if (search.value.trim() !== state.q) search.value = state.q;
    $('#approxToggle').checked = state.approx;
    $('#heatToggle').checked = state.heat;
    Array.prototype.forEach.call(chipsBox.children, function (b) {
      b.setAttribute('aria-pressed', String(state.sectors.indexOf(b.dataset.sector) >= 0));
    });
  }
  var first = true;
  function update() {
    syncControls();
    var vc = visibleCompanies(), vr = visibleRounds();
    renderKpis(vr, vc); renderMap(vc); renderCharts(vr); renderTimeline(vr); renderTable(vr); renderFund();
    writeUrl();
    if (!first) announce(vc.length + ' companies and ' + vr.length + ' rounds shown.');
    first = false;
  }
  window.addEventListener('hashchange', function () { readUrl(); update(); });

  readUrl();
  update();
})();
