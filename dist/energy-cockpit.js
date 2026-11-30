/*! energy-cockpit v0.49.10 - MIT License */
/* ---- common.js ---- */
/* Gemeinsame Helfer für alle energy-cockpit-Karten. Wird im Bundle als globales Objekt WD bereitgestellt. */
const WD = (() => {
  const state = { loc: 'de-DE', lang: 'de', currency: 'EUR', nloc: 'de-DE', group: true, h12: undefined };

  // Sprache, Zahlen- und Zeitformat und Währung. Standard: wie in Home Assistant eingestellt (Profil, Allgemein).
  // cfg.language ('de', 'en', 'nl' oder 'auto') legt die Sprache der Karte fest, unabhängig von Home Assistant
  const LANG_OPTIONS = [{ value: 'auto', label: 'Automatisch, wie Home Assistant (Standard)' }, { value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }, { value: 'nl', label: 'Nederlands' }, { value: 'fr', label: 'Français' }, { value: 'fi', label: 'Suomi' }];
  const NUMBER_LOCALES = { comma_decimal: 'en-US', decimal_comma: 'de-DE', space_comma: 'fr-FR', none: 'en-US' };
  const setLocale = (hass, cfg) => {
    if (!hass) return;
    const forced = cfg && typeof cfg.language === 'string' && cfg.language.trim().toLowerCase() !== 'auto' ? cfg.language.trim() : '';
    const requested = forced || (typeof hass.language === 'string' && hass.language ? hass.language : 'de-DE');
    try { state.loc = Intl.getCanonicalLocales(requested)[0] || 'de-DE'; } catch (e) { state.loc = 'de-DE'; }
    const language = state.loc.split('-')[0].toLowerCase();
    state.lang = ['de', 'en', 'nl', 'fr', 'fi', 'vi'].includes(language) ? language : 'de';
    state.currency = (hass.config && hass.config.currency) || state.currency;
    const hl = hass.locale || {}, nav = (typeof navigator !== 'undefined' && navigator.language) || state.loc;
    state.nloc = hl.number_format === 'system' ? nav : NUMBER_LOCALES[hl.number_format] || state.loc;
    state.group = hl.number_format !== 'none';
    state.h12 = hl.time_format === 'am_pm' ? true : hl.time_format === 'twenty_four' ? false : hl.time_format === 'system' ? new Intl.DateTimeFormat(nav, { hour: 'numeric' }).resolvedOptions().hour12 : undefined;
  };

  const PAL = { pv: '255,197,61', imp: '255,92,122', exp: '52,211,153', bat: '96,165,250', chg: '56,189,248', dis: '96,165,250', home: '34,211,238', mut: '139,151,179', gas: '249,115,22', wat: '59,130,246' };
  const TH = 10;
  // colors (optional, Energiefluss): eigene Farben je Karte. Schluessel: pv, grid_import, grid_export, battery, battery_charge, battery_discharge, home, gas, water.
  // Ohne battery_discharge entlaedt die Batterie in der Farbe der Batterie. Ungueltige Werte werden ignoriert
  const COLOR_KEYS = { pv: 'pv', grid_import: 'imp', grid_export: 'exp', battery: 'bat', battery_charge: 'chg', battery_discharge: 'dis', home: 'home', gas: 'gas', water: 'wat' };
  const palFor = (colors) => {
    const p = Object.assign({}, PAL), o = {};
    if (colors && typeof colors === 'object') {
      Object.keys(COLOR_KEYS).forEach((k) => { const v = accentRgb(colors[k]); if (v) o[COLOR_KEYS[k]] = v; });
    }
    Object.assign(p, o);
    if (o.bat && !o.dis) p.dis = o.bat;
    return { pal: p, set: Object.keys(o).length > 0 };
  };

  // #73: colors auch in Statistik und Geräten: CSS-Variablen nur für gesetzte Schlüssel, z. B. { pv: '--pv' } -> "--pv:r,g,b;"
  const colorVars = (colors, map) => {
    if (!colors || typeof colors !== 'object') return '';
    return Object.keys(map).map((k) => { const v = accentRgb(colors[k]); return v ? map[k] + ':' + v + ';' : ''; }).join('');
  };
  // Farbe "#hex" oder "r,g,b" -> "r,g,b"; alles andere wird verworfen
  const accentRgb = (a) => {
    if (typeof a !== 'string') return '';
    const s = a.trim();
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      let h = m[1];
      if (h.length === 3) h = h.split('').map((x) => x + x).join('');
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
    }
    return /^\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}$/.test(s) ? s.replace(/\s+/g, '') : '';
  };
  // Sichere Farbe für style-Attribute: Palettenname, "#hex" oder "r,g,b", sonst Standardwert
  const rgb = (c, def) => {
    if (c && PAL[c]) return PAL[c];
    return accentRgb(c) || def || PAL.bat;
  };
  const num = (h, id) => {
    if (!id) return null;
    const s = h.states[id];
    if (!s || ['unavailable', 'unknown', ''].includes(s.state)) return null;
    const v = parseFloat(s.state);
    return isNaN(v) ? null : v;
  };
  // Leistung in W (kW und MW werden umgerechnet)
  const watt = (h, id) => {
    const v = num(h, id);
    if (v === null) return null;
    const u = h.states[id].attributes.unit_of_measurement || 'W';
    const ul = String(u).toLowerCase();
    return ul === 'kw' ? v * 1000 : ul === 'mw' ? v * 1e6 : v;
  };
  // Energie in kWh (Wh und MWh werden umgerechnet, ohne Einheit gilt kWh). raw: Wert ungeprüft übernehmen (energy_unit: kwh)
  const kwh = (h, id, raw) => {
    if (!h || !id) return null;
    const v = num(h, id);
    if (v === null || raw) return v;
    const ul = String(h.states[id].attributes.unit_of_measurement || '').toLowerCase();
    return ul === 'wh' ? v / 1000 : ul === 'mwh' ? v * 1000 : v;
  };
  const rawUnits = (c) => !!c && String(c.energy_unit || '').toLowerCase() === 'kwh';
  // Zusatz für recorder/statistics_during_period: Home Assistant liefert Energie in kWh und Leistung in W
  const statUnits = (c) => (rawUnits(c) ? {} : { units: { energy: 'kWh', power: 'W' } });
  // Zahl oder Entität; sonst Standardwert
  const val = (h, v, def) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') { const x = num(h, v); return x === null ? def : x; }
    return def;
  };
  // Preis in Euro pro kWh: Sensor, Helfer oder Zahl, sonst fester Preis in Cent (…_ct), sonst Standardwert
  const price = (h, v, ct, def) => { const x = val(h, v, null); if (x !== null) return x; return typeof ct === 'number' && ct >= 0 ? ct / 100 : def; };

  // grid_price_times (optional, #105): Preise nach Uhrzeit in ganzen Stunden, jeden Tag gleich. Liste {from, to, ct} (Uhrzeit als Zahl oder "HH:MM"), auch über Mitternacht
  // (zum Beispiel 22 bis 6). Der erste passende Eintrag gilt, sonst der normale Preis. Gibt eine Liste {from, to, eur} zurück, ungültige Einträge fallen weg
  const hourOf = (v) => { if (typeof v === 'number') return v; const m = String(v).trim().match(/^(\d{1,2})(?::(\d{2}))?$/); return m ? +m[1] + (m[2] ? +m[2] / 60 : 0) : NaN; };
  const priceTimes = (l) => (Array.isArray(l) ? l : l && typeof l === 'object' ? Object.keys(l).sort((a, b) => a - b).map((k) => l[k]) : [])
    .filter((x) => x && typeof x === 'object')
    .map((x) => ({ from: hourOf(x.from), to: hourOf(x.to), eur: parseFloat(String(x.ct).replace(',', '.')) / 100 }))
    .filter((x) => isFinite(x.from) && isFinite(x.to) && x.from >= 0 && x.from <= 24 && x.to >= 0 && x.to <= 24 && x.from !== x.to && isFinite(x.eur) && x.eur >= 0);
  // Preis zu einer Uhrzeit (Stunde als Zahl, zum Beispiel 5,5 für 5:30), null außerhalb aller Zeiten
  const timesPrice = (times, hr) => { for (let i = 0; i < times.length; i++) { const t = times[i]; if (t.from < t.to ? hr >= t.from && hr < t.to : hr >= t.from || hr < t.to) return t.eur; } return null; };
  // Preis jetzt: Preis der aktuellen Uhrzeit aus grid_price_times, sonst der normale Preis (Sensor, Helfer oder fester Preis)
  const priceNow = (h, c, def, d) => {
    const t = priceTimes(c && c.grid_price_times), x = d || new Date(), hit = t.length ? timesPrice(t, x.getHours() + x.getMinutes() / 60) : null;
    return hit !== null ? hit : price(h, c && c.grid_price, c && c.grid_price_ct, def);
  };

  // Farbschemen: alle Karten färben sich über CSS-Variablen. Standard ist "dunkel" (bisheriges Design).
  const THEMES = {
    dunkel: { n: 'Dunkel', d: 'Mitternachtsblau (Standard)', ov: '255,255,255', bg0: '#070b14', bg1: '#121b30', bg2: '#172440', panel: '#0c1322', txt: '#e8eefc', mut: '139,151,179', stroke: 'rgba(255,255,255,.08)', glass: 'rgba(255,255,255,.035)', y1: '#fef08a', o1: '#fed7aa', y0: '#fff7c2' },
    graphit: { n: 'Graphit', d: 'Neutrales Dunkelgrau', ov: '255,255,255', bg0: '#101011', bg1: '#242427', bg2: '#2e2e32', panel: '#1b1b1e', txt: '#ececee', mut: '152,152,162', stroke: 'rgba(255,255,255,.09)', glass: 'rgba(255,255,255,.04)', y1: '#fef08a', o1: '#fed7aa', y0: '#fff7c2' },
    hell: { n: 'Hell', d: 'Weiß mit kühlem Grau', ov: '15,23,42', bg0: '#e6ecf5', bg1: '#ffffff', bg2: '#f1f5f9', panel: '#ffffff', txt: '#0f172a', mut: '71,85,105', stroke: 'rgba(15,23,42,.12)', glass: 'rgba(15,23,42,.04)', y1: '#a16207', o1: '#c2410c', y0: '#854d0e' },
    warm: { n: 'Warm', d: 'Helles Papier', ov: '60,40,20', bg0: '#ece2d2', bg1: '#fbf6ec', bg2: '#f5ecdc', panel: '#fffaf0', txt: '#2b2118', mut: '115,98,82', stroke: 'rgba(60,40,20,.15)', glass: 'rgba(60,40,20,.05)', y1: '#a16207', o1: '#c2410c', y0: '#854d0e' },
    ha: { n: 'Home Assistant', d: 'Farben deines HA-Designs', ov: '128,128,128', bg0: 'var(--card-background-color,#1c1c1c)', bg1: 'var(--card-background-color,#1c1c1c)', bg2: 'var(--secondary-background-color,#2b2b2b)', panel: 'var(--secondary-background-color,#222)', txt: 'var(--primary-text-color,#e1e1e1)', mut: '128,128,128', stroke: 'rgba(128,128,128,.28)', glass: 'rgba(128,128,128,.08)', y1: 'var(--warning-color,#d97706)', o1: 'var(--warning-color,#d97706)', y0: 'var(--warning-color,#d97706)' },
  };
  const THEME_LABELS = { dunkel: 'Dunkel (Mitternacht, Standard)', graphit: 'Graphit (neutrales Dunkelgrau)', hell: 'Hell', warm: 'Warm (helles Papier)', auto: 'Automatisch (hell oder dunkel wie Home Assistant)', ha: 'Farben des Home-Assistant-Designs' };
  const THEME_OPTIONS = ['dunkel', 'graphit', 'hell', 'warm', 'auto', 'ha'].map((v) => ({ value: v, label: THEME_LABELS[v] }));
  const themeVars = (t) => `--ov:${t.ov};--bg0:${t.bg0};--bg1:${t.bg1};--bg2:${t.bg2};--panel:${t.panel};--txt:${t.txt};--mut:${t.mut};--stroke:${t.stroke};--glass:${t.glass};--y1:${t.y1};--o1:${t.o1};--y0:${t.y0}`;
  const themeCss = () => ':host{' + themeVars(THEMES.dunkel) + '}\n'
    + Object.keys(THEMES).filter((k) => k !== 'dunkel').map((k) => `:host([data-theme="${k}"]){${themeVars(THEMES[k])}}`).join('\n') + '\n';
  // Setzt data-theme (und optional --acc) am Kartenelement. cfg = Kartenkonfiguration, hass für "auto".
  const applyTheme = (el, cfg, hass) => {
    if (cfg) { el._ecTheme = cfg.theme; el._ecAccent = cfg.accent; el._ecCol = cfg.colors && typeof cfg.colors === 'object' ? cfg.colors : null; }
    let t = el._ecTheme || 'dunkel';
    if (t === 'auto') {
      let dark = true;
      if (hass && hass.themes && typeof hass.themes.darkMode === 'boolean') dark = hass.themes.darkMode;
      else if (window.matchMedia) dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      t = dark ? 'dunkel' : 'hell';
    }
    if (!THEMES[t]) t = 'dunkel';
    if (el.getAttribute('data-theme') !== t) el.setAttribute('data-theme', t);
    const a = accentRgb(el._ecAccent);
    if (a) el.style.setProperty('--acc', a); else el.style.removeProperty('--acc');
    // #73: colors.text_muted (graue Beschriftungen) und colors.text (Werte, Titel) für jedes Farbschema, z. B. dunkler im hellen Schema
    const col = el._ecCol || {};
    const mu = accentRgb(col.text_muted), tx = accentRgb(col.text);
    if (mu) el.style.setProperty('--mut', mu); else el.style.removeProperty('--mut');
    if (tx) el.style.setProperty('--txt', 'rgb(' + tx + ')'); else el.style.removeProperty('--txt');
  };
  const hhmm = (d) => new Date(d).toLocaleTimeString(state.loc, state.h12 === undefined ? { hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit', hour12: state.h12 });
  const clock = (ms) => hhmm(ms);
  const nf = (v, d) => Number(v).toLocaleString(state.nloc, { minimumFractionDigits: d, maximumFractionDigits: d, ...(state.group ? {} : { useGrouping: false }) });
  // onlyW: immer in Watt, nie in kW umschalten (Option watt_only)
  // d (optional): feste Nachkommastellen aus der Option decimals; ohne d bleibt die bisherige Darstellung. Watt bleiben immer ganzzahlig
  const splitW = (w, onlyW, d) => {
    if (w === null || w === undefined || isNaN(w)) return ['—', ''];
    const a = Math.abs(w);
    if (a >= 999.5 && !onlyW) return [nf(a / 1000, typeof d === 'number' ? d : a >= 10000 ? 1 : 2), 'kW'];
    return [nf(Math.round(a), 0), 'W'];
  };
  const fW = (w, onlyW, d) => splitW(w, onlyW, d).join(' ');
  const fKwh = (v, d) => (v === null || v === undefined || !isFinite(v) ? '—' : nf(v, typeof d === 'number' ? d : v >= 100 ? 0 : 1));
  const fPct = (v, d) => (v === null || !isFinite(v) ? '—' : (typeof d === 'number' ? nf(Math.max(0, Math.min(1, v)) * 100, d) : Math.round(Math.max(0, Math.min(1, v)) * 100)) + ' %');
  // Option decimals (#25): Zahl = Nachkommastellen für Energie (kWh); Objekt { energy, power, percentage } einzeln. power gilt für kW-Werte
  const decOf = (c) => {
    const n = (v) => { const x = parseInt(v, 10); return isNaN(x) ? undefined : Math.max(0, Math.min(3, x)); };
    const v = c && c.decimals;
    if (v === undefined || v === null || v === '') return {};
    if (typeof v === 'object') return { e: n(v.energy), p: n(v.power), q: n(v.percentage) };
    return { e: n(v) };
  };
  // Währungssymbol aus Home Assistant (€, $, £ …)
  const cur = () => {
    try {
      const p = new Intl.NumberFormat(state.nloc, { style: 'currency', currency: state.currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0);
      const x = p.find((q) => q.type === 'currency');
      return x ? x.value : state.currency;
    } catch (e) { return state.currency; }
  };
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Navigation innerhalb von Home Assistant (funktioniert auch im Kiosk-Modus ohne Kopfzeile)
  const haNavigate = (path) => {
    const url = path + (location.search.includes('kiosk') && !path.includes('?') ? '?kiosk' : '');
    history.pushState(null, '', url);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  };

  // Keep-Awake für Echo Show (Silk): spielt nach einer Berührung eine lautlose Audiodatei in Schleife,
  // damit Silk den Browser nicht wegen Inaktivität schließt. Global, läuft über alle Ansichten weiter.
  const KA = (() => {
    if (window.__energyCockpitKA) return window.__energyCockpitKA;
    const ka = { enabled: false, active: false, silk: /Silk/i.test(navigator.userAgent), subs: new Set() };
    const silentWav = () => {
      const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
      const str = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
      str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
      str(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
      let bin = '';
      for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
      return 'data:audio/wav;base64,' + btoa(bin);
    };
    ka.notify = () => ka.subs.forEach((f) => { try { f(ka); } catch (e) { /* ignore */ } });
    ka.start = () => {
      if (ka.active || ka.starting) return;
      ka.starting = true;
      const a = ka.audio || (ka.audio = new Audio(silentWav()));
      a.loop = true;
      const ok = () => {
        ka.starting = false; ka.active = true; ka.notify();
        if (!ka.timer) ka.timer = setInterval(() => { try { a.load(); a.play().catch(() => {}); } catch (e) { /* ignore */ } }, 60000);
      };
      const fail = () => { ka.starting = false; ka.active = false; ka.notify(); };
      try { const p = a.play(); if (p && p.then) p.then(ok).catch(fail); else ok(); } catch (e) { fail(); }
    };
    const onTouch = () => { if (ka.enabled) ka.start(); };
    window.addEventListener('pointerdown', onTouch, true);
    window.addEventListener('touchstart', onTouch, true);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && ka.active && ka.audio) ka.audio.play().catch(() => { ka.active = false; ka.notify(); });
    });
    window.__energyCockpitKA = ka;
    return ka;
  })();

  return { state, setLocale, hhmm, LANG_OPTIONS, PAL, palFor, colorVars, TH, rgb, num, watt, kwh, rawUnits, statUnits, val, price, priceTimes, timesPrice, priceNow, THEMES, THEME_OPTIONS, themeCss, applyTheme, clock, nf, splitW, fW, fKwh, fPct, decOf, cur, esc, accentRgb, haNavigate, KA };
})();


/* ---- i18n.js ---- */
/* Texte für Karten; Deutsch ist die Rückfallsprache. */
(() => {
  const L = {
    de: {
      'flow.title': 'Energiefluss', 'flow.pv': 'Solar', 'flow.pv2': 'Solar 2', 'flow.grid2': 'Zweiter Zähler', 'flow.grid': 'Netz', 'flow.battery': 'Batterie', 'flow.home': 'Hausverbrauch',
      'flow.cons_total': 'Verbraucher', 'flow.rest': 'Nicht erfasst', 'flow.grest': 'Rest', 'flow.restpct': '{n} % gemessen', 'flow.soc': 'Ladestand', 'flow.temp': 'Temperatur',
      'flow.next': 'Weiter →', 'flow.error': 'Mindestens pv oder grid konfigurieren',
      'pill.aut': 'Autarkie jetzt', 'pill.self': 'Eigenverbrauch jetzt', 'pv.use.home': 'Haus', 'pv.use.bat': 'Batterie', 'pv.use.grid': 'Netz', 'pv.use.store': 'Speicher',
      'stat.pv': 'Solar heute', 'stat.fc1': 'Solar morgen', 'stat.fc2': 'Solar übermorgen', 'stat.fc0': 'Prognose heute', 'stat.fc1p': 'Prognose morgen', 'stat.fc2p': 'Prognose übermorgen', 'stat.imp': 'Bezug heute', 'stat.exp': 'Einspeisung', 'stat.bat': 'Batterie ± heute', 'stat.aut': 'Autarkie heute',
      'mix.pv': 'Solar', 'mix.bat': 'Batterie', 'mix.grid': 'Netz',
      'tag.offline': 'Offline', 'tag.producing': 'Erzeugung', 'tag.idle': 'Inaktiv', 'tag.balanced': 'Ausgeglichen',
      'tag.import': 'Bezug', 'tag.export': 'Einspeisung', 'tag.standby': 'Inaktiv', 'tag.charging': 'Ladung', 'tag.discharging': 'Entladung', 'tag.passthrough': 'Durchleitung',
      'bat.io': 'Eingang <b>{in}</b> · Ausgang <b>{out}</b>', 'bat.split': ' (Haus <b>{home}</b> · Netz <b>{grid}</b>)', 'bat.shared': 'Gemeinsamer Sensor mit <b>{name}</b>',
      'forecast': 'Prognose', 'forecast.day': 'Prognose heute', 'offline': 'offline',
      'ka.on': '● Wach', 'ka.wait': '☝ Einmal tippen – Bildschirm bleibt an',
      'waste.today': 'Heute', 'waste.tomorrow': 'Morgen',
      'bat.usable_pct': 'nutzbar', 'bat.usable_slow': '<div class="sr"><span>Nutzbar</span> <b>{kwh} kWh</b></div><div class="sr"><span>Laden</span> <b>langsam</b></div>', 'bat.full_at': '<div class="sr"><span>Voll um</span> <b>{time}</b></div><div class="sr"><span>Voll in</span> <b>{dur}</b></div>',
      'bat.last_24': '<div class="sr"><span>Reicht</span> <b>über 24 h</b></div><div class="sr"><span>Nutzbar</span> <b>{kwh} kWh</b></div>', 'bat.last_until': '<div class="sr"><span>Leer um</span> <b>{time}</b></div><div class="sr"><span>Leer in</span> <b>{dur}</b></div>',
      'bat.full': '<div class="sr"><span>Nutzbar</span> <b>{kwh} kWh</b></div>', 'bat.usable': '<div class="sr"><span>Nutzbar</span> <b>{kwh} kWh</b></div><div class="sr"><span>Reserve</span> <b>{res} %</b></div>', 'bat.usable0': '<div class="sr"><span>Nutzbar</span> <b>{kwh} kWh</b></div>',
      'dur.2days': '> 2 Tage',
      'ban.surplus': '{w} Überschuss', 'ban.batfull': 'Batterie voll – ', 'ban.tonet': 'Strom fließt ins Netz · selbst nutzen spart <b>{gain} {cur}/h</b>',
      'ban.running': '{name} läuft', 'ban.fromgrid': '{w} aus dem Netz', 'ban.cost': 'kostet gerade <b>{cost} {cur}/h</b>',
      'ban.batempty': 'Batterie leer', 'ban.batlimit': 'Batterie am Limit',
    },
    en: {},
    nl: {},
  };
  // T('key', { n: 5 }) ersetzt {n}; fehlende Übersetzungen fallen auf Deutsch zurück.
  WD.T = (k, vars) => {
    let s = (L[WD.state.lang] && L[WD.state.lang][k]) || L.de[k] || k;
    if (vars) Object.keys(vars).forEach((v) => { s = s.split('{' + v + '}').join(vars[v]); });
    return s;
  };
  WD.addStrings = (de) => { Object.assign(L.de, de); };
  WD.addTranslations = (language, strings) => {
    if (!L[language]) L[language] = {};
    Object.assign(L[language], strings);
  };
  WD.fDur = (hrs) => {
    if (!isFinite(hrs) || hrs <= 0) return '';
    if (hrs > 48) return WD.T('dur.2days');
    const m = Math.round(hrs * 60), hh = Math.floor(m / 60), mm = m % 60;
    return hh ? `${hh} h ${String(mm).padStart(2, '0')} min` : `${mm} min`;
  };
})();



/* ---- editor-i18n.js ---- */
/* Automatische Übersetzung des Karten-Editors anhand der Home-Assistant-Profilsprache. */
(() => {
  const EN = {
    'Assistent':'Setup wizard','Alle Felder':'All fields','Formular wird geladen …':'Loading form…',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'The form could not be loaded. Please use the setup wizard or the YAML editor.',
    'Weiter':'Next','Zurück':'Back','Fertig':'Done','Überspringen':'Skip','Optional':'Optional',
    'Solar':'Solar','Solaranlage':'Solar system','Netz':'Grid','Stromnetz':'Grid','Batterie':'Battery','Haus':'Home',
    'Zusammenfassung':'Summary','Fertigstellung':'Finish','Verbraucher':'Consumers','Weitere Speicher':'Additional batteries',
    'Wähle den Sensor, der die aktuelle Erzeugung der PV-Anlage in Watt anzeigt.':'Select the sensor that reports the PV system’s current power generation in watts.',
    'Wähle den Sensor, der den aktuellen Strombezug aus dem Netz in Watt anzeigt.':'Select the sensor that reports current grid import in watts.',
    'Aktueller Wert':'Current value','— Zurück':'— Back','← Zurück':'← Back','Weiter →':'Next →','Fertig: alle Felder anzeigen':'Done: show all fields',
    '— nichts abziehen —':'— subtract nothing —','— keiner —':'— none —','— Sensor wählen —':'— select sensor —',
    '— Schalter oder Binärsensor wählen —':'— select switch or binary sensor —','Eigener Preis in Cent pro kWh (optional)':'Custom price in cents per kWh (optional)',
    'Vorzeichen umkehren (der Sensor meldet den Verbrauch negativ)':'Invert sign (the sensor reports consumption as negative)',
    'Von „Haus heute“ abziehen':'Subtract from “Home today”','Anzeigename':'Display name','Alle passenden Sensoren':'All matching sensors',
    'Statuskachel (EIN oder AUS): ':'Status tile (ON or OFF): ','Verbraucher hinzufügen:':'Add consumer:',
    '— nichts abziehen —':'— subtract nothing —','— nicht verwenden —':'— do not use —',
    'Differenz: abziehen (Sensor, W), z. B. Zähler 2 einer Zählerkaskade':'Subtract difference (sensor, W), e.g. meter 2 in a meter cascade',
    'Differenz: dazurechnen (Sensor, W, optional)':'Add difference (sensor, W, optional)',
    'CO₂-Intensität (g/kWh, z. B. Electricity Maps)':'CO₂ intensity (g/kWh, e.g. Electricity Maps)',
    'Tageswert heute (kWh)':'Today’s energy (kWh)','Name der Tageswert-Kachel (optional)':'Daily tile name (optional)',
    'Tageswert von „Haus heute“ abziehen':'Subtract daily value from “Home today”',
    'Tagesertrag zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)':'Daily yield excludes battery charging (hybrid inverter)',
    'Prognose (Leistung in W/kW oder Tagesprognose in kWh)':'Forecast (power in W/kW or daily forecast in kWh)',
    'Prognose morgen (kWh, z. B. Forecast.Solar)':'Tomorrow forecast (kWh, e.g. Forecast.Solar)',
    'Prognose übermorgen (kWh, optional)':'Day-after-tomorrow forecast (kWh, optional)',
    'Preis (Sensor oder Helfer, pro kWh)':'Price (sensor or helper, per kWh)','oder fester Preis (Cent pro kWh)':'or fixed price (cents per kWh)',
    'oder getrennt: Bezug aus dem Netz (Sensor, W)':'or separate grid import (sensor, W)',
    'oder getrennt: Einspeisung ins Netz (Sensor, W)':'or separate grid export (sensor, W)',
    'oder getrennt: Ladeleistung (Sensor)':'or separate charging power (sensor)',
    'oder getrennt: Entladeleistung (Sensor)':'or separate discharging power (sensor)',
    'Entladegrenze (Sensor oder Helfer, %)':'Discharge limit (sensor or helper, %)',
    'Maximalladung (Sensor oder Helfer, %)':'Maximum charge (sensor or helper, %)',
    'Hausverbrauch enthält die zweite Anlage nicht':'Home consumption excludes the second system',
    'Nur die größten Verbraucher zeigen (Anzahl)':'Show only the largest consumers (count)',
    'Klick auf die Batterie-Kachel öffnet':'Clicking the battery tile opens',
    'Geladen heute (kWh)':'Charged today (kWh)','Entladen heute (kWh)':'Discharged today (kWh)',
    'Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)':'Battery behind the meter (counted as a home device)',
    'Strompreis Bezug (Sensor, pro kWh)':'Grid import price (sensor, per kWh)',
    'Einspeisevergütung (Sensor, pro kWh)':'Feed-in tariff (sensor, per kWh)',
    'Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Large number on battery tile (only when solar flows through battery)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Battery self-consumption (sensor, optional)',
    'kWh je Liter (nur Öl, Standard 10)':'kWh per litre (oil only, default 10)',
    'Ohne Namen (nur der Wert)':'No name (value only)','Akzentfarbe (z. B. 34,197,94 oder #22c55e)':'Accent color (e.g. 34,197,94 or #22c55e)',
    'Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Calculate daily values from total meters (like the Energy dashboard)',
    'Warum?-Erklärung (? an Netz, Solar und Batterie)':'Why? explanation (? on grid, solar and battery)',
    'Läuft durch Speicher Nr. (0 = direkt ins Haus)':'Flows through battery no. (0 = directly to home)',
    'Größe der Beschriftungen (nur kleine Texte, Zahl z. B. 1,5)':'Label size (small text only, e.g. 1.5)',
    'Größe der Zahl über dem Haus (Faktor, z. B. 1,5)':'Size of number above home (factor, e.g. 1.5)',
    'Größe der Kachel':'Tile size','Wetter (Entität, zeigt das Himmelsband)':'Weather (entity, displays weather strip)',
    'Farbe der Zahl beim Haus':'Color of the number in the home tile','Auf Bildschirmhöhe skalieren':'Scale to screen height',
    'Zusatzwert (Sensor, z. B. Temperatur)':'Additional value (sensor, e.g. temperature)',
    'Ausgang ins Haus (bei Durchleitung und Entladung)':'Output to home (when passing through and discharging)',
    'Verbraucher der Gruppe':'Group consumers','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Individual items (up to 8, with name and power)',
    'Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Second grid meter (e.g. heat pump with its own meter)',
    'Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas or oil (separate tile, not counted as electricity)',
    'Öl (Anzeige in Litern)':'Oil (displayed in litres)','Wasser heute (Liter oder m³)':'Water today (litres or m³)',
    'PV-Leistung':'PV power','Anlagenleistung (kWp)':'System capacity (kWp)','Zusätzlich Watt je kWp anzeigen':'Show watts per kWp',
    'Sensor (Leistung)':'Power sensor','Sensor Ladestand (%)':'State of charge sensor (%)','Kapazität (kWh)':'Capacity (kWh)',
    'Bezug heute (kWh)':'Grid import today (kWh)','Einspeisung heute (kWh)':'Grid export today (kWh)',
    'Einzelverbraucher':'Individual consumers','Preise':'Prices','nicht gewählt':'not selected','keine':'none','berechnet':'calculated',
    'Alle passenden Sensoren':'All matching sensors','Vorschläge':'Suggestions','Eigene Auswahl':'Current selection',
    '— nicht verwenden —':'— do not use —',' (nicht gefunden)':' (not found)',' (optional)':' (optional)',
    'Wie am Gerät eingestellt (Standard)':'Use device setting (default)','Immer':'Always','Aus':'Off',
    'Normal':'Normal','Groß':'Large','Sehr groß':'Very large','Mittel':'Medium',
    'Deutsch':'German','Englisch':'English','Niederländisch':'Dutch','Französisch':'French',
    'Automatisch, wie Home Assistant (Standard)':'Automatic, same as Home Assistant (default)',
    'Titel':'Title','Anzeigename':'Display name','Symbol':'Icon','Name':'Name','Farbe':'Color',
    'Sensor':'Sensor','Leistung':'Power','Energie':'Energy','Temperatur':'Temperature','Wetter':'Weather',
    'Optional.':'Optional.','Ja':'Yes','Nein':'No','Aktiv':'Enabled','Inaktiv':'Disabled',
    'Textgröße':'Text size','Animationen':'Animations','Kurzansicht':'Compact view',
    'Größe':'Size','Einheit':'Unit','Beschriftung':'Label','Hilfe':'Help'
  };
  const VI = {
    'Assistent':'Trình hướng dẫn','Alle Felder':'Tất cả trường','Formular wird geladen …':'Đang tải biểu mẫu…',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'Không thể tải biểu mẫu. Hãy dùng trình hướng dẫn hoặc YAML Editor.',
    'Weiter':'Tiếp theo','Zurück':'Quay lại','Fertig':'Hoàn tất','Überspringen':'Bỏ qua','Optional':'Tùy chọn',
    'Solar':'Điện mặt trời','Solaranlage':'Hệ thống điện mặt trời','Netz':'Điện lưới','Stromnetz':'Điện lưới','Batterie':'Bộ lưu trữ','Haus':'Nhà',
    'Zusammenfassung':'Tổng kết','Verbraucher':'Thiết bị tiêu thụ','Weitere Speicher':'Các bộ lưu trữ bổ sung',
    'Differenz: abziehen (Sensor, W), z. B. Zähler 2 einer Zählerkaskade':'Trừ chênh lệch (cảm biến W), ví dụ công tơ thứ hai',
    'Differenz: dazurechnen (Sensor, W, optional)':'Cộng thêm chênh lệch (cảm biến W, không bắt buộc)',
    'CO₂-Intensität (g/kWh, z. B. Electricity Maps)':'Cường độ CO₂ (g/kWh, ví dụ Electricity Maps)',
    'Tageswert heute (kWh)':'Điện năng hôm nay (kWh)','Name der Tageswert-Kachel (optional)':'Tên ô điện năng ngày (không bắt buộc)',
    'Tageswert von „Haus heute“ abziehen':'Trừ điện năng ngày khỏi “Điện nhà hôm nay”',
    'Tagesertrag zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)':'Sản lượng ngày không tính phần sạc pin (inverter hybrid)',
    'Prognose (Leistung in W/kW oder Tagesprognose in kWh)':'Dự báo (công suất W/kW hoặc sản lượng ngày kWh)',
    'Prognose morgen (kWh, z. B. Forecast.Solar)':'Dự báo ngày mai (kWh, ví dụ Forecast.Solar)',
    'Prognose übermorgen (kWh, optional)':'Dự báo ngày kia (kWh, không bắt buộc)',
    'Preis (Sensor oder Helfer, pro kWh)':'Giá điện (cảm biến hoặc helper, mỗi kWh)','oder fester Preis (Cent pro kWh)':'hoặc giá cố định (cent/kWh)',
    'oder getrennt: Bezug aus dem Netz (Sensor, W)':'hoặc cảm biến công suất lấy điện lưới riêng (W)',
    'oder getrennt: Einspeisung ins Netz (Sensor, W)':'hoặc cảm biến công suất phát lên lưới riêng (W)',
    'oder getrennt: Ladeleistung (Sensor)':'hoặc cảm biến công suất sạc riêng','oder getrennt: Entladeleistung (Sensor)':'hoặc cảm biến công suất xả riêng',
    'Entladegrenze (Sensor oder Helfer, %)':'Ngưỡng xả (cảm biến hoặc helper, %)',
    'Maximalladung (Sensor oder Helfer, %)':'Mức sạc tối đa (cảm biến hoặc helper, %)',
    'Hausverbrauch enthält die zweite Anlage nicht':'Điện tiêu thụ nhà không bao gồm hệ thống thứ hai',
    'Nur die größten Verbraucher zeigen (Anzahl)':'Chỉ hiển thị các thiết bị tiêu thụ lớn nhất (số lượng)',
    'Klick auf die Batterie-Kachel öffnet':'Nhấn ô pin để mở',
    'Geladen heute (kWh)':'Sạc hôm nay (kWh)','Entladen heute (kWh)':'Xả hôm nay (kWh)',
    'Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)':'Pin sau công tơ (được tính như thiết bị trong nhà)',
    'Strompreis Bezug (Sensor, pro kWh)':'Giá điện mua vào (cảm biến, mỗi kWh)',
    'Einspeisevergütung (Sensor, pro kWh)':'Giá bán điện lên lưới (cảm biến, mỗi kWh)',
    'Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Số lớn trên ô pin (chỉ khi điện mặt trời đi qua pin)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Điện tự dùng của pin (cảm biến, không bắt buộc)',
    'kWh je Liter (nur Öl, Standard 10)':'kWh mỗi lít (chỉ dầu, mặc định 10)',
    'Ohne Namen (nur der Wert)':'Không có tên (chỉ hiển thị giá trị)','Akzentfarbe (z. B. 34,197,94 oder #22c55e)':'Màu nhấn (ví dụ 34,197,94 hoặc #22c55e)',
    'Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Tính điện năng ngày từ công tơ tổng (như Energy Dashboard)',
    'Warum?-Erklärung (? an Netz, Solar und Batterie)':'Giải thích “Tại sao?” (? ở điện lưới, mặt trời và pin)',
    'Läuft durch Speicher Nr. (0 = direkt ins Haus)':'Đi qua pin số (0 = trực tiếp vào nhà)',
    'Größe der Beschriftungen (nur kleine Texte, Zahl z. B. 1,5)':'Cỡ nhãn (chỉ chữ nhỏ, ví dụ 1,5)',
    'Größe der Zahl über dem Haus (Faktor, z. B. 1,5)':'Cỡ số phía trên nhà (hệ số, ví dụ 1,5)',
    'Größe der Kachel':'Kích thước ô','Wetter (Entität, zeigt das Himmelsband)':'Thời tiết (thực thể, hiển thị dải thời tiết)',
    'Farbe der Zahl beim Haus':'Màu số ở ô nhà','Auf Bildschirmhöhe skalieren':'Co giãn theo chiều cao màn hình',
    'Zusatzwert (Sensor, z. B. Temperatur)':'Giá trị phụ (cảm biến, ví dụ nhiệt độ)',
    'Ausgang ins Haus (bei Durchleitung und Entladung)':'Công suất đầu ra vào nhà (khi truyền qua và xả)',
    'Verbraucher der Gruppe':'Thiết bị tiêu thụ trong nhóm','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Thiết bị riêng lẻ (tối đa 8, có tên và công suất)',
    'Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Công tơ điện lưới thứ hai (ví dụ máy bơm nhiệt có công tơ riêng)',
    'Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas hoặc dầu (ô riêng, không tính vào điện)',
    'Öl (Anzeige in Litern)':'Dầu (hiển thị theo lít)','Wasser heute (Liter oder m³)':'Nước hôm nay (lít hoặc m³)',
    'Aktueller Wert':'Giá trị hiện tại','Weiter →':'Tiếp theo →','Fertig: alle Felder anzeigen':'Hoàn tất: hiển thị tất cả trường',
    '— nichts abziehen —':'— không trừ gì —','— keiner —':'— không có —','— Sensor wählen —':'— chọn cảm biến —',
    '— Schalter oder Binärsensor wählen —':'— chọn công tắc hoặc cảm biến nhị phân —',
    'Eigener Preis in Cent pro kWh (optional)':'Giá riêng (cent/kWh, không bắt buộc)',
    'Vorzeichen umkehren (der Sensor meldet den Verbrauch negativ)':'Đảo dấu (cảm biến báo mức tiêu thụ âm)',
    'Von „Haus heute“ abziehen':'Trừ khỏi mục “Điện nhà hôm nay”','Statuskachel (EIN oder AUS): ':'Ô trạng thái (BẬT hoặc TẮT): ',
    'Verbraucher hinzufügen:':'Thêm thiết bị tiêu thụ:','PV-Leistung':'Công suất PV','Anlagenleistung (kWp)':'Công suất hệ thống (kWp)','Zusätzlich Watt je kWp anzeigen':'Hiển thị thêm W trên mỗi kWp',
    'Kapazität (kWh)':'Dung lượng (kWh)','Einzelverbraucher':'Thiết bị tiêu thụ riêng lẻ','Preise':'Giá điện',
    'nicht gewählt':'chưa chọn','keine':'không có','berechnet':'tự tính',
    'Alle passenden Sensoren':'Tất cả cảm biến phù hợp','Vorschläge':'Đề xuất','Eigene Auswahl':'Lựa chọn hiện tại',
    '— nicht verwenden —':'— không sử dụng —',' (nicht gefunden)':' (không tìm thấy)',' (optional)':' (không bắt buộc)',
    'Wie am Gerät eingestellt (Standard)':'Theo cài đặt thiết bị (mặc định)','Immer':'Luôn bật','Aus':'Tắt',
    'Normal':'Bình thường','Groß':'Lớn','Sehr groß':'Rất lớn','Mittel':'Trung bình',
    'Deutsch':'Tiếng Đức','Englisch':'Tiếng Anh','Niederländisch':'Tiếng Hà Lan','Französisch':'Tiếng Pháp',
    'Automatisch, wie Home Assistant (Standard)':'Tự động theo Home Assistant (mặc định)',
    'Titel':'Tiêu đề','Anzeigename':'Tên hiển thị','Symbol':'Biểu tượng','Name':'Tên','Farbe':'Màu sắc',
    'Sensor':'Cảm biến','Leistung':'Công suất','Energie':'Năng lượng','Temperatur':'Nhiệt độ','Wetter':'Thời tiết',
    'Ja':'Có','Nein':'Không','Aktiv':'Bật','Inaktiv':'Tắt','Textgröße':'Cỡ chữ','Animationen':'Hiệu ứng','Kurzansicht':'Chế độ gọn',
    'Größe':'Kích thước','Einheit':'Đơn vị','Beschriftung':'Nhãn','Hilfe':'Trợ giúp'
  };
  // Vollständige Bezeichnungen des Energiefluss-Editors (Schema, Auswahlfelder und Assistent).
  Object.assign(EN, {
    'Beschriftungen (sonst grau)':'Labels (otherwise grey)','Werte und Titel':'Values and titles','Sensor (Leistung)':'Sensor (power)',
    'Anteil fossiler Energie (%)':'Fossil energy share (%)','Zusatzwert anzeigen als':'Display additional value as','Sensor Lade-/Entladeleistung':'Charge/discharge power sensor',
    'Sensor Ladestand (%)':'State of charge sensor (%)','Linien zu den Verbrauchern':'Lines to consumers','Kachel "Nicht erfasst" ausblenden':'Hide the “Unassigned” tile',
    'Ruhende Verbraucher ausblenden (unter „Aktiv ab“)':'Hide inactive consumers (below “Active above”)','Ausblenden erst nach (Sekunden, Standard 30)':'Hide after (seconds, default 30)',
    'Kachel "Nicht erfasst" auch bei einzelnen Verbrauchern ohne Gruppen zeigen':'Show “Unassigned” tile for individual consumers without groups',
    'Kachel "Nicht erfasst" erst ab (%)':'Show “Unassigned” tile from (%)','oder feste Entladegrenze (%)':'or fixed discharge limit (%)',
    'oder feste Maximalladung (%)':'or fixed maximum charge (%)','Ladestand anzeigen als':'Display state of charge as',
    'Ausgangsleistung ins Haus (Sensor, nur für Speicher mit angeschlossenen Modulen, z. B. Anker Solarbank „AC-Hausabgabe“)':'Output power to home (sensor; for batteries with connected solar modules, e.g. Anker Solarbank “AC home output”)',
    'Solar läuft durch den Speicher (z. B. Marstek B2500, Anker Solarbank)':'Solar flows through the battery (e.g. Marstek B2500, Anker Solarbank)',
    'Temperatur (Sensor, optional)':'Temperature (sensor, optional)','Preise nach Uhrzeit (Liste, siehe Assistent)':'Time-based prices (list; see wizard)',
    'Sprache der Karte':'Card display language','Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Large number on battery tile (only with “Solar flows through battery”)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Battery self-consumption (sensor, optional)','Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Calculate daily values from total meters (like the Energy dashboard)',
    'Uhr anzeigen':'Show clock','Prognose heute: in der Solar-Kachel (Kurzansicht)':'Today’s forecast in the solar tile (compact view)',
    'Prognose heute: unten neben morgen und übermorgen (ausführliche Ansicht)':'Today’s forecast below, beside tomorrow and the day after (detailed view)',
    'Alarm (Sensor, schaltet die Kachel rot)':'Alarm (sensor; turns tile red)','Warnung ab (Wert wird gelb)':'Warning above (value turns yellow)',
    'Warnung unter (Wert wird gelb)':'Warning below (value turns yellow)','Größe der Kachel':'Tile size',
    'Wetter (Entität, zeigt das Himmelsband)':'Weather (entity; displays weather strip)','Farbe der Zahl beim Haus':'Color of the number in the home tile',
    'Netz-Kachel: Seite':'Grid tile: side','Verbraucher: Anteil am Hausverbrauch in % anzeigen':'Consumers: show share of home consumption (%)',
    'Batterie: Ladestand in % neben der Leistung anzeigen':'Battery: show state of charge (%) beside power','Darstellung':'Appearance',
    'Haus in der 3D-Ansicht':'House in 3D view','Kurzansicht (kompakt)':'Compact view','Leistung immer in Watt (nie kW)':'Always show power in watts (never kW)',
    'Gruppen pro Reihe (leer = alle nebeneinander)':'Groups per row (blank = all side by side)','Aktiv ab (W, Standard 10)':'Active above (W, default 10)',
    'Auf Bildschirmhöhe skalieren':'Scale to screen height','Dachfarbe in der 3D-Ansicht':'Roof color in 3D view',
    'Reihenfolge der Geräte in Gruppen':'Order of devices in groups','Nachkommastellen bei kWh (leer = automatisch)':'Decimal places for kWh (blank = automatic)',
    'Weiter-Schaltfläche: Pfad (z. B. /lovelace/geraete)':'Next button: path (e.g. /lovelace/devices)','Weiter-Schaltfläche: Text':'Next button: text',
    'Name vor dem Zusatzwert (z. B. SoC eAuto)':'Name before additional value (e.g. EV SoC)','Gruppe: Name der Zeile Rest (nur mit Gesamtsensor)':'Group: name of remaining row (only with total sensor)',
    'Farbe (z. B. #a78bfa)':'Color (e.g. #a78bfa)','Logo (Bild-URL, ersetzt das Symbol)':'Logo (image URL; replaces icon)',
    'Akkuleistung (Standard)':'Battery power (default)','Ausgang ins Haus (bei Durchleitung und Entladung)':'Output to home (during pass-through and discharge)',
    'Aus: Solar speist das Haus (Standard)':'Off: solar supplies the home (default)','Direkt: Solar läuft durch den Speicher (braucht die Ausgangsleistung)':'Direct: solar flows through the battery (requires output power)',
    'Links, unter Solar (Standard)':'Left, below solar (default)','Rechts neben dem Haus (spart Höhe)':'Right beside the home (saves height)',
    'Standard (Türkis)':'Default (teal)','Nach Autarkie (grün bei 100 %, gelb ab 50 %, sonst rot)':'By self-sufficiency (green at 100%, yellow from 50%, otherwise red)',
    'Farbe der größten Quelle (PV gelb, Speicher blau, Netz rot)':'Color of largest source (PV yellow, battery blue, grid red)',
    'Flach: Kacheln und Ring (Standard)':'Flat: tiles and ring (default)','3D: Haus, Solar, Netz und Speicher als Objekte':'3D: home, solar, grid and battery as objects',
    'Satteldach (Standard)':'Pitched roof (default)','Flachdach':'Flat roof','Aus: ausführliche Ansicht (Standard)':'Off: detailed view (default)',
    'Nur auf dem Handy':'Mobile only','Doppelt (2, auch die Zahlen in den Kacheln)':'Double (2; including tile numbers)','Dreifach (3)':'Triple (3)',
    'Wie am Gerät eingestellt (Standard)':'As set on device (default)','Immer, auch bei "Bewegung reduzieren"':'Always, even when “Reduce motion” is enabled',
    'Aus (spart Rechenleistung, z. B. ältere Wandtablets)':'Off (saves processing power, e.g. on older wall tablets)',
    'Eine Linie je Gerät oder Gruppe (Standard)':'One line per device or group (default)','Eine Sammel-Linie zum ganzen Verbraucherbereich':'One combined line for all consumers',
    'Wie eingetragen (Standard)':'As configured (default)','Nach Leistung, aktive Geräte oben':'By power, active devices first',
    'Solar läuft durch den Speicher':'Solar flows through battery','Zusatzwerte':'Additional values','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Individual strings (up to 8, with name and power)',
    'Zusatzwerte (bis zu 6, z. B. Spannung, Strom, Temperatur)':'Additional values (up to 6, e.g. voltage, current, temperature)',
    'Zweite Solaranlage (z. B. Balkonkraftwerk)':'Second solar system (e.g. balcony solar)','Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Second grid meter (e.g. heat pump with its own meter)',
    'Weitere Speicher (2. bis 5.)':'Additional batteries (2–5)','Haus (optional)':'Home (optional)','Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas or oil (separate tile; not counted as electricity)',
    'Wasser (eigene Kachel)':'Water (separate tile)','Zweiter Wasserzähler (eigene Kachel, z. B. Zisterne)':'Second water meter (separate tile, e.g. cistern)',
    'Dritter Wasserzähler (eigene Kachel)':'Third water meter (separate tile)','Einzelverbraucher (bis zu 30)':'Individual consumers (up to 30)','Gruppen (bis zu 10)':'Groups (up to 10)',
    'Farben (z. B. #22c55e)':'Colors (e.g. #22c55e)','Flach':'Flat','Gas (Standard)':'Gas (default)','Öl (Anzeige in Litern)':'Oil (displayed in litres)',
    'Zahl (Standard)':'Number (default)','Status: EIN, AUS oder Unbekannt':'Status: ON, OFF or unknown','Normal (Standard)':'Normal (default)',
    'Mittel (eine Spalte, größere Zahl)':'Medium (one column, larger number)','Groß (breite Kachel mit großer Zahl)':'Large (wide tile with large number)',
    'Verlauf der Lade-/Entladeleistung (Standard)':'Charge/discharge power history (default)','Verlauf des Ladestands in %':'State of charge history (%)',
    'Ladestand der Batterie (Standard)':'Battery state of charge (default)','Nutzbarer Anteil (0 % = Entladegrenze)':'Usable portion (0% = discharge limit)',
    'Ziegelrot (Standard)':'Brick red (default)','Anthrazit':'Anthracite','Schwarz':'Black','Grau':'Grey','Braun':'Brown','Grün':'Green','Blau':'Blue',
    'Wähle den Sensor, der die aktuelle Erzeugung der PV-Anlage in Watt anzeigt.':'Select the sensor that reports the PV system’s current power generation in watts.',
    'Wähle den Sensor, der den aktuellen Strombezug aus dem Netz in Watt anzeigt.':'Select the sensor that reports current grid import in watts.',
    'Wähle den Sensor, der die aktuelle Einspeisung ins Netz in Watt anzeigt.':'Select the sensor that reports current grid export in watts.',
    'Wähle den Sensor, der die aktuelle Lade-/Entladeleistung der Batterie in Watt anzeigt.':'Select the sensor that reports the battery’s current charge/discharge power in watts.',
    'Optional. Legt die Sprache der Kartenanzeige fest. Standardmäßig folgt die Karte der Home-Assistant-Profilsprache. Der Editor folgt immer automatisch der Home-Assistant-Profilsprache.':'Optional. Sets the language shown on the card. By default, the card follows your Home Assistant profile language. The editor always follows the Home Assistant profile language.',
    'Optional. Zeigt an der Netz-, der Solar- und der Batterie-Kachel ein „?“. Ein Tipp erklärt in einfachem Deutsch, woher der Netzbezug oder die Einspeisung kommt, warum Solar gerade so viel oder so wenig liefert und was die Batterie gerade tut oder warum sie nichts tut. Je mehr Verbraucher in der Karte stehen, desto genauer wird die Erklärung. Nur an einer Kachel: im YAML-Editor `why: [grid]`, `why: [pv]` oder `why: [battery]`.':'Optional. Adds a “?” to the grid, solar and battery tiles. Tap it to learn why power is being imported or exported, why solar output is high or low, and what the battery is doing. More configured consumers make the explanation more accurate. To show it on one tile only, use `why: [grid]`, `why: [pv]` or `why: [battery]` in YAML.',
    'Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank: PV 2 läuft durch den Speicher, nicht direkt ins Haus. Nummer des Speichers wie in den Kacheln (1 = main storage unit, 2 = first additional storage unit …). Der Speicher braucht „Ausgangsleistung ins Haus“ (AC-Abgabe) und gilt als hinter dem Zähler.':'For batteries with their own solar modules, such as Anker SOLIX Solarbank: PV 2 flows through the battery instead of directly to the home. Use the battery number shown on the tiles (1 = Battery, 2 = first item under Additional batteries). The battery needs “Output power to home” (AC output) and is treated as behind-the-meter storage.',
    'AC-Leistung, die der Speicher aus dem Hausnetz zieht (bei Anker: „Netzbezugsleistung“). Ohne Angabe gilt 0.':'AC power drawn by the battery from the home electrical system (called “Grid input power” on Anker). Defaults to 0 if omitted.',
    'Optional. Vergrößert nur die kleinen Texte (Namen, Zusatzwerte, Beschriftungen) und lässt die Zahlen in den Kacheln, wie sie sind. Gut, wenn die Karte auf einen Bildschirm passen soll, die Beschriftungen aber zu klein sind. Beispiel: 1,5. Gilt vor der Textgröße.':'Optional. Enlarges only small text (names, additional values and labels), leaving tile numbers unchanged. Useful when the card must fit on one screen but labels are too small. Example: 1.5. Applied before the text size setting.',
    'Normal, Groß, Sehr groß oder eine Zahl (zum Beispiel 2 oder 1,5). Eine Zahl vergrößert auch die Zahlen in den Kacheln. Wenn die Karte dadurch zu hoch wird, schalte „Auf Bildschirmhöhe skalieren“ aus.':'Choose Normal, Large, Very large or a number (e.g. 2 or 1.5). A numeric value also enlarges tile numbers. If the card becomes too tall, turn off “Scale to screen height”.',
    'Zeigt unter der Kopfzeile ein Band mit dem Wetter des Tages (24 Stunden), dazu Temperatur sowie Sonnenaufgang und -untergang. Die Stundenwerte brauchen eine Wetter-Integration mit Vorhersage, zum Beispiel Met.no oder Deutscher Wetterdienst. Im YAML-Editor schaltet weather: auto die erste vorhandene Wetter-Entität ein.':'Displays a 24-hour weather strip below the header, including temperature, sunrise and sunset. Hourly values require a weather integration with forecasts, such as Met.no. In YAML, `weather: auto` selects the first available weather entity.',
    'Eigene Farben als #hex (zum Beispiel #22c55e) oder r,g,b. Leere Felder behalten die Standardfarbe. Batterie lädt und Batterie entlädt lassen sich getrennt einfärben.':'Set custom colors as #hex (e.g. #22c55e) or r,g,b. Empty fields keep the default color. Battery charging and discharging can use separate colors.',
    'Frei wählbare Zusatzwerte in dieser Kachel, zum Beispiel Spannung, Strom und Temperatur eines Wechselrichters. Jeder Eintrag braucht einen Sensor. Name und Einheit sind optional, ohne Angabe nimmt die Karte die des Sensors. Mit Warnung ab oder Warnung unter wird der Wert gelb.':'Add custom values to this tile, such as inverter voltage, current and temperature. Each entry needs a sensor. Name and unit are optional; if omitted, the sensor’s values are used. “Warning above” and “Warning below” turn the value yellow.',
    'Optional. Ein Sensor, der einen Fehler meldet, zum Beispiel der Alarm oder Status des Wechselrichters. Bei einem Alarm erscheint in der Kachel ein roter Hinweis. Als Alarm gilt jeder Zustand außer off, ok, normal, none, false, idle und 0. Eigene Zustände (ok oder on) stellst du im YAML-Editor ein.':'Optional. A sensor that reports a fault, such as the inverter alarm or status. An alarm displays a red warning on the tile. Any state other than off, ok, normal, none, false, idle and 0 is treated as an alarm. Custom states (ok or on) can be configured in YAML.',
    'Abfallkalender, Überschussvorschläge und Netzalarm stellst du im YAML-Editor ein.':'Configure waste collection calendars, surplus suggestions and grid alarms in the YAML editor.',
    'Optional. Trage bei den Tageswerten (Bezug, Einspeisung, Ertrag, Batterie) Gesamtzähler ein, auch in Wh. Die Karte rechnet den Wert von heute selbst, aus der Langzeitstatistik.':'Optional. Enter total meters for daily values (import, export, yield and battery), including Wh meters. The card calculates today’s value from long-term statistics.'
  });
  Object.assign(VI, {
    'Beschriftungen (sonst grau)':'Nhãn (nếu không sẽ màu xám)','Werte und Titel':'Giá trị và tiêu đề','Sensor (Leistung)':'Cảm biến (công suất)',
    'Anteil fossiler Energie (%)':'Tỷ lệ năng lượng hóa thạch (%)','Zusatzwert anzeigen als':'Hiển thị giá trị phụ dưới dạng','Sensor Lade-/Entladeleistung':'Cảm biến công suất sạc/xả',
    'Sensor Ladestand (%)':'Cảm biến mức pin (%)','Linien zu den Verbrauchern':'Đường nối đến thiết bị tiêu thụ','Kachel "Nicht erfasst" ausblenden':'Ẩn ô “Chưa phân bổ”',
    'Ruhende Verbraucher ausblenden (unter „Aktiv ab“)':'Ẩn thiết bị không hoạt động (dưới ngưỡng “Hoạt động từ”)','Ausblenden erst nach (Sekunden, Standard 30)':'Chỉ ẩn sau (giây, mặc định 30)',
    'Kachel "Nicht erfasst" auch bei einzelnen Verbrauchern ohne Gruppen zeigen':'Hiển thị ô “Chưa phân bổ” cả khi thiết bị không thuộc nhóm',
    'Kachel "Nicht erfasst" erst ab (%)':'Chỉ hiện ô “Chưa phân bổ” từ (%)','oder feste Entladegrenze (%)':'hoặc ngưỡng xả cố định (%)',
    'oder feste Maximalladung (%)':'hoặc mức sạc tối đa cố định (%)','Ladestand anzeigen als':'Hiển thị mức pin dưới dạng',
    'Ausgangsleistung ins Haus (Sensor, nur für Speicher mit angeschlossenen Modulen, z. B. Anker Solarbank „AC-Hausabgabe“)':'Công suất đầu ra cấp cho nhà (cảm biến; dành cho pin có tấm PV riêng, ví dụ Anker Solarbank “AC-Hausabgabe”)',
    'Solar läuft durch den Speicher (z. B. Marstek B2500, Anker Solarbank)':'Điện mặt trời đi qua pin lưu trữ (ví dụ Marstek B2500, Anker Solarbank)',
    'Temperatur (Sensor, optional)':'Nhiệt độ (cảm biến, không bắt buộc)','Preise nach Uhrzeit (Liste, siehe Assistent)':'Giá điện theo khung giờ (danh sách, xem trình hướng dẫn)',
    'Sprache der Karte':'Ngôn ngữ hiển thị của thẻ','Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Số lớn trên ô pin (chỉ khi điện mặt trời đi qua pin)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Điện tự dùng của pin (cảm biến, không bắt buộc)','Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Tính điện năng ngày từ công tơ tổng (như Energy Dashboard)',
    'Uhr anzeigen':'Hiển thị đồng hồ','Prognose heute: in der Solar-Kachel (Kurzansicht)':'Dự báo hôm nay: trong ô điện mặt trời (chế độ gọn)',
    'Prognose heute: unten neben morgen und übermorgen (ausführliche Ansicht)':'Dự báo hôm nay: bên dưới, cạnh dự báo ngày mai và ngày kia (chế độ đầy đủ)',
    'Alarm (Sensor, schaltet die Kachel rot)':'Cảnh báo (cảm biến, chuyển ô sang màu đỏ)','Warnung ab (Wert wird gelb)':'Cảnh báo khi vượt mức (giá trị chuyển vàng)',
    'Warnung unter (Wert wird gelb)':'Cảnh báo khi thấp hơn (giá trị chuyển vàng)','Größe der Kachel':'Kích thước ô',
    'Wetter (Entität, zeigt das Himmelsband)':'Thời tiết (thực thể, hiển thị dải thời tiết)','Farbe der Zahl beim Haus':'Màu số trong ô nhà',
    'Netz-Kachel: Seite':'Vị trí ô điện lưới','Verbraucher: Anteil am Hausverbrauch in % anzeigen':'Thiết bị tiêu thụ: hiển thị tỷ lệ % trong điện tiêu thụ nhà',
    'Batterie: Ladestand in % neben der Leistung anzeigen':'Pin: hiển thị mức pin (%) cạnh công suất','Darstellung':'Kiểu hiển thị',
    'Haus in der 3D-Ansicht':'Ngôi nhà trong chế độ 3D','Kurzansicht (kompakt)':'Chế độ xem gọn','Leistung immer in Watt (nie kW)':'Luôn hiển thị công suất bằng watt (không đổi sang kW)',
    'Gruppen pro Reihe (leer = alle nebeneinander)':'Số nhóm mỗi hàng (để trống = cùng một hàng)','Aktiv ab (W, Standard 10)':'Ngưỡng hoạt động từ (W, mặc định 10)',
    'Auf Bildschirmhöhe skalieren':'Co giãn theo chiều cao màn hình','Dachfarbe in der 3D-Ansicht':'Màu mái nhà trong chế độ 3D',
    'Reihenfolge der Geräte in Gruppen':'Thứ tự thiết bị trong nhóm','Nachkommastellen bei kWh (leer = automatisch)':'Số chữ số thập phân của kWh (để trống = tự động)',
    'Weiter-Schaltfläche: Pfad (z. B. /lovelace/geraete)':'Nút tiếp theo: đường dẫn (ví dụ /lovelace/devices)','Weiter-Schaltfläche: Text':'Nút tiếp theo: nội dung',
    'Name vor dem Zusatzwert (z. B. SoC eAuto)':'Tên đứng trước giá trị phụ (ví dụ SoC xe điện)','Gruppe: Name der Zeile Rest (nur mit Gesamtsensor)':'Nhóm: tên dòng phần còn lại (chỉ khi có cảm biến tổng)',
    'Farbe (z. B. #a78bfa)':'Màu sắc (ví dụ #a78bfa)','Logo (Bild-URL, ersetzt das Symbol)':'Logo (URL hình ảnh, thay thế biểu tượng)',
    'Akkuleistung (Standard)':'Công suất pin (mặc định)','Ausgang ins Haus (bei Durchleitung und Entladung)':'Đầu ra cấp cho nhà (khi truyền qua và xả)',
    'Aus: Solar speist das Haus (Standard)':'Tắt: điện mặt trời cấp trực tiếp cho nhà (mặc định)','Direkt: Solar läuft durch den Speicher (braucht die Ausgangsleistung)':'Trực tiếp: điện mặt trời đi qua pin (cần cảm biến công suất đầu ra)',
    'Links, unter Solar (Standard)':'Bên trái, dưới điện mặt trời (mặc định)','Rechts neben dem Haus (spart Höhe)':'Bên phải ngôi nhà (tiết kiệm chiều cao)',
    'Standard (Türkis)':'Mặc định (xanh ngọc)','Nach Autarkie (grün bei 100 %, gelb ab 50 %, sonst rot)':'Theo mức tự chủ (xanh lá ở 100%, vàng từ 50%, thấp hơn là đỏ)',
    'Farbe der größten Quelle (PV gelb, Speicher blau, Netz rot)':'Màu của nguồn lớn nhất (PV vàng, pin xanh dương, lưới đỏ)',
    'Flach: Kacheln und Ring (Standard)':'Phẳng: các ô và vòng tròn (mặc định)','3D: Haus, Solar, Netz und Speicher als Objekte':'3D: nhà, điện mặt trời, điện lưới và pin dưới dạng vật thể',
    'Satteldach (Standard)':'Mái dốc (mặc định)','Flachdach':'Mái bằng','Aus: ausführliche Ansicht (Standard)':'Tắt: chế độ xem đầy đủ (mặc định)',
    'Nur auf dem Handy':'Chỉ trên điện thoại','Doppelt (2, auch die Zahlen in den Kacheln)':'Gấp đôi (2, cả số trong các ô)','Dreifach (3)':'Gấp ba (3)',
    'Wie am Gerät eingestellt (Standard)':'Theo cài đặt thiết bị (mặc định)','Immer, auch bei "Bewegung reduzieren"':'Luôn bật, kể cả khi bật “Giảm chuyển động”',
    'Aus (spart Rechenleistung, z. B. ältere Wandtablets)':'Tắt (tiết kiệm tài nguyên, ví dụ tablet treo tường đời cũ)',
    'Eine Linie je Gerät oder Gruppe (Standard)':'Một đường cho mỗi thiết bị hoặc nhóm (mặc định)','Eine Sammel-Linie zum ganzen Verbraucherbereich':'Một đường tổng đến toàn bộ khu vực thiết bị tiêu thụ',
    'Wie eingetragen (Standard)':'Theo thứ tự đã nhập (mặc định)','Nach Leistung, aktive Geräte oben':'Theo công suất, thiết bị đang chạy ở trên',
    'Solar läuft durch den Speicher':'Điện mặt trời đi qua pin','Zusatzwerte':'Giá trị bổ sung','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Các chuỗi PV riêng (tối đa 8, có tên và công suất)',
    'Zusatzwerte (bis zu 6, z. B. Spannung, Strom, Temperatur)':'Giá trị bổ sung (tối đa 6, ví dụ điện áp, dòng điện, nhiệt độ)',
    'Zweite Solaranlage (z. B. Balkonkraftwerk)':'Hệ thống điện mặt trời thứ hai (ví dụ hệ thống ban công)','Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Công tơ điện lưới thứ hai (ví dụ bơm nhiệt có công tơ riêng)',
    'Weitere Speicher (2. bis 5.)':'Các bộ lưu trữ bổ sung (2–5)','Haus (optional)':'Điện tiêu thụ nhà (không bắt buộc)','Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas hoặc dầu (ô riêng, không tính vào điện)',
    'Wasser (eigene Kachel)':'Nước (ô riêng)','Zweiter Wasserzähler (eigene Kachel, z. B. Zisterne)':'Công tơ nước thứ hai (ô riêng, ví dụ bể chứa nước mưa)',
    'Dritter Wasserzähler (eigene Kachel)':'Công tơ nước thứ ba (ô riêng)','Einzelverbraucher (bis zu 30)':'Thiết bị tiêu thụ riêng lẻ (tối đa 30)','Gruppen (bis zu 10)':'Nhóm (tối đa 10)',
    'Farben (z. B. #22c55e)':'Màu sắc (ví dụ #22c55e)','Flach':'Phẳng','Gas (Standard)':'Gas (mặc định)','Öl (Anzeige in Litern)':'Dầu (hiển thị theo lít)',
    'Zahl (Standard)':'Số (mặc định)','Status: EIN, AUS oder Unbekannt':'Trạng thái: BẬT, TẮT hoặc không xác định','Normal (Standard)':'Bình thường (mặc định)',
    'Mittel (eine Spalte, größere Zahl)':'Trung bình (một cột, số lớn hơn)','Groß (breite Kachel mit großer Zahl)':'Lớn (ô rộng với số lớn)',
    'Verlauf der Lade-/Entladeleistung (Standard)':'Lịch sử công suất sạc/xả (mặc định)','Verlauf des Ladestands in %':'Lịch sử mức pin (%)',
    'Ladestand der Batterie (Standard)':'Mức pin (mặc định)','Nutzbarer Anteil (0 % = Entladegrenze)':'Dung lượng có thể sử dụng (0% = ngưỡng xả)',
    'Ziegelrot (Standard)':'Đỏ gạch (mặc định)','Anthrazit':'Xám than','Schwarz':'Đen','Grau':'Xám','Braun':'Nâu','Grün':'Xanh lá','Blau':'Xanh dương',
    'Optional. Legt die Sprache der Kartenanzeige fest. Standardmäßig folgt die Karte der Home-Assistant-Profilsprache. Der Editor folgt immer automatisch der Home-Assistant-Profilsprache.':'Không bắt buộc. Thiết lập ngôn ngữ hiển thị của thẻ. Mặc định thẻ dùng ngôn ngữ hồ sơ Home Assistant. Editor luôn tự động theo ngôn ngữ hồ sơ Home Assistant.',
    'Optional. Zeigt an der Netz-, der Solar- und der Batterie-Kachel ein „?“. Ein Tipp erklärt in einfachem Deutsch, woher der Netzbezug oder die Einspeisung kommt, warum Solar gerade so viel oder so wenig liefert und was die Batterie gerade tut oder warum sie nichts tut. Je mehr Verbraucher in der Karte stehen, desto genauer wird die Erklärung. Nur an einer Kachel: im YAML-Editor `why: [grid]`, `why: [pv]` oder `why: [battery]`.':'Không bắt buộc. Hiển thị dấu “?” ở ô điện lưới, điện mặt trời và pin. Chạm vào để biết vì sao đang mua/bán điện, vì sao PV phát nhiều hoặc ít và pin đang làm gì. Càng khai báo nhiều thiết bị tiêu thụ, giải thích càng chính xác. Muốn chỉ hiện ở một ô, dùng `why: [grid]`, `why: [pv]` hoặc `why: [battery]` trong YAML.',
    'Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank: PV 2 läuft durch den Speicher, nicht direkt ins Haus. Nummer des Speichers wie in den Kacheln (1 = Batterie, 2 = erster Eintrag unter Weitere Speicher …). Der Speicher braucht „Ausgangsleistung ins Haus“ (AC-Abgabe) und gilt als hinter dem Zähler.':'Dành cho bộ lưu trữ có tấm PV riêng, ví dụ Anker SOLIX Solarbank: PV 2 đi qua bộ lưu trữ thay vì cấp thẳng vào nhà. Dùng số thứ tự bộ lưu trữ như trên các ô (1 = bộ lưu trữ chính, 2 = bộ lưu trữ bổ sung đầu tiên). Thiết bị cần cảm biến “Công suất đầu ra cấp cho nhà” (AC output) và được tính là pin sau công tơ.',
    'AC-Leistung, die der Speicher aus dem Hausnetz zieht (bei Anker: „Netzbezugsleistung“). Ohne Angabe gilt 0.':'Công suất AC mà pin lấy từ điện trong nhà (Anker gọi là “Netzbezugsleistung”). Mặc định là 0 nếu không khai báo.',
    'Optional. Vergrößert nur die kleinen Texte (Namen, Zusatzwerte, Beschriftungen) und lässt die Zahlen in den Kacheln, wie sie sind. Gut, wenn die Karte auf einen Bildschirm passen soll, die Beschriftungen aber zu klein sind. Beispiel: 1,5. Gilt vor der Textgröße.':'Không bắt buộc. Chỉ phóng to chữ nhỏ (tên, giá trị bổ sung, nhãn), không thay đổi số trong các ô. Hữu ích khi cần hiển thị vừa màn hình nhưng nhãn quá nhỏ. Ví dụ: 1,5. Được áp dụng trước cỡ chữ.',
    'Normal, Groß, Sehr groß oder eine Zahl (zum Beispiel 2 oder 1,5). Eine Zahl vergrößert auch die Zahlen in den Kacheln. Wenn die Karte dadurch zu hoch wird, schalte „Auf Bildschirmhöhe skalieren“ aus.':'Chọn Bình thường, Lớn, Rất lớn hoặc nhập số (ví dụ 2 hoặc 1,5). Giá trị số cũng phóng to các số trong ô. Nếu thẻ quá cao, hãy tắt “Co giãn theo chiều cao màn hình”.',
    'Zeigt unter der Kopfzeile ein Band mit dem Wetter des Tages (24 Stunden), dazu Temperatur sowie Sonnenaufgang und -untergang. Die Stundenwerte brauchen eine Wetter-Integration mit Vorhersage, zum Beispiel Met.no oder Deutscher Wetterdienst. Im YAML-Editor schaltet weather: auto die erste vorhandene Wetter-Entität ein.':'Hiển thị dải thời tiết 24 giờ bên dưới tiêu đề, kèm nhiệt độ, giờ mặt trời mọc và lặn. Dữ liệu theo giờ cần tích hợp thời tiết có dự báo, ví dụ Met.no. Trong YAML, `weather: auto` sẽ chọn thực thể thời tiết đầu tiên.',
    'Eigene Farben als #hex (zum Beispiel #22c55e) oder r,g,b. Leere Felder behalten die Standardfarbe. Batterie lädt und Batterie entlädt lassen sich getrennt einfärben.':'Nhập màu riêng theo dạng #hex (ví dụ #22c55e) hoặc r,g,b. Để trống sẽ giữ màu mặc định. Có thể đặt màu riêng cho pin đang sạc và đang xả.',
    'Frei wählbare Zusatzwerte in dieser Kachel, zum Beispiel Spannung, Strom und Temperatur eines Wechselrichters. Jeder Eintrag braucht einen Sensor. Name und Einheit sind optional, ohne Angabe nimmt die Karte die des Sensors. Mit Warnung ab oder Warnung unter wird der Wert gelb.':'Thêm các giá trị tùy chọn vào ô này, ví dụ điện áp, dòng điện và nhiệt độ inverter. Mỗi mục cần một cảm biến. Tên và đơn vị không bắt buộc; nếu bỏ trống sẽ lấy từ cảm biến. “Cảnh báo khi vượt mức” hoặc “Cảnh báo khi thấp hơn” sẽ đổi giá trị sang màu vàng.',
    'Optional. Ein Sensor, der einen Fehler meldet, zum Beispiel der Alarm oder Status des Wechselrichters. Bei einem Alarm erscheint in der Kachel ein roter Hinweis. Als Alarm gilt jeder Zustand außer off, ok, normal, none, false, idle und 0. Eigene Zustände (ok oder on) stellst du im YAML-Editor ein.':'Không bắt buộc. Cảm biến báo lỗi, ví dụ cảnh báo hoặc trạng thái inverter. Khi có cảnh báo, ô sẽ hiện thông báo màu đỏ. Mọi trạng thái ngoài off, ok, normal, none, false, idle và 0 được xem là cảnh báo. Có thể cấu hình trạng thái riêng (ok hoặc on) trong YAML.',
    'Abfallkalender, Überschussvorschläge und Netzalarm stellst du im YAML-Editor ein.':'Lịch thu gom rác, đề xuất sử dụng điện dư và cảnh báo điện lưới được cấu hình trong YAML Editor.',
    'Optional. Trage bei den Tageswerten (Bezug, Einspeisung, Ertrag, Batterie) Gesamtzähler ein, auch in Wh. Die Karte rechnet den Wert von heute selbst, aus der Langzeitstatistik.':'Không bắt buộc. Với các giá trị ngày (mua điện, phát lên lưới, sản lượng PV, pin), hãy nhập cảm biến công tơ tổng, kể cả đơn vị Wh. Thẻ tự tính giá trị hôm nay từ thống kê dài hạn.'
  });


  Object.assign(EN, {
    'Leistung der Therme (W oder kW, optional)':'Boiler power (W or kW, optional)','Heizung heute (kWh oder m³)':'Heating today (kWh or m³)','Warmwasser heute (kWh oder m³)':'Hot water today (kWh or m³)','oder nur: Gas heute gesamt (kWh oder m³)':'or gas total today only (kWh or m³)','kWh je m³ (Brennwert × Zustandszahl, nur bei m³)':'kWh per m³ (calorific value × correction factor; only for m³)','Durchfluss (l/min oder m³/h, optional)':'Flow rate (l/min or m³/h, optional)',
    'Sehr groß (für Handy und Tablet)':'Very large (for phone and tablet)','Solar: Vorzeichen umkehren':'Solar: invert sign','Tagesertrag (kWh)':'Daily yield (kWh)','Tagesertrag zählt ohne Batterie-Ladung':'Daily yield excludes battery charging','Prognose heute (kWh oder Leistung in W/kW)':'Today’s forecast (kWh or power in W/kW)','Prognose morgen (kWh)':'Tomorrow’s forecast (kWh)','Prognose übermorgen (kWh)':'Day-after-tomorrow forecast (kWh)',
    'Zweite Anlage, z. B. Balkonkraftwerk (Leistung)':'Second solar system, e.g. balcony solar (power)','Name der zweiten Anlage':'Name of second solar system','Zweite Anlage: Vorzeichen umkehren':'Second system: invert sign','Tagesertrag der zweiten Anlage (kWh)':'Second system daily yield (kWh)','Zweite Anlage: Prognose heute (kWh oder Leistung in W/kW)':'Second system: today’s forecast (kWh or power in W/kW)','Zweite Anlage: Prognose morgen (kWh)':'Second system: tomorrow’s forecast (kWh)','Zweite Anlage: Prognose übermorgen (kWh)':'Second system: day-after-tomorrow forecast (kWh)','Zweite Anlage läuft durch Speicher Nr.':'Second system flows through battery no.','Netzleistung':'Grid power','Vorzeichen umkehren':'Invert sign','oder getrennt: Bezug aus dem Netz':'or separate grid import','oder getrennt: Einspeisung ins Netz':'or separate grid export','Netzbezug heute (kWh)':'Grid import today (kWh)','CO₂-Intensität (g/kWh)':'CO₂ intensity (g/kWh)','Zweiter Netzzähler, z. B. Wärmepumpe (Leistung in Watt)':'Second grid meter, e.g. heat pump (power in watts)','Name des zweiten Zählers':'Second meter name','Preis des zweiten Zählers (Sensor oder Helfer, pro kWh)':'Second meter price (sensor or helper, per kWh)',
    'Lade-/Entladeleistung':'Charge/discharge power','oder getrennt: Ladeleistung':'or separate charging power','oder getrennt: Entladeleistung':'or separate discharging power','Ladestand (%)':'State of charge (%)','Entladegrenze der Batterie (Sensor oder Helfer, %)':'Battery discharge limit (sensor or helper, %)','Maximalladung der Batterie (Sensor oder Helfer, %)':'Battery maximum charge (sensor or helper, %)','Speicher mit eigenen Solarmodulen (z. B. Marstek B2500, Anker Solarbank): Ausgangsleistung ins Haus':'Battery with its own solar modules (e.g. Marstek B2500, Anker Solarbank): output power to home','Laden und Entladen vertauschen (Vorzeichen umkehren)':'Swap charging and discharging (invert sign)','Speicher hinter dem Zähler':'Battery behind the meter',
    'Hausverbrauch':'Home consumption','Hausverbrauch heute (kWh)':'Home consumption today (kWh)','Gas: Leistung der Therme (W oder kW)':'Gas: boiler power (W or kW)','Gas: Heizung heute (kWh oder m³)':'Gas: heating today (kWh or m³)','Gas: Warmwasser heute (kWh oder m³)':'Gas: hot water today (kWh or m³)','Brennstoff':'Fuel','Öl (Anzeige in Litern, 1 Liter = 10 kWh)':'Oil (displayed in litres; 1 litre = 10 kWh)','Gas: kWh je m³':'Gas: kWh per m³','Wasser: Durchfluss (l/min oder m³/h)':'Water: flow rate (l/min or m³/h)','Wasser: Verbrauch heute (Liter oder m³)':'Water: consumption today (litres or m³)','Wasser: Name der Kachel':'Water: tile name','Zweiter Wasserzähler: Verbrauch heute (Liter oder m³)':'Second water meter: consumption today (litres or m³)','Zweiter Wasserzähler: Name':'Second water meter: name',
    'Kachel "Nicht erfasst" erst anzeigen ab (% vom Hausverbrauch)':'Show “Unassigned” tile only from (% of home consumption)','Gruppen pro Reihe':'Groups per row','Ruhende Verbraucher ausblenden':'Hide inactive consumers','Kachel "Nicht erfasst" zeigen':'Show “Unassigned” tile','Strompreis Bezug':'Grid import price','oder fester Strompreis (Cent pro kWh)':'or fixed electricity price (cents per kWh)','Preis nach Uhrzeit 1: von (ganze Stunde, 0 bis 24)':'Time-based price 1: from (whole hour, 0–24)','Preis nach Uhrzeit 1: bis (ganze Stunde, 0 bis 24)':'Time-based price 1: to (whole hour, 0–24)','Preis nach Uhrzeit 1: Cent pro kWh':'Time-based price 1: cents per kWh','Preis nach Uhrzeit 2: von (ganze Stunde, 0 bis 24)':'Time-based price 2: from (whole hour, 0–24)','Preis nach Uhrzeit 2: bis (ganze Stunde, 0 bis 24)':'Time-based price 2: to (whole hour, 0–24)','Preis nach Uhrzeit 2: Cent pro kWh':'Time-based price 2: cents per kWh','Preis nach Uhrzeit 3: von (ganze Stunde, 0 bis 24)':'Time-based price 3: from (whole hour, 0–24)','Preis nach Uhrzeit 3: bis (ganze Stunde, 0 bis 24)':'Time-based price 3: to (whole hour, 0–24)','Preis nach Uhrzeit 3: Cent pro kWh':'Time-based price 3: cents per kWh','Einspeisevergütung':'Feed-in tariff','oder feste Einspeisevergütung (Cent pro kWh)':'or fixed feed-in tariff (cents per kWh)','Farbschema':'Color scheme','Leistung immer in Watt anzeigen':'Always display power in watts','Verbraucher: Anteil am Hausverbrauch in %':'Consumers: share of home consumption (%)','Batterie: Ladestand in % neben der Leistung':'Battery: state of charge (%) beside power','Farbe des Haus-Symbols':'Home icon color','Größe der Zahl über dem Haus':'Size of number above the home','Größe von „Hausverbrauch“ unter der Zahl':'Size of “Home consumption” label below the number','Größe der Prozente über der Zahl':'Size of percentages above the number','Wetter (Himmelsband)':'Weather (weather strip)',
    'Batteriespeicher':'Battery storage','Noch mehr Speicher':'More batteries','Hausverbrauch':'Home consumption','Gas, Öl und Wasser (optional)':'Gas, oil and water (optional)','Strompreise (optional)':'Electricity prices (optional)','Farbschema':'Color scheme','Speicher':'Battery','Speicher 4/5':'Batteries 4/5','Gas/Wasser':'Gas/water','Aussehen':'Appearance',
    'Der Netzsensor zeigt Bezug und Einspeisung. Wenn später Bezug als Einspeisung angezeigt wird, setze "Vorzeichen umkehren".':'The grid sensor reports both import and export. If import is later shown as export, enable “Invert sign”.',
    'Anleitung: Electricity Maps':'Guide: Electricity Maps','Überspringen, wenn du keine Batterie hast.':'Skip if you do not have a battery.','Optional. Ohne Angabe wird der Verbrauch aus Solar, Netz und Batterie berechnet.':'Optional. If omitted, consumption is calculated from solar, grid and battery power.',
    'Mit Preisen zeigt die Karte Kosten und Ersparnis. Wähle Sensoren oder input_number-Helfer in Euro pro kWh.':'With prices configured, the card shows costs and savings. Select sensors or input_number helpers in euros per kWh.',
    'Dunkel ist die Voreinstellung. Mit "Automatisch" folgt die Karte dem hellen oder dunklen Design von Home Assistant, "Home Assistant" übernimmt dessen Farben.':'Dark is the default. “Automatic” follows the Home Assistant light or dark theme; “Home Assistant” uses its colors.'
  });
  Object.assign(VI, {
    'Leistung der Therme (W oder kW, optional)':'Công suất lò hơi (W hoặc kW, không bắt buộc)','Heizung heute (kWh oder m³)':'Sưởi ấm hôm nay (kWh hoặc m³)','Warmwasser heute (kWh oder m³)':'Nước nóng hôm nay (kWh hoặc m³)','oder nur: Gas heute gesamt (kWh oder m³)':'hoặc chỉ tổng gas hôm nay (kWh hoặc m³)','kWh je m³ (Brennwert × Zustandszahl, nur bei m³)':'kWh mỗi m³ (nhiệt trị × hệ số hiệu chỉnh; chỉ dùng với m³)','Durchfluss (l/min oder m³/h, optional)':'Lưu lượng (l/phút hoặc m³/giờ, không bắt buộc)',
    'Sehr groß (für Handy und Tablet)':'Rất lớn (cho điện thoại và máy tính bảng)','Solar: Vorzeichen umkehren':'Điện mặt trời: đảo dấu','Tagesertrag (kWh)':'Sản lượng hôm nay (kWh)','Tagesertrag zählt ohne Batterie-Ladung':'Sản lượng ngày không tính phần sạc pin','Prognose heute (kWh oder Leistung in W/kW)':'Dự báo hôm nay (kWh hoặc công suất W/kW)','Prognose morgen (kWh)':'Dự báo ngày mai (kWh)','Prognose übermorgen (kWh)':'Dự báo ngày kia (kWh)',
    'Zweite Anlage, z. B. Balkonkraftwerk (Leistung)':'Hệ thống thứ hai, ví dụ điện mặt trời ban công (công suất)','Name der zweiten Anlage':'Tên hệ thống thứ hai','Zweite Anlage: Vorzeichen umkehren':'Hệ thống thứ hai: đảo dấu','Tagesertrag der zweiten Anlage (kWh)':'Sản lượng ngày của hệ thống thứ hai (kWh)','Zweite Anlage: Prognose heute (kWh oder Leistung in W/kW)':'Hệ thống thứ hai: dự báo hôm nay (kWh hoặc công suất W/kW)','Zweite Anlage: Prognose morgen (kWh)':'Hệ thống thứ hai: dự báo ngày mai (kWh)','Zweite Anlage: Prognose übermorgen (kWh)':'Hệ thống thứ hai: dự báo ngày kia (kWh)','Zweite Anlage läuft durch Speicher Nr.':'Hệ thống thứ hai đi qua pin số','Netzleistung':'Công suất điện lưới','Vorzeichen umkehren':'Đảo dấu','oder getrennt: Bezug aus dem Netz':'hoặc cảm biến công suất lấy điện lưới riêng','oder getrennt: Einspeisung ins Netz':'hoặc cảm biến công suất phát lên lưới riêng','Netzbezug heute (kWh)':'Điện mua từ lưới hôm nay (kWh)','CO₂-Intensität (g/kWh)':'Cường độ CO₂ (g/kWh)','Zweiter Netzzähler, z. B. Wärmepumpe (Leistung in Watt)':'Công tơ điện lưới thứ hai, ví dụ máy bơm nhiệt (công suất W)','Name des zweiten Zählers':'Tên công tơ thứ hai','Preis des zweiten Zählers (Sensor oder Helfer, pro kWh)':'Giá điện của công tơ thứ hai (cảm biến hoặc helper, mỗi kWh)',
    'Lade-/Entladeleistung':'Công suất sạc/xả','oder getrennt: Ladeleistung':'hoặc cảm biến công suất sạc riêng','oder getrennt: Entladeleistung':'hoặc cảm biến công suất xả riêng','Ladestand (%)':'Mức pin (%)','Entladegrenze der Batterie (Sensor oder Helfer, %)':'Ngưỡng xả pin (cảm biến hoặc helper, %)','Maximalladung der Batterie (Sensor oder Helfer, %)':'Mức sạc tối đa của pin (cảm biến hoặc helper, %)','Speicher mit eigenen Solarmodulen (z. B. Marstek B2500, Anker Solarbank): Ausgangsleistung ins Haus':'Pin có tấm PV riêng (ví dụ Marstek B2500, Anker Solarbank): công suất đầu ra cấp cho nhà','Laden und Entladen vertauschen (Vorzeichen umkehren)':'Đảo chiều sạc và xả (đảo dấu)','Speicher hinter dem Zähler':'Pin phía sau công tơ',
    'Hausverbrauch':'Điện tiêu thụ nhà','Hausverbrauch heute (kWh)':'Điện tiêu thụ nhà hôm nay (kWh)','Gas: Leistung der Therme (W oder kW)':'Gas: công suất lò hơi (W hoặc kW)','Gas: Heizung heute (kWh oder m³)':'Gas: sưởi ấm hôm nay (kWh hoặc m³)','Gas: Warmwasser heute (kWh oder m³)':'Gas: nước nóng hôm nay (kWh hoặc m³)','Brennstoff':'Nhiên liệu','Öl (Anzeige in Litern, 1 Liter = 10 kWh)':'Dầu (hiển thị theo lít, 1 lít = 10 kWh)','Gas: kWh je m³':'Gas: kWh mỗi m³','Wasser: Durchfluss (l/min oder m³/h)':'Nước: lưu lượng (l/phút hoặc m³/giờ)','Wasser: Verbrauch heute (Liter oder m³)':'Nước: tiêu thụ hôm nay (lít hoặc m³)','Wasser: Name der Kachel':'Nước: tên ô','Zweiter Wasserzähler: Verbrauch heute (Liter oder m³)':'Công tơ nước thứ hai: tiêu thụ hôm nay (lít hoặc m³)','Zweiter Wasserzähler: Name':'Công tơ nước thứ hai: tên',
    'Kachel "Nicht erfasst" erst anzeigen ab (% vom Hausverbrauch)':'Chỉ hiển thị ô “Chưa phân bổ” từ (% điện tiêu thụ nhà)','Gruppen pro Reihe':'Số nhóm mỗi hàng','Ruhende Verbraucher ausblenden':'Ẩn thiết bị tiêu thụ không hoạt động','Kachel "Nicht erfasst" zeigen':'Hiển thị ô “Chưa phân bổ”','Strompreis Bezug':'Giá điện mua vào','oder fester Strompreis (Cent pro kWh)':'hoặc giá điện cố định (cent/kWh)','Preis nach Uhrzeit 1: von (ganze Stunde, 0 bis 24)':'Giá theo giờ 1: từ (giờ nguyên, 0–24)','Preis nach Uhrzeit 1: bis (ganze Stunde, 0 bis 24)':'Giá theo giờ 1: đến (giờ nguyên, 0–24)','Preis nach Uhrzeit 1: Cent pro kWh':'Giá theo giờ 1: cent/kWh','Preis nach Uhrzeit 2: von (ganze Stunde, 0 bis 24)':'Giá theo giờ 2: từ (giờ nguyên, 0–24)','Preis nach Uhrzeit 2: bis (ganze Stunde, 0 bis 24)':'Giá theo giờ 2: đến (giờ nguyên, 0–24)','Preis nach Uhrzeit 2: Cent pro kWh':'Giá theo giờ 2: cent/kWh','Preis nach Uhrzeit 3: von (ganze Stunde, 0 bis 24)':'Giá theo giờ 3: từ (giờ nguyên, 0–24)','Preis nach Uhrzeit 3: bis (ganze Stunde, 0 bis 24)':'Giá theo giờ 3: đến (giờ nguyên, 0–24)','Preis nach Uhrzeit 3: Cent pro kWh':'Giá theo giờ 3: cent/kWh','Einspeisevergütung':'Giá bán điện lên lưới','oder feste Einspeisevergütung (Cent pro kWh)':'hoặc giá bán điện cố định (cent/kWh)','Farbschema':'Bảng màu','Leistung immer in Watt anzeigen':'Luôn hiển thị công suất bằng watt','Verbraucher: Anteil am Hausverbrauch in %':'Thiết bị tiêu thụ: tỷ lệ % trong điện tiêu thụ nhà','Batterie: Ladestand in % neben der Leistung':'Pin: hiển thị mức pin (%) cạnh công suất','Farbe des Haus-Symbols':'Màu biểu tượng ngôi nhà','Größe der Zahl über dem Haus':'Cỡ số phía trên ngôi nhà','Größe von „Hausverbrauch“ unter der Zahl':'Cỡ chữ “Điện tiêu thụ nhà” bên dưới số','Größe der Prozente über der Zahl':'Cỡ phần trăm phía trên số','Wetter (Himmelsband)':'Thời tiết (dải thời tiết)',
    'Batteriespeicher':'Pin lưu trữ','Noch mehr Speicher':'Thêm pin lưu trữ','Gas, Öl und Wasser (optional)':'Gas, dầu và nước (không bắt buộc)','Strompreise (optional)':'Giá điện (không bắt buộc)','Speicher':'Pin lưu trữ','Speicher 4/5':'Pin lưu trữ 4/5','Gas/Wasser':'Gas/nước','Aussehen':'Giao diện',
    'Der Netzsensor zeigt Bezug und Einspeisung. Wenn später Bezug als Einspeisung angezeigt wird, setze "Vorzeichen umkehren".':'Cảm biến điện lưới báo cả công suất mua vào và phát lên lưới. Nếu mua điện bị hiển thị thành phát điện, hãy bật “Đảo dấu”.',
    'Anleitung: Electricity Maps':'Hướng dẫn: Electricity Maps','Überspringen, wenn du keine Batterie hast.':'Bỏ qua nếu bạn không có pin lưu trữ.','Optional. Ohne Angabe wird der Verbrauch aus Solar, Netz und Batterie berechnet.':'Không bắt buộc. Nếu bỏ trống, điện tiêu thụ sẽ được tính từ điện mặt trời, điện lưới và pin.',
    'Mit Preisen zeigt die Karte Kosten und Ersparnis. Wähle Sensoren oder input_number-Helfer in Euro pro kWh.':'Khi khai báo giá điện, thẻ sẽ hiển thị chi phí và khoản tiết kiệm. Chọn cảm biến hoặc helper input_number với đơn vị euro/kWh.',
    'Dunkel ist die Voreinstellung. Mit "Automatisch" folgt die Karte dem hellen oder dunklen Design von Home Assistant, "Home Assistant" übernimmt dessen Farben.':'Mặc định là giao diện tối. “Tự động” theo giao diện sáng/tối của Home Assistant; “Home Assistant” sử dụng màu sắc của Home Assistant.'
  });

Object.assign(EN, Object.fromEntries([["Optional. Zum Beispiel 9.8 für 9,8 kWp. Die Solar-Kachel zeigt dann rechts neben der Leistung in Prozent, wie viel von der Anlagenleistung gerade erzeugt wird (bei 4,9 kW und 9,8 kWp also 50 %).","Optional. For example, enter 9.8 for a 9.8 kWp system. The solar tile then shows current output as a percentage of system capacity (4.9 kW from 9.8 kWp = 50%)."],["Optional, braucht die Anlagenleistung (kWp). Zeigt in der Solar-Kachel eine Zeile mit der erzeugten Leistung je installiertem kWp.","Optional; requires system capacity (kWp). Shows generated power per installed kWp in the solar tile."],["Optional. Einzelne Strings, zum Beispiel Süd und West. Die Solar-Kachel zeigt pro String eine Zeile mit Name und Leistung. Die Gesamtleistung oben bleibt der Sensor „PV-Leistung“.","Optional. Configure individual strings, such as South and West. The solar tile shows each string’s name and power on its own line. The total power remains the “PV power” sensor."],["Aktivieren, wenn der Zähler die Erzeugung als negativen Wert meldet.","Enable this if the meter reports generation as a negative value."],["Für Hybrid-Wechselrichter, deren Tagesertrag nur die Abgabe des Wechselrichters zählt. Zeichen dafür: \"Autarkie heute\" steht bei 0 %, und \"Haus heute\" ist viel zu niedrig. Braucht \"Geladen heute\" und \"Entladen heute\" beim Speicher.","For hybrid inverters whose daily yield counts only the inverter output. A sign is that “Self-sufficiency today” stays at 0% and “Home today” is much too low. Requires “Charged today” and “Discharged today” battery sensors."],["Eine Tagesprognose in kWh (zum Beispiel Forecast.Solar \"Energie Produktion heute\" oder Solcast \"Prognose heute\") erscheint als \"Prognose heute\" in kWh. Eine Leistungsprognose in W/kW zeigt \"Prognose\" in Watt.","A daily forecast in kWh (e.g. Forecast.Solar “Energy production today” or Solcast “Forecast today”) appears as “Today’s forecast” in kWh. A power forecast in W/kW is shown as “Forecast” in watts."],["Erwartete Produktion für morgen, zum Beispiel von Forecast.Solar oder Solcast. Erscheint als Kachel \"PV morgen\" unten in der Karte.","Expected production for tomorrow, for example from Forecast.Solar or Solcast. Appears in the “PV tomorrow” tile at the bottom of the card."],["Nicht jede Integration hat diesen Wert, Forecast.Solar zum Beispiel nicht.","Not every integration provides this value; Forecast.Solar, for example, does not."],["Optional. Dann steht unten „Prognose heute“ neben morgen und übermorgen, und der bisherige Ertrag „Solar heute“ erscheint in der Solar-Kachel. Gilt für die ausführliche Ansicht. Für die Kurzansicht gibt es den Schalter darunter. Nur mit einer Tagesprognose in kWh als Prognose (heute).","Optional. Shows “Today’s forecast” beside tomorrow and the day after tomorrow at the bottom, while the current “Solar today” yield moves into the solar tile. Applies to detailed view; compact view has a separate switch below. Requires a daily forecast in kWh."],["Optional. Gilt nur für die Kurzansicht und mit eingetragener Prognose (pv.forecast): In der Solar-Kachel steht dann eine Zeile „Prognose heute … kWh“, alle anderen Zusatzzeilen bleiben ausgeblendet. Für die ausführliche Ansicht gibt es den Schalter darüber.","Optional. Compact view only, and requires `pv.forecast`: the solar tile then shows a “Today’s forecast … kWh” line and hides the other additional lines. Detailed view has a separate switch above."],["Eigene Kachel und Linie. Die Bilanz (Autarkie, Eigenverbrauch, Herkunft) rechnet mit der Summe beider Anlagen.","Gets its own tile and flow line. The balance (self-sufficiency, self-consumption and energy sources) uses the combined output of both systems."],["Optional, wie bei der ersten Anlage. Erscheint in der Kachel der zweiten Anlage. Mit „Prognose heute“ in der Kachel „Solar heute“ unten (Prognose-Tausch) zählen beide Anlagen zusammen.","Optional, as with the first system. Appears in the second system’s tile. When “Today’s forecast” is shown in the “Solar today” tile below, the forecast combines both systems."],["Nur aktivieren, wenn dein Hausverbrauchs-Sensor den Ertrag der zweiten Anlage NICHT enthält. Dann addiert die Karte ihn dazu.","Enable only if your home-consumption sensor does NOT include the second system’s production. The card will then add it."],["Der Netzsensor zeigt Bezug und Einspeisung. Wenn später Bezug als Einspeisung angezeigt wird, setze \"Vorzeichen umkehren\".","The grid sensor reports both import and export. If import is shown as export, enable “Invert sign”."],["Aktivieren, wenn der Sensor bei Einspeisung positive Werte liefert.","Enable this if the sensor reports positive values during grid export."],["Nur wenn dein System zwei Sensoren hat (Bezug und Einspeisung, beide positiv). Dann das Feld \"Netzleistung\" leer lassen.","Use only if your system has two separate sensors (import and export, both positive). Leave the “Grid power” field empty."],["Optional, zum Beispiel aus der Integration „Electricity Maps“. Beim Netzbezug zeigt die Netz-Kachel, wie viel CO₂ dabei pro Stunde entsteht.","Optional, for example from the “Electricity Maps” integration. During grid import, the grid tile shows the CO₂ generated per hour."],["Optional. Zeigt den fossilen Anteil im Netzstrom.","Optional. Shows the share of fossil energy in grid electricity."],["Nur für einen zweiten Zähler mit eigenem Tarif, der nur Strom bezieht. Er erscheint als Kachel bei den Verbrauchern, zählt zum Hausverbrauch und im Ring zum Netz. Bei drei Phasen den Summen-Sensor nehmen.","Only for a second meter with its own tariff that measures import only. It appears as a consumer tile, counts toward home consumption and is included in the grid section of the ring. For three-phase systems, use the sum sensor."],["Zum Beispiel 25.45. Der Preis zeigt die Kosten pro Stunde in der Kachel.","For example, 25.45. The price is used to show the hourly cost in the tile."],["Nur wenn dein System zwei Sensoren hat (Laden und Entladen getrennt). Dann das Feld oben leer lassen.","Only if your system has two separate sensors for charging and discharging. Leave the field above empty."],["Bis zu diesem Ladestand wird die Batterie entladen. Viele Wechselrichter bieten dafür eine Zahl-Entität an (zum Beispiel \"Entlade-Ende-Ladestand\"). Die Karte zeigt die Grenze auf dem Ladebalken und rechnet die nutzbare Kapazität.","The battery discharges down to this state of charge. Many inverters provide a number entity for this (e.g. “Discharge end state of charge”). The card marks the limit on the charge bar and calculates usable capacity."],["Zum Beispiel 10, wenn die Batterie nur bis 10 % entladen wird.","For example, enter 10 if the battery should only discharge down to 10%."],["Hängen die Solarmodule direkt am Speicher, trägst du hier die Leistung ein, die der Speicher ans Haus abgibt (bei der Anker Solarbank zum Beispiel „AC-Hausabgabe“). Danach unten Solar läuft durch den Speicher auf Direkt stellen. Als Solar-Sensor dient die Eingangsleistung der Module.","If the solar panels are connected directly to the battery, enter the power the battery supplies to the home (called “AC home output” on Anker Solarbank). Then set “Solar flows through battery” to Direct below. Use the panels’ input power as the solar sensor."],["Nur für Speicher vor dem Wechselrichter, zum Beispiel Marstek B2500 oder Anker Solarbank. Braucht die Ausgangsleistung ins Haus (Feld darüber). Die Karte zeichnet dann Solar -> Speicher -> Haus und zeigt Durchleitung, wenn der Speicher weder lädt noch entlädt.","Only for batteries installed before the inverter, such as Marstek B2500 or Anker Solarbank. Requires the output-to-home power sensor above. The card then draws Solar → Battery → Home and shows pass-through when the battery is neither charging nor discharging."],["Zeigt die Karte beim Laden „Entladung“ (oder umgekehrt), aktiviere das. Das gilt, wenn dein Sensor Laden negativ und Entladen positiv meldet.","Enable this if the card shows “Discharging” while charging (or the reverse). Use it when your sensor reports charging as negative and discharging as positive."],["Optional. Steht in der Kachel unter dem Ladestand.","Optional. Displayed in the tile below the state of charge."],["Für \"Autarkie heute\" und \"Haus heute\". Ohne diese beiden Werte zählt der Batterie dort nicht als eigener Strom.","Used for “Self-sufficiency today” and “Home today”. Without these two values, battery energy is not counted separately in those figures."]]));
  Object.assign(VI, Object.fromEntries([["Optional. Zum Beispiel 9.8 für 9,8 kWp. Die Solar-Kachel zeigt dann rechts neben der Leistung in Prozent, wie viel von der Anlagenleistung gerade erzeugt wird (bei 4,9 kW und 9,8 kWp also 50 %).","Không bắt buộc. Ví dụ nhập 9,8 cho hệ thống 9,8 kWp. Ô điện mặt trời sẽ hiển thị công suất hiện tại theo phần trăm công suất lắp đặt (4,9 kW trên 9,8 kWp = 50%)."],["Optional, braucht die Anlagenleistung (kWp). Zeigt in der Solar-Kachel eine Zeile mit der erzeugten Leistung je installiertem kWp.","Không bắt buộc; cần khai báo công suất hệ thống (kWp). Hiển thị công suất phát trên mỗi kWp lắp đặt trong ô điện mặt trời."],["Optional. Einzelne Strings, zum Beispiel Süd und West. Die Solar-Kachel zeigt pro String eine Zeile mit Name und Leistung. Die Gesamtleistung oben bleibt der Sensor „PV-Leistung“.","Không bắt buộc. Khai báo từng chuỗi PV, ví dụ hướng Nam và hướng Tây. Ô điện mặt trời hiển thị tên và công suất từng chuỗi trên một dòng riêng. Tổng công suất vẫn lấy từ cảm biến “Công suất PV”."],["Aktivieren, wenn der Zähler die Erzeugung als negativen Wert meldet.","Bật tùy chọn này nếu công tơ báo sản lượng điện dưới dạng giá trị âm."],["Für Hybrid-Wechselrichter, deren Tagesertrag nur die Abgabe des Wechselrichters zählt. Zeichen dafür: \"Autarkie heute\" steht bei 0 %, und \"Haus heute\" ist viel zu niedrig. Braucht \"Geladen heute\" und \"Entladen heute\" beim Speicher.","Dành cho inverter hybrid chỉ tính sản lượng đầu ra inverter. Dấu hiệu là “Tự chủ hôm nay” luôn 0% và “Điện nhà hôm nay” thấp bất thường. Cần cảm biến “Sạc hôm nay” và “Xả hôm nay” của pin."],["Eine Tagesprognose in kWh (zum Beispiel Forecast.Solar \"Energie Produktion heute\" oder Solcast \"Prognose heute\") erscheint als \"Prognose heute\" in kWh. Eine Leistungsprognose in W/kW zeigt \"Prognose\" in Watt.","Dự báo sản lượng ngày bằng kWh (ví dụ Forecast.Solar “Energy Production Today” hoặc Solcast “Forecast Today”) sẽ hiển thị thành “Dự báo hôm nay” theo kWh. Dự báo công suất W/kW sẽ hiển thị thành “Dự báo” theo watt."],["Erwartete Produktion für morgen, zum Beispiel von Forecast.Solar oder Solcast. Erscheint als Kachel \"PV morgen\" unten in der Karte.","Sản lượng dự kiến ngày mai, ví dụ từ Forecast.Solar hoặc Solcast. Hiển thị trong ô “PV ngày mai” ở cuối thẻ."],["Nicht jede Integration hat diesen Wert, Forecast.Solar zum Beispiel nicht.","Không phải tích hợp nào cũng cung cấp giá trị này; ví dụ Forecast.Solar không có."],["Optional. Dann steht unten „Prognose heute“ neben morgen und übermorgen, und der bisherige Ertrag „Solar heute“ erscheint in der Solar-Kachel. Gilt für die ausführliche Ansicht. Für die Kurzansicht gibt es den Schalter darunter. Nur mit einer Tagesprognose in kWh als Prognose (heute).","Không bắt buộc. Hiển thị “Dự báo hôm nay” cạnh dự báo ngày mai và ngày kia ở phía dưới; sản lượng “Điện mặt trời hôm nay” chuyển vào ô PV. Áp dụng cho chế độ đầy đủ; chế độ gọn có công tắc riêng bên dưới. Cần cảm biến dự báo sản lượng ngày theo kWh."],["Optional. Gilt nur für die Kurzansicht und mit eingetragener Prognose (pv.forecast): In der Solar-Kachel steht dann eine Zeile „Prognose heute … kWh“, alle anderen Zusatzzeilen bleiben ausgeblendet. Für die ausführliche Ansicht gibt es den Schalter darüber.","Không bắt buộc. Chỉ áp dụng cho chế độ gọn và cần khai báo `pv.forecast`: ô điện mặt trời sẽ có dòng “Dự báo hôm nay … kWh” và ẩn các dòng bổ sung khác. Chế độ đầy đủ có công tắc riêng phía trên."],["Eigene Kachel und Linie. Die Bilanz (Autarkie, Eigenverbrauch, Herkunft) rechnet mit der Summe beider Anlagen.","Có ô và đường năng lượng riêng. Các phép tính cân bằng (tự chủ, tự tiêu thụ và nguồn điện) sử dụng tổng sản lượng của cả hai hệ thống."],["Optional, wie bei der ersten Anlage. Erscheint in der Kachel der zweiten Anlage. Mit „Prognose heute“ in der Kachel „Solar heute“ unten (Prognose-Tausch) zählen beide Anlagen zusammen.","Không bắt buộc, giống hệ thống thứ nhất. Hiển thị trong ô của hệ thống thứ hai. Khi bật hoán đổi dự báo hôm nay vào ô “Điện mặt trời hôm nay”, dự báo sẽ tính tổng cả hai hệ thống."],["Nur aktivieren, wenn dein Hausverbrauchs-Sensor den Ertrag der zweiten Anlage NICHT enthält. Dann addiert die Karte ihn dazu.","Chỉ bật nếu cảm biến điện tiêu thụ nhà KHÔNG bao gồm sản lượng của hệ thống thứ hai. Khi đó thẻ sẽ tự cộng thêm sản lượng này."],["Der Netzsensor zeigt Bezug und Einspeisung. Wenn später Bezug als Einspeisung angezeigt wird, setze \"Vorzeichen umkehren\".","Cảm biến điện lưới báo cả công suất mua vào và phát lên lưới. Nếu mua điện bị hiển thị thành phát điện, hãy bật “Đảo dấu”."],["Aktivieren, wenn der Sensor bei Einspeisung positive Werte liefert.","Bật nếu cảm biến trả về giá trị dương khi phát điện lên lưới."],["Nur wenn dein System zwei Sensoren hat (Bezug und Einspeisung, beide positiv). Dann das Feld \"Netzleistung\" leer lassen.","Chỉ dùng khi hệ thống có hai cảm biến riêng (mua điện và phát điện, cả hai đều dương). Khi đó để trống trường “Công suất điện lưới”."],["Optional, zum Beispiel aus der Integration „Electricity Maps“. Beim Netzbezug zeigt die Netz-Kachel, wie viel CO₂ dabei pro Stunde entsteht.","Không bắt buộc, ví dụ lấy từ tích hợp “Electricity Maps”. Khi mua điện lưới, ô điện lưới hiển thị lượng CO₂ phát sinh mỗi giờ."],["Optional. Zeigt den fossilen Anteil im Netzstrom.","Không bắt buộc. Hiển thị tỷ lệ năng lượng hóa thạch trong điện lưới."],["Nur für einen zweiten Zähler mit eigenem Tarif, der nur Strom bezieht. Er erscheint als Kachel bei den Verbrauchern, zählt zum Hausverbrauch und im Ring zum Netz. Bei drei Phasen den Summen-Sensor nehmen.","Chỉ dùng cho công tơ thứ hai có biểu giá riêng và chỉ đo điện mua vào. Công tơ xuất hiện như một ô thiết bị tiêu thụ, được tính vào điện nhà và phần điện lưới trong vòng tròn. Với hệ ba pha, hãy dùng cảm biến tổng."],["Zum Beispiel 25.45. Der Preis zeigt die Kosten pro Stunde in der Kachel.","Ví dụ 25,45. Giá này được dùng để hiển thị chi phí mỗi giờ trong ô."],["Nur wenn dein System zwei Sensoren hat (Laden und Entladen getrennt). Dann das Feld oben leer lassen.","Chỉ dùng nếu hệ thống có hai cảm biến riêng cho sạc và xả. Khi đó để trống trường phía trên."],["Bis zu diesem Ladestand wird die Batterie entladen. Viele Wechselrichter bieten dafür eine Zahl-Entität an (zum Beispiel \"Entlade-Ende-Ladestand\"). Die Karte zeigt die Grenze auf dem Ladebalken und rechnet die nutzbare Kapazität.","Pin sẽ xả xuống đến mức dung lượng này. Nhiều inverter có thực thể dạng số cho thông số này (ví dụ “Mức pin kết thúc xả”). Thẻ đánh dấu ngưỡng trên thanh pin và tính dung lượng có thể sử dụng."],["Zum Beispiel 10, wenn die Batterie nur bis 10 % entladen wird.","Ví dụ nhập 10 nếu pin chỉ được phép xả xuống mức 10%."],["Hängen die Solarmodule direkt am Speicher, trägst du hier die Leistung ein, die der Speicher ans Haus abgibt (bei der Anker Solarbank zum Beispiel „AC-Hausabgabe“). Danach unten Solar läuft durch den Speicher auf Direkt stellen. Als Solar-Sensor dient die Eingangsleistung der Module.","Nếu các tấm PV nối trực tiếp vào pin, nhập công suất pin cấp cho nhà (Anker Solarbank gọi là “AC-Hausabgabe”). Sau đó đặt “Điện mặt trời đi qua pin” thành Trực tiếp ở bên dưới. Cảm biến PV là công suất đầu vào từ các tấm pin."],["Nur für Speicher vor dem Wechselrichter, zum Beispiel Marstek B2500 oder Anker Solarbank. Braucht die Ausgangsleistung ins Haus (Feld darüber). Die Karte zeichnet dann Solar -> Speicher -> Haus und zeigt Durchleitung, wenn der Speicher weder lädt noch entlädt.","Chỉ dùng cho pin đặt trước inverter, ví dụ Marstek B2500 hoặc Anker Solarbank. Cần cảm biến công suất đầu ra cấp cho nhà ở trường phía trên. Thẻ sẽ vẽ luồng PV → Pin → Nhà và hiển thị truyền thẳng khi pin không sạc cũng không xả."],["Zeigt die Karte beim Laden „Entladung“ (oder umgekehrt), aktiviere das. Das gilt, wenn dein Sensor Laden negativ und Entladen positiv meldet.","Bật nếu thẻ hiển thị “Đang xả” khi pin đang sạc (hoặc ngược lại). Dùng khi cảm biến báo sạc âm và xả dương."],["Optional. Steht in der Kachel unter dem Ladestand.","Không bắt buộc. Hiển thị trong ô, bên dưới mức pin."],["Für \"Autarkie heute\" und \"Haus heute\". Ohne diese beiden Werte zählt der Batterie dort nicht als eigener Strom.","Dùng để tính “Tự chủ hôm nay” và “Điện nhà hôm nay”. Nếu thiếu hai giá trị này, điện từ pin sẽ không được tính riêng trong các chỉ số đó."]]));

  // Editor translations for room, statistics and remaining dynamic labels.
  Object.assign(EN, {
  "Untertitel": "Subtitle",
  "Raum": "Room",
  "Name und Logo, die oben auf der Karte erscheinen.": "Name and logo displayed at the top of the card.",
  "Logo (Bild-URL oder Data-URI)": "Logo (image URL or data URI)",
  "Zähler": "Meters",
  "Energiezähler": "Energy meters",
  "Wähle die Zähler (kWh) der Bereiche oder Stromkreise dieses Raums, zum Beispiel Arbeitsplätze oder Chillecke. Hinter einem Zähler dürfen beliebig viele Geräte hängen. Der Verbrauch wird je Bereich und als Summe ausgewiesen.": "Select the energy meters (kWh) for this room’s areas or circuits, such as workstations or a lounge area. Any number of devices can be assigned to a meter. Consumption is shown per area and as a total.",
  "Optional, nur bei zwei Zählern hintereinander: Davon abziehen (Differenz, z. B. Zähler 2):": "Optional; only for two meters connected in series: subtract this meter (difference, e.g. meter 2):",
  "Eigener Bezugspreis dieses Bereichs in Cent pro kWh (optional, z. B. Wärmestromtarif)": "Optional custom import price for this area in cents per kWh (e.g. a heating tariff)",
  "Herkunft": "Energy sources",
  "Woher kommt der Strom?": "Where does the electricity come from?",
  "Mit den Zählern des ganzen Hauses ermittelt die Karte stündlich, welcher Anteil aus Netz, Batterie und PV stammt. Jeder Verbraucher bekommt in jeder Stunde den gleichen Mix wie das Haus.": "Using the whole-home meters, the card calculates the hourly share from the grid, battery storage and solar. Each consumer receives the same hourly energy mix as the home.",
  "PV Gesamtertrag": "Total solar generation",
  "Netzbezug gesamt": "Total grid import",
  "Einspeisung gesamt": "Total grid export",
  "Batterie geladen gesamt": "Total battery charged",
  "Batterie entladen gesamt": "Total battery discharged",
  "Preis": "Price",
  "Preise und Bewertung": "Prices and valuation",
  "Bezugspreis und Einspeisevergütung als Sensor oder input_number (Euro pro kWh). Die Bewertung \"entgangener Nutzen\" rechnet Strom, den dein Haus selbst gebraucht hätte, zum Bezugspreis ab.": "Set the import price and feed-in tariff using sensors or input_number helpers (euros per kWh). “Opportunity cost” values electricity your home could have used itself at the grid import price.",
  "Bezugspreis (€ pro kWh)": "Import price (€ per kWh)",
  "oder fester Bezugspreis (Cent pro kWh)": "or fixed import price (cents per kWh)",
  "Einspeisevergütung (€ pro kWh)": "Feed-in tariff (€ per kWh)",
  "Bewertung": "Valuation",
  "Grundgebühr je Monat (€)": "Monthly base fee (€)",
  "Auswertung": "Analysis",
  "Abschlag, Live und Archiv": "Monthly payment, live data and archive",
  "Alles hier ist optional. Mit einem Abschlag zeigt die Karte Fortschritt, Hochrechnung und Saldo. Für die Live-Anzeige trägst du je Bereich im Reiter \"Alle Felder\" einen Leistungssensor (W) ein.": "Everything here is optional. A monthly payment enables progress, forecast and balance. For live readings, add a power sensor (W) for each area under “All fields”.",
  "Abschlag je Monat (€)": "Monthly payment (€)",
  "Standby-Schwelle nachts (W)": "Night-time standby threshold (W)",
  "Aktiv ab (W)": "Active above (W)",
  "Monatsarchiv (Sensor)": "Monthly archive (sensor)",
  "Akzentfarbe (optional, z. B. 34,197,94 oder #22c55e)": "Accent color (optional, e.g. 34,197,94 or #22c55e)",
  "Alles ist gespeichert.": "Everything has been saved.",
  "Entgangener Nutzen (empfohlen): Netz, Batterie und PV, die das Haus gebraucht hätte, zum Bezugspreis": "Opportunity cost (recommended): grid, battery and solar energy that the home could have used, valued at the import price",
  "Feste Preise je Quelle (Netz, Batterie, PV)": "Fixed prices by source (grid, battery storage, solar)",
  "Alles zum Bezugspreis": "Value everything at the grid import price",
  "Gleichmäßig übers Jahr (Standard)": "Evenly throughout the year (default)",
  "Nach dem Verlauf des Vorjahres": "Following last year’s pattern",
  "Diagramm PV-Ertrag pro Monat": "Monthly solar generation chart",
  "Amortisation": "Payback",
  "Grundlast (nachts)": "Base load (at night)",
  "Batterietemperatur": "Battery temperature",
  "Fußzeile (Rekordtag, Wirkungsgrad, Zyklen ...)": "Footer (record day, efficiency, cycles…)",
  "Die vier Kacheln oben": "The four tiles at the top",
  "Monat (Standard)": "Month (default)",
  "Heute": "Today",
  "Woche (mit Verbrauchern)": "Week (with consumers)",
  "Jahr": "Year",
  "Einspeiseerlös (Standard)": "Feed-in revenue (default)",
  "PV-Eigenverbrauch stattdessen": "Solar self-consumption instead",
  "Ausblenden": "Hide",
  "Jede Stunde gleich (true)": "Same weight for every hour (true)",
  "Nach Netzbezug gewichtet (import)": "Weighted by grid import (import)",
  "Doppelt (2, auch die großen Werte)": "Double (2, including large values)",
  "Gesamtzähler": "Lifetime meters",
  "PV und Netzbezug sind Pflicht, die Einspeisung ist optional (leer bei einer Inselanlage). Alle zählen dauerhaft hoch (kWh seit Inbetriebnahme).": "Solar generation and grid import meters are required; the export meter is optional (leave blank for an off-grid system). These are lifetime counters that continually increase (kWh since commissioning).",
  "Einspeisung gesamt (leer lassen bei einer Inselanlage ohne Einspeisung)": "Total grid export (leave blank for an off-grid system with no export)",
  "Zweiter Netzzähler (optional)": "Second grid meter (optional)",
  "Nur für einen zweiten Zähler mit eigenem Tarif, der Strom bezieht, zum Beispiel eine Wärmepumpe. Sein Bezug zählt zum Netzbezug und zu den Kosten, zu seinem eigenen Preis.": "For a second meter with its own tariff that measures imported electricity, such as a heat pump. Its consumption is included in grid import and costs at its own price.",
  "Zweiter Zähler gesamt (kWh)": "Second meter total (kWh)",
  "Bei drei Phasen den Summen-Sensor nehmen.": "For a three-phase system, use the total/sum sensor.",
  "Zum Beispiel Wärmepumpe.": "For example, a heat pump.",
  "Zum Beispiel 25.45. Ohne Preis gilt der normale Strompreis.": "For example, 25.45. If no price is set, the standard electricity price applies.",
  "Batterie (optional)": "Battery storage (optional)",
  "Für Wirkungsgrad, Vollzyklen und genauere Autarkie.": "Used to calculate efficiency, full cycles and more accurate self-sufficiency.",
  "Optional, zum Beispiel aus „Electricity Maps“. Zeigt CO₂ aus dem Netzbezug und die durch Solar vermiedene Menge. Der Sensor braucht eine Langzeitstatistik.": "Optional, for example from “Electricity Maps”. Shows CO₂ emissions from grid import and emissions avoided by solar. The sensor must provide long-term statistics.",
  "Gesundheit der Batterie (SOH, in Prozent)": "Battery health (SOH, percent)",
  "Ein Sensor mit dem Gesundheitszustand der Batterie in Prozent (State of Health). Er erscheint als eigene Kachel in der Fußzeile.": "A sensor reporting battery State of Health as a percentage. It appears as a separate tile in the footer.",
  "Tageswerte (optional)": "Daily values (optional)",
  "Für die Ansicht \"Heute\".": "For the “Today” view.",
  "PV-Zähler zählt ohne Batterie-Ladung": "PV meter excludes battery charging",
  "Für Hybrid-Wechselrichter, deren Zähler nur ihre Abgabe zählen. Zeichen dafür: \"Autarkie\" ist zu niedrig, oder der Verbrauch wirkt zu klein.": "For hybrid inverters whose PV meter counts only inverter output. A sign is that self-sufficiency appears too low or home consumption looks unusually small.",
  "Batterieverluste bei Ersparnis und Amortisation abziehen": "Deduct battery losses from savings and payback",
  "Optional. Von der Batterie kommen nur etwa 90 % der geladenen Energie wieder heraus, der Rest ist Verlust und hat nichts gespart. Mit dieser Option zieht die Karte den Verlust von der Solar-Ersparnis und der Amortisation ab (Ladung mal Verlustanteil). Der Wirkungsgrad kommt aus den Gesamtzählern für Ladung und Entladung (wie die Anzeige \"Wirkungsgrad\") oder aus dem Feld darunter. Nicht mit \"PV-Zähler zählt ohne Batterie-Ladung\", dort sind die Verluste schon heraus.": "A battery typically returns only about 90% of the energy charged; the rest is lost and does not create savings. When enabled, the card deducts these losses from solar savings and payback. Efficiency is calculated from the lifetime charge/discharge meters (as shown by “Efficiency”) or from the field below. Do not combine this with “PV meter excludes battery charging”, where losses are already excluded.",
  "Monatsbalken antippen: Kacheln zeigen diesen Monat": "Tap a month bar to show that month in the tiles",
  "Optional. Ein Tipp auf einen früheren Monat im Diagramm zeigt Ersparnis, Kosten und Autarkie dieses Monats. Ein Tipp auf den Reiter führt zurück.": "Optional. Tapping a previous month in the chart shows that month’s savings, costs and self-sufficiency. Tap the tab again to return.",
  "Kosten pro Verbraucher: auch „Nicht erfasst“": "Cost per consumer: include “Unassigned”",
  "Optional. Ergänzt den Teil des Hausverbrauchs, der keinem Verbraucher zugeordnet ist.": "Optional. Includes the part of home consumption that is not assigned to a consumer.",
  "Wirkungsgrad der Batterie (optional)": "Battery efficiency (optional)",
  "Nur mit \"Batterieverluste abziehen\". Ein Sensor oder Helfer mit dem Wirkungsgrad in Prozent (zum Beispiel sensor.batterie_wirkungsgrad) oder direkt eine Zahl (zum Beispiel 90). Ohne Angabe rechnet die Karte mit dem Verhältnis von Entladung zu Ladung aus den Gesamtzählern.": "Only used with “Deduct battery losses”. Enter a sensor/helper reporting efficiency as a percentage (e.g. sensor.battery_efficiency), or a number such as 90. If omitted, the card calculates it from lifetime discharge divided by charge.",
  "PV heute": "Solar today",
  "Netzbezug heute (nicht der Gesamtverbrauch)": "Grid import today (not total consumption)",
  "Einspeisung heute": "Grid export today",
  "Batterie geladen heute": "Battery charged today",
  "Batterie entladen heute": "Battery discharged today",
  "Preise, Haus und Anlage (optional)": "Prices, home and system (optional)",
  "Mit Preisen zeigt die Karte Geldwerte. Die Anschaffungskosten ergeben die Amortisation, der Hausverbrauch die nächtliche Grundlast.": "Prices enable monetary values. System purchase cost is used for payback, and home consumption is used for night-time base load.",
  "Ohne Sensor oder Helfer: einfach den Preis aus deiner Rechnung eintragen, zum Beispiel 34.": "If you do not have a sensor/helper, enter the price from your bill, e.g. 34.",
  "Für einen Tarif mit zwei Preisen am Tag, zum Beispiel 0 bis 5 Uhr günstiger. Zeiten in ganzen Stunden, jeden Tag gleich, auch über Mitternacht (22 bis 6). Alle anderen Stunden zählen zum normalen Preis oben. Die Statistik rechnet dann Stunde für Stunde, auch rückwirkend, der Energiefluss nimmt den Preis der aktuellen Stunde.": "For a tariff with two daily rates, such as a cheaper rate from 00:00 to 05:00. Enter whole hours; the schedule is the same every day and may cross midnight (22 to 6). All other hours use the standard price above. Statistics recalculate each hour, including historical periods; the energy-flow card uses the current hour’s price.",
  "Früherer Preis 1: gültig bis (JJJJ-MM-TT)": "Previous price 1: valid through (YYYY-MM-DD)",
  "Für Stromkosten, PV-Ersparnis und Kosten pro Verbraucher: So rechnen vergangene Monate mit dem Preis von damals. Danach gilt der Preis oben. Ein Sensor mit Langzeitstatistik, etwa bei dynamischem Tarif, braucht das nicht.": "Used for electricity costs, solar savings and cost per consumer: past months are calculated using the price that applied at the time. The current price above applies afterwards. Not needed for sensors with long-term statistics, such as dynamic tariffs.",
  "Früherer Preis 1: Cent pro kWh": "Previous price 1: cents per kWh",
  "Früherer Preis 2: gültig bis (JJJJ-MM-TT)": "Previous price 2: valid through (YYYY-MM-DD)",
  "Früherer Preis 2: Cent pro kWh": "Previous price 2: cents per kWh",
  "Früherer Preis 3: gültig bis (JJJJ-MM-TT)": "Previous price 3: valid through (YYYY-MM-DD)",
  "Früherer Preis 3: Cent pro kWh": "Previous price 3: cents per kWh",
  "Grundpreis Strom (Euro pro Monat)": "Electricity base fee (euros per month)",
  "Optional. Den Grundpreis aus deiner Rechnung eintragen, zum Beispiel 12,50 pro Monat (Jahresbetrag durch 12 teilen). Er zählt anteilig je Tag in „Stromkosten Netz“ mit, für Heute, Woche, Monat, Jahr und Gesamt. Einmalige Anschlusskosten und Boni gehören nicht hierher.": "Optional. Enter the monthly base fee from your bill, e.g. 12.50 per month (divide the annual fee by 12). It is apportioned by day in grid electricity costs for Today, Week, Month, Year and Total. Do not include one-off connection fees or bonuses.",
  "Früherer Grundpreis 1: gültig bis (JJJJ-MM-TT)": "Previous base fee 1: valid through (YYYY-MM-DD)",
  "Wie bei den früheren Strompreisen: Bis zu diesem Tag gilt der frühere Grundpreis, danach der Grundpreis oben.": "As with previous electricity prices: the previous base fee applies through this date; the current base fee above applies afterwards.",
  "Früherer Grundpreis 1: Euro pro Monat": "Previous base fee 1: euros per month",
  "Früherer Grundpreis 2: gültig bis (JJJJ-MM-TT)": "Previous base fee 2: valid through (YYYY-MM-DD)",
  "Früherer Grundpreis 2: Euro pro Monat": "Previous base fee 2: euros per month",
  "Anschaffungskosten der PV-Anlage (Euro)": "Solar system purchase cost (euros)",
  "Gesamtpreis der Anlage laut Rechnung, zum Beispiel 18000. Damit berechnet die Karte die Amortisation.": "Total system cost from the invoice, e.g. 18000. The card uses this to calculate payback.",
  "oder Anschaffungskosten aus einem Sensor oder Helfer": "or purchase cost from a sensor or helper",
  "Jahresziel für den Netzbezug (kWh)": "Annual grid import target (kWh)",
  "Optional, zum Beispiel 8000. Die Karte zeigt dann, wie viel vom Jahresziel verbraucht ist, das Soll bis heute und die Hochrechnung.": "Optional, e.g. 8000. The card shows how much of the annual target has been used, the expected amount to date and a projection.",
  "Soll im Jahresbudget": "Annual budget profile",
  "Mit dem Verlauf des Vorjahres steigt das Soll im Winter schneller als im Sommer. Fehlt ein volles Vorjahr, rechnet die Karte gleichmäßig.": "Using last year’s pattern means the target rises faster in winter than in summer. If a full previous year is unavailable, the card uses an even distribution.",
  "Bereits erwirtschaftet vor Beginn der Zähler (Euro)": "Amount earned before meter tracking began (euros)",
  "Nur nötig, wenn die Anlage schon lief, bevor Home Assistant die Zähler erfasst hat. Der Betrag wird zur Amortisation addiert.": "Only needed if the system was already operating before Home Assistant started recording meters. This amount is added to the payback calculation.",
  "Hausverbrauch (Leistung)": "Home consumption (power)",
  "Kosten": "Costs",
  "Kosten pro Verbraucher (optional)": "Cost per consumer (optional)",
  "Zeigt je Gerät die Netzkosten und was Solar und Batterie gespart haben, heute, in dieser Woche, im Monat und im Jahr. Weitere Verbraucher gehen unter \"Alle Felder\" oder in YAML.": "Shows each device’s grid costs and savings from solar and battery storage for today, this week, month and year. Add more consumers under “All fields” or in YAML.",
  "Verbraucher 1: Name": "Consumer 1: name",
  "Zum Beispiel E-Auto oder Wärmepumpe. Symbol und Farbe wählt die Karte selbst, in YAML gehen auch eigene.": "For example, an EV or heat pump. The card selects an icon and color automatically; custom values can also be set in YAML.",
  "Verbraucher 1: Energie": "Consumer 1: energy",
  "Gesamtzähler in kWh. Die Karte teilt ihn jede Stunde so auf, wie das Haus gerade versorgt wurde. Das ist eine Schätzung.": "Lifetime energy meter in kWh. The card estimates the source mix each hour based on how the home was supplied.",
  "Verbraucher 1: Leistung": "Consumer 1: power",
  "Verbraucher 1: Energie aus dem Netz": "Consumer 1: energy from grid",
  "Nur wenn du eigene Zähler je Quelle hast, zum Beispiel von der Wallbox. Dann misst die Karte, statt zu schätzen, und braucht den Zähler oben nicht.": "Only use this if you have separate meters for each source, such as a wallbox. The card then measures the source directly instead of estimating it; the total meter above is not needed.",
  "Verbraucher 1: Energie aus der Batterie": "Consumer 1: energy from battery",
  "Verbraucher 1: Energie aus PV": "Consumer 1: energy from solar",
  "Verbraucher 2: Name": "Consumer 2: name",
  "Verbraucher 2: Energie": "Consumer 2: energy",
  "Verbraucher 2: Leistung": "Consumer 2: power",
  "Verbraucher 2: Energie aus dem Netz": "Consumer 2: energy from grid",
  "Verbraucher 2: Energie aus der Batterie": "Consumer 2: energy from battery",
  "Verbraucher 2: Energie aus PV": "Consumer 2: energy from solar",
  "Verbraucher 3: Name": "Consumer 3: name",
  "Verbraucher 3: Energie": "Consumer 3: energy",
  "Verbraucher 3: Leistung": "Consumer 3: power",
  "Verbraucher 3: Energie aus dem Netz": "Consumer 3: energy from grid",
  "Verbraucher 3: Energie aus der Batterie": "Consumer 3: energy from battery",
  "Verbraucher 3: Energie aus PV": "Consumer 3: energy from solar",
  "Verbraucher 4: Name": "Consumer 4: name",
  "Verbraucher 4: Energie": "Consumer 4: energy",
  "Verbraucher 4: Leistung": "Consumer 4: power",
  "Verbraucher 4: Energie aus dem Netz": "Consumer 4: energy from grid",
  "Verbraucher 4: Energie aus der Batterie": "Consumer 4: energy from battery",
  "Verbraucher 4: Energie aus PV": "Consumer 4: energy from solar",
  "Langzeit": "Long term",
  "Langzeit-Ansicht (optional)": "Long-term view (optional)",
  "Standardmäßig aus. Eingeschaltet zeigt die Karte alle Jahre aus der Langzeitstatistik von Home Assistant: Jahre blättern, Reiter \"Gesamt\" und Hinweise auf fehlende Monate. Ausgeschaltet bleibt die Karte wie bisher.": "Off by default. When enabled, the card shows all years from Home Assistant long-term statistics, lets you browse years, adds a “Total” tab and notes missing months. When disabled, the card works as before.",
  "Langzeit-Ansicht einschalten": "Enable long-term view",
  "Importierte PV-Historie (nur mit Langzeit-Ansicht)": "Imported solar history (long-term view only)",
  "Nur für zuvor importierte Altdaten: Statistik-ID eintragen, zum Beispiel sensor:deye_ac_historisch. Die Werte erscheinen nur in den Balken und bei \"PV gesamt\", Geldwerte und Autarkie bleiben unverändert.": "Only for previously imported historical data. Enter the statistics ID, e.g. sensor:deye_ac_historisch. Values appear only in the bars and “Total solar”; monetary values and self-sufficiency remain unchanged.",
  "Historie gilt bis einschließlich (JJJJ-MM)": "History applies through (YYYY-MM)",
  "Zum Beispiel 2026-04. Ohne Angabe füllt die Historie nur Monate, für die dein PV-Zähler keine Werte hat.": "For example, 2026-04. If omitted, history fills only months for which the solar meter has no values.",
  "Bezeichnung der Historie": "History label",
  "Steht in der Legende, zum Beispiel \"AC-Abgabe\". Sonst \"Historie\".": "Shown in the legend, e.g. “AC output”; otherwise “History”.",
  "Groß und Sehr groß vergrößern die kleinen Texte (Beschriftungen, Zeilen unter den Werten, Fußzeile). Doppelt und Dreifach vergrößern auch die großen Werte.": "Large and Very large increase small text (labels, lines below values and footer). Double and Triple also enlarge the main values.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder.": "Everything has been saved. Select “Done” to view all fields.",
  "Trình hướng dẫn": "Setup wizard",
  "Tất cả trường": "All fields",
  "Đang tải biểu mẫu…": "Loading form…",
  "Ngôn ngữ hiển thị của thẻ": "Card display language",
  "Cỡ chữ": "Text size"
});
  Object.assign(VI, {
  "Untertitel": "Phụ đề",
  "Raum": "Khu vực",
  "Name und Logo, die oben auf der Karte erscheinen.": "Tên và logo hiển thị ở phía trên thẻ.",
  "Logo (Bild-URL oder Data-URI)": "Logo (URL hình ảnh hoặc Data URI)",
  "Zähler": "Công tơ",
  "Energiezähler": "Công tơ điện năng",
  "Wähle die Zähler (kWh) der Bereiche oder Stromkreise dieses Raums, zum Beispiel Arbeitsplätze oder Chillecke. Hinter einem Zähler dürfen beliebig viele Geräte hängen. Der Verbrauch wird je Bereich und als Summe ausgewiesen.": "Chọn công tơ điện năng (kWh) cho từng khu vực hoặc mạch điện, ví dụ khu làm việc hay góc sinh hoạt. Một công tơ có thể gắn với nhiều thiết bị. Điện năng tiêu thụ được hiển thị theo từng khu vực và tổng cộng.",
  "Optional, nur bei zwei Zählern hintereinander: Davon abziehen (Differenz, z. B. Zähler 2):": "Không bắt buộc; chỉ dùng khi có hai công tơ mắc nối tiếp: trừ công tơ này (giá trị chênh lệch, ví dụ công tơ 2):",
  "Eigener Bezugspreis dieses Bereichs in Cent pro kWh (optional, z. B. Wärmestromtarif)": "Giá mua điện riêng của khu vực này (cent/kWh, không bắt buộc; ví dụ biểu giá điện sưởi)",
  "Herkunft": "Nguồn điện",
  "Woher kommt der Strom?": "Điện được lấy từ nguồn nào?",
  "Mit den Zählern des ganzen Hauses ermittelt die Karte stündlich, welcher Anteil aus Netz, Batterie und PV stammt. Jeder Verbraucher bekommt in jeder Stunde den gleichen Mix wie das Haus.": "Dựa trên các công tơ tổng của ngôi nhà, thẻ tính tỷ lệ điện từ lưới, bộ lưu trữ và điện mặt trời theo từng giờ. Mỗi thiết bị tiêu thụ được phân bổ cùng tỷ lệ nguồn điện như toàn nhà.",
  "PV Gesamtertrag": "Tổng điện năng mặt trời tạo ra",
  "Netzbezug gesamt": "Tổng điện năng mua từ lưới",
  "Einspeisung gesamt": "Tổng điện năng phát lên lưới",
  "Batterie geladen gesamt": "Tổng điện năng nạp vào bộ lưu trữ",
  "Batterie entladen gesamt": "Tổng điện năng xả từ bộ lưu trữ",
  "Preis": "Giá điện",
  "Preise und Bewertung": "Giá điện và cách định giá",
  "Bezugspreis und Einspeisevergütung als Sensor oder input_number (Euro pro kWh). Die Bewertung \"entgangener Nutzen\" rechnet Strom, den dein Haus selbst gebraucht hätte, zum Bezugspreis ab.": "Khai báo giá mua điện và giá bán điện bằng cảm biến hoặc helper input_number (euro/kWh). Cách định giá “lợi ích bị bỏ lỡ” tính lượng điện mà nhà có thể tự sử dụng theo giá mua điện lưới.",
  "Bezugspreis (€ pro kWh)": "Giá mua điện (€/kWh)",
  "oder fester Bezugspreis (Cent pro kWh)": "hoặc giá mua điện cố định (cent/kWh)",
  "Einspeisevergütung (€ pro kWh)": "Giá bán điện lên lưới (€/kWh)",
  "Bewertung": "Cách định giá",
  "Grundgebühr je Monat (€)": "Phí cố định mỗi tháng (€)",
  "Auswertung": "Phân tích",
  "Abschlag, Live und Archiv": "Tiền điện tạm tính, dữ liệu trực tiếp và lưu trữ",
  "Alles hier ist optional. Mit einem Abschlag zeigt die Karte Fortschritt, Hochrechnung und Saldo. Für die Live-Anzeige trägst du je Bereich im Reiter \"Alle Felder\" einen Leistungssensor (W) ein.": "Các mục này không bắt buộc. Khi nhập khoản tiền điện tạm tính hàng tháng, thẻ sẽ hiển thị tiến độ, dự báo và số dư. Để xem công suất trực tiếp, khai báo cảm biến công suất (W) cho từng khu vực trong tab “Tất cả trường”.",
  "Abschlag je Monat (€)": "Tiền điện tạm tính mỗi tháng (€)",
  "Standby-Schwelle nachts (W)": "Ngưỡng công suất chờ ban đêm (W)",
  "Aktiv ab (W)": "Hoạt động từ mức (W)",
  "Monatsarchiv (Sensor)": "Cảm biến lưu trữ theo tháng",
  "Akzentfarbe (optional, z. B. 34,197,94 oder #22c55e)": "Màu nhấn (không bắt buộc, ví dụ 34,197,94 hoặc #22c55e)",
  "Alles ist gespeichert.": "Đã lưu tất cả.",
  "Entgangener Nutzen (empfohlen): Netz, Batterie und PV, die das Haus gebraucht hätte, zum Bezugspreis": "Giá trị cơ hội bị bỏ lỡ (khuyên dùng): điện lưới, bộ lưu trữ và PV mà ngôi nhà có thể sử dụng, tính theo giá mua điện",
  "Feste Preise je Quelle (Netz, Batterie, PV)": "Giá cố định theo từng nguồn (điện lưới, bộ lưu trữ, PV)",
  "Alles zum Bezugspreis": "Tính tất cả theo giá mua điện",
  "Gleichmäßig übers Jahr (Standard)": "Phân bổ đều trong năm (mặc định)",
  "Nach dem Verlauf des Vorjahres": "Theo mức tiêu thụ của năm trước",
  "Diagramm PV-Ertrag pro Monat": "Biểu đồ sản lượng PV theo tháng",
  "Amortisation": "Hoàn vốn",
  "Grundlast (nachts)": "Tải nền (ban đêm)",
  "Batterietemperatur": "Nhiệt độ bộ lưu trữ",
  "Fußzeile (Rekordtag, Wirkungsgrad, Zyklen ...)": "Chân trang (ngày kỷ lục, hiệu suất, số chu kỳ...)",
  "Die vier Kacheln oben": "Bốn ô thông tin phía trên",
  "Monat (Standard)": "Tháng (mặc định)",
  "Heute": "Hôm nay",
  "Woche (mit Verbrauchern)": "Tuần (kèm thiết bị tiêu thụ)",
  "Jahr": "Năm",
  "Einspeiseerlös (Standard)": "Doanh thu bán điện (mặc định)",
  "PV-Eigenverbrauch stattdessen": "Thay bằng điện mặt trời tự tiêu thụ",
  "Ausblenden": "Ẩn",
  "Jede Stunde gleich (true)": "Mỗi giờ có trọng số như nhau (true)",
  "Nach Netzbezug gewichtet (import)": "Tính trọng số theo lượng điện mua từ lưới (import)",
  "Doppelt (2, auch die großen Werte)": "Gấp đôi (2, bao gồm cả số lớn)",
  "Gesamtzähler": "Công tơ tổng tích lũy",
  "PV und Netzbezug sind Pflicht, die Einspeisung ist optional (leer bei einer Inselanlage). Alle zählen dauerhaft hoch (kWh seit Inbetriebnahme).": "Bắt buộc có công tơ tổng sản lượng PV và điện mua từ lưới; công tơ phát lên lưới là tùy chọn (để trống nếu hệ thống độc lập không phát lên lưới). Đây là các công tơ tích lũy liên tục (kWh từ khi vận hành).",
  "Einspeisung gesamt (leer lassen bei einer Inselanlage ohne Einspeisung)": "Tổng điện phát lên lưới (để trống nếu hệ thống độc lập không phát điện lên lưới)",
  "Zweiter Netzzähler (optional)": "Công tơ điện lưới thứ hai (không bắt buộc)",
  "Nur für einen zweiten Zähler mit eigenem Tarif, der Strom bezieht, zum Beispiel eine Wärmepumpe. Sein Bezug zählt zum Netzbezug und zu den Kosten, zu seinem eigenen Preis.": "Dành cho công tơ thứ hai có biểu giá riêng và đo điện mua vào, ví dụ máy bơm nhiệt. Điện năng của công tơ này được cộng vào tổng điện mua từ lưới và chi phí theo giá riêng.",
  "Zweiter Zähler gesamt (kWh)": "Tổng công tơ thứ hai (kWh)",
  "Bei drei Phasen den Summen-Sensor nehmen.": "Với hệ thống ba pha, hãy chọn cảm biến tổng.",
  "Zum Beispiel Wärmepumpe.": "Ví dụ: máy bơm nhiệt.",
  "Zum Beispiel 25.45. Ohne Preis gilt der normale Strompreis.": "Ví dụ 25,45. Nếu không khai báo giá riêng, thẻ dùng giá điện thông thường.",
  "Batterie (optional)": "Bộ lưu trữ (không bắt buộc)",
  "Für Wirkungsgrad, Vollzyklen und genauere Autarkie.": "Dùng để tính hiệu suất, số chu kỳ sạc/xả đầy và mức tự chủ năng lượng chính xác hơn.",
  "Optional, zum Beispiel aus „Electricity Maps“. Zeigt CO₂ aus dem Netzbezug und die durch Solar vermiedene Menge. Der Sensor braucht eine Langzeitstatistik.": "Không bắt buộc, ví dụ từ tích hợp “Electricity Maps”. Hiển thị lượng CO₂ phát sinh từ điện mua lưới và lượng CO₂ tránh được nhờ điện mặt trời. Cảm biến cần có thống kê dài hạn.",
  "Gesundheit der Batterie (SOH, in Prozent)": "Tình trạng sức khỏe bộ lưu trữ (SOH, %)",
  "Ein Sensor mit dem Gesundheitszustand der Batterie in Prozent (State of Health). Er erscheint als eigene Kachel in der Fußzeile.": "Cảm biến báo tình trạng sức khỏe bộ lưu trữ theo phần trăm (State of Health). Giá trị này hiển thị thành một ô riêng ở chân trang.",
  "Tageswerte (optional)": "Giá trị theo ngày (không bắt buộc)",
  "Für die Ansicht \"Heute\".": "Dùng cho chế độ xem “Hôm nay”.",
  "PV-Zähler zählt ohne Batterie-Ladung": "Công tơ PV không tính phần điện dùng để sạc bộ lưu trữ",
  "Für Hybrid-Wechselrichter, deren Zähler nur ihre Abgabe zählen. Zeichen dafür: \"Autarkie\" ist zu niedrig, oder der Verbrauch wirkt zu klein.": "Dành cho inverter hybrid có công tơ PV chỉ tính điện đầu ra của inverter. Dấu hiệu: mức tự chủ quá thấp hoặc điện tiêu thụ trong nhà nhỏ bất thường.",
  "Batterieverluste bei Ersparnis und Amortisation abziehen": "Trừ hao tổn bộ lưu trữ khi tính tiết kiệm và hoàn vốn",
  "Optional. Von der Batterie kommen nur etwa 90 % der geladenen Energie wieder heraus, der Rest ist Verlust und hat nichts gespart. Mit dieser Option zieht die Karte den Verlust von der Solar-Ersparnis und der Amortisation ab (Ladung mal Verlustanteil). Der Wirkungsgrad kommt aus den Gesamtzählern für Ladung und Entladung (wie die Anzeige \"Wirkungsgrad\") oder aus dem Feld darunter. Nicht mit \"PV-Zähler zählt ohne Batterie-Ladung\", dort sind die Verluste schon heraus.": "Bộ lưu trữ thường chỉ trả lại khoảng 90% điện năng đã nạp; phần còn lại là hao tổn và không tạo ra tiết kiệm. Khi bật tùy chọn này, thẻ trừ hao tổn khỏi khoản tiết kiệm điện mặt trời và thời gian hoàn vốn. Hiệu suất được tính từ công tơ tổng nạp/xả (như chỉ số “Hiệu suất”) hoặc từ trường bên dưới. Không dùng đồng thời với “Công tơ PV không tính phần điện dùng để sạc bộ lưu trữ”, vì khi đó hao tổn đã được loại trừ.",
  "Monatsbalken antippen: Kacheln zeigen diesen Monat": "Chạm vào cột tháng: các ô hiển thị dữ liệu tháng đó",
  "Optional. Ein Tipp auf einen früheren Monat im Diagramm zeigt Ersparnis, Kosten und Autarkie dieses Monats. Ein Tipp auf den Reiter führt zurück.": "Không bắt buộc. Chạm vào một tháng trước đó trên biểu đồ để xem khoản tiết kiệm, chi phí và mức tự chủ của tháng ấy. Chạm lại tab để quay về.",
  "Kosten pro Verbraucher: auch „Nicht erfasst“": "Chi phí theo thiết bị: bao gồm cả “Chưa phân bổ”",
  "Optional. Ergänzt den Teil des Hausverbrauchs, der keinem Verbraucher zugeordnet ist.": "Không bắt buộc. Bổ sung phần điện tiêu thụ trong nhà chưa được gán cho thiết bị nào.",
  "Wirkungsgrad der Batterie (optional)": "Hiệu suất bộ lưu trữ (không bắt buộc)",
  "Nur mit \"Batterieverluste abziehen\". Ein Sensor oder Helfer mit dem Wirkungsgrad in Prozent (zum Beispiel sensor.batterie_wirkungsgrad) oder direkt eine Zahl (zum Beispiel 90). Ohne Angabe rechnet die Karte mit dem Verhältnis von Entladung zu Ladung aus den Gesamtzählern.": "Chỉ dùng khi bật “Trừ hao tổn bộ lưu trữ”. Nhập cảm biến/helper báo hiệu suất theo phần trăm (ví dụ sensor.battery_efficiency) hoặc nhập trực tiếp một số như 90. Nếu để trống, thẻ tính bằng tỷ lệ điện xả so với điện nạp từ công tơ tổng.",
  "PV heute": "Điện mặt trời hôm nay",
  "Netzbezug heute (nicht der Gesamtverbrauch)": "Điện mua từ lưới hôm nay (không phải tổng điện tiêu thụ)",
  "Einspeisung heute": "Điện phát lên lưới hôm nay",
  "Batterie geladen heute": "Điện nạp vào bộ lưu trữ hôm nay",
  "Batterie entladen heute": "Điện xả từ bộ lưu trữ hôm nay",
  "Preise, Haus und Anlage (optional)": "Giá điện, ngôi nhà và hệ thống (không bắt buộc)",
  "Mit Preisen zeigt die Karte Geldwerte. Die Anschaffungskosten ergeben die Amortisation, der Hausverbrauch die nächtliche Grundlast.": "Khai báo giá điện để hiển thị các giá trị chi phí. Chi phí đầu tư được dùng để tính hoàn vốn; điện tiêu thụ trong nhà được dùng để tính tải nền ban đêm.",
  "Ohne Sensor oder Helfer: einfach den Preis aus deiner Rechnung eintragen, zum Beispiel 34.": "Nếu không có cảm biến/helper, nhập giá trên hóa đơn, ví dụ 34.",
  "Für einen Tarif mit zwei Preisen am Tag, zum Beispiel 0 bis 5 Uhr günstiger. Zeiten in ganzen Stunden, jeden Tag gleich, auch über Mitternacht (22 bis 6). Alle anderen Stunden zählen zum normalen Preis oben. Die Statistik rechnet dann Stunde für Stunde, auch rückwirkend, der Energiefluss nimmt den Preis der aktuellen Stunde.": "Dành cho biểu giá có hai mức trong ngày, ví dụ giá rẻ từ 0 đến 5 giờ. Nhập giờ nguyên; lịch áp dụng giống nhau mỗi ngày và có thể qua nửa đêm (22 đến 6). Các giờ còn lại dùng giá thông thường phía trên. Thống kê tính lại theo từng giờ, kể cả dữ liệu cũ; thẻ dòng năng lượng dùng giá của giờ hiện tại.",
  "Früherer Preis 1: gültig bis (JJJJ-MM-TT)": "Giá điện cũ 1: có hiệu lực đến (YYYY-MM-DD)",
  "Für Stromkosten, PV-Ersparnis und Kosten pro Verbraucher: So rechnen vergangene Monate mit dem Preis von damals. Danach gilt der Preis oben. Ein Sensor mit Langzeitstatistik, etwa bei dynamischem Tarif, braucht das nicht.": "Dùng để tính chi phí điện, tiền tiết kiệm từ PV và chi phí theo thiết bị: các tháng trước được tính theo giá điện tại thời điểm đó. Sau ngày này áp dụng giá phía trên. Không cần khai báo nếu cảm biến đã có thống kê dài hạn, ví dụ biểu giá động.",
  "Früherer Preis 1: Cent pro kWh": "Giá điện cũ 1: cent/kWh",
  "Früherer Preis 2: gültig bis (JJJJ-MM-TT)": "Giá điện cũ 2: có hiệu lực đến (YYYY-MM-DD)",
  "Früherer Preis 2: Cent pro kWh": "Giá điện cũ 2: cent/kWh",
  "Früherer Preis 3: gültig bis (JJJJ-MM-TT)": "Giá điện cũ 3: có hiệu lực đến (YYYY-MM-DD)",
  "Früherer Preis 3: Cent pro kWh": "Giá điện cũ 3: cent/kWh",
  "Grundpreis Strom (Euro pro Monat)": "Phí cố định điện lực (euro/tháng)",
  "Optional. Den Grundpreis aus deiner Rechnung eintragen, zum Beispiel 12,50 pro Monat (Jahresbetrag durch 12 teilen). Er zählt anteilig je Tag in „Stromkosten Netz“ mit, für Heute, Woche, Monat, Jahr und Gesamt. Einmalige Anschlusskosten und Boni gehören nicht hierher.": "Không bắt buộc. Nhập phí cố định hàng tháng trên hóa đơn, ví dụ 12,50/tháng (lấy phí năm chia 12). Khoản phí được phân bổ theo ngày vào chi phí điện lưới trong các khoảng Hôm nay, Tuần, Tháng, Năm và Tổng. Không nhập phí đấu nối một lần hoặc tiền thưởng.",
  "Früherer Grundpreis 1: gültig bis (JJJJ-MM-TT)": "Phí cố định cũ 1: có hiệu lực đến (YYYY-MM-DD)",
  "Wie bei den früheren Strompreisen: Bis zu diesem Tag gilt der frühere Grundpreis, danach der Grundpreis oben.": "Tương tự giá điện cũ: phí cố định cũ có hiệu lực đến ngày này; sau đó dùng phí cố định hiện tại phía trên.",
  "Früherer Grundpreis 1: Euro pro Monat": "Phí cố định cũ 1: euro/tháng",
  "Früherer Grundpreis 2: gültig bis (JJJJ-MM-TT)": "Phí cố định cũ 2: có hiệu lực đến (YYYY-MM-DD)",
  "Früherer Grundpreis 2: Euro pro Monat": "Phí cố định cũ 2: euro/tháng",
  "Anschaffungskosten der PV-Anlage (Euro)": "Chi phí đầu tư hệ thống PV (euro)",
  "Gesamtpreis der Anlage laut Rechnung, zum Beispiel 18000. Damit berechnet die Karte die Amortisation.": "Tổng chi phí hệ thống theo hóa đơn, ví dụ 18000. Thẻ dùng giá trị này để tính thời gian hoàn vốn.",
  "oder Anschaffungskosten aus einem Sensor oder Helfer": "hoặc lấy chi phí đầu tư từ cảm biến/helper",
  "Jahresziel für den Netzbezug (kWh)": "Mục tiêu điện mua từ lưới trong năm (kWh)",
  "Optional, zum Beispiel 8000. Die Karte zeigt dann, wie viel vom Jahresziel verbraucht ist, das Soll bis heute und die Hochrechnung.": "Không bắt buộc, ví dụ 8000. Thẻ sẽ hiển thị phần mục tiêu năm đã sử dụng, mức tiêu thụ dự kiến đến hôm nay và dự báo cả năm.",
  "Soll im Jahresbudget": "Phân bổ mục tiêu điện năng năm",
  "Mit dem Verlauf des Vorjahres steigt das Soll im Winter schneller als im Sommer. Fehlt ein volles Vorjahr, rechnet die Karte gleichmäßig.": "Theo dữ liệu năm trước, mức mục tiêu tăng nhanh hơn vào mùa đông so với mùa hè. Nếu không có đủ dữ liệu một năm trước, thẻ sẽ phân bổ đều.",
  "Bereits erwirtschaftet vor Beginn der Zähler (Euro)": "Số tiền đã tiết kiệm trước khi bắt đầu ghi công tơ (euro)",
  "Nur nötig, wenn die Anlage schon lief, bevor Home Assistant die Zähler erfasst hat. Der Betrag wird zur Amortisation addiert.": "Chỉ cần nếu hệ thống đã hoạt động trước khi Home Assistant bắt đầu ghi công tơ. Số tiền này được cộng vào phần đã hoàn vốn.",
  "Hausverbrauch (Leistung)": "Công suất tiêu thụ trong nhà",
  "Kosten": "Chi phí",
  "Kosten pro Verbraucher (optional)": "Chi phí theo thiết bị (không bắt buộc)",
  "Zeigt je Gerät die Netzkosten und was Solar und Batterie gespart haben, heute, in dieser Woche, im Monat und im Jahr. Weitere Verbraucher gehen unter \"Alle Felder\" oder in YAML.": "Hiển thị chi phí điện lưới và khoản tiết kiệm nhờ điện mặt trời/bộ lưu trữ cho từng thiết bị theo hôm nay, tuần này, tháng này và năm nay. Có thể thêm thiết bị trong tab “Tất cả trường” hoặc YAML.",
  "Verbraucher 1: Name": "Thiết bị 1: tên",
  "Zum Beispiel E-Auto oder Wärmepumpe. Symbol und Farbe wählt die Karte selbst, in YAML gehen auch eigene.": "Ví dụ xe điện hoặc máy bơm nhiệt. Thẻ tự chọn biểu tượng và màu; có thể đặt riêng trong YAML.",
  "Verbraucher 1: Energie": "Thiết bị 1: điện năng",
  "Gesamtzähler in kWh. Die Karte teilt ihn jede Stunde so auf, wie das Haus gerade versorgt wurde. Das ist eine Schätzung.": "Công tơ điện năng tích lũy (kWh). Thẻ ước tính phân bổ nguồn điện theo từng giờ dựa trên cách ngôi nhà được cấp điện.",
  "Verbraucher 1: Leistung": "Thiết bị 1: công suất",
  "Verbraucher 1: Energie aus dem Netz": "Thiết bị 1: điện năng từ lưới",
  "Nur wenn du eigene Zähler je Quelle hast, zum Beispiel von der Wallbox. Dann misst die Karte, statt zu schätzen, und braucht den Zähler oben nicht.": "Chỉ dùng nếu có công tơ riêng cho từng nguồn, ví dụ bộ sạc xe điện. Khi đó thẻ đo trực tiếp thay vì ước tính và không cần công tơ tổng phía trên.",
  "Verbraucher 1: Energie aus der Batterie": "Thiết bị 1: điện năng từ bộ lưu trữ",
  "Verbraucher 1: Energie aus PV": "Thiết bị 1: điện năng từ PV",
  "Verbraucher 2: Name": "Thiết bị 2: tên",
  "Verbraucher 2: Energie": "Thiết bị 2: điện năng",
  "Verbraucher 2: Leistung": "Thiết bị 2: công suất",
  "Verbraucher 2: Energie aus dem Netz": "Thiết bị 2: điện năng từ lưới",
  "Verbraucher 2: Energie aus der Batterie": "Thiết bị 2: điện năng từ bộ lưu trữ",
  "Verbraucher 2: Energie aus PV": "Thiết bị 2: điện năng từ PV",
  "Verbraucher 3: Name": "Thiết bị 3: tên",
  "Verbraucher 3: Energie": "Thiết bị 3: điện năng",
  "Verbraucher 3: Leistung": "Thiết bị 3: công suất",
  "Verbraucher 3: Energie aus dem Netz": "Thiết bị 3: điện năng từ lưới",
  "Verbraucher 3: Energie aus der Batterie": "Thiết bị 3: điện năng từ bộ lưu trữ",
  "Verbraucher 3: Energie aus PV": "Thiết bị 3: điện năng từ PV",
  "Verbraucher 4: Name": "Thiết bị 4: tên",
  "Verbraucher 4: Energie": "Thiết bị 4: điện năng",
  "Verbraucher 4: Leistung": "Thiết bị 4: công suất",
  "Verbraucher 4: Energie aus dem Netz": "Thiết bị 4: điện năng từ lưới",
  "Verbraucher 4: Energie aus der Batterie": "Thiết bị 4: điện năng từ bộ lưu trữ",
  "Verbraucher 4: Energie aus PV": "Thiết bị 4: điện năng từ PV",
  "Langzeit": "Dài hạn",
  "Langzeit-Ansicht (optional)": "Chế độ xem dài hạn (không bắt buộc)",
  "Standardmäßig aus. Eingeschaltet zeigt die Karte alle Jahre aus der Langzeitstatistik von Home Assistant: Jahre blättern, Reiter \"Gesamt\" und Hinweise auf fehlende Monate. Ausgeschaltet bleibt die Karte wie bisher.": "Mặc định tắt. Khi bật, thẻ hiển thị tất cả các năm từ thống kê dài hạn của Home Assistant, cho phép chuyển năm, có tab “Tổng” và cảnh báo các tháng thiếu dữ liệu. Khi tắt, thẻ hoạt động như trước.",
  "Langzeit-Ansicht einschalten": "Bật chế độ xem dài hạn",
  "Importierte PV-Historie (nur mit Langzeit-Ansicht)": "Dữ liệu lịch sử PV đã nhập (chỉ dùng với chế độ dài hạn)",
  "Nur für zuvor importierte Altdaten: Statistik-ID eintragen, zum Beispiel sensor:deye_ac_historisch. Die Werte erscheinen nur in den Balken und bei \"PV gesamt\", Geldwerte und Autarkie bleiben unverändert.": "Chỉ dành cho dữ liệu cũ đã nhập: điền ID thống kê, ví dụ sensor:deye_ac_historisch. Giá trị chỉ xuất hiện trong biểu đồ cột và mục “Tổng PV”; các giá trị tiền và mức tự chủ không thay đổi.",
  "Historie gilt bis einschließlich (JJJJ-MM)": "Dữ liệu lịch sử áp dụng đến hết (YYYY-MM)",
  "Zum Beispiel 2026-04. Ohne Angabe füllt die Historie nur Monate, für die dein PV-Zähler keine Werte hat.": "Ví dụ 2026-04. Nếu để trống, dữ liệu lịch sử chỉ bổ sung những tháng mà công tơ PV không có giá trị.",
  "Bezeichnung der Historie": "Tên dữ liệu lịch sử",
  "Steht in der Legende, zum Beispiel \"AC-Abgabe\". Sonst \"Historie\".": "Hiển thị trong chú giải, ví dụ “Công suất AC đầu ra”; nếu không đặt tên thì dùng “Lịch sử”.",
  "Groß und Sehr groß vergrößern die kleinen Texte (Beschriftungen, Zeilen unter den Werten, Fußzeile). Doppelt und Dreifach vergrößern auch die großen Werte.": "Cỡ Lớn và Rất lớn phóng to chữ nhỏ (nhãn, dòng mô tả dưới giá trị và chân trang). Gấp đôi và Gấp ba cũng phóng to các số chính.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder.": "Đã lưu tất cả. Chọn “Hoàn tất” để xem toàn bộ trường.",
  "Trình hướng dẫn": "Trình hướng dẫn",
  "Tất cả trường": "Tất cả trường",
  "Đang tải biểu mẫu…": "Đang tải biểu mẫu…",
  "Ngôn ngữ hiển thị của thẻ": "Ngôn ngữ hiển thị của thẻ",
  "Cỡ chữ": "Cỡ chữ"
});

  Object.assign(EN, {
  "Legt Räume anhand der Bereiche in Home Assistant an und ordnet alle Geräte mit Leistungssensor zu (Schalter und Energiezähler desselben Geräts werden mit übernommen). Danach kannst du alles anpassen.": "Creates rooms from Home Assistant areas and adds devices with power sensors. Switches and energy meters belonging to the same device are included. You can edit everything afterwards.",
  "Räume und Geräte aus Bereichen vorschlagen": "Suggest rooms and devices from areas",
  "Es wurden keine Geräte mit Leistungssensor gefunden.": "No devices with power sensors were found.",
  "{n} Geräte in {r} Räumen gefunden. Bestehende Räume ersetzen?\\nOK = ersetzen, Abbrechen = anhängen": "Found {n} devices in {r} rooms. Replace existing rooms?\\nOK = replace, Cancel = append",
  "Das Formular konnte nicht geladen werden. Bitte die Seite neu laden (Strg + F5) oder die Karte im YAML-Editor bearbeiten.": "The form could not be loaded. Reload the page (Ctrl + F5) or edit the card in YAML.",
  "Optional. Standardmäßig folgt der Editor automatisch der Home-Assistant-Profilsprache. Die Anzeigesprache der Karte kann hier unabhängig davon festgelegt werden. Zahlen- und Uhrzeitformat richten sich nach deinem Profil.": "Optional. The editor automatically follows your Home Assistant profile language. The card display language can be set independently here. Number and time formats follow your profile.",
  "Nicht verwendbar": "Not available"
});
  Object.assign(VI, {
  "Legt Räume anhand der Bereiche in Home Assistant an und ordnet alle Geräte mit Leistungssensor zu (Schalter und Energiezähler desselben Geräts werden mit übernommen). Danach kannst du alles anpassen.": "Tự tạo khu vực từ các Area trong Home Assistant và thêm thiết bị có cảm biến công suất. Công tắc và công tơ điện năng thuộc cùng thiết bị cũng được thêm vào. Sau đó bạn có thể chỉnh sửa lại.",
  "Räume und Geräte aus Bereichen vorschlagen": "Đề xuất khu vực và thiết bị từ Areas",
  "Es wurden keine Geräte mit Leistungssensor gefunden.": "Không tìm thấy thiết bị nào có cảm biến công suất.",
  "{n} Geräte in {r} Räumen gefunden. Bestehende Räume ersetzen?\\nOK = ersetzen, Abbrechen = anhängen": "Tìm thấy {n} thiết bị trong {r} khu vực. Thay thế các khu vực hiện có?\\nOK = thay thế, Hủy = thêm vào",
  "Das Formular konnte nicht geladen werden. Bitte die Seite neu laden (Strg + F5) oder die Karte im YAML-Editor bearbeiten.": "Không thể tải biểu mẫu. Hãy tải lại trang (Ctrl + F5) hoặc chỉnh sửa thẻ trong YAML.",
  "Optional. Standardmäßig folgt der Editor automatisch der Home-Assistant-Profilsprache. Die Anzeigesprache der Karte kann hier unabhängig davon festgelegt werden. Zahlen- und Uhrzeitformat richten sich nach deinem Profil.": "Không bắt buộc. Trình chỉnh sửa tự động theo ngôn ngữ hồ sơ Home Assistant. Có thể đặt riêng ngôn ngữ hiển thị của thẻ tại đây. Định dạng số và giờ theo hồ sơ của bạn.",
  "Nicht verwendbar": "Không sử dụng được"
});
  Object.assign(EN, {
  "Bezugspreis und Einspeisevergütung als Sensor oder input_number (Euro pro kWh). Die Bewertung \"entgangener Nutzen\" rechnet Strom, den dein Haus selbst gebraucht hätte, zum Bezugspreis ab.": "Configure import price and feed-in tariff using sensors or input_number helpers (euros per kWh). “Opportunity cost” values electricity your home could have used itself at the grid import price.",
  "Alles hier ist optional. Mit einem Abschlag zeigt die Karte Fortschritt, Hochrechnung und Saldo. Für die Live-Anzeige trägst du je Bereich im Reiter \"Alle Felder\" einen Leistungssensor (W) ein.": "All settings here are optional. A monthly payment enables progress, projection and balance. For live readings, add a power sensor (W) for each area under “All fields”.",
  "Zähler 2": "Meter 2",
  "Für die Ansicht \"Heute\".": "For the “Today” view.",
  "Für Hybrid-Wechselrichter, deren Zähler nur ihre Abgabe zählen. Zeichen dafür: \"Autarkie\" ist zu niedrig, oder der Verbrauch wirkt zu klein.": "For hybrid inverters whose meter counts only inverter output. A sign is unusually low self-sufficiency or home consumption.",
  "Optional. Von der Batterie kommen nur etwa 90 % der geladenen Energie wieder heraus, der Rest ist Verlust und hat nichts gespart. Mit dieser Option zieht die Karte den Verlust von der Solar-Ersparnis und der Amortisation ab (Ladung mal Verlustanteil). Der Wirkungsgrad kommt aus den Gesamtzählern für Ladung und Entladung (wie die Anzeige \"Wirkungsgrad\") oder aus dem Feld darunter. Nicht mit \"PV-Zähler zählt ohne Batterie-Ladung\", dort sind die Verluste schon heraus.": "A battery typically returns only about 90% of the charged energy; the remainder is lost. When enabled, the card deducts these losses from solar savings and payback. Efficiency is calculated from lifetime charge/discharge meters (as shown by “Efficiency”) or from the field below. Do not combine this with “PV meter excludes battery charging”, where losses are already excluded.",
  "Nur mit \"Batterieverluste abziehen\". Ein Sensor oder Helfer mit dem Wirkungsgrad in Prozent (zum Beispiel sensor.batterie_wirkungsgrad) oder direkt eine Zahl (zum Beispiel 90). Ohne Angabe rechnet die Karte mit dem Verhältnis von Entladung zu Ladung aus den Gesamtzählern.": "Only used with “Deduct battery losses”. Enter a sensor/helper reporting efficiency as a percentage (e.g. sensor.battery_efficiency), or a number such as 90. If omitted, the card calculates it from lifetime discharge divided by charge.",
  "Zeigt je Gerät die Netzkosten und was Solar und Batterie gespart haben, heute, in dieser Woche, im Monat und im Jahr. Weitere Verbraucher gehen unter \"Alle Felder\" oder in YAML.": "Shows each device’s grid costs and savings from solar and battery storage for today, this week, month and year. Add more consumers under “All fields” or in YAML.",
  "Standardmäßig aus. Eingeschaltet zeigt die Karte alle Jahre aus der Langzeitstatistik von Home Assistant: Jahre blättern, Reiter \"Gesamt\" und Hinweise auf fehlende Monate. Ausgeschaltet bleibt die Karte wie bisher.": "Off by default. When enabled, the card shows all years from Home Assistant long-term statistics, lets you browse years, adds a “Total” tab and notes missing months. When disabled, the card works as before.",
  "Nur für zuvor importierte Altdaten: Statistik-ID eintragen, zum Beispiel sensor:deye_ac_historisch. Die Werte erscheinen nur in den Balken und bei \"PV gesamt\", Geldwerte und Autarkie bleiben unverändert.": "Only for previously imported historical data. Enter the statistics ID, e.g. sensor:deye_ac_historisch. Values appear only in the bars and “Total solar”; monetary values and self-sufficiency remain unchanged.",
  "Steht in der Legende, zum Beispiel \"AC-Abgabe\". Sonst \"Historie\".": "Shown in the legend, e.g. “AC output”; otherwise “History”.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder.": "Everything has been saved. Select “Done” to view all fields.",
  "Batteriespeicher": "Battery storage",
  "Weitere Speicher": "Additional storage units",
  "Noch mehr Speicher": "More storage units",
  "Speicher": "Storage unit",
  "Speicher 4/5": "Storage units 4/5",
  "Für Hybrid-Wechselrichter, deren Tagesertrag nur die Abgabe des Wechselrichters zählt. Zeichen dafür: \"Autarkie heute\" steht bei 0 %, und \"Haus heute\" ist viel zu niedrig. Braucht \"Geladen heute\" und \"Entladen heute\" beim Speicher.": "For hybrid inverters whose daily yield meter counts only the inverter output. Signs include “Self-sufficiency today” staying at 0% or home consumption appearing too low. Requires the storage unit’s “Charged today” and “Discharged today” sensors.",
  "Eine Tagesprognose in kWh (zum Beispiel Forecast.Solar \"Energie Produktion heute\" oder Solcast \"Prognose heute\") erscheint als \"Prognose heute\" in kWh. Eine Leistungsprognose in W/kW zeigt \"Prognose\" in Watt.": "A daily energy forecast in kWh (e.g. Forecast.Solar “Energy production today” or Solcast “Forecast today”) is displayed as “Forecast today” in kWh. A power forecast in W/kW is displayed in watts.",
  "Erwartete Produktion für morgen, zum Beispiel von Forecast.Solar oder Solcast. Erscheint als Kachel \"PV morgen\" unten in der Karte.": "Expected production for tomorrow, for example from Forecast.Solar or Solcast. Appears in the “Solar tomorrow” tile at the bottom of the card.",
  "Aktivieren, wenn der Sensor die Erzeugung als negativen Wert meldet.": "Enable this if the sensor reports generation as a negative value.",
  "Optional. Die Kachel „PV morgen“ unten zeigt dann die Summe beider Anlagen.": "Optional. The “Solar tomorrow” tile then shows the combined production of both systems.",
  "Optional. Die Kachel „PV übermorgen“ unten zeigt dann die Summe beider Anlagen.": "Optional. The “Solar day after tomorrow” tile then shows the combined production of both systems.",
  "Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank. Nummer wie in den Kacheln: 1 = Batterie, 2 = der erste Speicher unter Weitere Speicher. Der Speicher braucht dann die Ausgangsleistung ins Haus (AC-Abgabe).": "For storage units with their own solar panels, such as Anker SOLIX Solarbank. Use the number shown on the tiles: 1 is the primary battery; 2 is the first unit under Additional storage units. The unit also needs its output-to-home (AC output) sensor.",
  "Nur wenn dein System zwei Sensoren hat (Bezug und Einspeisung, beide positiv). Dann das Feld \"Netzleistung\" leer lassen.": "Use only if your system has two separate sensors (import and export, both positive). Leave “Grid power” empty.",
  "Bis zu diesem Ladestand wird die Batterie entladen. Viele Wechselrichter bieten dafür eine Zahl-Entität an (zum Beispiel \"Entlade-Ende-Ladestand\"). Die Karte zeigt die Grenze auf dem Ladebalken und rechnet die nutzbare Kapazität.": "The battery discharges down to this state of charge. Many inverters provide a number entity for this (e.g. “Discharge end state of charge”). The card marks the limit on the charge bar and calculates usable capacity.",
  "Für die Prognose \"voll um / reicht bis\".": "Used for the “Full at / lasts until” forecast.",
  "Für \"Autarkie heute\" und \"Haus heute\". Ohne diese beiden Werte zählt der Batterie dort nicht als eigener Strom.": "Used for “Self-sufficiency today” and “Home today”. Without these values, battery energy is not counted separately in those figures.",
  "Nur für Speicher, die der Wechselrichter oder Netzzähler nicht kennt, zum Beispiel an der Steckdose. Seine Ladung zählt als Verbrauch, seine Abgabe als Quelle im Ring und im Hausverbrauch.": "Only for storage units not measured by the inverter or grid meter, such as a plug-in battery. Charging counts as consumption; discharging counts as a source in the energy ring and home consumption.",
  "Optional. Hast du mehr als einen Speicher, trage hier den zweiten und dritten ein, im nächsten Schritt den vierten und fünften. Jeder bekommt eine eigene Kachel, Ring und Tageswerte rechnen mit der Summe. Der erste Speicher steht im Schritt davor.": "Optional. If you have multiple storage units, enter units 2 and 3 here, then units 4 and 5 in the next step. Each gets its own tile; the ring and daily totals use their combined values. The primary unit is configured in the previous step.",
  "Hat dein System getrennte Sensoren für Laden und Entladen, trägst du sie unter Alle Felder ein.": "If your system has separate charge and discharge sensors, configure them under “All fields”.",
  "Nur für Speicher mit eigenen Solarmodulen (siehe „Zweite Anlage läuft durch Speicher“). Bei der Anker Solarbank: „AC-Ausgang“.": "Only for storage units with their own solar panels (see “Second system flows through storage unit”). On Anker Solarbank this is “AC output”.",
  "Optional. Leistung, die der Speicher aus dem Hausnetz zieht. Bei der Anker Solarbank: „Netzbezugsleistung“. Ohne Angabe gilt 0.": "Optional. Power drawn by the storage unit from the home electrical system. On Anker Solarbank this is “Grid input power”. Defaults to 0.",
  "Optional. Nur wenn du einen vierten oder fünften Speicher hast, zum Beispiel mehrere Solarbänke. Sonst einfach weiter. Per YAML (batteries) gehen auch mehr.": "Optional. Use this step only if you have a fourth or fifth storage unit, for example multiple solar banks. Otherwise continue. YAML (`batteries`) supports more units.",
  "Optional. Ohne Angabe berechnet die Karte den Wert aus PV-Ertrag, Netzbezug, Einspeisung und Batterie heute.": "Optional. If omitted, the card calculates this value from solar generation, grid import, grid export and today’s storage data.",
  "Eigene Kacheln mit Linie zum Haus. Sie zählen nicht zum Strom: Hausverbrauch, Ring und Autarkie bleiben gleich. Überspringen, wenn du das nicht brauchst.": "Separate tiles with a line to the home. They are not included in electricity totals, home consumption, the energy ring or self-sufficiency. Skip if not needed.",
  "Optional. Dann zeigt die Kachel groß die aktuelle Leistung, und die Linie läuft nur beim Heizen. Ohne steht groß der Verbrauch von heute.": "Optional. The tile then shows current power prominently, and the flow line appears only while heating. Otherwise it shows today’s consumption.",
  "Nur nötig, wenn es keine Aufteilung in Heizung und Warmwasser gibt.": "Only needed if heating and hot water are not reported separately.",
  "Bei Öl zeigt die Kachel Liter und heißt „Öl“. Die Sensoren dürfen kWh, Liter oder m³ zählen. Die kWh je Liter stellst du im Reiter „Alle Felder“ ein.": "For oil, the tile is labelled “Oil” and displays litres. Sensors may report kWh, litres or m³. Set kWh per litre under “All fields”.",
  "Nur bei Sensoren in m³. Steht auf der Gasrechnung als Brennwert × Zustandszahl, meist um 10. Ohne zeigt die Kachel m³.": "Only for sensors reporting m³. This is the calorific value × correction factor on your gas bill, usually around 10. If omitted, the tile displays m³.",
  "Zum Beispiel „Trinkwasser“. Mit einem zweiten Zähler (zum Beispiel Zisterne) tragen beide einen Namen.": "For example, “Drinking water”. If you have a second meter (e.g. a rainwater cistern), give both meters a name.",
  "Optional. Eine eigene Kachel, zum Beispiel für Zisternenwasser. Einen dritten Zähler und Durchfluss-Sensoren gibt es im Reiter „Alle Felder“.": "Optional. Adds a separate tile, for example for cistern water. Configure a third meter and flow sensors under “All fields”.",
  "Wähle Geräte mit eigenem Leistungssensor, zum Beispiel Wärmepumpe, Wallbox oder Trockner. Geräte ohne Leistungssensor (zum Beispiel eine Boiler-Freigabe) zeigst du als Statuskachel mit EIN oder AUS. Gruppen (z. B. je Raum) findest du unter \"Alle Felder\".": "Select devices with their own power sensor, such as a heat pump, EV charger or dryer. Devices without a power sensor (for example, a boiler enable switch) can be shown as ON/OFF status tiles. Configure groups, such as rooms, under “All fields”.",
  "Optional, nur bei zwei Zählern hintereinander: Davon abziehen (Differenz, z. B. Haushaltszähler):": "Optional; only for two meters connected in series: subtract this meter (difference, e.g. the household meter):",
  "Eigener Preis in Cent pro kWh (optional): zeigt die Kosten pro Stunde in der Kachel": "Custom price in cents per kWh (optional); displays the hourly cost in the tile",
  "Zum Beispiel 10: Die Kachel erscheint nur, wenn mindestens 10 % des Hausverbrauchs keiner Gruppe zugeordnet sind.": "For example, 10: the tile appears only when at least 10% of home consumption is not assigned to a group.",
  "Leer: alle Gruppen nebeneinander in einer Reihe. 1: jede Gruppe in einer eigenen Reihe über die volle Breite, die Namen sind dann besser lesbar. Stehen Gruppen untereinander, zeichnet die Karte eine Sammel-Linie.": "Blank: show all groups side by side in one row. 1: show each group in its own full-width row for easier reading. When groups are stacked, the card draws one combined flow line.",
  "Optional. Verbraucher, Gruppen und Geräte in Gruppen verschwinden, wenn sie unter „Aktiv ab“ (Standard 10 W) liegen, und erscheinen sofort wieder, sobald sie laufen. Damit nichts flackert, müssen sie 30 Sekunden ruhen (einstellbar mit „hide_zero_delay“ im YAML). Sie zählen weiter zum Hausverbrauch und zu „Nicht erfasst“.": "Optional. Consumers, groups and devices in groups are hidden when they fall below “Active above” (10 W by default), and reappear as soon as they run. To prevent flicker, they must remain inactive for 30 seconds (adjustable with `hide_zero_delay` in YAML). They still count toward home consumption and “Unassigned”.",
  "Zum Beispiel 8: Von allen eingetragenen Verbrauchern erscheinen nur die 8 mit der höchsten Leistung, nach Leistung absteigend. Die Reihenfolge wechselt erst nach 30 Sekunden, damit die Kacheln nicht springen. Leer: alle zeigen.": "For example, 8: show only the eight highest-power consumers, sorted by power. The order changes only every 30 seconds to prevent tiles jumping around. Leave blank to show all.",
  "Zeigt bei einzelnen Verbrauchern ohne Gruppen eine Kachel mit dem Teil des Hausverbrauchs, der keinem Gerät zugeordnet ist (Hausverbrauch minus Summe der Verbraucher). Bei Gruppen erscheint sie ohnehin.": "For individual consumers without groups, show a tile for the portion of home consumption not assigned to a device (home consumption minus all consumers). It is already shown when groups are configured.",
  "Die Kachel zeigt den Teil des Hausverbrauchs, der keinem Gerät und keiner Gruppe zugeordnet ist (Hausverbrauch minus Summe der Gruppen).": "Shows the portion of home consumption not assigned to a device or group (home consumption minus all groups).",
  "Bei vielen Geräten wirkt eine einzelne Sammel-Linie zum ganzen Bereich ruhiger.": "With many devices, one combined line to the whole section looks cleaner.",
  "Für einen Tarif mit zwei Preisen am Tag, zum Beispiel 0 bis 5 Uhr günstiger. Zeiten in ganzen Stunden, jeden Tag gleich, auch über Mitternacht (22 bis 6). Alle anderen Stunden zählen zum normalen Preis oben. Die Statistik rechnet Stunde für Stunde, der Energiefluss nimmt den Preis der aktuellen Stunde.": "For a tariff with two daily rates, such as a cheaper rate from 00:00 to 05:00. Enter whole hours; the schedule is the same every day and may cross midnight (22 to 6). All other hours use the standard price above. Statistics recalculate each hour; the energy-flow card uses the current hour’s price.",
  "Standard: ab 1000 W wird auf kW umgeschaltet. Aktiviert: immer Watt, zum Beispiel 2.350 W.": "Default: switch to kW from 1000 W. When enabled, always display watts, e.g. 2,350 W.",
  "Mit 3D zeigt die Karte Haus, Solar, Netz und Speicher als Objekte. Die Werte bleiben gleich.": "3D displays the home, solar, grid and storage as objects. The underlying values remain the same.",
  "Optional. Zeigt bei jedem Verbraucher rechts neben der Leistung den Anteil am Hausverbrauch in Prozent, in derselben Farbe und Größe. Nicht in der Kurzansicht.": "Optional. Shows each consumer’s share of home consumption as a percentage beside its power, using the same color and size. Not available in compact view.",
  "Optional. Zeigt in der Batterie-Kachel rechts neben der Leistung den Ladestand in Prozent (gesamt, nicht \"nutzbar\"), in derselben Farbe und Größe.": "Optional. Shows the battery’s state of charge as a percentage beside its power in the battery tile (total, not “usable”), using the same color and size.",
  "Optional. Mit \"Rechts\" steht die Netz-Kachel rechts neben dem Haus (mit Batterie darüber), links bleibt nur Solar. Das spart Höhe, besonders am Handy, in der Kurzansicht und ohne Batterie. Gilt auch in der 3D-Ansicht.": "Optional. “Right” places the grid tile to the right of the home (with the battery above it), leaving only solar on the left. This saves vertical space, especially on phones, in compact view and without a battery. Also applies to 3D view.",
  "Optional. Mit \"Nach Autarkie\" färbt sich das Symbol im Ring: grün bei 100 % Autarkie (kein Netzbezug), gelb von 50 bis 99 %, rot darunter. Standard bleibt Türkis.": "Optional. “By self-sufficiency” colors the ring icon green at 100% (no grid import), yellow from 50 to 99%, and red below 50%. The default is teal.",
  "Mit \"Farbe der größten Quelle\" nimmt die Zahl über dem Haus die Farbe des largest Anteils im Ring an.": "With “Color of largest source”, the number above the home uses the color of the largest share in the ring.",
  "Optional. Ein Faktor von 0,5 bis 4: 1,5 macht die Zahl über dem Haus anderthalbmal so groß, zum Beispiel für ein Wandtablet. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Optional. A factor from 0.5 to 4. For example, 1.5 makes the number above the home 50% larger, useful for a wall tablet. Leave blank for the default size. Also applies to 3D view.",
  "Optional. Ein Faktor von 0,5 bis 4 nur für die Beschriftung unter der Zahl am Haus. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Optional. A factor from 0.5 to 4 for the label below the number in the home tile only. Leave blank for the default size. Also applies to 3D view.",
  "Optional. Ein Faktor von 0,5 bis 4 für die Anteile Solar, Batterie und Netz am Haus. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Optional. A factor from 0.5 to 4 for the solar, battery and grid percentages above the home. Leave blank for the default size. Also applies to 3D view.",
  "Kompakte Übersicht auf einen Blick: Solar, Netz und Batterie neben dem Ring, Gruppen ohne Geräteliste, ohne Zusatztexte. Ein Tipp auf eine Gruppe zeigt alle ihre Geräte. \"Nur auf dem Handy\" zeigt auf dem Tablet weiter die ausführliche Ansicht.": "A compact overview: solar, grid and battery beside the ring; groups without device lists or extra text. Tap a group to see its devices. “Mobile only” keeps the detailed view on tablets.",
  "Optional. Zeigt unter der Kopfzeile ein Band mit dem Wetter der nächsten Stunden, dazu Temperatur sowie Sonnenaufgang und -untergang. Die Stundenwerte brauchen eine Wetter-Integration mit Vorhersage (zum Beispiel Met.no oder Deutscher Wetterdienst). Im YAML-Editor schaltet weather: auto die erste vorhandene Wetter-Entität ein.": "Optional. Shows a weather strip below the header with the coming hours, temperature, sunrise and sunset. Hourly values require a weather integration with forecasts (e.g. Met.no). In YAML, `weather: auto` selects the first available weather entity.",
  "Ist am Handy oder Tablet \"Bewegung reduzieren\" eingeschaltet (iPhone: Einstellungen → Bedienungshilfen → Bewegung), stehen Linien und Ring still. \"Immer\" animiert trotzdem. \"Aus\" hält alle Bewegungen an, auch das Hochzählen der Zahlen, und entlastet schwache Geräte.": "If “Reduce motion” is enabled on a phone or tablet (iPhone: Settings → Accessibility → Motion), flow lines and the ring remain still. “Always” animates anyway. “Off” stops all motion, including number count-ups, and reduces load on slower devices.",
  "Groß und Sehr groß vergrößern die kleinen Texte, zum Beispiel Ladestand, Kennzahlen oben rechts und Beschriftungen. Doppelt und Dreifach (eine Zahl) vergrößern zusätzlich die Zahlen in den Kacheln. Im Formular unter Alle Felder kannst du auch eine eigene Zahl eintragen, zum Beispiel 1,5. Wird die Karte dadurch zu hoch, schalte Auf Bildschirmhöhe skalieren aus.": "Large and Very large enlarge small text such as state of charge, top-right metrics and labels. Double and Triple (a number) also enlarge tile values. Under “All fields” you can enter a custom scale such as 1.5. If the card becomes too tall, turn off “Scale to screen height”.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder, zum Beispiel für Gruppen. Abfallkalender, Überschussvorschläge und Netzalarm stellst du im YAML-Editor ein.": "Everything is saved. Select “Done” to view all fields, for example to configure groups. Waste calendars, surplus suggestions and grid alarms are configured in YAML."
});
  Object.assign(VI, {
  "Bezugspreis und Einspeisevergütung als Sensor oder input_number (Euro pro kWh). Die Bewertung \"entgangener Nutzen\" rechnet Strom, den dein Haus selbst gebraucht hätte, zum Bezugspreis ab.": "Khai báo giá mua điện và giá bán điện bằng cảm biến hoặc helper input_number (euro/kWh). Cách định giá “giá trị cơ hội bị bỏ lỡ” tính lượng điện mà nhà có thể tự sử dụng theo giá mua điện lưới.",
  "Alles hier ist optional. Mit einem Abschlag zeigt die Karte Fortschritt, Hochrechnung und Saldo. Für die Live-Anzeige trägst du je Bereich im Reiter \"Alle Felder\" einen Leistungssensor (W) ein.": "Các mục này không bắt buộc. Khi nhập tiền điện tạm tính hàng tháng, thẻ hiển thị tiến độ, dự báo và số dư. Để xem dữ liệu trực tiếp, khai báo cảm biến công suất (W) cho từng khu vực trong tab “Tất cả trường”.",
  "Zähler 2": "Công tơ 2",
  "Für die Ansicht \"Heute\".": "Dùng cho chế độ xem “Hôm nay”.",
  "Für Hybrid-Wechselrichter, deren Zähler nur ihre Abgabe zählen. Zeichen dafür: \"Autarkie\" ist zu niedrig, oder der Verbrauch wirkt zu klein.": "Dành cho inverter hybrid có công tơ chỉ tính điện đầu ra của inverter. Dấu hiệu là mức tự chủ thấp bất thường hoặc điện tiêu thụ trong nhà nhỏ hơn thực tế.",
  "Optional. Von der Batterie kommen nur etwa 90 % der geladenen Energie wieder heraus, der Rest ist Verlust und hat nichts gespart. Mit dieser Option zieht die Karte den Verlust von der Solar-Ersparnis und der Amortisation ab (Ladung mal Verlustanteil). Der Wirkungsgrad kommt aus den Gesamtzählern für Ladung und Entladung (wie die Anzeige \"Wirkungsgrad\") oder aus dem Feld darunter. Nicht mit \"PV-Zähler zählt ohne Batterie-Ladung\", dort sind die Verluste schon heraus.": "Bộ lưu trữ thường chỉ trả lại khoảng 90% điện năng đã nạp; phần còn lại là hao tổn và không tạo ra tiết kiệm. Khi bật, thẻ trừ hao tổn khỏi khoản tiết kiệm điện mặt trời và thời gian hoàn vốn. Hiệu suất được tính từ công tơ tổng nạp/xả hoặc từ trường bên dưới. Không dùng cùng tùy chọn “Công tơ PV không tính phần điện dùng để sạc bộ lưu trữ”, vì hao tổn đã được loại trừ ở chế độ đó.",
  "Nur mit \"Batterieverluste abziehen\". Ein Sensor oder Helfer mit dem Wirkungsgrad in Prozent (zum Beispiel sensor.batterie_wirkungsgrad) oder direkt eine Zahl (zum Beispiel 90). Ohne Angabe rechnet die Karte mit dem Verhältnis von Entladung zu Ladung aus den Gesamtzählern.": "Chỉ dùng khi bật “Trừ hao tổn bộ lưu trữ”. Nhập cảm biến/helper báo hiệu suất theo phần trăm (ví dụ sensor.battery_efficiency) hoặc nhập trực tiếp một số như 90. Nếu để trống, thẻ tính từ tỷ lệ điện xả/điện nạp của công tơ tổng.",
  "Zeigt je Gerät die Netzkosten und was Solar und Batterie gespart haben, heute, in dieser Woche, im Monat und im Jahr. Weitere Verbraucher gehen unter \"Alle Felder\" oder in YAML.": "Hiển thị chi phí điện lưới và khoản tiết kiệm nhờ điện mặt trời/bộ lưu trữ cho từng thiết bị theo hôm nay, tuần này, tháng này và năm nay. Thêm thiết bị trong tab “Tất cả trường” hoặc YAML.",
  "Standardmäßig aus. Eingeschaltet zeigt die Karte alle Jahre aus der Langzeitstatistik von Home Assistant: Jahre blättern, Reiter \"Gesamt\" und Hinweise auf fehlende Monate. Ausgeschaltet bleibt die Karte wie bisher.": "Mặc định tắt. Khi bật, thẻ hiển thị tất cả các năm từ thống kê dài hạn của Home Assistant, cho phép chuyển năm, có tab “Tổng” và thông báo các tháng thiếu dữ liệu. Khi tắt, thẻ hoạt động như trước.",
  "Nur für zuvor importierte Altdaten: Statistik-ID eintragen, zum Beispiel sensor:deye_ac_historisch. Die Werte erscheinen nur in den Balken und bei \"PV gesamt\", Geldwerte und Autarkie bleiben unverändert.": "Chỉ dành cho dữ liệu cũ đã nhập: điền ID thống kê, ví dụ sensor:deye_ac_historisch. Giá trị chỉ xuất hiện trong biểu đồ cột và mục “Tổng PV”; các giá trị tiền và mức tự chủ không thay đổi.",
  "Steht in der Legende, zum Beispiel \"AC-Abgabe\". Sonst \"Historie\".": "Hiển thị trong chú giải, ví dụ “Công suất AC đầu ra”; nếu không đặt tên thì dùng “Lịch sử”.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder.": "Đã lưu tất cả. Chọn “Hoàn tất” để xem toàn bộ trường.",
  "Batteriespeicher": "Bộ lưu trữ chính",
  "Weitere Speicher": "Các bộ lưu trữ bổ sung",
  "Noch mehr Speicher": "Các bộ lưu trữ bổ sung 4 và 5",
  "Speicher": "Bộ lưu trữ",
  "Speicher 4/5": "Bộ lưu trữ 4/5",
  "Für Hybrid-Wechselrichter, deren Tagesertrag nur die Abgabe des Wechselrichters zählt. Zeichen dafür: \"Autarkie heute\" steht bei 0 %, und \"Haus heute\" ist viel zu niedrig. Braucht \"Geladen heute\" und \"Entladen heute\" beim Speicher.": "Dành cho inverter hybrid mà công tơ sản lượng ngày chỉ tính điện đầu ra của inverter. Dấu hiệu: “Tự chủ hôm nay” luôn 0% hoặc “Điện nhà hôm nay” thấp bất thường. Cần cảm biến “Sạc hôm nay” và “Xả hôm nay” của bộ lưu trữ.",
  "Eine Tagesprognose in kWh (zum Beispiel Forecast.Solar \"Energie Produktion heute\" oder Solcast \"Prognose heute\") erscheint als \"Prognose heute\" in kWh. Eine Leistungsprognose in W/kW zeigt \"Prognose\" in Watt.": "Dự báo sản lượng ngày theo kWh (ví dụ Forecast.Solar “Energy Production Today” hoặc Solcast “Forecast Today”) sẽ hiển thị thành “Dự báo hôm nay” theo kWh. Dự báo công suất W/kW sẽ hiển thị theo watt.",
  "Erwartete Produktion für morgen, zum Beispiel von Forecast.Solar oder Solcast. Erscheint als Kachel \"PV morgen\" unten in der Karte.": "Sản lượng dự kiến ngày mai, ví dụ từ Forecast.Solar hoặc Solcast. Hiển thị trong ô “Điện mặt trời ngày mai” ở cuối thẻ.",
  "Aktivieren, wenn der Sensor die Erzeugung als negativen Wert meldet.": "Bật nếu cảm biến báo sản lượng điện dưới dạng giá trị âm.",
  "Optional. Die Kachel „PV morgen“ unten zeigt dann die Summe beider Anlagen.": "Không bắt buộc. Ô “Điện mặt trời ngày mai” sẽ hiển thị tổng sản lượng của cả hai hệ thống.",
  "Optional. Die Kachel „PV übermorgen“ unten zeigt dann die Summe beider Anlagen.": "Không bắt buộc. Ô “Điện mặt trời ngày kia” sẽ hiển thị tổng sản lượng của cả hai hệ thống.",
  "Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank. Nummer wie in den Kacheln: 1 = Batterie, 2 = der erste Speicher unter Weitere Speicher. Der Speicher braucht dann die Ausgangsleistung ins Haus (AC-Abgabe).": "Dành cho bộ lưu trữ có tấm PV riêng, ví dụ Anker SOLIX Solarbank. Dùng số thứ tự như trên các ô: 1 là bộ lưu trữ chính; 2 là bộ lưu trữ đầu tiên trong nhóm bổ sung. Thiết bị cần cảm biến công suất đầu ra cấp cho nhà (AC output).",
  "Nur wenn dein System zwei Sensoren hat (Bezug und Einspeisung, beide positiv). Dann das Feld \"Netzleistung\" leer lassen.": "Chỉ dùng khi hệ thống có hai cảm biến riêng (mua điện và phát điện, cả hai đều dương). Khi đó để trống trường “Công suất điện lưới”.",
  "Bis zu diesem Ladestand wird die Batterie entladen. Viele Wechselrichter bieten dafür eine Zahl-Entität an (zum Beispiel \"Entlade-Ende-Ladestand\"). Die Karte zeigt die Grenze auf dem Ladebalken und rechnet die nutzbare Kapazität.": "Bộ lưu trữ sẽ xả xuống đến mức dung lượng này. Nhiều inverter có thực thể dạng số cho thông số này (ví dụ “Mức pin kết thúc xả”). Thẻ đánh dấu ngưỡng trên thanh dung lượng và tính dung lượng có thể sử dụng.",
  "Für die Prognose \"voll um / reicht bis\".": "Dùng cho dự báo “đầy lúc / sử dụng đến”.",
  "Für \"Autarkie heute\" und \"Haus heute\". Ohne diese beiden Werte zählt der Batterie dort nicht als eigener Strom.": "Dùng để tính “Tự chủ hôm nay” và “Điện nhà hôm nay”. Nếu thiếu hai giá trị này, điện từ bộ lưu trữ sẽ không được tính riêng trong các chỉ số đó.",
  "Nur für Speicher, die der Wechselrichter oder Netzzähler nicht kennt, zum Beispiel an der Steckdose. Seine Ladung zählt als Verbrauch, seine Abgabe als Quelle im Ring und im Hausverbrauch.": "Chỉ dành cho bộ lưu trữ mà inverter hoặc công tơ điện lưới không đo được, ví dụ thiết bị cắm ổ điện. Điện nạp được tính là tiêu thụ; điện xả được tính là nguồn cấp trong vòng năng lượng và điện tiêu thụ nhà.",
  "Optional. Hast du mehr als einen Speicher, trage hier den zweiten und dritten ein, im nächsten Schritt den vierten und fünften. Jeder bekommt eine eigene Kachel, Ring und Tageswerte rechnen mit der Summe. Der erste Speicher steht im Schritt davor.": "Không bắt buộc. Nếu có nhiều bộ lưu trữ, khai báo bộ số 2 và 3 tại đây; bước tiếp theo dành cho bộ số 4 và 5. Mỗi bộ có một ô riêng; vòng năng lượng và giá trị theo ngày sẽ tính tổng. Bộ lưu trữ chính được khai báo ở bước trước.",
  "Hat dein System getrennte Sensoren für Laden und Entladen, trägst du sie unter Alle Felder ein.": "Nếu hệ thống có cảm biến riêng cho sạc và xả, hãy khai báo trong tab “Tất cả trường”.",
  "Nur für Speicher mit eigenen Solarmodulen (siehe „Zweite Anlage läuft durch Speicher“). Bei der Anker Solarbank: „AC-Ausgang“.": "Chỉ dành cho bộ lưu trữ có tấm PV riêng (xem “Hệ thống PV thứ hai đi qua bộ lưu trữ”). Với Anker Solarbank, dùng cảm biến “AC-Ausgang”.",
  "Optional. Leistung, die der Speicher aus dem Hausnetz zieht. Bei der Anker Solarbank: „Netzbezugsleistung“. Ohne Angabe gilt 0.": "Không bắt buộc. Công suất mà bộ lưu trữ lấy từ điện lưới trong nhà. Với Anker Solarbank, cảm biến có tên “Netzbezugsleistung”. Mặc định là 0.",
  "Optional. Nur wenn du einen vierten oder fünften Speicher hast, zum Beispiel mehrere Solarbänke. Sonst einfach weiter. Per YAML (batteries) gehen auch mehr.": "Không bắt buộc. Chỉ dùng nếu có bộ lưu trữ thứ 4 hoặc thứ 5, ví dụ nhiều Solarbank. Nếu không, cứ tiếp tục. YAML (`batteries`) hỗ trợ nhiều bộ hơn.",
  "Optional. Ohne Angabe berechnet die Karte den Wert aus PV-Ertrag, Netzbezug, Einspeisung und Batterie heute.": "Không bắt buộc. Nếu để trống, thẻ tự tính từ sản lượng PV, điện mua lưới, điện phát lên lưới và dữ liệu bộ lưu trữ hôm nay.",
  "Eigene Kacheln mit Linie zum Haus. Sie zählen nicht zum Strom: Hausverbrauch, Ring und Autarkie bleiben gleich. Überspringen, wenn du das nicht brauchst.": "Có ô riêng và đường nối đến nhà. Các nguồn này không được tính vào điện: tổng tiêu thụ nhà, vòng năng lượng và mức tự chủ không thay đổi. Có thể bỏ qua nếu không cần.",
  "Optional. Dann zeigt die Kachel groß die aktuelle Leistung, und die Linie läuft nur beim Heizen. Ohne steht groß der Verbrauch von heute.": "Không bắt buộc. Khi bật, ô hiển thị lớn công suất hiện tại và đường năng lượng chỉ chạy khi đang sưởi. Nếu tắt, ô hiển thị điện năng tiêu thụ hôm nay.",
  "Nur nötig, wenn es keine Aufteilung in Heizung und Warmwasser gibt.": "Chỉ cần nếu không có dữ liệu tách riêng sưởi ấm và nước nóng.",
  "Bei Öl zeigt die Kachel Liter und heißt „Öl“. Die Sensoren dürfen kWh, Liter oder m³ zählen. Die kWh je Liter stellst du im Reiter „Alle Felder“ ein.": "Nếu dùng dầu, ô sẽ có tên “Dầu” và hiển thị lít. Cảm biến có thể tính bằng kWh, lít hoặc m³. Cài đặt kWh trên mỗi lít trong tab “Tất cả trường”.",
  "Nur bei Sensoren in m³. Steht auf der Gasrechnung als Brennwert × Zustandszahl, meist um 10. Ohne zeigt die Kachel m³.": "Chỉ dùng cho cảm biến có đơn vị m³. Giá trị này là nhiệt trị × hệ số hiệu chỉnh trên hóa đơn gas, thường khoảng 10. Nếu để trống, ô hiển thị m³.",
  "Zum Beispiel „Trinkwasser“. Mit einem zweiten Zähler (zum Beispiel Zisterne) tragen beide einen Namen.": "Ví dụ “Nước sinh hoạt”. Nếu có công tơ thứ hai (ví dụ bể chứa nước mưa), hãy đặt tên cho cả hai.",
  "Optional. Eine eigene Kachel, zum Beispiel für Zisternenwasser. Einen dritten Zähler und Durchfluss-Sensoren gibt es im Reiter „Alle Felder“.": "Không bắt buộc. Tạo ô riêng, ví dụ cho nước bể chứa. Công tơ thứ ba và cảm biến lưu lượng được cấu hình trong tab “Tất cả trường”.",
  "Wähle Geräte mit eigenem Leistungssensor, zum Beispiel Wärmepumpe, Wallbox oder Trockner. Geräte ohne Leistungssensor (zum Beispiel eine Boiler-Freigabe) zeigst du als Statuskachel mit EIN oder AUS. Gruppen (z. B. je Raum) findest du unter \"Alle Felder\".": "Chọn thiết bị có cảm biến công suất riêng, ví dụ máy bơm nhiệt, bộ sạc xe điện hoặc máy sấy. Thiết bị không có cảm biến công suất (ví dụ công tắc cho phép bình nước nóng) có thể hiển thị dưới dạng ô trạng thái BẬT/TẮT. Cấu hình nhóm, ví dụ theo phòng, trong tab “Tất cả trường”.",
  "Optional, nur bei zwei Zählern hintereinander: Davon abziehen (Differenz, z. B. Haushaltszähler):": "Không bắt buộc; chỉ dùng khi có hai công tơ mắc nối tiếp: trừ công tơ này (giá trị chênh lệch, ví dụ công tơ hộ gia đình):",
  "Eigener Preis in Cent pro kWh (optional): zeigt die Kosten pro Stunde in der Kachel": "Giá riêng (cent/kWh, không bắt buộc); dùng để hiển thị chi phí mỗi giờ trong ô",
  "Zum Beispiel 10: Die Kachel erscheint nur, wenn mindestens 10 % des Hausverbrauchs keiner Gruppe zugeordnet sind.": "Ví dụ 10: ô chỉ xuất hiện khi ít nhất 10% điện tiêu thụ trong nhà chưa được gán vào nhóm nào.",
  "Leer: alle Gruppen nebeneinander in einer Reihe. 1: jede Gruppe in einer eigenen Reihe über die volle Breite, die Namen sind dann besser lesbar. Stehen Gruppen untereinander, zeichnet die Karte eine Sammel-Linie.": "Để trống: hiển thị tất cả nhóm trên cùng một hàng. Nhập 1: mỗi nhóm nằm trên một hàng rộng toàn bộ thẻ để tên dễ đọc hơn. Khi các nhóm xếp dọc, thẻ vẽ một đường năng lượng chung.",
  "Optional. Verbraucher, Gruppen und Geräte in Gruppen verschwinden, wenn sie unter „Aktiv ab“ (Standard 10 W) liegen, und erscheinen sofort wieder, sobald sie laufen. Damit nichts flackert, müssen sie 30 Sekunden ruhen (einstellbar mit „hide_zero_delay“ im YAML). Sie zählen weiter zum Hausverbrauch und zu „Nicht erfasst“.": "Không bắt buộc. Thiết bị tiêu thụ, nhóm và thiết bị bên trong nhóm sẽ ẩn khi công suất thấp hơn ngưỡng “Hoạt động từ” (mặc định 10 W), và hiện lại ngay khi hoạt động. Để tránh nhấp nháy, chúng phải ở trạng thái nghỉ 30 giây (có thể chỉnh bằng `hide_zero_delay` trong YAML). Điện năng vẫn được tính vào tổng tiêu thụ nhà và mục “Chưa phân bổ”.",
  "Zum Beispiel 8: Von allen eingetragenen Verbrauchern erscheinen nur die 8 mit der höchsten Leistung, nach Leistung absteigend. Die Reihenfolge wechselt erst nach 30 Sekunden, damit die Kacheln nicht springen. Leer: alle zeigen.": "Ví dụ 8: chỉ hiển thị 8 thiết bị có công suất cao nhất, sắp xếp giảm dần. Thứ tự chỉ thay đổi sau mỗi 30 giây để các ô không nhảy liên tục. Để trống để hiển thị tất cả.",
  "Zeigt bei einzelnen Verbrauchern ohne Gruppen eine Kachel mit dem Teil des Hausverbrauchs, der keinem Gerät zugeordnet ist (Hausverbrauch minus Summe der Verbraucher). Bei Gruppen erscheint sie ohnehin.": "Với các thiết bị không thuộc nhóm, hiển thị một ô cho phần điện tiêu thụ chưa được gán cho thiết bị nào (tổng điện nhà trừ tổng các thiết bị). Nếu có nhóm thì ô này luôn xuất hiện.",
  "Die Kachel zeigt den Teil des Hausverbrauchs, der keinem Gerät und keiner Gruppe zugeordnet ist (Hausverbrauch minus Summe der Gruppen).": "Ô này hiển thị phần điện tiêu thụ trong nhà chưa được gán cho thiết bị hoặc nhóm nào (tổng điện nhà trừ tổng các nhóm).",
  "Bei vielen Geräten wirkt eine einzelne Sammel-Linie zum ganzen Bereich ruhiger.": "Khi có nhiều thiết bị, một đường năng lượng chung cho cả khu vực sẽ gọn và dễ nhìn hơn.",
  "Für einen Tarif mit zwei Preisen am Tag, zum Beispiel 0 bis 5 Uhr günstiger. Zeiten in ganzen Stunden, jeden Tag gleich, auch über Mitternacht (22 bis 6). Alle anderen Stunden zählen zum normalen Preis oben. Die Statistik rechnet Stunde für Stunde, der Energiefluss nimmt den Preis der aktuellen Stunde.": "Dành cho biểu giá có hai mức trong ngày, ví dụ giá rẻ từ 0 đến 5 giờ. Nhập giờ nguyên; lịch giống nhau mỗi ngày và có thể qua nửa đêm (22 đến 6). Các giờ còn lại dùng giá thông thường phía trên. Thống kê tính theo từng giờ, còn thẻ dòng năng lượng dùng giá của giờ hiện tại.",
  "Standard: ab 1000 W wird auf kW umgeschaltet. Aktiviert: immer Watt, zum Beispiel 2.350 W.": "Mặc định: từ 1000 W sẽ chuyển sang kW. Khi bật: luôn hiển thị watt, ví dụ 2350 W.",
  "Mit 3D zeigt die Karte Haus, Solar, Netz und Speicher als Objekte. Die Werte bleiben gleich.": "Chế độ 3D hiển thị ngôi nhà, điện mặt trời, điện lưới và bộ lưu trữ dưới dạng các vật thể. Các giá trị tính toán không thay đổi.",
  "Optional. Zeigt bei jedem Verbraucher rechts neben der Leistung den Anteil am Hausverbrauch in Prozent, in derselben Farbe und Größe. Nicht in der Kurzansicht.": "Không bắt buộc. Hiển thị tỷ lệ phần trăm điện tiêu thụ của từng thiết bị ở bên phải công suất, cùng màu và cỡ chữ. Không áp dụng cho chế độ xem gọn.",
  "Optional. Zeigt in der Batterie-Kachel rechts neben der Leistung den Ladestand in Prozent (gesamt, nicht \"nutzbar\"), in derselben Farbe und Größe.": "Không bắt buộc. Hiển thị mức dung lượng bộ lưu trữ (%) bên phải công suất trong ô pin (dung lượng tổng, không phải phần “có thể sử dụng”), cùng màu và cỡ chữ.",
  "Optional. Mit \"Rechts\" steht die Netz-Kachel rechts neben dem Haus (mit Batterie darüber), links bleibt nur Solar. Das spart Höhe, besonders am Handy, in der Kurzansicht und ohne Batterie. Gilt auch in der 3D-Ansicht.": "Không bắt buộc. Chọn “Bên phải” để đặt ô điện lưới bên phải ngôi nhà (bộ lưu trữ nằm phía trên), bên trái chỉ còn điện mặt trời. Cách này giảm chiều cao, đặc biệt trên điện thoại, chế độ gọn và khi không có bộ lưu trữ. Áp dụng cả chế độ 3D.",
  "Optional. Mit \"Nach Autarkie\" färbt sich das Symbol im Ring: grün bei 100 % Autarkie (kein Netzbezug), gelb von 50 bis 99 %, rot darunter. Standard bleibt Türkis.": "Không bắt buộc. Chọn “Theo mức tự chủ” để đổi màu biểu tượng trong vòng tròn: xanh lá ở mức tự chủ 100% (không mua điện lưới), vàng từ 50–99%, đỏ dưới 50%. Mặc định là xanh ngọc.",
  "Mit \"Farbe der größten Quelle\" nimmt die Zahl über dem Haus die Farbe des größten Anteils im Ring an.": "Với tùy chọn “Màu của nguồn lớn nhất”, số phía trên ngôi nhà sẽ dùng màu của nguồn chiếm tỷ lệ lớn nhất trong vòng tròn.",
  "Optional. Ein Faktor von 0,5 bis 4: 1,5 macht die Zahl über dem Haus anderthalbmal so groß, zum Beispiel für ein Wandtablet. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Không bắt buộc. Hệ số từ 0,5 đến 4: nhập 1,5 để số phía trên ngôi nhà lớn hơn 1,5 lần, phù hợp màn hình treo tường. Để trống để dùng kích thước mặc định. Có tác dụng cả ở chế độ 3D.",
  "Optional. Ein Faktor von 0,5 bis 4 nur für die Beschriftung unter der Zahl am Haus. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Không bắt buộc. Hệ số từ 0,5 đến 4, chỉ áp dụng cho nhãn bên dưới số trong ô ngôi nhà. Để trống để dùng kích thước mặc định. Có tác dụng cả ở chế độ 3D.",
  "Optional. Ein Faktor von 0,5 bis 4 für die Anteile Solar, Batterie und Netz am Haus. Leer lassen heißt Standardgröße. Wirkt auch in der 3D-Ansicht.": "Không bắt buộc. Hệ số từ 0,5 đến 4 cho tỷ lệ điện mặt trời, bộ lưu trữ và điện lưới phía trên ngôi nhà. Để trống để dùng kích thước mặc định. Có tác dụng cả ở chế độ 3D.",
  "Kompakte Übersicht auf einen Blick: Solar, Netz und Batterie neben dem Ring, Gruppen ohne Geräteliste, ohne Zusatztexte. Ein Tipp auf eine Gruppe zeigt alle ihre Geräte. \"Nur auf dem Handy\" zeigt auf dem Tablet weiter die ausführliche Ansicht.": "Tổng quan gọn: điện mặt trời, điện lưới và bộ lưu trữ nằm cạnh vòng tròn; nhóm không hiển thị danh sách thiết bị hoặc văn bản phụ. Chạm vào nhóm để xem các thiết bị. Chế độ “Chỉ trên điện thoại” vẫn hiển thị đầy đủ trên máy tính bảng.",
  "Optional. Zeigt unter der Kopfzeile ein Band mit dem Wetter der nächsten Stunden, dazu Temperatur sowie Sonnenaufgang und -untergang. Die Stundenwerte brauchen eine Wetter-Integration mit Vorhersage (zum Beispiel Met.no oder Deutscher Wetterdienst). Im YAML-Editor schaltet weather: auto die erste vorhandene Wetter-Entität ein.": "Không bắt buộc. Hiển thị dải thời tiết bên dưới tiêu đề, gồm dự báo các giờ tới, nhiệt độ, giờ mặt trời mọc và lặn. Dữ liệu theo giờ cần tích hợp thời tiết có dự báo (ví dụ Met.no). Trong YAML, `weather: auto` chọn thực thể thời tiết đầu tiên hiện có.",
  "Ist am Handy oder Tablet \"Bewegung reduzieren\" eingeschaltet (iPhone: Einstellungen → Bedienungshilfen → Bewegung), stehen Linien und Ring still. \"Immer\" animiert trotzdem. \"Aus\" hält alle Bewegungen an, auch das Hochzählen der Zahlen, und entlastet schwache Geräte.": "Nếu bật “Giảm chuyển động” trên điện thoại hoặc máy tính bảng (iPhone: Cài đặt → Trợ năng → Chuyển động), các đường năng lượng và vòng tròn sẽ đứng yên. “Luôn bật” vẫn chạy hoạt ảnh. “Tắt” dừng mọi chuyển động, kể cả hiệu ứng tăng số, giúp giảm tải cho thiết bị yếu.",
  "Groß und Sehr groß vergrößern die kleinen Texte, zum Beispiel Ladestand, Kennzahlen oben rechts und Beschriftungen. Doppelt und Dreifach (eine Zahl) vergrößern zusätzlich die Zahlen in den Kacheln. Im Formular unter Alle Felder kannst du auch eine eigene Zahl eintragen, zum Beispiel 1,5. Wird die Karte dadurch zu hoch, schalte Auf Bildschirmhöhe skalieren aus.": "Cỡ Lớn và Rất lớn phóng to chữ nhỏ như mức dung lượng, chỉ số phía trên bên phải và nhãn. Gấp đôi và Gấp ba (hoặc nhập số) cũng phóng to số trong các ô. Trong tab “Tất cả trường”, bạn có thể nhập hệ số riêng, ví dụ 1,5. Nếu thẻ quá cao, hãy tắt “Co giãn theo chiều cao màn hình”.",
  "Alles ist gespeichert. Mit \"Fertig\" siehst du alle Felder, zum Beispiel für Gruppen. Abfallkalender, Überschussvorschläge und Netzalarm stellst du im YAML-Editor ein.": "Đã lưu tất cả. Chọn “Hoàn tất” để xem toàn bộ trường, ví dụ cấu hình nhóm. Lịch thu gom rác, đề xuất dùng điện dư và cảnh báo điện lưới được cấu hình trong YAML Editor."
});

  Object.assign(EN, {"{n} Geräte in {r} Räumen gefunden. Bestehende Räume ersetzen?":"Found {n} devices in {r} rooms. Replace existing rooms?","OK = ersetzen, Abbrechen = anhängen":"OK = replace, Cancel = append"});
  Object.assign(VI, {"{n} Geräte in {r} Räumen gefunden. Bestehende Räume ersetzen?":"Tìm thấy {n} thiết bị trong {r} khu vực. Thay thế các khu vực hiện có?","OK = ersetzen, Abbrechen = anhängen":"OK = thay thế, Hủy = thêm vào"});
  Object.assign(EN, {"nicht gewählt":"not selected","keine":"none","berechnet":"calculated","umgekehrt":"inverted","aus Hauszählern":"from home meters","nicht ermittelt":"not determined","ohne Titel":"untitled","Bezug gesetzt":"import price set","ja":"yes","nein":"no","Solar: ":"Solar: ","Netz: ":"Grid: ","Haus: ":"Home: ","Einzelverbraucher: ":"Individual consumers: "});
  Object.assign(VI, {"nicht gewählt":"chưa chọn","keine":"không có","berechnet":"được tính tự động","umgekehrt":"đã đảo dấu","aus Hauszählern":"từ công tơ tổng của nhà","nicht ermittelt":"chưa xác định","ohne Titel":"không có tiêu đề","Bezug gesetzt":"đã đặt giá mua điện","ja":"có","nein":"không","Solar: ":"Điện mặt trời: ","Netz: ":"Điện lưới: ","Haus: ":"Nhà: ","Einzelverbraucher: ":"Thiết bị riêng lẻ: "});
  Object.assign(EN, {
  "Eigener Preis (Cent pro kWh, zeigt Kosten pro Stunde)": "Custom price (cents per kWh; displays hourly cost)",
  "AC-Ladung aus dem Haus (Sensor, nur mit „Läuft durch Speicher“)": "AC charging from home (sensor; only when solar flows through storage)",
  "Größe von „Hausverbrauch“ unter der Zahl (Faktor)": "Size of “Home consumption” below the number (scale factor)",
  "Größe der Prozente über der Zahl (Faktor)": "Size of percentages above the number (scale factor)",
  "Anlagenleistung (kWp): zeigt die aktuelle Erzeugung in % davon": "System capacity (kWp): show current generation as a percentage",
  "Einheit (optional)": "Unit (optional)",
  "Netzbezug": "Grid import",
  "Einspeisung": "Grid export",
  "Batterie (Ruhezustand)": "Battery storage (idle)",
  "Batterie lädt": "Battery charging",
  "Batterie entlädt": "Battery discharging",
  "Logo (Bild-URL)": "Logo (image URL)",
  "Energiezähler (kWh)": "Energy meter (kWh)",
  "Farbe (z. B. 96,165,250)": "Color (e.g. 96,165,250)",
  "Bezugspreis (Sensor oder input_number, € pro kWh)": "Import price (sensor or input_number, € per kWh)",
  "Einspeisevergütung (Sensor oder input_number, € pro kWh)": "Feed-in tariff (sensor or input_number, € per kWh)",
  "PV-Preis bei \"feste Preise\" (€ pro kWh, sonst Einspeisevergütung)": "Solar price with “fixed prices” (€ per kWh; otherwise feed-in tariff)",
  "Batteriepreis bei \"feste Preise\" (€ pro kWh, sonst PV-Preis)": "Battery storage price with “fixed prices” (€ per kWh; otherwise solar price)",
  "Bewertung (entgangener Nutzen, feste Preise oder alles zum Bezugspreis)": "Valuation (opportunity cost, fixed prices or everything at import price)",
  "PV Gesamtertrag (Zähler, kWh)": "Total solar generation (meter, kWh)",
  "Netzbezug gesamt (Zähler, kWh)": "Total grid import (meter, kWh)",
  "Einspeisung gesamt (Zähler, kWh)": "Total grid export (meter, kWh)",
  "Batterie geladen gesamt (kWh)": "Total battery charged (kWh)",
  "Batterie entladen gesamt (kWh)": "Total battery discharged (kWh)",
  "Differenz: abziehen (Zähler, kWh), z. B. Zähler 2 einer Zählerkaskade": "Difference: subtract (meter, kWh), e.g. meter 2 in a meter cascade",
  "Differenz: dazurechnen (Zähler, kWh, optional)": "Difference: add (meter, kWh, optional)",
  "Differenz live: abziehen (Sensor, W)": "Live difference: subtract (sensor, W)",
  "Differenz live: dazurechnen (Sensor, W, optional)": "Live difference: add (sensor, W, optional)",
  "Leistungssensor (W, für die Live-Anzeige)": "Power sensor (W, for live display)",
  "Abschlag je Monat (Zahl in € oder input_number)": "Monthly payment (amount in € or input_number)",
  "Monatsarchiv (Sensor, optional)": "Monthly archive (sensor, optional)",
  "Standby-Schwelle nachts (W, Zahl oder input_number)": "Night-time standby threshold (W, number or input_number)",
  "Ab wie viel Watt gilt ein Bereich als aktiv (W)": "Power threshold at which an area is considered active (W)",
  "Akzentfarbe (z. B. 245,158,11 oder #f59e0b)": "Accent color (e.g. 245,158,11 or #f59e0b)",
  "Live-Anzeige: erhöht ab (W)": "Live display: elevated from (W)",
  "Live-Anzeige: hoch ab (W)": "Live display: high from (W)",
  "PV-Zähler ohne Zurücksetzen für Amortisation (optional, wenn der PV-Zähler täglich auf 0 geht)": "Lifetime solar meter for payback (optional, if the daily PV meter resets to zero)",
  "Einspeisung gesamt (Zähler, kWh, optional: leer bei Inselanlage)": "Total grid export (meter, kWh; optional, leave blank for off-grid systems)",
  "Batteriekapazität (kWh)": "Battery storage capacity (kWh)",
  "Grundlast zum 7-Tage-Durchschnittspreis": "Base load at the 7-day average price",
  "Gesundheit der Batterie (SOH, Sensor in Prozent)": "Battery health (SOH, sensor in percent)",
  "PV heute (kWh)": "Solar today (kWh)",
  "Netzbezug heute (kWh, nicht der Gesamtverbrauch)": "Grid import today (kWh, not total consumption)",
  "Batterie geladen heute (kWh)": "Battery charged today (kWh)",
  "Batterie entladen heute (kWh)": "Battery discharged today (kWh)",
  "Batterie lädt (gilt, wenn „Batterie“ leer ist)": "Battery charging (used when the “Battery” color is empty)",
  "Kachel Einspeiseerlös": "Feed-in revenue tile",
  "Reiter beim Öffnen": "Tab shown on opening",
  "Bereiche ausblenden": "Hide sections",
  "Zweiter Zähler gesamt (kWh, optional, z. B. Wärmepumpe)": "Second meter total (kWh, optional, e.g. heat pump)",
  "oder fester Preis des zweiten Zählers (Cent pro kWh)": "or fixed price for the second meter (cents per kWh)",
  "Jahresziel Netzbezug (kWh)": "Annual grid import target (kWh)",
  "Hausverbrauch (Leistung, für Grundlast)": "Home consumption (power, for base load)",
  "Anschaffungskosten der PV-Anlage (Euro, fest)": "Solar system purchase cost (fixed amount in euros)",
  "Anschaffungskosten PV-Anlage (Sensor oder input_number)": "Solar system purchase cost (sensor or input_number)",
  "oder bereits erwirtschaftet aus Sensor oder Helfer (Euro)": "or amount already earned from a sensor or helper (euros)",
  "Weiter-Schaltfläche: Pfad": "Next button: path",
  "Wirkungsgrad der Batterie in % (optional, sonst aus den Zählern)": "Battery storage efficiency in % (optional; otherwise calculated from meters)",
  "Kosten pro Verbraucher (Liste, siehe Assistent)": "Cost per consumer (list; see wizard)",
  "Frühere Strompreise (Liste, siehe Assistent)": "Previous electricity prices (list; see wizard)",
  "Geldwerte Stunde für Stunde mit dem Preis-Sensor (Zeittarife, dynamische Tarife)": "Calculate monetary values hour by hour using the price sensor (time-of-use or dynamic tariffs)",
  "Grundlast zum 7-Tage-Durchschnittspreis (nur mit Geldwerten Stunde für Stunde)": "Base load at the 7-day average price (only with hourly monetary values)",
  "Netzbezug für die Gewichtung (optional, z. B. ohne Wallbox)": "Grid import used for weighting (optional, e.g. excluding an EV charger)",
  "Grundpreis Strom (Euro pro Monat, optional)": "Electricity base fee (euros per month, optional)",
  "Frühere Grundpreise (Liste, siehe Assistent)": "Previous base fees (list; see wizard)",
  "PV-Zähler zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)": "PV meter excludes battery charging (hybrid inverter)",
  "Langzeit-Ansicht (alle Jahre, Reiter \"Gesamt\")": "Long-term view (all years, “Total” tab)",
  "Importierte PV-Historie (Statistik-ID)": "Imported solar history (statistics ID)"
});
  Object.assign(VI, {
  "Eigener Preis (Cent pro kWh, zeigt Kosten pro Stunde)": "Giá riêng (cent/kWh, hiển thị chi phí mỗi giờ)",
  "AC-Ladung aus dem Haus (Sensor, nur mit „Läuft durch Speicher“)": "Công suất sạc AC từ nhà (cảm biến; chỉ dùng khi PV đi qua bộ lưu trữ)",
  "Größe von „Hausverbrauch“ unter der Zahl (Faktor)": "Cỡ chữ “Điện tiêu thụ nhà” bên dưới số (hệ số)",
  "Größe der Prozente über der Zahl (Faktor)": "Cỡ phần trăm phía trên số (hệ số)",
  "Anlagenleistung (kWp): zeigt die aktuelle Erzeugung in % davon": "Công suất hệ thống (kWp): hiển thị sản lượng hiện tại theo phần trăm công suất này",
  "Einheit (optional)": "Đơn vị (không bắt buộc)",
  "Netzbezug": "Điện mua từ lưới",
  "Einspeisung": "Điện phát lên lưới",
  "Batterie (Ruhezustand)": "Bộ lưu trữ (trạng thái nghỉ)",
  "Batterie lädt": "Bộ lưu trữ đang sạc",
  "Batterie entlädt": "Bộ lưu trữ đang xả",
  "Logo (Bild-URL)": "Logo (URL hình ảnh)",
  "Energiezähler (kWh)": "Công tơ điện năng (kWh)",
  "Farbe (z. B. 96,165,250)": "Màu (ví dụ 96,165,250)",
  "Bezugspreis (Sensor oder input_number, € pro kWh)": "Giá mua điện (cảm biến hoặc input_number, €/kWh)",
  "Einspeisevergütung (Sensor oder input_number, € pro kWh)": "Giá bán điện lên lưới (cảm biến hoặc input_number, €/kWh)",
  "PV-Preis bei \"feste Preise\" (€ pro kWh, sonst Einspeisevergütung)": "Giá PV khi chọn “giá cố định” (€/kWh; nếu không dùng giá bán điện)",
  "Batteriepreis bei \"feste Preise\" (€ pro kWh, sonst PV-Preis)": "Giá bộ lưu trữ khi chọn “giá cố định” (€/kWh; nếu không dùng giá PV)",
  "Bewertung (entgangener Nutzen, feste Preise oder alles zum Bezugspreis)": "Cách định giá (giá trị cơ hội bị bỏ lỡ, giá cố định hoặc tính tất cả theo giá mua điện)",
  "PV Gesamtertrag (Zähler, kWh)": "Tổng sản lượng PV (công tơ, kWh)",
  "Netzbezug gesamt (Zähler, kWh)": "Tổng điện mua từ lưới (công tơ, kWh)",
  "Einspeisung gesamt (Zähler, kWh)": "Tổng điện phát lên lưới (công tơ, kWh)",
  "Batterie geladen gesamt (kWh)": "Tổng điện nạp vào bộ lưu trữ (kWh)",
  "Batterie entladen gesamt (kWh)": "Tổng điện xả từ bộ lưu trữ (kWh)",
  "Differenz: abziehen (Zähler, kWh), z. B. Zähler 2 einer Zählerkaskade": "Chênh lệch: trừ đi (công tơ, kWh), ví dụ công tơ 2 trong hệ công tơ nối tầng",
  "Differenz: dazurechnen (Zähler, kWh, optional)": "Chênh lệch: cộng thêm (công tơ, kWh, không bắt buộc)",
  "Differenz live: abziehen (Sensor, W)": "Chênh lệch trực tiếp: trừ đi (cảm biến, W)",
  "Differenz live: dazurechnen (Sensor, W, optional)": "Chênh lệch trực tiếp: cộng thêm (cảm biến, W, không bắt buộc)",
  "Leistungssensor (W, für die Live-Anzeige)": "Cảm biến công suất (W, để hiển thị trực tiếp)",
  "Abschlag je Monat (Zahl in € oder input_number)": "Tiền điện tạm tính mỗi tháng (số tiền € hoặc input_number)",
  "Monatsarchiv (Sensor, optional)": "Lưu trữ theo tháng (cảm biến, không bắt buộc)",
  "Standby-Schwelle nachts (W, Zahl oder input_number)": "Ngưỡng công suất chờ ban đêm (W, số hoặc input_number)",
  "Ab wie viel Watt gilt ein Bereich als aktiv (W)": "Ngưỡng công suất để xác định khu vực đang hoạt động (W)",
  "Akzentfarbe (z. B. 245,158,11 oder #f59e0b)": "Màu nhấn (ví dụ 245,158,11 hoặc #f59e0b)",
  "Live-Anzeige: erhöht ab (W)": "Hiển thị trực tiếp: mức cao từ (W)",
  "Live-Anzeige: hoch ab (W)": "Hiển thị trực tiếp: mức rất cao từ (W)",
  "PV-Zähler ohne Zurücksetzen für Amortisation (optional, wenn der PV-Zähler täglich auf 0 geht)": "Công tơ PV tích lũy không đặt lại để tính hoàn vốn (không bắt buộc, dùng khi công tơ PV ngày tự về 0)",
  "Einspeisung gesamt (Zähler, kWh, optional: leer bei Inselanlage)": "Tổng điện phát lên lưới (công tơ, kWh; không bắt buộc, để trống với hệ độc lập)",
  "Batteriekapazität (kWh)": "Dung lượng bộ lưu trữ (kWh)",
  "Grundlast zum 7-Tage-Durchschnittspreis": "Tải nền theo giá điện trung bình 7 ngày",
  "Gesundheit der Batterie (SOH, Sensor in Prozent)": "Tình trạng sức khỏe bộ lưu trữ (SOH, cảm biến %)",
  "PV heute (kWh)": "Điện mặt trời hôm nay (kWh)",
  "Netzbezug heute (kWh, nicht der Gesamtverbrauch)": "Điện mua từ lưới hôm nay (kWh, không phải tổng điện tiêu thụ)",
  "Batterie geladen heute (kWh)": "Điện nạp vào bộ lưu trữ hôm nay (kWh)",
  "Batterie entladen heute (kWh)": "Điện xả từ bộ lưu trữ hôm nay (kWh)",
  "Batterie lädt (gilt, wenn „Batterie“ leer ist)": "Bộ lưu trữ đang sạc (áp dụng khi màu “Bộ lưu trữ” để trống)",
  "Kachel Einspeiseerlös": "Ô doanh thu bán điện",
  "Reiter beim Öffnen": "Tab hiển thị khi mở thẻ",
  "Bereiche ausblenden": "Ẩn các phần",
  "Zweiter Zähler gesamt (kWh, optional, z. B. Wärmepumpe)": "Tổng công tơ thứ hai (kWh, không bắt buộc, ví dụ máy bơm nhiệt)",
  "oder fester Preis des zweiten Zählers (Cent pro kWh)": "hoặc giá cố định cho công tơ thứ hai (cent/kWh)",
  "Jahresziel Netzbezug (kWh)": "Mục tiêu điện mua từ lưới trong năm (kWh)",
  "Hausverbrauch (Leistung, für Grundlast)": "Điện tiêu thụ nhà (công suất, dùng để tính tải nền)",
  "Anschaffungskosten der PV-Anlage (Euro, fest)": "Chi phí đầu tư hệ thống PV (euro, giá cố định)",
  "Anschaffungskosten PV-Anlage (Sensor oder input_number)": "Chi phí đầu tư hệ thống PV (cảm biến hoặc input_number)",
  "oder bereits erwirtschaftet aus Sensor oder Helfer (Euro)": "hoặc số tiền đã tiết kiệm lấy từ cảm biến/helper (euro)",
  "Weiter-Schaltfläche: Pfad": "Nút tiếp theo: đường dẫn",
  "Wirkungsgrad der Batterie in % (optional, sonst aus den Zählern)": "Hiệu suất bộ lưu trữ (%) (không bắt buộc, nếu trống sẽ tính từ công tơ)",
  "Kosten pro Verbraucher (Liste, siehe Assistent)": "Chi phí theo thiết bị (danh sách, xem trình hướng dẫn)",
  "Frühere Strompreise (Liste, siehe Assistent)": "Giá điện trước đây (danh sách, xem trình hướng dẫn)",
  "Geldwerte Stunde für Stunde mit dem Preis-Sensor (Zeittarife, dynamische Tarife)": "Tính chi phí theo từng giờ bằng cảm biến giá điện (biểu giá theo giờ hoặc giá động)",
  "Grundlast zum 7-Tage-Durchschnittspreis (nur mit Geldwerten Stunde für Stunde)": "Tải nền theo giá trung bình 7 ngày (chỉ dùng khi tính chi phí theo từng giờ)",
  "Netzbezug für die Gewichtung (optional, z. B. ohne Wallbox)": "Điện mua từ lưới dùng để tính trọng số (không bắt buộc, ví dụ không gồm bộ sạc xe điện)",
  "Grundpreis Strom (Euro pro Monat, optional)": "Phí cố định điện (euro/tháng, không bắt buộc)",
  "Frühere Grundpreise (Liste, siehe Assistent)": "Các mức phí cố định trước đây (danh sách, xem trình hướng dẫn)",
  "PV-Zähler zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)": "Công tơ PV không tính điện dùng để sạc bộ lưu trữ (inverter hybrid)",
  "Langzeit-Ansicht (alle Jahre, Reiter \"Gesamt\")": "Chế độ xem dài hạn (tất cả các năm, tab “Tổng”)",
  "Importierte PV-Historie (Statistik-ID)": "Dữ liệu lịch sử PV đã nhập (ID thống kê)"
});
  Object.assign(EN, {"Batterie":"Main battery","Speicher":"Additional storage 2–3","Speicher 4/5":"Storage 4/5"});
  Object.assign(VI, {"Batterie":"Bộ lưu trữ chính","Speicher":"Bộ lưu trữ 2–3","Speicher 4/5":"Bộ lưu trữ 4/5"});
  Object.assign(EN, {"Entfernen":"Remove","Davon abziehen (Differenz, optional):":"Subtract this meter (difference, optional):","Tagesverbrauch heute (kWh, optional): eigene Kachel unten in der Karte":"Today’s consumption (kWh, optional): separate tile at the bottom of the card","Statuskachel ohne Leistungssensor hinzufügen (zeigt EIN oder AUS, zählt nicht zum Verbrauch):":"Add a status tile without a power sensor (shows ON or OFF; not counted as consumption):"});
  Object.assign(VI, {"Entfernen":"Xóa","Davon abziehen (Differenz, optional):":"Trừ công tơ này (giá trị chênh lệch, không bắt buộc):","Tagesverbrauch heute (kWh, optional): eigene Kachel unten in der Karte":"Điện năng tiêu thụ hôm nay (kWh, không bắt buộc): ô riêng ở cuối thẻ","Statuskachel ohne Leistungssensor hinzufügen (zeigt EIN oder AUS, zählt nicht zum Verbrauch):":"Thêm ô trạng thái không có cảm biến công suất (hiển thị BẬT hoặc TẮT; không tính vào điện tiêu thụ):"});
  Object.assign(EN, {"Batterie":"Main storage unit","Batteriespeicher":"Main battery storage","Weitere Speicher":"Additional storage units","Weitere Speicher (2. bis 5.)":"Additional storage units (2–5)","Noch mehr Speicher":"More storage units (4–5)","Speicher":"Storage units 2–3","Speicher 4/5":"Storage units 4–5","Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)":"Storage unit behind the meter (counted as a home device)","Eigenbedarf des Speichers (Sensor, optional)":"Storage unit self-consumption (sensor, optional)","Läuft durch Speicher Nr. (0 = direkt ins Haus)":"Flows through storage unit no. (0 = directly to home)","Batterie lädt":"Storage unit charging","Batterie entlädt":"Storage unit discharging","Batterie (Ruhezustand)":"Storage unit idle","Sensor Ladestand (%)":"State of charge (SOC) sensor (%)","Kapazität (kWh)":"Storage capacity (kWh)","Ladestand (%)":"State of charge (SOC, %)","Batteriekapazität (kWh)":"Battery storage capacity (kWh)"});
  Object.assign(VI, {"Batterie":"Bộ lưu trữ chính","Batteriespeicher":"Bộ lưu trữ chính","Weitere Speicher":"Các bộ lưu trữ bổ sung","Weitere Speicher (2. bis 5.)":"Các bộ lưu trữ bổ sung (2–5)","Noch mehr Speicher":"Bộ lưu trữ 4–5","Speicher":"Bộ lưu trữ 2–3","Speicher 4/5":"Bộ lưu trữ 4–5","Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)":"Bộ lưu trữ phía sau công tơ (được tính như một thiết bị trong nhà)","Eigenbedarf des Speichers (Sensor, optional)":"Điện tự dùng của bộ lưu trữ (cảm biến, không bắt buộc)","Läuft durch Speicher Nr. (0 = direkt ins Haus)":"Đi qua bộ lưu trữ số (0 = cấp trực tiếp cho nhà)","Batterie lädt":"Bộ lưu trữ đang sạc","Batterie entlädt":"Bộ lưu trữ đang xả","Batterie (Ruhezustand)":"Bộ lưu trữ ở trạng thái nghỉ","Sensor Ladestand (%)":"Cảm biến mức dung lượng (SOC, %)","Kapazität (kWh)":"Dung lượng bộ lưu trữ (kWh)","Ladestand (%)":"Mức dung lượng (SOC, %)","Batteriekapazität (kWh)":"Dung lượng bộ lưu trữ chính (kWh)"});
  Object.assign(EN, {
    'Immer, mit Zusatzinfos (Tablet)':'Always, with extra details (tablet)',
    'Immer, mit Zusatzinfos':'Always, with extra details',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'The form could not be loaded. Please use the wizard or YAML editor.'
  });
  Object.assign(VI, {
    'Immer, mit Zusatzinfos (Tablet)':'Luôn hiển thị, kèm thông tin bổ sung (máy tính bảng)',
    'Immer, mit Zusatzinfos':'Luôn hiển thị, kèm thông tin bổ sung',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'Không thể tải biểu mẫu. Hãy dùng Trình hướng dẫn hoặc YAML Editor.',
    'Nicht genug Daten für eine sinnvolle Prognose':'Chưa đủ dữ liệu để đưa ra dự báo đáng tin cậy'
  });

  // Übersetzungen der zuletzt ergänzten Editor-Felder (vollständige Abdeckung für Vietnamesisch).
  Object.assign(VI, {
    'Wähle den Sensor, der die aktuelle Erzeugung der PV-Anlage in Watt anzeigt.': 'Chọn cảm biến hiển thị công suất phát điện hiện tại của hệ thống PV (W).',
    'Wähle den Sensor, der den aktuellen Strombezug aus dem Netz in Watt anzeigt.': 'Chọn cảm biến hiển thị công suất điện đang lấy từ lưới (W).',
    'Wähle den Sensor, der die aktuelle Einspeisung ins Netz in Watt anzeigt.': 'Chọn cảm biến hiển thị công suất điện đang phát lên lưới (W).',
    'Wähle den Sensor, der die aktuelle Lade-/Entladeleistung der Batterie in Watt anzeigt.': 'Chọn cảm biến hiển thị công suất sạc/xả hiện tại của bộ lưu trữ (W).',
    'Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank: PV 2 läuft durch den Speicher, nicht direkt ins Haus. Nummer des Speichers wie in den Kacheln (1 = main storage unit, 2 = first additional storage unit …). Der Speicher braucht „Ausgangsleistung ins Haus“ (AC-Abgabe) und gilt als hinter dem Zähler.': 'Dành cho bộ lưu trữ có các tấm pin mặt trời riêng, ví dụ Anker SOLIX Solarbank: PV 2 đi qua bộ lưu trữ, không cấp trực tiếp vào nhà. Số thứ tự bộ lưu trữ tương ứng với các ô hiển thị (1 = bộ lưu trữ chính, 2 = bộ lưu trữ bổ sung đầu tiên…). Cần cảm biến “Công suất đầu ra cấp cho nhà” (AC) và thiết bị được tính là bộ lưu trữ phía sau công tơ.',
    'Mit "Farbe der größten Quelle" nimmt die Zahl über dem Haus die Farbe des largest Anteils im Ring an.': 'Khi bật “Màu theo nguồn điện lớn nhất”, số phía trên ngôi nhà sẽ mang màu của nguồn chiếm tỷ trọng lớn nhất trong biểu đồ vòng.'
  });

  // Zusätzliche Beschriftungen und Hilfetexte aus allen Editoren und dem Einrichtungsassistenten.
  Object.assign(VI, {
    'Zusätzlich Watt je kWp anzeigen': 'Hiển thị thêm số watt trên mỗi kWp',
    'Kapazität (kWh)': 'Dung lượng (kWh)',
    'oder feste Einspeisevergütung (Cent pro kWh)': 'hoặc giá bán điện lên lưới cố định (cent/kWh)',
    'Weiter-Schaltfläche: Text': 'Nút tiếp theo: nội dung',
    'Direkt: Solar läuft durch den Speicher (braucht die Ausgangsleistung)': 'Trực tiếp: điện mặt trời đi qua bộ lưu trữ (cần cảm biến công suất đầu ra)',
    'Rechts neben dem Haus (spart Höhe)': 'Bên phải ngôi nhà (tiết kiệm chiều cao)',
    'Nach Autarkie (grün bei 100 %, gelb ab 50 %, sonst rot)': 'Theo mức tự chủ: xanh lá ở 100%, vàng từ 50%, thấp hơn thì đỏ',
    'Aus: ausführliche Ansicht (Standard)': 'Tắt: chế độ xem đầy đủ (mặc định)',
    'Groß (breite Kachel mit großer Zahl)': 'Lớn (ô rộng với số hiển thị lớn)',
    'Zweiter Wasserzähler (eigene Kachel, z. B. Zisterne)': 'Công tơ nước thứ hai (ô riêng, ví dụ bể chứa nước)',
    'Grün': 'Xanh lá',
    'Nach Leistung, aktive Geräte oben': 'Sắp xếp theo công suất, thiết bị đang hoạt động ở trên',
    'Groß': 'Lớn',
    'Optional. Standard: Die Karte nutzt die Sprache aus deinem Home-Assistant-Profil (Deutsch, Englisch oder Niederländisch, sonst Deutsch). Hier legst du sie fest, zum Beispiel Deutsch, wenn Home Assistant auf Englisch läuft. Zahlen- und Uhrzeitformat richten sich nach deinem Profil. Die Editoren bleiben deutsch.': 'Không bắt buộc. Mặc định, thẻ sử dụng ngôn ngữ trong hồ sơ Home Assistant của bạn. Tại đây bạn có thể chọn ngôn ngữ riêng cho thẻ. Định dạng số và thời gian vẫn theo hồ sơ Home Assistant. Trình chỉnh sửa sử dụng ngôn ngữ hồ sơ Home Assistant.',
    'Für Speicher mit eigenen Solarmodulen, zum Beispiel Anker SOLIX Solarbank: PV 2 läuft durch den Speicher, nicht direkt ins Haus. Nummer des Speichers wie in den Kacheln (1 = Batterie, 2 = erster Eintrag unter Weitere Speicher …). Der Speicher braucht „Ausgangsleistung ins Haus“ (AC-Abgabe) und gilt als hinter dem Zähler.': 'Dành cho bộ lưu trữ có tấm pin mặt trời riêng, ví dụ Anker SOLIX Solarbank: PV 2 đi qua bộ lưu trữ thay vì cấp trực tiếp cho nhà. Số bộ lưu trữ tương ứng với các ô hiển thị (1 = bộ lưu trữ chính, 2 = bộ lưu trữ bổ sung đầu tiên…). Cần cảm biến “Công suất đầu ra cấp cho nhà” (AC) và bộ lưu trữ được tính là nằm phía sau công tơ.',
    'Normal, Mittel (eine Spalte, größere Zahl) oder Groß (breite Kachel mit großer Zahl). Gut für Wärmepumpe und Wallbox.': 'Bình thường, Trung bình (một cột, số lớn hơn) hoặc Lớn (ô rộng với số lớn). Phù hợp với máy bơm nhiệt và bộ sạc xe điện.',
    'Optional. Zum Beispiel 9.8 für 9,8 kWp. Die Solar-Kachel zeigt dann rechts neben der Leistung in Prozent, wie viel von der Anlagenleistung gerade erzeugt wird (bei 4,9 kW und 9,8 kWp also 50 %).': 'Không bắt buộc. Ví dụ nhập 9.8 cho hệ thống 9,8 kWp. Ô điện mặt trời sẽ hiển thị tỷ lệ phần trăm công suất đang phát so với công suất lắp đặt (ví dụ 4,9 kW trên 9,8 kWp là 50%).',
    'Optional. Einzelne Strings, zum Beispiel Süd und West. Die Solar-Kachel zeigt pro String eine Zeile mit Name und Leistung. Die Gesamtleistung oben bleibt der Sensor „PV-Leistung“.': 'Không bắt buộc. Dùng cho các chuỗi pin mặt trời riêng, ví dụ hướng Nam và hướng Tây. Ô điện mặt trời hiển thị tên và công suất từng chuỗi trên một dòng. Tổng công suất phía trên vẫn lấy từ cảm biến “Công suất PV”.',
    'Aktivieren, wenn der Zähler die Erzeugung als negativen Wert meldet.': 'Bật tùy chọn này nếu công tơ báo sản lượng điện dưới dạng giá trị âm.',
    'Tagesertrag zählt ohne Batterie-Ladung': 'Sản lượng điện trong ngày không bao gồm điện dùng để sạc pin',
    'Prognose übermorgen (kWh)': 'Dự báo sản lượng ngày kia (kWh)',
    'Optional. Dann steht unten „Prognose heute“ neben morgen und übermorgen, und der bisherige Ertrag „Solar heute“ erscheint in der Solar-Kachel. Gilt für die ausführliche Ansicht. Für die Kurzansicht gibt es den Schalter darunter. Nur mit einer Tagesprognose in kWh als Prognose (heute).': 'Không bắt buộc. Khi bật, phần dưới sẽ hiển thị “Dự báo hôm nay” bên cạnh dự báo ngày mai và ngày kia; sản lượng “Điện mặt trời hôm nay” sẽ chuyển lên ô điện mặt trời. Áp dụng cho chế độ xem đầy đủ. Chế độ xem gọn có tùy chọn riêng bên dưới. Cần cảm biến dự báo sản lượng ngày (kWh) cho hôm nay.',
    'Optional. Gilt nur für die Kurzansicht und mit eingetragener Prognose (pv.forecast): In der Solar-Kachel steht dann eine Zeile „Prognose heute … kWh“, alle anderen Zusatzzeilen bleiben ausgeblendet. Für die ausführliche Ansicht gibt es den Schalter darüber.': 'Không bắt buộc. Chỉ áp dụng cho chế độ xem gọn khi đã cấu hình dự báo (pv.forecast): ô điện mặt trời sẽ hiển thị thêm dòng “Dự báo hôm nay … kWh”; các dòng thông tin bổ sung khác vẫn được ẩn. Chế độ xem đầy đủ có tùy chọn riêng ở phía trên.',
    'Optional, wie bei der ersten Anlage. Erscheint in der Kachel der zweiten Anlage. Mit „Prognose heute“ in der Kachel „Solar heute“ unten (Prognose-Tausch) zählen beide Anlagen zusammen.': 'Không bắt buộc, tương tự hệ thống thứ nhất. Dự báo sẽ hiển thị trong ô của hệ thống thứ hai. Khi bật “Dự báo hôm nay” ở ô “Điện mặt trời hôm nay” phía dưới, dự báo của cả hai hệ thống sẽ được cộng lại.',
    'Zweite Anlage: Prognose übermorgen (kWh)': 'Hệ thống thứ hai: dự báo sản lượng ngày kia (kWh)',
    'Zweite Anlage läuft durch Speicher Nr.': 'Hệ thống thứ hai đi qua bộ lưu trữ số',
    'Nur aktivieren, wenn dein Hausverbrauchs-Sensor den Ertrag der zweiten Anlage NICHT enthält. Dann addiert die Karte ihn dazu.': 'Chỉ bật nếu cảm biến điện tiêu thụ trong nhà KHÔNG bao gồm sản lượng của hệ thống thứ hai. Khi đó thẻ sẽ tự cộng phần sản lượng này vào.',
    'CO₂-Intensität (g/kWh)': 'Cường độ phát thải CO₂ (g/kWh)',
    'Zweiter Netzzähler, z. B. Wärmepumpe (Leistung in Watt)': 'Công tơ điện lưới thứ hai, ví dụ máy bơm nhiệt (công suất W)',
    'Nur für einen zweiten Zähler mit eigenem Tarif, der nur Strom bezieht. Er erscheint als Kachel bei den Verbrauchern, zählt zum Hausverbrauch und im Ring zum Netz. Bei drei Phasen den Summen-Sensor nehmen.': 'Chỉ dùng cho công tơ thứ hai có biểu giá riêng và chỉ đo điện mua từ lưới. Công tơ sẽ xuất hiện thành một ô trong nhóm thiết bị tiêu thụ, được tính vào tổng điện trong nhà và phần điện lưới trên biểu đồ vòng. Với hệ thống ba pha, hãy chọn cảm biến tổng.',
    'Name des zweiten Zählers': 'Tên công tơ thứ hai',
    'Preis des zweiten Zählers (Sensor oder Helfer, pro kWh)': 'Giá điện của công tơ thứ hai (cảm biến hoặc helper, mỗi kWh)',
    'Überspringen, wenn du keine Batterie hast.': 'Bỏ qua nếu hệ thống không có bộ lưu trữ.',
    'Hängen die Solarmodule direkt am Speicher, trägst du hier die Leistung ein, die der Speicher ans Haus abgibt (bei der Anker Solarbank zum Beispiel „AC-Hausabgabe“). Danach unten Solar läuft durch den Speicher auf Direkt stellen. Als Solar-Sensor dient die Eingangsleistung der Module.': 'Nếu các tấm pin mặt trời nối trực tiếp với bộ lưu trữ, hãy chọn cảm biến công suất mà bộ lưu trữ cấp ra nhà (ví dụ Anker Solarbank dùng “AC-Hausabgabe”). Sau đó đặt tùy chọn “Điện mặt trời đi qua bộ lưu trữ” bên dưới thành “Trực tiếp”. Cảm biến điện mặt trời là cảm biến công suất đầu vào từ các tấm pin.',
    'Nur für Speicher vor dem Wechselrichter, zum Beispiel Marstek B2500 oder Anker Solarbank. Braucht die Ausgangsleistung ins Haus (Feld darüber). Die Karte zeichnet dann Solar -> Speicher -> Haus und zeigt Durchleitung, wenn der Speicher weder lädt noch entlädt.': 'Chỉ dùng cho bộ lưu trữ đặt trước inverter, ví dụ Marstek B2500 hoặc Anker Solarbank. Cần cảm biến công suất đầu ra cấp cho nhà ở trường phía trên. Khi đó sơ đồ hiển thị luồng Điện mặt trời → Bộ lưu trữ → Nhà và thể hiện truyền điện trực tiếp khi bộ lưu trữ không sạc cũng không xả.',
    'Speicher hinter dem Zähler': 'Bộ lưu trữ phía sau công tơ',
    'Speicher 2: Kapazität (kWh)': 'Bộ lưu trữ 2: dung lượng (kWh)',
    'Speicher 2: hinter dem Zähler': 'Bộ lưu trữ 2: phía sau công tơ',
    'Speicher 3: Kapazität (kWh)': 'Bộ lưu trữ 3: dung lượng (kWh)',
    'Speicher 3: hinter dem Zähler': 'Bộ lưu trữ 3: phía sau công tơ',
    'Speicher 4: Kapazität (kWh)': 'Bộ lưu trữ 4: dung lượng (kWh)',
    'Speicher 4: hinter dem Zähler': 'Bộ lưu trữ 4: phía sau công tơ',
    'Speicher 5: Kapazität (kWh)': 'Bộ lưu trữ 5: dung lượng (kWh)',
    'Speicher 5: hinter dem Zähler': 'Bộ lưu trữ 5: phía sau công tơ',
    'Gas, Öl und Wasser (optional)': 'Gas, dầu và nước (không bắt buộc)',
    'Öl (Anzeige in Litern, 1 Liter = 10 kWh)': 'Dầu (hiển thị theo lít, 1 lít = 10 kWh)',
    'Zweiter Wasserzähler: Verbrauch heute (Liter oder m³)': 'Công tơ nước thứ hai: lượng tiêu thụ hôm nay (lít hoặc m³)',
    'Zweiter Wasserzähler: Name': 'Công tơ nước thứ hai: tên',
    'Einspeisevergütung': 'Giá bán điện lên lưới',
    'Mit "Farbe der größten Quelle" nimmt die Zahl über dem Haus die Farbe des größten Anteils im Ring an.': 'Khi bật “Màu theo nguồn điện lớn nhất”, số phía trên ngôi nhà sẽ mang màu của nguồn chiếm tỷ trọng lớn nhất trong biểu đồ vòng.',
    'Größe der Zahl über dem Haus': 'Kích thước số hiển thị phía trên ngôi nhà',
    'Größe von „Hausverbrauch“ unter der Zahl': 'Cỡ chữ “Điện tiêu thụ trong nhà” bên dưới số',
    'Größe der Prozente über der Zahl': 'Cỡ chữ phần trăm phía trên số',
    'Kompakte Übersicht auf einen Blick: Solar, Netz und Batterie neben dem Ring, Gruppen ohne Geräteliste, ohne Zusatztexte. Ein Tipp auf eine Gruppe zeigt alle ihre Geräte. "Nur auf dem Handy" zeigt auf dem Tablet weiter die ausführliche Ansicht. "Immer, mit Zusatzinfos" ist für Tablets gedacht: alle Zeilen in den Kacheln (Ladestand, Strings, Voll um), aber flacher, so passt auch große Schrift ohne Scrollen auf den Bildschirm. Am Handy wirkt es wie "Immer".': 'Chế độ xem gọn: hiển thị điện mặt trời, điện lưới và bộ lưu trữ cạnh biểu đồ vòng; các nhóm không hiện danh sách thiết bị và không có mô tả bổ sung. Chạm vào một nhóm để xem toàn bộ thiết bị bên trong. “Chỉ trên điện thoại” vẫn giữ chế độ xem đầy đủ trên máy tính bảng. “Luôn hiển thị kèm thông tin” dành cho máy tính bảng: vẫn có các dòng SOC, chuỗi pin và thời gian sạc đầy nhưng bố cục thấp hơn để chữ lớn không cần cuộn. Trên điện thoại, chế độ này hoạt động như “Luôn luôn”.',
    'PV-Überschuss (Leistung)': 'Công suất điện mặt trời dư',
    'Gerät': 'Thiết bị',
    'Energie (Zähler in kWh)': 'Điện năng (công tơ kWh)',
    'Maximale Leistung für Balken (W)': 'Công suất tối đa của thanh hiển thị (W)',
    'Läuft ab Leistung (W)': 'Ngưỡng công suất xác định thiết bị đang chạy (W)',
    '+ Raum hinzufügen': '+ Thêm khu vực',
    '+ Gerät hinzufügen': '+ Thêm thiết bị',
    'Kanäle, Ambilight, Zusatzverbraucher und Statistikquellen (home_energy) stellst du im YAML-Editor ein.': 'Cấu hình các kênh, Ambilight, thiết bị tiêu thụ bổ sung và nguồn thống kê (home_energy) trong YAML Editor.',
    'Kühlschrank': 'Tủ lạnh',
    'Bei größerer Textgröße verkleinert die Karte nicht mehr von selbst (dann wird gescrollt). Hier eingeschaltet, passt sie sich trotzdem auf Bildschirmhöhe ein.': 'Khi tăng cỡ chữ, thẻ sẽ không tự thu nhỏ nữa và có thể cần cuộn. Bật tùy chọn này để thẻ vẫn co giãn vừa chiều cao màn hình.',
    'Leer: „Netzbezug gesamt“. Ein Zähler ohne Wallbox oder Wärmepumpe gibt den Preis der Grundlast genauer wieder.': 'Để trống: dùng “Tổng điện mua từ lưới”. Công tơ không bao gồm bộ sạc xe điện hoặc máy bơm nhiệt sẽ giúp tính giá tải nền chính xác hơn.',
    'Optional. Dieselbe Farbe wie die Ladefarbe im Energiefluss. Sie gilt hier für die Batterie, wenn „Batterie“ leer bleibt. Die Karten übernehmen Farben nicht voneinander, trage sie in jeder Karte ein.': 'Không bắt buộc. Dùng cùng màu với màu sạc trong thẻ Dòng năng lượng. Màu này áp dụng cho bộ lưu trữ nếu trường “Bộ lưu trữ” để trống. Các thẻ không tự đồng bộ màu với nhau, vì vậy hãy nhập màu ở từng thẻ.',
    'Bereiche / Zähler (bis zu 8)': 'Khu vực / công tơ (tối đa 8)',
    'Haus-Energiequellen (für Netz / Batterie / PV)': 'Nguồn năng lượng của nhà (điện lưới / bộ lưu trữ / điện mặt trời)',
    'aus Hauszählern': 'từ các công tơ tổng của nhà',
    'Vorschläge': 'Đề xuất',
    'Verbraucher hinzufügen:': 'Thêm thiết bị tiêu thụ:',
    '— Sensor wählen —': '— Chọn cảm biến —',
    'Statuskachel ohne Leistungssensor hinzufügen (zeigt EIN oder AUS, zählt nicht zum Verbrauch):': 'Thêm ô trạng thái không có cảm biến công suất (hiển thị BẬT hoặc TẮT, không tính vào điện tiêu thụ):',
    '← Zurück': '← Quay lại',
    'Legt Räume anhand der Bereiche in Home Assistant an und ordnet alle Geräte mit Leistungssensor zu (Schalter und Energiezähler desselben Geräts werden mit übernommen). Danach kannst du alles anpassen.': 'Tạo khu vực dựa trên các khu vực đã khai báo trong Home Assistant và tự gán các thiết bị có cảm biến công suất (đồng thời nhận diện công tắc và công tơ điện thuộc cùng thiết bị). Sau đó bạn có thể chỉnh sửa lại.',
    'Räume und Geräte aus Bereichen vorschlagen': 'Đề xuất khu vực và thiết bị từ Home Assistant',
    'Es wurden keine Geräte mit Leistungssensor gefunden.': 'Không tìm thấy thiết bị nào có cảm biến công suất.',
    'Das Formular konnte nicht geladen werden. Bitte die Seite neu laden (Strg + F5) oder die Karte im YAML-Editor bearbeiten.': 'Không thể tải biểu mẫu. Hãy tải lại trang (Ctrl + F5) hoặc chỉnh sửa thẻ trong YAML Editor.'
  });
  WD.editorText = (value) => {
    if (typeof value !== 'string') return value;
    const dict = WD.state.lang === 'en' ? EN : WD.state.lang === 'vi' ? VI : null;
    if (!dict) return value;
    if (Object.prototype.hasOwnProperty.call(dict, value)) return dict[value];
    if (value.endsWith(' (optional)')) {
      const base = value.slice(0, -11);
      if (Object.prototype.hasOwnProperty.call(dict, base)) return dict[base] + (WD.state.lang === 'vi' ? ' (không bắt buộc)' : ' (optional)');
    }
    const roomConfirm = value.match(/^(\\d+) Geräte in (\\d+) Räumen gefunden\\. Bestehende Räume ersetzen\\?\\nOK = ersetzen, Abbrechen = anhängen$/);
    if (roomConfirm) return WD.state.lang === 'vi'
      ? `Tìm thấy ${roomConfirm[1]} thiết bị trong ${roomConfirm[2]} khu vực. Thay thế các khu vực hiện có?\\nOK = thay thế, Hủy = thêm vào`
      : WD.state.lang === 'en'
        ? `${roomConfirm[1]} devices found in ${roomConfirm[2]} areas. Replace existing areas?\\nOK = replace, Cancel = append`
        : value;
    const proposal = value.match(/^Vorschlag übernehmen: (.+)$/);
    if (proposal) return (WD.state.lang === 'vi' ? 'Áp dụng đề xuất: ' : 'Use suggestion: ') + proposal[1];
    const stringField = value.match(/^String (\d+): (Leistung|Name)$/);
    if (stringField) return (WD.state.lang === 'vi' ? 'Chuỗi ' : 'String ') + stringField[1] + ': ' + (stringField[2] === 'Leistung' ? (WD.state.lang === 'vi' ? 'Công suất' : 'Power') : (WD.state.lang === 'vi' ? 'Tên' : 'Name'));
    const summaryPrefixes = [
      ['PV gesamt: ', 'Total solar: ', 'Tổng PV: '],
      ['Netzbezug gesamt: ', 'Total grid import: ', 'Tổng điện mua từ lưới: '],
      ['Einspeisung gesamt: ', 'Total grid export: ', 'Tổng điện phát lên lưới: '],
      ['Batterie: ', 'Storage units: ', 'Các bộ lưu trữ: '],
      ['Preise: ', 'Prices: ', 'Giá điện: '],
      ['Kosten pro Verbraucher: ', 'Costs per consumer: ', 'Chi phí theo thiết bị: '],
      ['Langzeit-Ansicht: ', 'Long-term view: ', 'Chế độ xem dài hạn: '],
      ['Raum: ', 'Room: ', 'Khu vực: '],
      ['Zähler: ', 'Meters: ', 'Công tơ: '],
      ['Herkunft: ', 'Energy sources: ', 'Nguồn điện: '],
      ['Bewertung: ', 'Valuation: ', 'Cách định giá: '],
      ['Solar: ', 'Solar: ', 'Điện mặt trời: '],
      ['Netz: ', 'Grid: ', 'Điện lưới: '],
      ['Haus: ', 'Home: ', 'Nhà: '],
      ['Einzelverbraucher: ', 'Individual consumers: ', 'Thiết bị riêng lẻ: '],
    ];
    for (const p of summaryPrefixes) if (value.startsWith(p[0])) return p[WD.state.lang === 'vi' ? 2 : 1] + WD.editorText(value.slice(p[0].length));
    const more = value.match(/^(.*) und (\d+) weitere$/);
    if (more) return WD.editorText(more[1]) + (WD.state.lang === 'vi' ? ' và ' + more[2] + ' bộ nữa' : ' and ' + more[2] + ' more');
    const batteryName = value.match(/^Name von Speicher (\d+)$/);
    if (batteryName) return (WD.state.lang === 'vi' ? 'Tên bộ lưu trữ ' : 'Storage unit ') + batteryName[1];
    const batteryField = value.match(/^Speicher (\d+): (.+)$/);
    if (batteryField) {
      const labels = {
        'Lade-/Entladeleistung': ['charge/discharge power', 'công suất sạc/xả'],
        'Ladestand (%)': ['state of charge (%)', 'mức dung lượng (SOC, %)'],
        'Kapazität (kWh)': ['capacity (kWh)', 'dung lượng (kWh)'],
        'Ausgangsleistung ins Haus (AC-Abgabe)': ['output power to home (AC output)', 'công suất đầu ra cấp cho nhà (AC)'],
        'AC-Ladung aus dem Haus': ['AC charging from home', 'công suất sạc AC từ nhà'],
        'Temperatur': ['temperature', 'nhiệt độ'],
        'Geladen heute (kWh)': ['charged today (kWh)', 'sạc hôm nay (kWh)'],
        'Entladen heute (kWh)': ['discharged today (kWh)', 'xả hôm nay (kWh)'],
        'hinter dem Zähler': ['behind the meter', 'phía sau công tơ']
      };
      const translated = labels[batteryField[2]];
      if (translated) return (WD.state.lang === 'vi' ? 'Bộ lưu trữ ' : 'Storage unit ') + batteryField[1] + ': ' + translated[WD.state.lang === 'vi' ? 1 : 0];
    }
    return value;
  };
  WD.localizeEditor = (value) => {
    if (value instanceof RegExp) return value;
    if (Array.isArray(value)) return value.map(WD.localizeEditor);
    if (!value || typeof value !== 'object') return WD.editorText(value);
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out = {};
    Object.keys(value).forEach((key) => { out[key] = WD.localizeEditor(value[key]); });
    return out;
  };
  WD.localizeEditorForm = (form) => {
    const f = Object.assign({}, form);
    f.schema = WD.localizeEditor(form.schema || []);
    if (form.computeLabel) f.computeLabel = (s) => WD.editorText(form.computeLabel(s));
    if (form.computeHelper) f.computeHelper = (s) => WD.editorText(form.computeHelper(s));
    return f;
  };
})();

/* ---- editor-kit.js ---- */
/* Gemeinsamer Editor-Baukasten: Reiter "Assistent" (Schritt für Schritt) und "Alle Felder" (Formular von Home Assistant). */
(() => {
  // ha-form ist in Home Assistant nicht immer geladen: über die Karten-Helfer nachladen
  WD.ensureForm = async () => {
    if (customElements.get('ha-form')) return true;
    try {
      const h = await window.loadCardHelpers();
      const c = await h.createCardElement({ type: 'entities', entities: [] });
      if (c && c.constructor && c.constructor.getConfigElement) await c.constructor.getConfigElement();
    } catch (e) { /* weiter mit Wartezeit */ }
    await Promise.race([customElements.whenDefined('ha-form'), new Promise((r) => setTimeout(r, 4000))]);
    return !!customElements.get('ha-form');
  };

  // def: { needsSetup(config), steps(), form(config), extra?(root, api) }. form().dynamic: Felder hängen von der Konfiguration ab, nach jeder Änderung neu bauen
  WD.defineEditor = (tag, def) => {
    class Editor extends HTMLElement {
      setConfig(c) {
        const s = JSON.stringify(c || {});
        if (this._last === s) return; // eigene Änderung: nicht neu aufbauen (Eingabefokus bleibt erhalten)
        this._c = JSON.parse(s);
        if (!this._tab) this._tab = def.initialTab || (def.needsSetup(this._c) ? 'wiz' : 'form');
        this._wiz = null;
        this._render();
      }
      set hass(h) {
        this._hass = h;
        const oldLang = WD.state.lang;
        WD.setLocale(h, { language: 'auto' });
        if (oldLang !== WD.state.lang && this._root) { this._wiz = null; this._form = null; this._render(); return; }
        if (this._wiz) this._wiz.setHass(h);
        if (this._form) this._form.hass = h;
      }
      _emit(cfg) {
        this._c = cfg;
        this._last = JSON.stringify(cfg);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: JSON.parse(this._last) }, bubbles: true, composed: true }));
      }
      _render() {
        if (!this._root) { this._root = document.createElement('div'); this.appendChild(this._root); }
        const root = this._root;
        root.innerHTML = '';
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;gap:6px;margin-bottom:10px';
        [['wiz', 'Assistent'], ['form', 'Alle Felder']].forEach(([k, t]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = WD.editorText(t);
          b.style.cssText = 'cursor:pointer;padding:8px 14px;border-radius:8px;font:inherit;border:1px solid var(--divider-color,#555);background:' + (this._tab === k ? 'var(--primary-color,#03a9f4)' : 'var(--secondary-background-color,#222)') + ';color:' + (this._tab === k ? 'var(--text-primary-color,#fff)' : 'var(--primary-text-color,#fff)');
          b.addEventListener('click', () => { this._tab = k; this._wiz = null; this._form = null; this._render(); });
          bar.appendChild(b);
        });
        root.appendChild(bar);
        if (this._tab === 'wiz') {
          try {
            const rawSteps = typeof def.steps === 'function' ? def.steps() : def.steps;
            this._wiz = WD.createWizard({
              steps: WD.localizeEditor(rawSteps || []), hass: this._hass, config: this._c,
              onChange: (cfg) => this._emit(Object.assign({}, cfg, { type: this._c.type })),
              done: () => { this._tab = 'form'; this._wiz = null; this._render(); },
            });
            root.appendChild(this._wiz.el);
          } catch (err) {
            this._wiz = null;
            const message = document.createElement('div');
            message.style.cssText = 'padding:12px;border:1px solid var(--error-color,#db4437);border-radius:8px;color:var(--primary-text-color,inherit)';
            message.textContent = WD.editorText('Không thể tải Trình hướng dẫn: ') + (err && err.message ? err.message : String(err));
            root.appendChild(message);
            console.error('[energy-cockpit] Wizard render failed:', err);
          }
          return;
        }
        if (def.extra) def.extra(root, { config: () => this._c, hass: () => this._hass, emit: (c) => { this._emit(c); this._render(); } });
        const holder = document.createElement('div');
        root.appendChild(holder);
        holder.textContent = WD.editorText('Formular wird geladen …');
        WD.ensureForm().then((ok) => {
          holder.textContent = '';
          if (!ok) { holder.textContent = WD.editorText('Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.'); return; }
          const f = WD.localizeEditorForm(def.form(this._c)), names = (sc) => sc.map((x) => x.name).join();
          const form = document.createElement('ha-form');
          form.schema = f.schema;
          form.computeLabel = f.computeLabel;
          if (f.computeHelper) form.computeHelper = f.computeHelper;
          // toData/fromData (optional): Werte, die im Formular anders aussehen als im YAML (z. B. true als Auswahl)
          form.data = f.toData ? f.toData(this._c) : this._c;
          if (this._hass) form.hass = this._hass;
          form.addEventListener('value-changed', (ev) => {
            ev.stopPropagation();
            this._emit(f.fromData ? f.fromData(ev.detail.value) : ev.detail.value);
            if (f.toData) form.data = f.toData(this._c);
            if (f.dynamic) { const sc = WD.localizeEditor(def.form(this._c).schema); if (names(sc) !== names(form.schema)) form.schema = sc; }
          });
          this._form = form;
          holder.appendChild(form);
        });
      }
    }
    if (!customElements.get(tag)) customElements.define(tag, Editor);
  };
})();


/* ---- devices-editor.js ---- */
/* energy-cockpit-devices-card-editor: Räume und Geräte per Formular anlegen (ha-form je Raum und Gerät).
   Erweiterte Optionen (Kanäle, Ambilight, Zusatzverbraucher, home_energy ...) bleiben im YAML und gehen nicht verloren. */
(() => {
  const { T, setLocale } = WD;

  WD.addStrings({
    'ed.d.title': 'Titel', 'ed.d.home': 'Hausverbrauch (Leistung)', 'ed.d.price': 'Strompreis Bezug (Sensor, pro kWh)', 'ed.d.feed': 'Einspeisevergütung (Sensor, pro kWh)', 'ed.d.theme': 'Farbschema', 'ed.d.language': 'Sprache der Karte', 'ed.d.text_size': 'Textgröße', 'ed.d.label_size': 'Größe der Beschriftungen (nur kleine Texte, Zahl z. B. 1,5)', 'ed.d.price_ct': 'oder fester Strompreis (Cent pro kWh)', 'ed.d.feed_ct': 'oder feste Einspeisevergütung (Cent pro kWh)',
    'ed.d.surplus': 'PV-Überschuss (Leistung)', 'ed.d.standby': 'Standby-Schwelle (W)', 'ed.d.fit': 'Auf Bildschirmhöhe skalieren',
    'ed.d.nav_path': 'Weiter-Schaltfläche: Pfad', 'ed.d.nav_label': 'Weiter-Schaltfläche: Text',
    'ed.d.room': 'Raum', 'ed.d.room_name': 'Name', 'ed.d.icon': 'Symbol', 'ed.d.color': 'Farbe (z. B. 248,113,113)', 'ed.d.image': 'Logo (Bild-URL, ersetzt das Symbol)',
    'ed.d.dev': 'Gerät', 'ed.d.dev_name': 'Name', 'ed.d.type': 'Typ', 'ed.d.entity': 'Schalter (zum Ein- und Ausschalten)', 'ed.d.power': 'Leistung (Sensor)',
    'ed.d.energy': 'Energie (Zähler in kWh)', 'ed.d.max_w': 'Maximale Leistung für Balken (W)', 'ed.d.run_w': 'Läuft ab Leistung (W)', 'ed.d.lock': 'Gesperrt (nur Anzeige)',
    'ed.d.add_room': '+ Raum hinzufügen', 'ed.d.add_dev': '+ Gerät hinzufügen', 'ed.d.del': 'Entfernen', 'ed.d.up': '▲', 'ed.d.down': '▼',
    'ed.d.hint': 'Kanäle, Ambilight, Zusatzverbraucher und Statistikquellen (home_energy) stellst du im YAML-Editor ein.',
    'ed.d.t.light': 'Licht', 'ed.d.t.pump': 'Pumpe', 'ed.d.t.fridge': 'Kühlschrank', 'ed.d.t.dryer': 'Trockner', 'ed.d.t.ac': 'Klimaanlage', 'ed.d.t.strip': 'Steckdosenleiste',
    'ed.d.t.tv': 'Fernseher', 'ed.d.t.media': 'Mediencenter', 'ed.d.t.console': 'Spielkonsole', 'ed.d.t.coffee': 'Kaffeemaschine', 'ed.d.t.heat': 'Heizung', 'ed.d.t.plug': 'Steckdose',
  });

  // ha-form ist in Home Assistant nicht immer geladen: über die Karten-Helfer nachladen
  const ensureForm = async () => {
    if (customElements.get('ha-form')) return true;
    try {
      const h = await window.loadCardHelpers();
      const c = await h.createCardElement({ type: 'entities', entities: [] });
      if (c && c.constructor && c.constructor.getConfigElement) await c.constructor.getConfigElement();
    } catch (e) { /* weiter mit Wartezeit */ }
    await Promise.race([customElements.whenDefined('ha-form'), new Promise((r) => setTimeout(r, 4000))]);
    return !!customElements.get('ha-form');
  };


  // Räume und Geräte aus den Bereichen von Home Assistant vorschlagen
  const typeOf = (n) => {
    if (/k.hl|fridge|gefrier/i.test(n)) return 'fridge';
    if (/licht|light|lampe/i.test(n)) return 'light';
    if (/trockner|dryer|waschmaschine/i.test(n)) return 'dryer';
    if (/klima|air.?cond/i.test(n)) return 'ac';
    if (/pumpe|pump/i.test(n)) return 'pump';
    if (/\btv\b|fernseh/i.test(n)) return 'tv';
    if (/heiz|heat/i.test(n)) return 'heat';
    if (/kaffee|coffee/i.test(n)) return 'coffee';
    if (/konsole|playstation|xbox/i.test(n)) return 'console';
    if (/leiste|strip/i.test(n)) return 'strip';
    return 'plug';
  };
  const suggestRooms = (hass) => {
    const reg = hass.entities || {}, devs = hass.devices || {}, areas = hass.areas || {};
    const power = WD.wizardList(hass, 'power'), energy = WD.wizardList(hass, 'energy'), sw = WD.wizardList(hass, 'switch');
    const devOf = (id) => (reg[id] && reg[id].device_id) || '';
    const areaOf = (id) => {
      const r = reg[id];
      if (!r) return '';
      return r.area_id || (r.device_id && devs[r.device_id] && devs[r.device_id].area_id) || '';
    };
    const groups = {};
    // Wechselrichter, Netzzaehler, Speicher und Co. sind keine Verbraucher. Mit eigenem Schalter (Steckdose) bleibt ein Geraet,
    // ausser es ist eindeutig die Erzeugung
    const infra = /grid|netz|smart.?meter|power.?meter|stromz|inverter|wechselrichter|solar|(^|[ _.])pv|batter|akku|speicher|balkonkraft|bkw|hausverbrauch|house.?load|home.?(load|consumption)|einspeis|bezug|eingangsleistung|mppt|forecast|prognose/i;
    const gen = /inverter|wechselrichter|balkonkraft|bkw|solarbank/i;
    const isInfra = (e) => {
      const d = devs[devOf(e.id)];
      const t = e.id + ' ' + e.name + ' ' + ((d && (d.name_by_user || d.name)) || '');
      const plug = devOf(e.id) && sw.some((s) => devOf(s.id) === devOf(e.id) && /^(switch|light)\./.test(s.id));
      return gen.test(t) || (!plug && infra.test(t));
    };
    power.filter((e) => !isInfra(e)).forEach((e) => {
      const dk = devOf(e.id) || e.id;
      if (!groups[dk]) groups[dk] = { power: e, area: areaOf(e.id), dev: devOf(e.id) };
    });
    const rooms = {};
    Object.keys(groups).slice(0, 80).forEach((k) => {
      const g = groups[k], d = g.dev && devs[g.dev];
      const name = String((d && (d.name_by_user || d.name)) || g.power.name).replace(/\s*(leistung|power|energy power)\s*$/i, '');
      const dev = { name, power: g.power.id };
      const t = typeOf(name);
      if (t !== 'plug') dev.type = t;
      let sws = null;
      if (g.dev) {
        const en = energy.find((e) => devOf(e.id) === g.dev);
        if (en) dev.energy = en.id;
        sws = sw.find((e) => devOf(e.id) === g.dev && /^(switch|light)\./.test(e.id));
      }
      if (sws) dev.entity = sws.id; else { dev.entity = g.power.id; dev.lock = true; }
      const ar = areas[g.area];
      const rn = ar ? ar.name : 'Sonstiges';
      if (!rooms[rn]) rooms[rn] = { name: rn, devices: [] };
      if (ar && ar.icon && !rooms[rn].icon) rooms[rn].icon = ar.icon;
      rooms[rn].devices.push(dev);
    });
    return Object.keys(rooms).sort((a, b) => (a === 'Sonstiges') - (b === 'Sonstiges') || a.localeCompare(b, 'de')).map((k) => {
      rooms[k].devices.sort((a, b) => a.name.localeCompare(b.name, 'de'));
      return rooms[k];
    });
  };

  const TYPES = ['plug', 'light', 'pump', 'fridge', 'dryer', 'ac', 'strip', 'tv', 'media', 'console', 'coffee', 'heat'];
  const ent = (name, domains) => ({ name, selector: { entity: domains ? { domain: domains } : {} } });
  const txt = (name) => ({ name, selector: { text: {} } });
  const bool = (name) => ({ name, selector: { boolean: {} } });
  const numb = (name, min, max, step) => ({ name, selector: { number: { min, max, step: step && step % 1 ? 'any' : step || 1, mode: 'box' } } });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const prune = (o) => {
    Object.keys(o).forEach((k) => { if (o[k] === '' || o[k] === undefined || o[k] === null || o[k] === false) delete o[k]; });
    return o;
  };

  class EnergyCockpitDevicesEditor extends HTMLElement {
    setConfig(c) {
      const s = JSON.stringify(c || {});
      if (this._last === s) return; // eigene Änderung, nicht neu aufbauen (Eingabefokus bleibt erhalten)
      this._c = clone(c || {});
      this._c.rooms = this._c.rooms || [];
      ensureForm().then(() => this._render());
    }
    set hass(h) {
      this._hass = h;
      setLocale(h);
      (this._forms || []).forEach((f) => { f.hass = h; });
    }
    _emit() {
      this._last = JSON.stringify(this._c);
      this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: clone(this._c) }, bubbles: true, composed: true }));
    }
    _form(schema, data, onChange, labelFn) {
      const f = document.createElement('ha-form');
      f.schema = schema;
      f.data = data;
      f.computeLabel = labelFn;
      if (this._hass) f.hass = this._hass;
      f.addEventListener('value-changed', (ev) => { ev.stopPropagation(); onChange(ev.detail.value); });
      this._forms.push(f);
      return f;
    }
    _btn(label, onClick, danger) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = WD.editorText(label);
      b.style.cssText = 'cursor:pointer;margin:4px 6px 4px 0;padding:6px 12px;border-radius:8px;border:1px solid var(--divider-color,#555);background:' + (danger ? 'rgba(244,67,54,.12)' : 'var(--secondary-background-color,#222)') + ';color:var(--primary-text-color,#fff);font:inherit';
      b.addEventListener('click', onClick);
      return b;
    }
    _assist(w) {
      const c = this._c;
      // Assistent: Räume und Geräte aus den Bereichen vorschlagen
      const ab = document.createElement('div');
      ab.style.cssText = 'margin:0 0 14px;padding:12px;border:1px solid var(--primary-color,#03a9f4);border-radius:12px';
      const at = document.createElement('div');
      at.style.cssText = 'font-weight:700;margin-bottom:4px';
      at.textContent = WD.editorText('Assistent');
      const ax = document.createElement('div');
      ax.style.cssText = 'font-size:.9em;opacity:.8;margin-bottom:8px';
      ax.textContent = WD.editorText('Legt Räume anhand der Bereiche in Home Assistant an und ordnet alle Geräte mit Leistungssensor zu (Schalter und Energiezähler desselben Geräts werden mit übernommen). Danach kannst du alles anpassen.');
      ab.appendChild(at);
      ab.appendChild(ax);
      ab.appendChild(this._btn('Räume und Geräte aus Bereichen vorschlagen', () => {
        if (!this._hass) return;
        const sug = suggestRooms(this._hass);
        if (!sug.length) { window.alert(WD.editorText('Es wurden keine Geräte mit Leistungssensor gefunden.')); return; }
        const n = sug.reduce((a, r) => a + r.devices.length, 0);
        if (c.rooms.length) {
          if (window.confirm(WD.editorText(`${n} Geräte in ${sug.length} Räumen gefunden. Bestehende Räume ersetzen?\nOK = ersetzen, Abbrechen = anhängen`))) c.rooms = sug;
          else c.rooms = c.rooms.concat(sug);
        } else c.rooms = sug;
        this._emit();
        this._render();
      }));
      w.appendChild(ab);
    }
    _render() {
      if (!this._wrap) {
        this._wrap = document.createElement('div');
        this.appendChild(this._wrap);
      }
      this._forms = [];
      const w = this._wrap;
      w.innerHTML = '';
      if (!customElements.get('ha-form')) {
        this._assist(w);
        const m = document.createElement('div');
        m.textContent = WD.editorText('Das Formular konnte nicht geladen werden. Bitte die Seite neu laden (Strg + F5) oder die Karte im YAML-Editor bearbeiten.');
        w.appendChild(m);
        return;
      }
      const c = this._c;
      const lbl = {
        title: 'ed.d.title', home: 'ed.d.home', grid_price: 'ed.d.price', feed_in: 'ed.d.feed', grid_price_ct: 'ed.d.price_ct', feed_in_ct: 'ed.d.feed_ct', theme: 'ed.d.theme', language: 'ed.d.language', text_size: 'ed.d.text_size', label_size: 'ed.d.label_size', surplus: 'ed.d.surplus', standby_w: 'ed.d.standby',
        fit_screen: 'ed.d.fit', nav_path: 'ed.d.nav_path', nav_label: 'ed.d.nav_label', icon: 'ed.d.icon', color: 'ed.d.color', image: 'ed.d.image', type: 'ed.d.type',
        entity: 'ed.d.entity', power: 'ed.d.power', energy: 'ed.d.energy', max_w: 'ed.d.max_w', run_w: 'ed.d.run_w', lock: 'ed.d.lock',
      };
      const label = (s) => (s.name === 'name' ? T('ed.d.room_name') : lbl[s.name] ? T(lbl[s.name]) : s.name);

      // Allgemein
      const top = this._form([
        txt('title'), ent('home', ['sensor']), ent('grid_price', ['sensor', 'input_number']), numb('grid_price_ct', 0, 200, 0.1), ent('feed_in', ['sensor', 'input_number']), numb('feed_in_ct', 0, 200, 0.1),
        ent('surplus', ['sensor']), numb('standby_w', 0, 200, 1), bool('fit_screen'), { name: 'theme', selector: { select: { mode: 'dropdown', options: WD.THEME_OPTIONS } } }, { name: 'language', selector: { select: { mode: 'dropdown', options: WD.LANG_OPTIONS } } }, { name: 'text_size', selector: { select: { mode: 'dropdown', custom_value: true, options: [{ value: 'normal', label: 'Normal (Standard)' }, { value: 'gross', label: 'Groß' }, { value: 'sehr_gross', label: 'Sehr groß (für Handy und Tablet)' }, { value: '2', label: 'Doppelt (2, auch die großen Werte)' }, { value: '3', label: 'Dreifach (3)' }] } } }, numb('label_size', 0.5, 4, 0.1), txt('nav_path'), txt('nav_label'),
      ], {
        title: c.title || '', home: c.home || '', grid_price: c.grid_price || '', feed_in: c.feed_in || '', surplus: c.surplus || '', grid_price_ct: c.grid_price_ct === undefined ? '' : c.grid_price_ct, feed_in_ct: c.feed_in_ct === undefined ? '' : c.feed_in_ct,
        standby_w: c.standby_w === undefined ? 15 : c.standby_w, theme: c.theme || 'dunkel', language: c.language || 'auto', text_size: c.text_size === undefined ? 'normal' : String(c.text_size), label_size: c.label_size === undefined ? '' : c.label_size, fit_screen: c.fit_screen !== false, nav_path: c.nav_path || '', nav_label: c.nav_label || '',
      }, (v) => {
        ['title', 'home', 'grid_price', 'feed_in', 'surplus', 'nav_path', 'nav_label'].forEach((k) => { if (v[k]) c[k] = v[k]; else delete c[k]; });
        ['grid_price_ct', 'feed_in_ct'].forEach((k) => { if (typeof v[k] === 'number') c[k] = v[k]; else delete c[k]; });
        if (v.standby_w === undefined || v.standby_w === 15) delete c.standby_w; else c.standby_w = v.standby_w;
        if (v.theme && v.theme !== 'dunkel') c.theme = v.theme; else delete c.theme;
        if (v.language && v.language !== 'auto') c.language = v.language; else delete c.language;
        if (v.text_size && v.text_size !== 'normal') c.text_size = /^[0-9.,]+$/.test(String(v.text_size)) ? Number(String(v.text_size).replace(',', '.')) : v.text_size; else delete c.text_size;
        if (typeof v.label_size === 'number' && v.label_size > 0) c.label_size = v.label_size; else delete c.label_size;
        if (v.fit_screen === false) c.fit_screen = false; else delete c.fit_screen;
        this._emit();
      }, label);
      this._assist(w);
      w.appendChild(top);

      // Räume und Geräte
      c.rooms.forEach((room, ri) => {
        const box = document.createElement('div');
        box.style.cssText = 'margin:16px 0;padding:12px;border:1px solid var(--divider-color,#444);border-radius:12px';
        const head = document.createElement('div');
        head.style.cssText = 'font-weight:600;margin-bottom:6px';
        head.textContent = `${T('ed.d.room')} ${ri + 1}`;
        box.appendChild(head);
        box.appendChild(this._form([txt('name'), { name: 'icon', selector: { icon: {} } }, txt('image'), txt('color')],
          { name: room.name || '', icon: room.icon || '', image: room.image || '', color: room.color || '' },
          (v) => { Object.assign(room, prune({ name: v.name, icon: v.icon, image: v.image, color: v.color })); ['name', 'icon', 'image', 'color'].forEach((k) => { if (!v[k]) delete room[k]; }); this._emit(); }, label));
        (room.devices = room.devices || []).forEach((dev, di) => {
          const dbox = document.createElement('div');
          dbox.style.cssText = 'margin:10px 0 0 8px;padding:8px 10px;border-left:3px solid var(--primary-color,#03a9f4)';
          const dh = document.createElement('div');
          dh.style.cssText = 'font-weight:500;opacity:.8';
          dh.textContent = `${T('ed.d.dev')} ${di + 1}`;
          dbox.appendChild(dh);
          dbox.appendChild(this._form([
            txt('name'),
            { name: 'type', selector: { select: { mode: 'dropdown', options: TYPES.map((t) => ({ value: t, label: T('ed.d.t.' + t) })) } } },
            ent('entity', ['switch', 'light', 'input_boolean', 'binary_sensor']), ent('power', ['sensor']), ent('energy', ['sensor']),
            numb('max_w', 1, 20000, 10), numb('run_w', 0, 5000, 1), bool('lock'), { name: 'icon', selector: { icon: {} } }, txt('color'),
          ], {
            name: dev.name || '', type: dev.type || 'plug', entity: dev.entity || '', power: dev.power || '', energy: dev.energy || '',
            max_w: dev.max_w, run_w: dev.run_w, lock: !!dev.lock, icon: dev.icon || '', color: dev.color || '',
          }, (v) => {
            ['name', 'type', 'entity', 'power', 'energy', 'icon', 'color'].forEach((k) => { if (v[k]) dev[k] = v[k]; else delete dev[k]; });
            ['max_w', 'run_w'].forEach((k) => { if (v[k] === undefined || v[k] === null || v[k] === '') delete dev[k]; else dev[k] = v[k]; });
            if (v.lock) dev.lock = true; else delete dev.lock;
            if (dev.type === 'plug') delete dev.type;
            this._emit();
          }, label));
          dbox.appendChild(this._btn(T('ed.d.up'), () => { if (di > 0) { room.devices.splice(di - 1, 0, room.devices.splice(di, 1)[0]); this._emit(); this._render(); } }));
          dbox.appendChild(this._btn(T('ed.d.down'), () => { if (di < room.devices.length - 1) { room.devices.splice(di + 1, 0, room.devices.splice(di, 1)[0]); this._emit(); this._render(); } }));
          dbox.appendChild(this._btn(T('ed.d.del'), () => { room.devices.splice(di, 1); this._emit(); this._render(); }, true));
          box.appendChild(dbox);
        });
        box.appendChild(this._btn(T('ed.d.add_dev'), () => { room.devices.push({ name: '' }); this._emit(); this._render(); }));
        box.appendChild(this._btn(T('ed.d.up') + ' ' + T('ed.d.room'), () => { if (ri > 0) { c.rooms.splice(ri - 1, 0, c.rooms.splice(ri, 1)[0]); this._emit(); this._render(); } }));
        box.appendChild(this._btn(T('ed.d.down') + ' ' + T('ed.d.room'), () => { if (ri < c.rooms.length - 1) { c.rooms.splice(ri + 1, 0, c.rooms.splice(ri, 1)[0]); this._emit(); this._render(); } }));
        box.appendChild(this._btn(T('ed.d.del') + ' ' + T('ed.d.room'), () => { c.rooms.splice(ri, 1); this._emit(); this._render(); }, true));
        w.appendChild(box);
      });
      w.appendChild(this._btn(T('ed.d.add_room'), () => { c.rooms.push({ name: T('ed.d.room') + ' ' + (c.rooms.length + 1), devices: [] }); this._emit(); this._render(); }));
      const hint = document.createElement('p');
      hint.style.cssText = 'margin:12px 4px 0;font-size:.85rem;opacity:.7';
      hint.textContent = T('ed.d.hint');
      w.appendChild(hint);
    }
  }

  if (!customElements.get('energy-cockpit-devices-card-editor')) customElements.define('energy-cockpit-devices-card-editor', EnergyCockpitDevicesEditor);
})();


/* ---- i18n-vi.js ---- */
/* Bản dịch tiếng Việt cho Energy Cockpit */
WD.addTranslations('vi', {
  'flow.title': 'Dòng năng lượng',
  'flow.pv': 'Điện mặt trời',
  'flow.pv2': 'Điện mặt trời 2',
  'flow.grid2': 'Công tơ thứ hai',
  'flow.grid': 'Điện lưới',
  'flow.battery': 'Pin lưu trữ',
  'flow.home': 'Tiêu thụ trong nhà',
  'flow.cons_total': 'Thiết bị tiêu thụ',
  'flow.rest': 'Chưa phân bổ',
  'flow.grest': 'Khác',
  'flow.restpct': '{n} % đã đo',
  'flow.soc': 'Mức pin',
  'flow.temp': 'Nhiệt độ',
  'flow.next': 'Tiếp theo →',
  'flow.error': 'Hãy cấu hình ít nhất điện mặt trời hoặc điện lưới',
  'flow.via.miss': '⚠ Chế độ “Điện mặt trời đi qua pin” cũng cần công suất đầu ra cấp cho nhà (<b>battery.power_out</b>); tạm thời hệ thống sử dụng bố cục thông thường.',
  'flow.gas': 'Khí gas',
  'flow.oil': 'Dầu',
  'flow.water': 'Nước',
  'gas.heat': 'Sưởi ấm',
  'gas.hw': 'Nước nóng',
  'gas.today': 'Hôm nay',
  'tag.gas.on': 'Đang sưởi',
  'tag.water.on': 'Đang chảy',
  'tag.today': 'Hôm nay',

  'pill.aut': 'Mức tự chủ năng lượng hiện tại',
  'pill.self': 'Mức tự tiêu thụ hiện tại',
  'pv.use.home': 'Trong nhà',
  'pv.use.bat': 'Pin lưu trữ',
  'pv.use.grid': 'Điện lưới',
  'pv.use.store': 'Lưu trữ',

  'stat.pv': 'Điện mặt trời hôm nay',
  'stat.fc1': 'Điện mặt trời ngày mai',
  'stat.fc2': 'Điện mặt trời ngày kia',
  'stat.fc0': 'Dự báo hôm nay',
  'stat.fc1p': 'Dự báo ngày mai',
  'stat.fc2p': 'Dự báo ngày kia',
  'stat.imp': 'Điện lưới mua hôm nay',
  'stat.exp': 'Điện bán lên lưới',
  'stat.bat': 'Nạp/xả pin hôm nay',
  'stat.aut': 'Mức tự chủ năng lượng hôm nay',

  'mix.pv': 'Điện mặt trời',
  'mix.bat': 'Pin lưu trữ',
  'mix.grid': 'Điện lưới',

  'tag.offline': 'Ngoại tuyến',
  'tag.producing': 'Đang phát điện',
  'tag.idle': 'Đang chờ',
  'tag.balanced': 'Cân bằng',
  'tag.import': 'Đang lấy điện lưới',
  'tag.export': 'Đang phát lên lưới',
  'tag.standby': 'Chế độ chờ',
  'tag.charging': 'Đang sạc',
  'tag.discharging': 'Đang xả',
  'tag.passthrough': 'Truyền điện trực tiếp',

  'bat.io': 'Đầu vào <b>{in}</b> · đầu ra <b>{out}</b>',
  'bat.split': ' (nhà <b>{home}</b> · lưới <b>{grid}</b>)',
  'bat.shared': 'Dùng chung cảm biến với <b>{name}</b>',

  'forecast': 'Dự báo',
  'forecast.day': 'Dự báo hôm nay',
  'offline': 'Ngoại tuyến',
  'ka.on': '● Đang hoạt động',
  'ka.wait': '☝ Chạm một lần để giữ màn hình luôn bật',

  'waste.today': 'Hôm nay',
  'waste.tomorrow': 'Ngày mai',
  'bat.usable_pct': 'Có thể sử dụng',

  'bat.usable_slow': '<div class="sr"><span>Có thể sử dụng</span> <b>{kwh} kWh</b></div><div class="sr"><span>Đang sạc</span> <b>Chậm</b></div>',
  'bat.full_at': '<div class="sr"><span>Sạc đầy lúc</span> <b>{time}</b></div><div class="sr"><span>Còn lại</span> <b>{dur}</b></div>',
  'bat.last_24': '<div class="sr"><span>Thời gian sử dụng</span> <b>Trên 24 giờ</b></div><div class="sr"><span>Có thể sử dụng</span> <b>{kwh} kWh</b></div>',
  'bat.last_until': '<div class="sr"><span>Cạn pin lúc</span> <b>{time}</b></div><div class="sr"><span>Còn lại</span> <b>{dur}</b></div>',
  'bat.full': '<div class="sr"><span>Có thể sử dụng</span> <b>{kwh} kWh</b></div>',
  'bat.usable': '<div class="sr"><span>Có thể sử dụng</span> <b>{kwh} kWh</b></div><div class="sr"><span>Dự phòng</span> <b>{res} %</b></div>',
  'bat.usable0': '<div class="sr"><span>Có thể sử dụng</span> <b>{kwh} kWh</b></div>',
  'dur.2days': '> 2 ngày',

  'ban.surplus': 'Dư thừa {w}',
  'ban.batfull': 'Pin đã đầy – ',
  'ban.tonet': 'Điện đang phát lên lưới · tự sử dụng sẽ tiết kiệm <b>{gain} {cur}/giờ</b>',
  'ban.running': '{name} đang hoạt động',
  'ban.fromgrid': 'Lấy {w} từ lưới điện',
  'ban.cost': 'Chi phí hiện tại <b>{cost} {cur}/giờ</b>',
  'ban.batempty': 'Pin đã cạn',
  'ban.batlimit': 'Pin đã đạt giới hạn',

  'why.q.bal': 'Tại sao không lấy điện từ lưới?',
  'why.q.baldis': 'Tại sao pin đang xả?',
  'why.q.balchg': 'Tại sao pin đang sạc?',
  'why.bal.both': 'Điện mặt trời đang tạo ra {pv} và pin cung cấp {bat}. Cả hai cùng đáp ứng nhu cầu điện trong nhà ({home}).',
  'why.bal.sun': 'Điện mặt trời tạo ra {pv}, đủ đáp ứng nhu cầu trong nhà ({home}).',
  'why.bal.bat': 'Pin ({soc} %) đang cung cấp {bat}, đủ đáp ứng nhu cầu trong nhà ({home}).',
  'why.bal.low': 'Hiện tại ngôi nhà đang tiêu thụ rất ít điện ({home}).',
  'why.bal.dis': 'Điện mặt trời không đủ đáp ứng nhu cầu {home}. Pin cung cấp phần còn thiếu ({bat}); mức pin hiện tại {soc} %.',
  'why.bal.chg': 'Điện mặt trời đang tạo ra nhiều điện hơn nhu cầu sử dụng. Phần dư ({w}) đang được dùng để sạc pin.',
  'why.imp': 'Tại sao lấy {w} điện từ lưới?',
  'why.exp': 'Tại sao phát {w} điện lên lưới?',
  'why.bal': 'Điện lưới cân bằng',
  'why.asof': 'Tại thời điểm {t}',
  'why.cover': 'Ngôi nhà cần {home}. Nguồn cung cấp: {parts}',
  'why.solar': 'Điện mặt trời',
  'why.batt': 'Pin lưu trữ',
  'why.grid': 'Điện lưới',
  'why.bm': 'Pin đang sạc',
  'why.row.pv': 'Sản lượng điện mặt trời',
  'why.row.home': 'Điện tiêu thụ trong nhà',
  'why.row.chg': 'Sạc pin',
  'why.row.exp': 'Điện phát lên lưới',

  'why.q.bat': 'Tại sao không sử dụng pin?',
  'why.q.sun': 'Tại sao không sử dụng điện mặt trời?',
  'why.q.feed': 'Tại sao không sạc pin?',
  'why.q.tip': 'Mẹo',
  'why.q.hint': 'Lưu ý',
  'why.bat.empty': 'Pin đã cạn ({soc} %, giới hạn xả {res} %).',
  'why.bat.idle': 'Pin đang ở mức {soc} % nhưng không cấp điện. Hãy kiểm tra chế độ hoạt động hoặc lịch khóa xả.',
  'why.bat.dis': 'Pin hiện đang cung cấp {w}.',
  'why.sun.night': 'Hiện tại là ban đêm. Mặt trời mọc lúc {t}.',
  'why.sun.fc': ' Dự báo ngày mai: {kwh} kWh.',
  'why.sun.low': 'Điện mặt trời hiện chỉ tạo ra {w}.',
  'why.sun.zero': 'Hiện tại hệ thống không tạo ra điện mặt trời.',
  'why.sun.wx': ' Thời tiết: {cnd}.',
  'why.sun.part': 'Điện mặt trời đang tạo ra {pv}, không đủ đáp ứng nhu cầu trong nhà ({home}).',
  'why.rest': 'Một lượng điện lớn ({w}) chưa được phân bổ cho thiết bị tiêu thụ. Hãy thêm thiết bị vào thẻ.',
  'why.full': 'Pin đã đầy ({soc} %) và không tiếp tục sạc.',
  'why.notfull': 'Pin chưa sạc dù vẫn còn dung lượng trống ({soc} %). Hãy kiểm tra chế độ hoạt động.',
  'why.charging': 'Pin hiện đang sạc ở mức {w}.',
  'why.tip.sug': 'Đang dư {w}: đây là thời điểm thích hợp để chạy {names}.',
  'why.bal.txt': 'Điện mặt trời và pin đang đáp ứng nhu cầu trong nhà ({home}) mà không cần lấy điện lưới.',
  'why.none': 'Hiện không có dữ liệu để giải thích.',
  'why.top': 'bao gồm {n} {w}',
  'bat.in2': ' (điện mặt trời 2 <b>{pv}</b> · trong nhà <b>{ac}</b>)',

  'xt.alarm': 'Cảnh báo',

  'sky.sunny': 'Trời nắng',
  'sky.clear-night': 'Trời quang về đêm',
  'sky.partlycloudy': 'Ít mây',
  'sky.cloudy': 'Nhiều mây',
  'sky.fog': 'Sương mù',
  'sky.rainy': 'Mưa',
  'sky.pouring': 'Mưa lớn',
  'sky.snowy': 'Có tuyết',
  'sky.snowy-rainy': 'Mưa tuyết',
  'sky.lightning': 'Dông sét',
  'sky.lightning-rainy': 'Mưa dông',
  'sky.hail': 'Mưa đá',
  'sky.windy': 'Có gió',
  'sky.windy-variant': 'Có gió và nhiều mây',
  'sky.exceptional': 'Thời tiết bất thường',
  'sky.cloud': 'Độ che phủ mây',
  'sky.wind': 'Gió',
  'sky.nofc': 'Không có dự báo từ cảm biến thời tiết',

  'ban.tonet0': 'Điện đang phát lên lưới',
  'stat.home': 'Điện tiêu thụ trong nhà hôm nay',
  'stat.cdaily': '{n} hôm nay',
  'stat.home.excl': 'Điện tiêu thụ hôm nay, không tính {n}',
  'status.on': 'BẬT',
  'status.off': 'TẮT',
  'status.unknown': 'Không xác định',
  'close': 'Đóng',

  'dev.title': 'Thiết bị và điện năng tiêu thụ',
  'dev.room': 'Phòng',
  'dev.err': 'Thiếu cấu hình phòng: hãy cấu hình ít nhất một phòng',
  'dev.next': 'Tiếp theo →',
  'dev.days': 'ngày',
  'dev.p.day': 'Hôm nay',
  'dev.p.week': 'Tuần',
  'dev.p.month': 'Tháng',
  'dev.p.year': 'Năm',
  'dev.l.day': 'Hôm nay',
  'dev.l.week': 'Tuần này',
  'dev.l.month': 'Tháng này',
  'dev.l.year': 'Năm nay',
  'dev.measured': 'đã đo',
  'dev.cost': 'Chi phí',
  'dev.home_total': 'Tổng điện tiêu thụ trong nhà',
  'dev.none': 'Không có thiết bị khả dụng',
  'dev.locked': 'được bảo vệ – chỉ hiển thị',
  'dev.now': 'HIỆN TẠI',
  'dev.ambilight': 'Đèn nền Ambilight',
  'dev.music': 'Âm nhạc',
  'dev.mute': 'Đã tắt tiếng',
  'dev.light': 'Đèn',
  'dev.on': 'bật',
  'dev.off': 'tắt',
  'dev.tv_on': 'TV đang bật',
  'dev.tv_off': 'TV đang tắt',
  'dev.extra': 'Thiết bị bổ sung',
  'dev.cooling': 'Đang làm mát',
  'dev.pause': 'Tạm dừng',
  'dev.since': 'kể từ',
  'dev.unmeasured': 'chưa phân bổ',
  'dev.live': 'Hiện tại · <b>{n} %</b> đã đo',
  'dev.sub': '{on}/{all} thiết bị đang bật · {w} đã đo',
  'dev.cent': '¢/kWh',
  'dev.grid': 'Điện lưới',
  'dev.selfsup': 'Điện mặt trời/pin',
  'dev.standby': 'Chờ',
  'dev.year': 'năm',
  'dev.tap_off': 'chạm để tắt',
  'dev.surplus': 'Điện dư',
  'dev.playing': 'Đang phát',

  'dev.st.ready': 'Sẵn sàng',
  'dev.st.brewing': 'Đang pha',
  'dev.st.inactive': 'Không hoạt động',
  'dev.st.finished': 'Hoàn tất',
  'dev.st.pause': 'Đang tạm dừng',
  'dev.st.action': 'Cần thao tác',
  'dev.st.error': 'Lỗi',
  'dev.st.playing': 'Đang phát',
  'dev.st.standby': 'Chế độ chờ',

  'st.title': 'Thống kê',
  'st.err': 'Cần cấu hình pv_total và grid_import_total',
  'st.today': 'Hôm nay',
  'st.next': 'Tiếp theo →',
  'st.pvsav': 'Tiết kiệm từ điện mặt trời',
  'st.feed': 'Doanh thu bán điện',
  'st.selfc': 'Điện mặt trời tự tiêu thụ',
  'st.cost': 'Chi phí điện lưới',
  'st.aut': 'Mức tự chủ năng lượng',
  'st.amo': 'Thời gian hoàn vốn hệ thống điện mặt trời',
  'st.base': 'Tải nền (ban đêm)',
  'st.monthly': 'Sản lượng điện mặt trời theo tháng',
  'st.record': 'Ngày có sản lượng cao nhất',
  'st.eff': 'Hiệu suất',
  'st.bat': 'Pin lưu trữ',
  'st.sum': 'Tổng cộng',
  'st.solar': 'Điện mặt trời',
  'st.recon': 'vào {d}',
  'st.cycles': 'Chu kỳ pin',
  'st.temp': 'Nhiệt độ',
  'st.soh': 'Độ chai pin',
  'st.pvall': 'Tổng sản lượng điện mặt trời',

  'st.r.pv': 'Sản lượng',
  'st.r.self': 'Tự sử dụng trực tiếp',
  'st.r.fed': 'Điện phát lên lưới',
  'st.r.drawn': 'Điện lấy từ lưới',
  'st.r.selfq': 'Tỷ lệ tự tiêu thụ',
  'st.r.cons': 'Điện tiêu thụ',

  'st.earned': "<b>{e}</b><i>{cur}</i><small>trên tổng vốn đầu tư {i} {cur}</small>",
  'st.eta': "Hoàn vốn khoảng <b>{y} {cur}</b> mỗi năm",
  'st.paid': '<b>Hệ thống đã hoàn vốn 🎉</b>',
  'st.eta.far': 'Không đủ dữ liệu để dự báo đáng tin cậy',
  'st.price.warn': '⚠ Giá điện chỉ {p} cent/kWh: trường này yêu cầu nhập đơn vị <b>cent</b> (ví dụ 23.88), không phải euro.',

  'st.glcost': "<b>{x}</b><i>{cur}</i><small>mỗi năm</small>",
  'st.gltip': 'Mức công suất trung bình thấp nhất theo giờ từ 00:00–05:00, tính trung vị của {n} đêm gần nhất',
  'st.gl100': "Giảm 100 W ≈ tiết kiệm {x} {cur} mỗi năm",
  'st.glcost.avg': "<b>{x}</b><i>{cur}</i><small>mỗi năm theo giá trung bình 7 ngày</small>",
  'st.gl100.avg': "Giảm 100 W ≈ tiết kiệm {x} {cur} mỗi năm theo giá trung bình 7 ngày",
  'st.glcost.imp': "<b>{x}</b><i>{cur}</i><small>mỗi năm theo giá điện nhập lưới bình quân 7 ngày</small>",
  'st.gl100.imp': "Giảm 100 W ≈ tiết kiệm {x} {cur} mỗi năm theo giá điện nhập lưới bình quân 7 ngày",

  'st.full': '× đầy',
  'st.note': 'Giá điện lưới {p} ¢/kWh · giá bán điện {f} ¢/kWh · {g} · thời gian hoàn vốn ước tính theo giá hôm nay',
  'st.note.nofee': 'chỉ tính chi phí điện năng, chưa bao gồm phí cố định',
  'st.note.fee': 'chi phí điện lưới đã bao gồm phí cố định',
  'st.noprice': 'Hãy cấu hình giá điện (grid_price, feed_in) để xem chi phí và khoản tiết kiệm',
  'st.nodata': 'chưa có dữ liệu',
  'st.vsprev': 'so với năm trước',
  'st.import': 'Điện mua từ lưới',
  'st.export': 'Điện phát lên lưới',
  'pv.wkwp': "Trên mỗi kWp",
  'grid.fossil': "Nhiên liệu hóa thạch",
  'st.cc.loading': "Đang tải …",
  'st.cc.rest': "Chưa phân bổ",
  'st.co2.grid': "Điện lấy từ lưới",
  'st.co2.avoid': "Lượng phát thải tránh được",
  'st.co2.fossil': "Nhiên liệu hóa thạch",
  'st.co2.help': "Điện lấy từ lưới: lượng CO₂ phát sinh từ điện năng bạn sử dụng. Lượng phát thải tránh được: CO₂ không phát sinh nhờ tự sử dụng điện mặt trời. Được tính theo từng giờ dựa trên cường độ phát thải CO₂.",
  'st.co2.help.f': "Nhiên liệu hóa thạch: tỷ lệ điện từ nhiên liệu hóa thạch trong lượng điện lấy từ lưới (xanh dưới 20 %, vàng dưới 50 %, đỏ trên mức này).",
  'st.co2.since': "Dữ liệu CO₂ từ {d}",

  'st.week': 'Tuần',
  'st.g2name': 'Công tơ thứ hai',
  'st.g2of': 'bao gồm {n}',
  'st.basefee': 'bao gồm phí cố định',
  'st.bud.title': 'Ngân sách điện mua từ lưới hằng năm',
  'st.bud.of': '{ist} trên mục tiêu {goal} kWh điện lưới',
  'st.bud.soll': 'Mục tiêu đến hôm nay',
  'st.bud.abw': 'Thực tế − mục tiêu',
  'st.bud.fc': 'Dự báo',
  'st.bud.fcabw': 'Chênh lệch so với mục tiêu',
  'st.bud.lin': 'Mục tiêu được phân bổ đều trong năm',
  'st.bud.hist': 'Mục tiêu dựa trên mức sử dụng năm {y}',
  'st.bud.goal': 'Mục tiêu hằng năm',
  'st.bud.since': 'Chỉ có dữ liệu đo từ {d}: mục tiêu và dự báo chỉ áp dụng cho giai đoạn này và còn mang tính tạm tính',

  'st.cc.group': 'Nhóm',
  'st.cc.title': 'Chi phí theo thiết bị tiêu thụ',
  'st.cc.meas': 'Đã đo',
  'st.cc.est': 'Ước tính theo cơ cấu điện tiêu thụ trong nhà',
  'st.cc.cost': 'Chi phí điện lưới',
  'st.cc.saved': 'Tiết kiệm',
  'st.cc.nohist': 'Chỉ khả dụng cho hôm nay, tuần, tháng và năm hiện tại. Không có dữ liệu cho mục “Tổng cộng”.',
  'st.cc.grid': 'Điện lưới',
  'st.cc.bat': 'Pin',
  'st.cc.pv': 'Điện mặt trời',
  'st.cc.upto': 'tối đa {x} {cur}/giờ',
  'st.cc.unitW': '{id} đo công suất ({u}). Cần công tơ năng lượng kWh.',
  'st.cc.nostat': '{id} không có thống kê kWh. Cần công tơ có state_class total_increasing.',
  'st.cc.missing': '{id} không tồn tại.',

  'st.n.pv': 'Điện mặt trời hôm nay',
  'st.n.imp': 'Điện mua từ lưới hôm nay',
  'st.n.exp': 'Điện phát lên lưới hôm nay',
  'st.n.chg': 'Pin đã sạc hôm nay',
  'st.n.dis': 'Pin đã xả hôm nay',
  'st.d.none': '{n}: {id} hiện không cung cấp giá trị.',
  'st.d.nonefb': '{n}: {id} hiện không cung cấp giá trị. Thẻ sẽ tính toán dựa trên công tơ tổng.',
  'st.d.big': '{n}: {id} hiển thị {v} kWh, lớn hơn tổng công tơ tính từ nửa đêm. Đây có phải công tơ tổng thay vì công tơ theo ngày không?',
  'st.d.exp': 'Điện xuất lên lưới ({e} kWh) hôm nay lớn hơn sản lượng tạo ra ({p} kWh). Hãy kiểm tra cảm biến điện xuất.',
  'st.all': 'Tổng cộng',
  'st.hist': 'Lịch sử',
  'st.nodata2': 'không có dữ liệu',
  'st.lt.from': 'Dữ liệu từ {d}',
  'st.lt.gaps': 'Không có dữ liệu cho: {m}',
  'st.lt.skip': 'Đã loại trừ {n} tháng không có dữ liệu đầy đủ khỏi tổng số',
  'st.lt.hist': 'Lịch sử: chỉ có sản lượng điện mặt trời, không bao gồm điện lưới hoặc pin',
  'st.lt.price': 'Các giá trị tài chính được tính theo giá hiện tại',
  'st.lt.price.h': 'Các giá trị tài chính được tính theo giá điện từng giờ trong thống kê, nếu có',

  'room.title': 'Tính tiền điện theo phòng',
  'room.week': 'Tuần này',
  'room.month': 'Tháng này',
  'room.year': 'Năm nay',
  'room.prev': 'Năm trước',
  'room.tab.week': 'Tuần',
  'room.tab.month': 'Tháng',
  'room.tab.year': 'Năm',
  'room.tab.prev': 'Năm trước',
  'room.sum': 'Tổng cộng',
  'room.loading': 'Đang tải dữ liệu …',
  'room.noprice': 'Chưa cấu hình giá điện: chỉ hiển thị kWh.',
  'room.csv': 'Sao chép dạng CSV',
  'room.copied': 'Đã sao chép',
  'room.since': 'Dữ liệu từ',
  'room.unconf': 'Chưa thiết lập. Hãy chỉnh sửa thẻ (biểu tượng bút): <b>trình hướng dẫn</b> sẽ giúp bạn chọn công tơ.',
  "ed.d.title": "Tiêu đề",
  "ed.d.home": "Điện tiêu thụ trong nhà (công suất)",
  "ed.d.price": "Giá mua điện lưới (cảm biến, mỗi kWh)",
  "ed.d.feed": "Giá bán điện lên lưới (cảm biến, mỗi kWh)",
  "ed.d.theme": "Bảng màu",
  "ed.d.language": "Ngôn ngữ hiển thị của thẻ",
  "ed.d.text_size": "Cỡ chữ",
  "ed.d.label_size": "Cỡ nhãn (chỉ chữ nhỏ; nhập số, ví dụ 1,5)",
  "ed.d.price_ct": "hoặc giá mua điện cố định (cent/kWh)",
  "ed.d.feed_ct": "hoặc giá bán điện cố định (cent/kWh)",
  "ed.d.surplus": "Công suất điện mặt trời dư",
  "ed.d.standby": "Ngưỡng công suất chờ (W)",
  "ed.d.fit": "Co giãn theo chiều cao màn hình",
  "ed.d.nav_path": "Nút tiếp theo: đường dẫn",
  "ed.d.nav_label": "Nút tiếp theo: nội dung",
  "ed.d.room": "Khu vực",
  "ed.d.room_name": "Tên",
  "ed.d.icon": "Biểu tượng",
  "ed.d.color": "Màu (ví dụ 248,113,113)",
  "ed.d.image": "Logo (URL hình ảnh, thay biểu tượng)",
  "ed.d.dev": "Thiết bị",
  "ed.d.dev_name": "Tên thiết bị",
  "ed.d.type": "Loại thiết bị",
  "ed.d.entity": "Công tắc (bật/tắt)",
  "ed.d.power": "Công suất (cảm biến)",
  "ed.d.energy": "Điện năng (công tơ kWh)",
  "ed.d.max_w": "Công suất tối đa của thanh (W)",
  "ed.d.run_w": "Ngưỡng công suất xác định đang chạy (W)",
  "ed.d.lock": "Đã khóa (chỉ hiển thị)",
  "ed.d.add_room": "+ Thêm khu vực",
  "ed.d.add_dev": "+ Thêm thiết bị",
  "ed.d.del": "Xóa",
  "ed.d.up": "▲",
  "ed.d.down": "▼",
  "ed.d.hint": "Kênh, Ambilight, thiết bị tiêu thụ bổ sung và nguồn thống kê (home_energy) được cấu hình trong YAML Editor.",
  "ed.d.t.light": "Đèn",
  "ed.d.t.pump": "Máy bơm",
  "ed.d.t.fridge": "Tủ lạnh",
  "ed.d.t.dryer": "Máy sấy",
  "ed.d.t.ac": "Máy điều hòa",
  "ed.d.t.strip": "Ổ cắm điện",
  "ed.d.t.tv": "Tivi",
  "ed.d.t.media": "Thiết bị giải trí",
  "ed.d.t.console": "Máy chơi game",
  "ed.d.t.coffee": "Máy pha cà phê",
  "ed.d.t.heat": "Thiết bị sưởi",
  "ed.d.t.plug": "Ổ cắm",
  "ed.d.other": "Khác",
});

/* Bổ sung Việt hóa cho các tính năng thống kê phòng, lưu trữ và giải thích năng lượng. */
WD.addTranslations('vi', {
  'st.co2.src': 'Dữ liệu CO₂ được cung cấp bởi tích hợp',
  'room.grid': 'Điện lưới', 'room.battery': 'Pin lưu trữ', 'room.pv': 'Điện mặt trời',
  'room.csv.period': 'Kỳ', 'room.csv.total': 'Tổng kWh', 'room.csv.grid': 'Điện lưới kWh',
  'room.csv.battery': 'Pin lưu trữ kWh', 'room.csv.pv': 'Điện mặt trời kWh', 'room.csv.cost': 'Chi phí',
  'room.csv.import_cost': 'theo giá mua điện',
  'room.credit': 'Số tiền được hoàn {amount} {cur}',
  'room.payment': 'Khoản thanh toán bổ sung {amount} {cur}',
  'room.year_summary': 'Năm {year}: đã sử dụng {cost} {cur}, {count} × {advance} {cur} = {total} {cur} tiền tạm ứng, số dư hiện tại {balance}',
  'room.invoice': 'Thanh toán tiền điện', 'room.advance': 'Tiền tạm ứng', 'room.no_advance': 'không có khoản tạm ứng',
  'room.month_forecast': 'Dự tính vào cuối tháng', 'room.from_day2': 'từ ngày đo thứ hai',
  'room.previous_month': 'Tháng trước', 'room.no_data': 'không có dữ liệu',
  'room.night_w': 'Công suất ban đêm (W)', 'room.night_total': 'Tổng từ 00:00–05:00',
  'room.threshold': 'Ngưỡng {w} W', 'room.above': 'vượt ngưỡng', 'room.ok': 'trong giới hạn',
  'room.night_note': 'Nếu tình trạng này kéo dài cả ngày lẫn đêm, mức tiêu thụ khi chờ sẽ vào khoảng <b>{energy} kWh{cost} mỗi tháng</b> (trung bình 14 đêm gần nhất).',
  'room.night_no_data': 'Chưa đủ dữ liệu ban đêm (cần ít nhất một đêm).',
  'room.night_base': 'Tải nền ban đêm (chế độ chờ)',
  'room.activity': 'Thời gian hoạt động', 'room.active_above': 'được tính là hoạt động khi trên {w} W',
  'room.active_today': 'Số giờ hoạt động hôm nay', 'room.active_day': 'Ngày hoạt động nhiều nhất',
  'room.activity_note': 'Công suất trung bình theo thứ trong tuần và từng giờ (8 tuần gần nhất). Màu cam nhạt đến đậm thể hiện mức sử dụng từ thấp đến cao. Cột bên phải hiển thị số giờ hoạt động mỗi ngày.',
  'room.archive': 'Lưu trữ theo tháng (chỉ số công tơ và số tiền được lưu vào ngày đầu mỗi tháng)',
  'room.month_label': 'Tháng', 'room.grid_label': 'Điện lưới', 'room.battery_label': 'Pin lưu trữ', 'room.balance': 'Số dư',
  'room.meter': 'Công tơ', 'room.import': 'Mua điện', 'room.feed': 'Phát lên lưới',
  'room.archive.note': 'Số dư = tiền tạm ứng trừ chi phí (số dương nghĩa là còn được hoàn). Các giá trị này được cố định và không thay đổi khi giá điện được cập nhật sau đó.',
  'room.archive.empty': 'Chưa có dữ liệu lưu trữ. Tháng đầu tiên sẽ được ghi lúc 07:00 ngày đầu tháng tới.',
  'room.day': 'Ngày', 'room.chart': 'Lịch sử và chi phí', 'room.area': 'Khu vực', 'room.by_area': 'Theo khu vực',
  'room.included': 'đã bao gồm phí cố định {amount} {cur}',
  'room.fee': ' · phí cố định <b>{amount} {cur}</b>/tháng',
  'room.price.all': 'Toàn bộ điện năng tính theo giá mua điện <b>{price} ¢/kWh</b>{fee}',
  'room.explain.fixed': 'Cách tính: mỗi kWh đều tính theo giá mua điện, không phụ thuộc nguồn điện.',
  'room.explain.no_sources': 'Khi không cấu hình nguồn điện trong nhà (home_energy), toàn bộ điện tiêu thụ được tính theo giá điện lưới.',
  'room.price.mix': 'Điện lưới <b>{grid} ¢</b> · pin <b>{battery} ¢</b> · mặt trời <b>{pv} ¢/kWh</b>{fee}',
  'room.explain.mix': 'Cách tính: mỗi nguồn điện có đơn giá cố định riêng (điện lưới theo giá mua, pin và mặt trời theo mức giá đã cấu hình).',
  'room.price.opportunity': 'Điện lưới, pin và phần điện mặt trời mà nhà cần dùng: <b>{grid} ¢/kWh</b> · điện mặt trời dư (nếu không sẽ phát lên lưới): <b>{feed} ¢/kWh</b>{fee}',
  'room.explain.opportunity': 'Cách tính theo chi phí cơ hội: điện lưới, pin và phần điện mặt trời mà nhà có thể tự sử dụng được tính theo giá mua điện. Chỉ phần điện mặt trời dư, vốn sẽ phát lên lưới, mới tính theo giá bán điện.',
  'room.full': '<br>Để so sánh, <b>toàn bộ điện năng tính theo giá điện lưới</b> ({price} ¢/kWh): <b>{cost} {cur}</b>.',
  'room.subtitle': 'Điện năng tiêu thụ và chi phí', 'room.others': 'thiết bị khác',
  'room.vs_previous_month': 'so với tháng trước', 'room.today': 'hôm nay',
  'room.hourly_curve': 'Biểu đồ theo giờ', 'room.now_today': 'Hiện tại và hôm nay',
  'room.low': 'thấp', 'room.elevated': 'cao hơn bình thường', 'room.high': 'cao',
  'room.no_use_today': 'Hôm nay chưa có điện năng tiêu thụ', 'room.source_today': 'Các nguồn điện hôm nay',
  'room.mix_tip': 'Trung bình, khoảng thời gian cần lấy điện lưới ít nhất là từ <b>{from}:00 đến {to}:00</b> (trung bình {share} % điện lấy từ lưới). Hãy sắp xếp các thiết bị công suất lớn hoạt động trong khung giờ này.',
  'room.mix_tip_missing': 'Cần thêm dữ liệu của nhiều ngày để đưa ra khuyến nghị.',
  'room.and_cost': ' và {amount} {cur}',
  'why.aria.pv': 'Tại sao điện mặt trời đang tạo ra mức công suất này?',
  'why.aria.bat': 'Pin lưu trữ đang hoạt động như thế nào?',
  'why.pv.t': 'Điện mặt trời đang tạo ra {w}',
  'why.pv.t0': 'Hiện tại điện mặt trời không tạo ra điện',
  'why.pv.q.low': 'Tại sao công suất lại thấp?',
  'why.pv.q.day': 'Hôm nay đã tạo ra bao nhiêu điện?',
  'why.pv.q.full': 'Tại sao điện mặt trời phát lên lưới?',
  'why.pv.q.part': 'Điện mặt trời có đủ cho ngôi nhà không?',
  'why.pv.elev': 'Mặt trời chỉ cao {deg}° so với đường chân trời nên các tấm pin nhận được ít ánh sáng.',
  'why.pv.cloud': ' Trời đang có {pct} % mây che phủ.',
  'why.pv.day': 'Tính đến hiện tại hôm nay: {kwh} kWh.',
  'why.pv.dayfc': 'Tính đến hiện tại hôm nay: {kwh} kWh, dự báo cả ngày: {fc} kWh.',
  'why.pv.full': 'Ngôi nhà cần ít điện hơn mức điện mặt trời tạo ra và pin không thể sạc thêm. Phần điện còn lại được phát lên lưới.',
  'why.pv.nobat': 'Ngôi nhà cần ít điện hơn mức điện mặt trời tạo ra. Phần điện còn lại được phát lên lưới.',
  'why.bt.chg': '{n} đang sạc với công suất {w}',
  'why.bt.dis': '{n} đang cấp điện với công suất {w}',
  'why.bt.idle': '{n} hiện đang ở trạng thái nghỉ',
  'why.bt.lim': 'Mức pin {soc} %, giới hạn xả {res} %, mức sạc tối đa {max} %',
  'why.bt.q.src': 'Pin đang được sạc từ nguồn nào?',
  'why.bt.q.idle': 'Tại sao pin không hoạt động?',
  'why.bt.src.sun': 'Pin đang được sạc từ lượng điện mặt trời dư.',
  'why.bt.src.grid': 'Điện mặt trời không đủ cho ngôi nhà và pin, vì vậy pin cũng đang sạc từ điện lưới. Điều này là bình thường nếu bạn đã bật sạc lưới hoặc đặt lịch sạc theo giá điện thấp trong inverter.',
  'why.bt.nothing': 'Hiện không có điện mặt trời dư và cũng không có nhu cầu mà pin cần phải đáp ứng.',
  'why.bt.row.pv': 'từ điện mặt trời', 'why.bt.row.grid': 'từ điện lưới',
  'bat.selfuse': 'Điện tự dùng', 'bat.gridchg': 'Sạc từ điện lưới',
  'st.eta.d': 'dự kiến hoàn vốn vào khoảng <b>{yr}</b>',
  'bat.io.pv': 'Đầu vào mặt trời <b>{in}</b> · đầu ra <b>{out}</b>'
});
