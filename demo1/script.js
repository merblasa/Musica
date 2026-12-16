/* Storefront behavior: multi-language UI, sample player, pricing cards and the order form.
   Shop settings live in config.js. Translations live in i18n.js. Sample songs live in songs.js. */
(function () {
  'use strict';

  const CFG = window.STORE_CONFIG || {};
  const SONGS = window.STORE_SONGS || [];
  const I18N = window.STORE_I18N || {};
  const LANGS = I18N.languages || [{ code: 'es', short: 'ES', name: 'Español' }];
  const LANG_CODES = LANGS.map((l) => l.code);
  const STORAGE_KEY = 'canciones_lang';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => {
    const cents = Math.round(Number(n) * 100);
    const whole = cents % 100 === 0;
    const formatted = whole ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ',');
    return formatted + ' ' + (CFG.currency || '€');
  };
  const clock = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const brand = CFG.brand || 'Canciones Infinitas';
  const year = String(new Date().getFullYear());

  let siteLang = (() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANG_CODES.includes(saved)) return saved;
    } catch (err) { /* ignore storage restrictions */ }
    return I18N.defaultLang || 'es';
  })();

  const dict = () => I18N[siteLang] || I18N.es || {};
  function t(key, vars) {
    let s = dict()[key];
    if (s === undefined) s = (I18N.es && I18N.es[key]) || key;
    const all = Object.assign({ brand, year }, vars || {});
    return String(s).replace(/\{(\w+)\}/g, (_, k) => (k in all ? all[k] : '{' + k + '}'));
  }

  /* ------------------------------------------------------------ shop name & menu */
  $$('[data-brand]').forEach((el) => { el.textContent = brand; });

  const menuBtn = $('#menuBtn');
  const navLinks = $('#navLinks');
  const setMenu = (open) => { navLinks.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
  menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  navLinks.addEventListener('click', (e) => { if (e.target.closest('a, button')) setMenu(false); });

  const langBtn = $('#langBtn');
  const langMenu = $('#langMenu');
  const langCodeEl = $('#langCode');
  const setLangMenu = (open) => {
    langMenu.hidden = !open;
    langBtn.setAttribute('aria-expanded', String(open));
  };
  langBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenu(false);
    setLangMenu(langMenu.hidden);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-pill')) setMenu(false);
    if (!e.target.closest('#langSwitch')) setLangMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setMenu(false); setLangMenu(false); }
  });

  /* ------------------------------------------------------------ sample player */
  const audio = new Audio();
  audio.preload = 'none';
  const INTRO_LEAD = 2;
  const MINI_BARS = 30;
  let index = 0;
  let sampleLang = siteLang === 'en' ? 'en' : 'es';
  let loaded = false;
  let startAt = 0;
  let lineNow = -2;

  const tracksEl = $('#tracks');
  const waveEl = $('#wave');
  const canvas = $('canvas', waveEl);
  const ctx = canvas.getContext('2d');
  const roll = $('#lyricsRoll');
  const miniBars = $('#miniBars');
  const nowPill = $('#nowPill');

  const song = () => SONGS[index];
  const version = () => song().versions[sampleLang] || song().versions.es || song().versions.en;
  const introStart = (v) => Math.max(0, (v.lines.length ? v.lines[0][0] : 0) - INTRO_LEAD);
  const position = () => (loaded && audio.readyState > 0 ? audio.currentTime : startAt);
  const playing = () => loaded && !audio.paused && !audio.ended;
  const songOccasionLabel = (occ) => (dict().songOcc && dict().songOcc[occ]) || occ;

  function squash(peaks, count) {
    if (count >= peaks.length) return peaks;
    const out = [];
    for (let i = 0; i < count; i++) {
      const from = Math.floor((i * peaks.length) / count);
      const to = Math.max(from + 1, Math.floor(((i + 1) * peaks.length) / count));
      out.push(Math.max.apply(null, peaks.slice(from, to)));
    }
    return out;
  }

  function renderTracks() {
    if (!SONGS.length) return;
    tracksEl.innerHTML = SONGS.map((s, i) => {
      const v = s.versions[sampleLang] || s.versions.es || s.versions.en;
      return `<li><button class="track" type="button" data-track="${i}">
        <img src="${esc(s.art)}" alt="" width="56" height="56" loading="lazy">
        <span><b>${esc(v.title)}</b><span class="sub">${esc(songOccasionLabel(s.occasion))} · ${esc(v.sound)}</span></span>
        <span class="len">${clock(v.dur)}</span></button></li>`;
    }).join('');
    markTrack();
  }

  function markTrack() {
    $$('.track', tracksEl).forEach((b, i) => {
      b.classList.toggle('on', i === index);
      if (i === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  function showVersion() {
    if (!SONGS.length) return;
    const s = song();
    const v = version();
    loaded = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    startAt = introStart(v);
    lineNow = -2;

    $$('[data-now-title]').forEach((el) => { el.textContent = v.title; });
    $$('[data-now-tag]').forEach((el) => { el.textContent = songOccasionLabel(s.occasion) + ' · ' + v.sound; });
    $('#deckArt').src = s.art;
    $('#tDur').textContent = clock(v.dur);
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === sampleLang)));
    roll.innerHTML = v.lines.map((l) => `<p>${esc(l[1])}</p>`).join('');
    roll.lang = sampleLang;
    miniBars.innerHTML = squash(v.peaks, MINI_BARS).map((p) => `<i style="--h:${p}%"></i>`).join('');
    renderTracks();
    paint();
    syncPlayUi();
  }

  function refreshTrackLabels() {
    if (!SONGS.length) return;
    const s = song();
    const v = version();
    $$('[data-now-tag]').forEach((el) => { el.textContent = songOccasionLabel(s.occasion) + ' · ' + v.sound; });
    renderTracks();
    paint();
    syncPlayUi();
  }

  function load() {
    loaded = true;
    audio.src = version().src;
  }
  audio.addEventListener('loadedmetadata', () => { if (startAt > 0) audio.currentTime = startAt; });

  function play() {
    if (!SONGS.length) return;
    if (!loaded) load();
    const p = audio.play();
    if (p && p.catch) p.catch(() => syncPlayUi());
  }

  function toggle() { if (playing()) audio.pause(); else play(); }

  function choose(i, andPlay) {
    index = (i + SONGS.length) % SONGS.length;
    showVersion();
    if (andPlay) play();
  }

  function seek(seconds) {
    const v = version();
    const tSec = Math.min(Math.max(0, seconds), Math.max(0, v.dur - 0.25));
    if (loaded && audio.readyState > 0) audio.currentTime = tSec;
    else { startAt = tSec; if (!loaded) play(); }
    paint();
  }

  function syncPlayUi() {
    const on = playing();
    $$('[data-play-icon]').forEach((u) => u.setAttribute('href', on ? '#i-pause' : '#i-play'));
    $$('[data-play-word]').forEach((w) => { w.textContent = on ? t('hero.pause') : t('hero.play'); });
    updatePill();
    if (on) requestAnimationFrame(tick);
  }

  function sizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(waveEl.clientWidth * ratio);
    const h = Math.round(waveEl.clientHeight * ratio);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
  }

  function drawWave(progress) {
    const w = waveEl.clientWidth;
    const h = waveEl.clientHeight;
    if (!w || !h) return;
    const ratio = canvas.width / w;
    const bars = squash(version().peaks, Math.max(24, Math.floor(w / 6)));
    const step = w / bars.length;
    const barW = Math.max(2, step - 2.5);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    bars.forEach((p, i) => {
      const barH = Math.max(4, (p / 100) * h);
      ctx.fillStyle = (i + 0.5) / bars.length <= progress ? '#F26F12' : '#C5CEE2';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(i * step + (step - barW) / 2, (h - barH) / 2, barW, barH, barW / 2);
      else ctx.rect(i * step + (step - barW) / 2, (h - barH) / 2, barW, barH);
      ctx.fill();
    });
  }

  function paintLyrics(tSec) {
    const lines = version().lines;
    let now = -1;
    for (let i = 0; i < lines.length; i++) { if (lines[i][0] <= tSec) now = i; else break; }
    if (now === lineNow) return;
    lineNow = now;
    const rows = roll.children;
    for (let i = 0; i < rows.length; i++) rows[i].classList.toggle('now', i === now);
    const row = rows[Math.max(now, 0)];
    if (row) roll.style.transform = `translateY(${roll.parentElement.clientHeight / 2 - row.offsetTop - row.offsetHeight / 2}px)`;
  }

  function paint() {
    if (!SONGS.length) return;
    const v = version();
    const tSec = position();
    const progress = v.dur ? Math.min(1, tSec / v.dur) : 0;
    drawWave(progress);
    $$('[data-now-time]').forEach((el) => { el.textContent = clock(tSec); });
    waveEl.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    waveEl.setAttribute('aria-valuetext', `${clock(tSec)} ${t('listen.of')} ${clock(v.dur)}`);
    const bars = miniBars.children;
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('on', (i + 0.5) / bars.length <= progress);
    paintLyrics(tSec);
  }

  function tick() { paint(); if (playing()) requestAnimationFrame(tick); }

  ['play', 'playing', 'pause'].forEach((type) => audio.addEventListener(type, syncPlayUi));
  ['timeupdate', 'seeked'].forEach((type) => audio.addEventListener(type, () => { if (!playing()) paint(); }));
  audio.addEventListener('ended', () => {
    if (index < SONGS.length - 1) choose(index + 1, true);
    else choose(0, false);
  });
  audio.addEventListener('error', () => {
    if (!loaded) return;
    loaded = false;
    syncPlayUi();
    roll.innerHTML = `<p class="now">${esc(t('listen.err'))}</p>`;
    roll.style.transform = 'translateY(3.4rem)';
  });

  document.addEventListener('click', (e) => {
    const trackBtn = e.target.closest('[data-track]');
    if (trackBtn) {
      const i = Number(trackBtn.dataset.track);
      if (i === index) toggle(); else choose(i, true);
      return;
    }
    if (e.target.closest('[data-toggle-play]')) { toggle(); return; }
    const langBtnSample = e.target.closest('[data-lang]');
    if (langBtnSample && langBtnSample.dataset.lang !== sampleLang) {
      const wasPlaying = playing();
      sampleLang = langBtnSample.dataset.lang;
      showVersion();
      if (wasPlaying) play();
    }
  });
  $('#prev').addEventListener('click', () => choose(index - 1, playing()));
  $('#next').addEventListener('click', () => choose(index + 1, playing()));

  let dragging = false;
  const seekFromPointer = (e) => {
    const box = waveEl.getBoundingClientRect();
    seek(((e.clientX - box.left) / box.width) * version().dur);
  };
  waveEl.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragging = true;
    try { waveEl.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    seekFromPointer(e);
  });
  waveEl.addEventListener('pointermove', (e) => { if (dragging) seekFromPointer(e); });
  ['pointerup', 'pointercancel'].forEach((type) => waveEl.addEventListener(type, () => { dragging = false; }));
  waveEl.addEventListener('keydown', (e) => {
    const jump = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 15, PageDown: -15 }[e.key];
    if (jump) seek(position() + jump);
    else if (e.key === 'Home') seek(0);
    else if (e.key === 'End') seek(version().dur);
    else if (e.key === ' ' || e.key === 'Enter') toggle();
    else return;
    e.preventDefault();
  });

  if ('ResizeObserver' in window) new ResizeObserver(() => { sizeCanvas(); lineNow = -2; paint(); }).observe(waveEl);
  else window.addEventListener('resize', () => { sizeCanvas(); lineNow = -2; paint(); });

  const onScreen = new Set();
  function updatePill() { nowPill.classList.toggle('show', playing() && onScreen.size === 0); }
  if ('IntersectionObserver' in window) {
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) onScreen.add(en.target); else onScreen.delete(en.target); });
      updatePill();
    });
    [$('#deck'), $('#mini')].forEach((el) => watcher.observe(el));
  }

  /* ------------------------------------------------------------ localized config helpers */
  const packages = CFG.packages || [];
  const specials = CFG.specials || [];
  const addons = CFG.addons || [];
  const plans = packages.concat(specials);
  const priceLabel = (p) => (p.from ? t('price.from') : '') + money(p.price);

  function pkgCopy(p) {
    const map = dict().packages || {};
    return map[p.id] || p;
  }
  function specCopy(p) {
    const map = dict().specials || {};
    return map[p.id] || p;
  }
  function addonName(a) {
    const map = dict().addons || {};
    return map[a.id] || a.name;
  }
  function occasionList() {
    return dict().occasions || CFG.occasions || ['Cumpleaños'];
  }
  function soundList() {
    return dict().sounds || CFG.sounds || ['Sorpréndeme'];
  }

  function renderTicker() {
    const items = dict().ticker || [];
    const html = items.map((label) => `<span>${esc(label)}</span>`).join('');
    $('#ticker').innerHTML = html + html;
  }

  function renderPricing() {
    $('#prices').innerHTML = packages.map((p) => {
      const c = pkgCopy(p);
      const name = c.name || p.name;
      const note = c.note || p.note || '';
      return `
      <article class="price rise in${p.featured ? ' featured' : ''}">
        ${p.featured ? `<span class="flag">${esc(t('price.pick'))}</span>` : ''}
        <h3>${esc(name)}</h3>
        <p class="tagline">${esc(c.tagline || p.tagline || '')}</p>
        <p class="amount">${p.from ? `<small>${esc(t('price.from'))}</small>` : ''}${esc(money(p.price))}</p>
        <p class="tax">${esc(t('price.tax'))}</p>
        <ul>${(c.items || p.items || []).map((it) => `<li>${icon('check')}<span>${esc(it)}</span></li>`).join('')}</ul>
        ${note ? `<p class="pkg-note">${esc(note)}</p>` : ''}
        <button class="btn btn-block${p.featured ? '' : ' btn-navy'}" type="button" data-order data-package="${esc(p.id)}">${esc(t('price.choose', { name }))}</button>
      </article>`;
    }).join('');

    $('#specials').innerHTML = specials.map((p) => {
      const c = specCopy(p);
      const items = c.items || p.items || [];
      const note = c.note || p.note || '';
      return `
      <article class="special rise in">
        <span class="ico">${icon(p.icon === 'biz' ? 'biz' : 'group')}</span>
        <div>
          <h3>${esc(c.name || p.name)} <span>${esc(priceLabel(p))}</span> <small>· ${esc(t('price.tax'))}</small></h3>
          <p>${esc(c.tagline || c.text || p.tagline || p.text || '')}</p>
          ${items.length ? `<ul class="special-items">${items.map((it) => `<li>${icon('check')}<span>${esc(it)}</span></li>`).join('')}</ul>` : ''}
          ${note ? `<p class="special-note">${esc(note)}</p>` : ''}
          <button type="button" data-order data-package="${esc(p.id)}">${esc(t('price.start'))} ${icon('arrow')}</button>
        </div>
      </article>`;
    }).join('');

    $('#addonList').innerHTML = addons.map((a) => `<li>${esc(addonName(a))} <b>+${esc(money(a.price))}</b></li>`).join('');
    if (!addons.length) { $('.addons').hidden = true; $('#addonField').hidden = true; }
  }

  function renderOccasionChips() {
    const cardIdx = $$('.occ[data-occ-idx]').map((b) => Number(b.dataset.occIdx));
    const list = occasionList();
    $('#moreChips').innerHTML = list
      .map((label, idx) => (cardIdx.includes(idx) ? '' : `<button type="button" data-order data-occ-idx="${idx}">${esc(label)}</button>`))
      .join('');
  }

  /* ------------------------------------------------------------ order form */
  const dialog = $('#order');
  const form = $('#orderForm');
  const done = $('#orderDone');
  const fOccasion = $('#fOccasion');
  const fSound = $('#fSound');
  const fLanguage = $('#fLanguage');
  const pkgChoices = $('#pkgChoices');
  const addonChoices = $('#addonChoices');
  const formError = $('#formError');
  const sendNote = $('#sendNote');
  let sample = '';
  let opener = null;
  let langTouched = false;

  fLanguage.addEventListener('input', () => { langTouched = true; });

  function renderFormLists() {
    const prevOccIdx = fOccasion.selectedIndex >= 0 ? fOccasion.selectedIndex : 0;
    const prevSoundIdx = fSound.selectedIndex >= 0 ? fSound.selectedIndex : 0;
    const prevPkg = ($('input[name="package"]:checked', form) || {}).value;
    const prevAddons = addons.filter((a) => {
      const box = $(`input[name="addon"][value="${a.id}"]`, form);
      return box && box.checked;
    }).map((a) => a.id);

    const option = (text, idx) => `<option value="${idx}">${esc(text)}</option>`;
    fOccasion.innerHTML = occasionList().map(option).join('');
    fSound.innerHTML = soundList().map(option).join('');
    if (prevOccIdx < fOccasion.options.length) fOccasion.selectedIndex = prevOccIdx;
    if (prevSoundIdx < fSound.options.length) fSound.selectedIndex = prevSoundIdx;

    $('#langOptions').innerHTML = (dict().songLangs || []).map((l) => `<option value="${esc(l)}">`).join('');
    if (!langTouched) fLanguage.value = dict().defaultSongLang || 'Español';

    pkgChoices.innerHTML = plans.map((p) => {
      const c = p.tagline !== undefined ? pkgCopy(p) : specCopy(p);
      const name = c.name || p.name;
      const tag = c.tagline || '';
      return `
      <label class="pick"><input type="radio" name="package" value="${esc(p.id)}"${prevPkg === p.id ? ' checked' : ''}>
        <span><b>${esc(name)}</b>${tag ? `<small>${esc(tag)}</small>` : ''}</span>
        <span class="cost">${esc(priceLabel(p))}</span></label>`;
    }).join('');

    addonChoices.innerHTML = addons.map((a) => `
      <label class="tick"><input type="checkbox" name="addon" value="${esc(a.id)}"${prevAddons.includes(a.id) ? ' checked' : ''}><span>${esc(addonName(a))}</span> <b></b></label>`).join('');
  }

  const chosenPlan = () => {
    const picked = $('input[name="package"]:checked', form);
    return plans.find((p) => picked && p.id === picked.value) || plans[0];
  };
  const chosenAddons = () => {
    const included = (chosenPlan() || {}).includes || [];
    return addons.filter((a) => !included.includes(a.id) && $(`input[name="addon"][value="${a.id}"]`, form).checked);
  };
  const orderTotal = () => {
    const plan = chosenPlan();
    if (!plan) return '';
    const totalCents = Math.round(Number(plan.price) * 100) + chosenAddons().reduce((sum, a) => sum + Math.round(Number(a.price) * 100), 0);
    return (plan.from ? t('price.from') : '') + money(totalCents / 100);
  };

  function refreshOrder() {
    const included = (chosenPlan() || {}).includes || [];
    addons.forEach((a) => {
      const box = $(`input[name="addon"][value="${a.id}"]`, form);
      if (!box) return;
      const label = box.closest('.tick');
      const has = included.includes(a.id);
      if (has) box.checked = false;
      box.disabled = has;
      label.classList.toggle('included', has);
      $('b', label).textContent = has ? t('order.included') : '+' + money(a.price);
    });
    $('#orderTotal').textContent = orderTotal();
  }
  form.addEventListener('change', refreshOrder);

  function showForm() { done.hidden = true; form.hidden = false; }

  function openOrder(preset) {
    preset = preset || {};
    opener = document.activeElement;
    setMenu(false);
    setLangMenu(false);
    showForm();
    formError.hidden = true;
    if (preset.occIdx !== undefined && fOccasion.options[preset.occIdx]) fOccasion.selectedIndex = preset.occIdx;
    if (preset.soundIdx !== undefined && fSound.options[preset.soundIdx]) fSound.selectedIndex = preset.soundIdx;
    if (preset.language) { fLanguage.value = preset.language; langTouched = true; }
    if ('sample' in preset) sample = preset.sample;
    const wanted = preset.package || (!$('input[name="package"]:checked', form) && ((packages.find((p) => p.featured) || plans[0] || {}).id));
    const radio = wanted && $(`input[name="package"][value="${wanted}"]`, form);
    if (radio) radio.checked = true;
    refreshOrder();
    if (dialog.showModal) { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', '');
    dialog.scrollTop = 0;
    $('#fRecipient').focus();
  }

  function closeOrder() { if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
  dialog.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeOrder(); });
  $('#orderClose').addEventListener('click', closeOrder);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-order]');
    if (btn) openOrder({
      occIdx: btn.dataset.occIdx !== undefined ? Number(btn.dataset.occIdx) : undefined,
      package: btn.dataset.package,
      sample: '',
    });
  });

  const SONG_OCC_TO_IDX = { Birthday: 0, 'For Mom': 5, Love: 2, Friendship: 7, Encouragement: 12, 'For Dad': 6 };
  function soundIdxFor(soundName) {
    const s = String(soundName || '').toLowerCase();
    if (s.includes('pop')) return 2;
    if (s.includes('vallenato') || s.includes('bachata') || s.includes('merengue')) return 6;
    if (s.includes('r&b')) return 3;
    if (s.includes('rock')) return 5;
    if (s.includes('acoustic') || s.includes('acústic') || s.includes('balada')) return 1;
    return 0;
  }

  $('#likeThis').addEventListener('click', () => {
    const v = version();
    const sLangLabel = sampleLang === 'es' ? t('listen.langEs') : t('listen.langEn');
    openOrder({
      occIdx: SONG_OCC_TO_IDX[song().occasion],
      soundIdx: soundIdxFor(v.sound),
      language: sLangLabel,
      sample: `“${v.title}” (${v.sound})`,
    });
  });

  function orderText() {
    const plan = chosenPlan();
    const planCopy = plan.tagline !== undefined ? pkgCopy(plan) : specCopy(plan);
    const planName = planCopy.name || plan.name;
    const extras = chosenAddons();
    const val = (id) => $(id).value.trim();
    const occText = (fOccasion.options[fOccasion.selectedIndex] || {}).text || '';
    const soundText = (fSound.options[fSound.selectedIndex] || {}).text || '';
    return [
      t('txt.header'),
      '',
      `${t('txt.for')}: ${val('#fRecipient')}`,
      `${t('txt.occ')}: ${occText}`,
      `${t('txt.sound')}: ${soundText}`,
      `${t('txt.lang')}: ${val('#fLanguage') || dict().defaultSongLang || 'Español'}`,
      sample ? `${t('txt.sample')}: ${sample}` : null,
      '',
      t('txt.story'),
      val('#fMemory'),
      '',
      `${t('txt.pkg')}: ${planName} (${priceLabel(plan)})`,
      extras.length ? `${t('txt.addons')}: ${extras.map((a) => `${addonName(a)} (+${money(a.price)})`).join(', ')}` : null,
      `${t('txt.total')}: ${orderTotal()}`,
      '',
      `${t('txt.from')}: ${val('#fBuyer')}`,
    ].filter((line) => line !== null).join('\n');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const required = [$('#fRecipient'), $('#fMemory'), $('#fBuyer')];
    const missing = required.filter((el) => !el.value.trim());
    required.forEach((el) => {
      const bad = missing.includes(el);
      el.classList.toggle('bad', bad);
      if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    });
    if (missing.length) {
      formError.textContent = t('order.errMissing');
      formError.hidden = false;
      missing[0].focus();
      return;
    }
    formError.hidden = true;

    const text = orderText();
    const email = (CFG.orderEmail || '').trim();
    const phone = String(CFG.whatsapp || '').replace(/\D/g, '');
    const mail = $('#sendMail');
    const wa = $('#sendWa');
    $('#orderText').textContent = text;
    mail.hidden = !email;
    wa.hidden = !phone;
    if (email) mail.href = `mailto:${email}?subject=${encodeURIComponent(t('txt.subject', { name: $('#fRecipient').value.trim() }))}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
    if (phone) wa.href = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    $('#doneLead').textContent = email || phone ? t('done.leadSend') : t('done.leadCopy');
    sendNote.textContent = '';
    form.hidden = true;
    done.hidden = false;
    dialog.scrollTop = 0;
    $('#doneTitle').focus();
  });
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('bad') && e.target.value.trim()) { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); }
  });

  $('#copyOrder').addEventListener('click', () => {
    const pre = $('#orderText');
    const ok = () => { sendNote.textContent = t('done.copied'); };
    const byHand = () => {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch (err) { /* fall through */ }
      if (copied) ok(); else sendNote.textContent = t('done.selectCopy');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(ok, byHand);
    else byHand();
  });
  $('#editOrder').addEventListener('click', () => { showForm(); $('#fRecipient').focus(); });

  /* ------------------------------------------------------------ language switching */
  function renderLangMenu() {
    langMenu.innerHTML = LANGS.map((l) => `
      <li role="none">
        <button class="lang-opt" type="button" role="menuitemradio" data-site-lang="${esc(l.code)}" aria-checked="${String(l.code === siteLang)}">
          <span>${esc(l.name)}</span>
          <small>${esc(l.short)}</small>
        </button>
      </li>`).join('');
    const current = LANGS.find((l) => l.code === siteLang) || LANGS[0];
    langCodeEl.textContent = current.short;
  }

  function applyLanguage(code, fromUser) {
    if (!LANG_CODES.includes(code)) code = 'es';
    siteLang = code;
    try { localStorage.setItem(STORAGE_KEY, siteLang); } catch (err) { /* ignore */ }

    document.documentElement.lang = siteLang;
    document.title = t('doc.title');
    const metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t('doc.desc'));

    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    $$('[data-i18n-alt]').forEach((el) => { el.alt = t(el.dataset.i18nAlt); });

    const footCopy = $('#footCopy');
    if (footCopy) footCopy.textContent = t('foot.copy');

    renderLangMenu();
    renderTicker();
    renderPricing();
    renderOccasionChips();
    renderFormLists();
    refreshOrder();

    if (fromUser) {
      const targetSample = siteLang === 'en' ? 'en' : 'es';
      if (targetSample !== sampleLang) {
        const wasPlaying = playing();
        sampleLang = targetSample;
        showVersion();
        if (wasPlaying) play();
      } else {
        refreshTrackLabels();
      }
      if (!done.hidden) {
        $('#orderText').textContent = orderText();
        const email = (CFG.orderEmail || '').trim();
        const phone = String(CFG.whatsapp || '').replace(/\D/g, '');
        $('#doneLead').textContent = email || phone ? t('done.leadSend') : t('done.leadCopy');
      }
    } else {
      refreshTrackLabels();
    }
  }

  langMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-site-lang]');
    if (!btn) return;
    applyLanguage(btn.dataset.siteLang, true);
    setLangMenu(false);
    langBtn.focus();
  });

  /* ------------------------------------------------------------ reveal on scroll */
  const risers = $$('.rise');
  if ('IntersectionObserver' in window && !calm) {
    const reveal = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        reveal.unobserve(el);
        el.style.transitionDelay = (n++ * 80) + 'ms';
        el.classList.add('in');
        setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    risers.forEach((el) => reveal.observe(el));
  } else {
    risers.forEach((el) => el.classList.add('in'));
  }

  /* ------------------------------------------------------------ start */
  applyLanguage(siteLang, false);
  if (SONGS.length) {
    sizeCanvas();
    showVersion();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lineNow = -2; paint(); });
  } else {
    $('#listen').hidden = true;
    $$('[data-toggle-play]').forEach((el) => { el.hidden = true; });
    $('#mini').hidden = true;
  }
})();
