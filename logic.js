/* Mes Heures — logique métier pure (équipe, semaines ISO, calculs, modèles de tableau) */
(function (global) {
  'use strict';

  const JOURS = [
    { court: 'Lun', nom: 'Lundi', abr: 'lun.' }, { court: 'Mar', nom: 'Mardi', abr: 'mar.' }, { court: 'Mer', nom: 'Mercredi', abr: 'mer.' },
    { court: 'Jeu', nom: 'Jeudi', abr: 'jeu.' }, { court: 'Ven', nom: 'Vendredi', abr: 'ven.' }, { court: 'Sam', nom: 'Samedi', abr: 'sam.' },
    { court: 'Dim', nom: 'Dimanche', abr: 'dim.' }
  ];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_MAJ = ['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'];
  const MOIS_ABR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const COULEURS = ['#0E7490', '#C2410C', '#6D28D9', '#BE123C', '#15803D', '#B45309', '#1D4ED8', '#0F766E', '#9333EA', '#B91C1C'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toISODate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fromISODate(s) { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12, 0, 0, 0); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }
  function startOfWeek(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
    const dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); return x;
  }
  function weekKeyOf(d) { return toISODate(startOfWeek(d)); }
  function weekEnd(key) { const m = fromISODate(key); return new Date(m.getFullYear(), m.getMonth(), m.getDate() + 6, 23, 59, 59, 999); }
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return { year: t.getUTCFullYear(), week: Math.ceil((((t - yearStart) / 86400000) + 1) / 7) };
  }
  function weekLabel(key) { return 'S' + isoWeek(fromISODate(key)).week; }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function monthKeyOfDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
  function parseMonthKey(mk) { const p = String(mk).split('-').map(Number); return { y: p[0], m: p[1] - 1 }; }
  function monthKeyOfWeek(key) { return monthKeyOfDate(addDays(fromISODate(key), 3)); }
  function monthLabel(mk) { const p = parseMonthKey(mk); return MOIS[p.m] + ' ' + p.y; }
  function monthLabelCap(mk) { return capitalize(monthLabel(mk)); }
  function weeksOfMonth(mk) {
    const p = parseMonthKey(mk); const first = new Date(p.y, p.m, 1, 12); const last = new Date(p.y, p.m + 1, 0, 12);
    let d = startOfWeek(first); const res = []; let guard = 0;
    while (d <= last && guard < 10) { const thu = addDays(d, 3); if (thu.getFullYear() === p.y && thu.getMonth() === p.m) res.push(toISODate(d)); d = addDays(d, 7); guard++; }
    return res;
  }
  function shiftMonth(mk, delta) { const p = parseMonthKey(mk); return monthKeyOfDate(new Date(p.y, p.m + delta, 1, 12)); }
  function shortDate(d) { return d.getDate() + ' ' + MOIS_ABR[d.getMonth()]; }
  function weekRangeShort(key) {
    const m = fromISODate(key), s = addDays(m, 6);
    if (m.getMonth() === s.getMonth()) return m.getDate() + ' – ' + s.getDate() + ' ' + MOIS_ABR[s.getMonth()] + ' ' + s.getFullYear();
    return shortDate(m) + ' – ' + shortDate(s) + ' ' + s.getFullYear();
  }
  function dayLongLabel(key, i) { const d = addDays(fromISODate(key), i); return JOURS[i].nom + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function fmtNum(n) { const v = round2(n); return Number.isInteger(v) ? String(v) : String(v).replace('.', ','); }
  function fmtHeures(n) { return fmtNum(n) + ' h'; }
  function parseISODateStrict(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const d = fromISODate(s); return toISODate(d) === s ? d : null; }
  function uid(prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }

  /* ---------- État ---------- */
  function newCollaborateur(fields, index) {
    const f = fields || {};
    return {
      id: f.id || uid('c'), nom: (f.nom || '').trim(), qualification: (f.qualification || '').trim(), agence: (f.agence || '').trim(),
      affaire: (f.affaire || '').trim(), couleur: f.couleur || COULEURS[index % COULEURS.length], actif: f.actif !== false, semaines: {}
    };
  }
  function defaultState() {
    return {
      v: 2,
      types: [{ id: 'jour', nom: 'Chantier jour' }, { id: 'nuit', nom: 'Chantier nuit' }],
      collaborateurs: [newCollaborateur({ id: 'c1', nom: 'Jean Wilner Maignant', qualification: 'électricien intérimaire', agence: '', affaire: '2600499', couleur: COULEURS[0] }, 0)],
      clotures: {},
      meta: { onboarded: false, annoncees: [], lastCollab: 'c1' }
    };
  }
  function normalizeSemaines(raw, types) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (k) {
      if (!parseISODateStrict(k) || fromISODate(k).getDay() !== 1) return;
      const w = raw[k]; if (!w || !Array.isArray(w.jours)) return;
      const jours = []; let any = false;
      for (let i = 0; i < 7; i++) {
        const src = (w.jours[i] && typeof w.jours[i] === 'object') ? w.jours[i] : {};
        const day = {};
        types.forEach(function (t) { const val = Number(src[t.id]); if (isFinite(val) && val > 0) { day[t.id] = Math.min(24, round2(val)); any = true; } });
        jours.push(day);
      }
      if (any) out[k] = { jours: jours };
    });
    return out;
  }
  function normalizeState(obj) {
    const st = defaultState();
    if (!obj || typeof obj !== 'object') return st;
    if (Array.isArray(obj.types) && obj.types.length) {
      const seen = {}; const ts = [];
      obj.types.forEach(function (t, i) {
        if (!t || typeof t.nom !== 'string') return;
        let id = typeof t.id === 'string' && t.id ? t.id.replace(/[^a-zA-Z0-9_-]/g, '') : 't' + i;
        if (!id || seen[id]) id = 't' + i + '_' + ts.length;
        seen[id] = true; ts.push({ id: id, nom: t.nom.slice(0, 70) || ('Ligne ' + (i + 1)) });
      });
      if (ts.length) st.types = ts.slice(0, 8);
    }
    let rawCollabs = Array.isArray(obj.collaborateurs) ? obj.collaborateurs : null;
    if (!rawCollabs && obj.profil && typeof obj.profil === 'object') {
      // ancien format v1 : un seul profil
      rawCollabs = [{ id: 'c1', nom: obj.profil.nom, qualification: obj.profil.qualification, agence: obj.profil.agence, affaire: obj.profil.affaire, semaines: obj.semaines }];
    }
    if (rawCollabs) {
      const ids = {}; const list = [];
      rawCollabs.forEach(function (c, i) {
        if (!c || typeof c !== 'object') return;
        const nc = newCollaborateur({ id: (typeof c.id === 'string' && c.id ? c.id.replace(/[^a-zA-Z0-9_-]/g, '') : '') || ('c' + (i + 1)), nom: String(c.nom || '').slice(0, 80), qualification: String(c.qualification || '').slice(0, 80), agence: String(c.agence || '').slice(0, 80), affaire: String(c.affaire || '').slice(0, 40), couleur: /^#[0-9A-Fa-f]{6}$/.test(c.couleur || '') ? c.couleur : COULEURS[i % COULEURS.length], actif: c.actif !== false }, i);
        if (ids[nc.id]) nc.id = uid('c'); ids[nc.id] = true;
        if (!nc.nom) nc.nom = 'Collaborateur ' + (i + 1);
        nc.semaines = normalizeSemaines(c.semaines, st.types);
        list.push(nc);
      });
      if (list.length) st.collaborateurs = list.slice(0, 60);
    }
    if (obj.clotures && typeof obj.clotures === 'object') {
      Object.keys(obj.clotures).forEach(function (k) { const c = obj.clotures[k]; if (parseISODateStrict(k) && c && typeof c === 'object' && c.date) st.clotures[k] = { origine: c.origine === 'auto' ? 'auto' : 'manuel', date: String(c.date), derniereGeneration: String(c.derniereGeneration || c.date), total: round2(c.total), nb: Number(c.nb) || 0 }; });
    }
    if (obj.meta && typeof obj.meta === 'object') {
      st.meta.onboarded = !!obj.meta.onboarded;
      if (Array.isArray(obj.meta.annoncees)) st.meta.annoncees = obj.meta.annoncees.filter(function (x) { return typeof x === 'string'; });
      if (typeof obj.meta.lastCollab === 'string') st.meta.lastCollab = obj.meta.lastCollab;
    }
    return st;
  }
  function activeCollabs(state) { return state.collaborateurs.filter(function (c) { return c.actif !== false; }); }
  function getCollab(state, id) { return state.collaborateurs.filter(function (c) { return c.id === id; })[0] || null; }
  function carnetOf(state, collab) { return { profil: collab, types: state.types, semaines: collab.semaines }; }
  function addCollab(state, fields) {
    const c = newCollaborateur(fields, state.collaborateurs.length);
    if (!c.nom) c.nom = 'Nouveau collaborateur';
    state.collaborateurs.push(c); return c;
  }
  function collabHasHours(collab) { return Object.keys(collab.semaines || {}).length > 0; }
  function removeCollabPermanent(state, id) { state.collaborateurs = state.collaborateurs.filter(function (c) { return c.id !== id; }); if (state.meta.lastCollab === id) state.meta.lastCollab = ''; }

  function ensureWeek(carnet, key) { if (!carnet.semaines[key]) carnet.semaines[key] = { jours: [{}, {}, {}, {}, {}, {}, {}] }; return carnet.semaines[key]; }
  function getHours(carnet, key, dayIdx, typeId) { const w = carnet.semaines[key]; if (!w || !w.jours[dayIdx]) return 0; const v = Number(w.jours[dayIdx][typeId]); return isFinite(v) && v > 0 ? v : 0; }
  function cleanupWeek(carnet, key) { const w = carnet.semaines[key]; if (!w) return; if (!w.jours.some(function (d) { return Object.keys(d).length; })) delete carnet.semaines[key]; }
  function setHours(carnet, key, dayIdx, typeId, val) { const w = ensureWeek(carnet, key); const v = round2(Math.max(0, Number(val) || 0)); if (v <= 0) delete w.jours[dayIdx][typeId]; else w.jours[dayIdx][typeId] = Math.min(24, v); cleanupWeek(carnet, key); }
  function dayTotal(carnet, key, dayIdx) { let s = 0; carnet.types.forEach(function (t) { s += getHours(carnet, key, dayIdx, t.id); }); return round2(s); }
  function weekTotal(carnet, key) { let s = 0; for (let i = 0; i < 7; i++) s += dayTotal(carnet, key, i); return round2(s); }
  function typeTotal(carnet, key, typeId) { let s = 0; for (let i = 0; i < 7; i++) s += getHours(carnet, key, i, typeId); return round2(s); }
  function weekDaysWorked(carnet, key) { let n = 0; for (let i = 0; i < 7; i++) if (dayTotal(carnet, key, i) > 0) n++; return n; }
  function weekBreakdown(carnet, key) { return carnet.types.map(function (t) { return { id: t.id, nom: t.nom, heures: typeTotal(carnet, key, t.id) }; }).filter(function (x) { return x.heures > 0; }); }
  function dayTotals(carnet, key) { const a = []; for (let i = 0; i < 7; i++) a.push(dayTotal(carnet, key, i)); return a; }
  function allWeekKeys(carnet) { return Object.keys(carnet.semaines || {}).filter(function (k) { return weekTotal(carnet, k) > 0; }).sort(); }
  function earliestWeek(carnet) { const a = allWeekKeys(carnet); return a.length ? a[0] : null; }
  function latestWeek(carnet) { const a = allWeekKeys(carnet); return a.length ? a[a.length - 1] : null; }
  function collabTotal(collab) { let s = 0; Object.keys(collab.semaines || {}).forEach(function (k) { const v = Object.values(collab.semaines[k].jours).reduce(function (a, d) { return a + Object.values(d).reduce(function (x, y) { return x + (Number(y) || 0); }, 0); }, 0); s += v; }); return round2(s); }

  /* ---------- Valeurs d'équipe ---------- */
  function teamWeekKeys(state) { const set = {}; state.collaborateurs.forEach(function (c) { allWeekKeys(carnetOf(state, c)).forEach(function (k) { set[k] = true; }); }); return Object.keys(set).sort(); }
  function teamWeekTotal(state, key) { return round2(state.collaborateurs.reduce(function (s, c) { return s + weekTotal(carnetOf(state, c), key); }, 0)); }
  function teamMonthTotal(state, mk) { return round2(weeksOfMonth(mk).reduce(function (s, k) { return s + teamWeekTotal(state, k); }, 0)); }
  function teamTotal(state) { return round2(state.collaborateurs.reduce(function (s, c) { return s + collabTotal(c), 0; })); }
  function teamWeekCollabs(state, key) { return state.collaborateurs.filter(function (c) { return weekTotal(carnetOf(state, c), key) > 0; }); }
  function closedWeekKeys(state, now) { const t = now ? new Date(now) : new Date(); return teamWeekKeys(state).filter(function (k) { return weekEnd(k).getTime() < t.getTime(); }).reverse(); }
  function newlyClosed(state, now) { const t = now ? new Date(now) : new Date(); const announced = state.meta.annoncees || []; return closedWeekKeys(state, t).filter(function (k) { return announced.indexOf(k) === -1; }); }
  /* ---------- Clôtures ---------- */
  function runAutoClosures(state, now) {
    const t = now ? new Date(now) : new Date();
    const added = [];
    teamWeekKeys(state).forEach(function (k) {
      if (weekEnd(k).getTime() < t.getTime() && !state.clotures[k]) {
        const d = new Date(weekEnd(k).getTime() + 1);
        state.clotures[k] = { origine: 'auto', date: d.toISOString(), derniereGeneration: d.toISOString(), total: teamWeekTotal(state, k), nb: teamWeekCollabs(state, k).length };
        added.push(k);
      }
    });
    return added;
  }
  function genererCloture(state, key, now) {
    const t = now ? new Date(now) : new Date();
    const existing = state.clotures[key];
    const total = teamWeekTotal(state, key), nb = teamWeekCollabs(state, key).length;
    if (!existing) {
      state.clotures[key] = { origine: 'manuel', date: t.toISOString(), derniereGeneration: t.toISOString(), total: total, nb: nb };
    } else {
      existing.derniereGeneration = t.toISOString(); existing.total = total; existing.nb = nb;
    }
    return state.clotures[key];
  }
  function clotureModifiee(state, key) {
    const c = state.clotures[key]; if (!c) return false;
    return Math.abs(round2(c.total) - teamWeekTotal(state, key)) > 0.0001 || c.nb !== teamWeekCollabs(state, key).length;
  }
  function dateClotureTexte(iso) { const d = new Date(iso); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' à ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function markAnnounced(state, keys) { const set = {}; (state.meta.annoncees || []).concat(keys).forEach(function (k) { set[k] = true; }); state.meta.annoncees = Object.keys(set); }

  /* ---------- Construction du tableau ---------- */
  function tableTitle(profil) {
    const nom = (profil.nom || '').trim() || 'Collaborateur';
    const q = (profil.qualification || '').trim(), a = (profil.agence || '').trim();
    return nom + (q ? ' (' + q + ')' : '') + (a ? ' --- ' + a : '');
  }
  function weekRows(carnet, key) {
    const profil = carnet.profil, label = weekLabel(key); const rows = []; let any = false;
    carnet.types.forEach(function (t) {
      const jours = []; for (let i = 0; i < 7; i++) jours.push(getHours(carnet, key, i, t.id));
      const total = round2(jours.reduce(function (a, b) { return a + b; }, 0));
      if (total > 0) { any = true; rows.push({ kind: 'data', semaine: label, affaire: profil.affaire || '', heures: total, intitule: t.nom, jours: jours, typeId: t.id }); }
    });
    if (!any) rows.push({ kind: 'data', semaine: label, affaire: profil.affaire || '', heures: 0, intitule: carnet.types[0] ? carnet.types[0].nom : 'Heures', jours: [0, 0, 0, 0, 0, 0, 0], typeId: carnet.types[0] ? carnet.types[0].id : null });
    return rows;
  }
  function monthRows(carnet, mk, fromKey) {
    let rows = [], mt = 0;
    weeksOfMonth(mk).forEach(function (k) { if (fromKey && k < fromKey) return; const wt = weekTotal(carnet, k); if (wt <= 0) return; weekRows(carnet, k).forEach(function (r) { rows.push(r); }); mt += wt; });
    mt = round2(mt); rows.push({ kind: 'total', label: 'TOTAL ' + MOIS_MAJ[parseMonthKey(mk).m], heures: mt });
    return { rows: rows, total: mt };
  }
  function exportBase(state, blocks) {
    if (blocks.length === 1) return blocks[0].profilNom || 'Collaborateur';
    return 'Equipe';
  }
  function buildModel(state, mode, key) {
    const model = { mode: mode, hasData: false, blocks: [], grand: 0, docTitle: '', label: '', periode: '', fileTag: '', exportName: 'Equipe' };
    let blocks = [];
    if (mode === 'semaine') {
      model.weekKey = key;
      model.label = 'Semaine ' + isoWeek(fromISODate(key)).week + ' · ' + weekRangeShort(key);
      model.periode = weekRangeShort(key);
      model.docTitle = 'Pointages collaborateurs  •  ' + model.label;
      model.fileTag = 'Semaine_' + isoWeek(fromISODate(key)).week + '_' + isoWeek(fromISODate(key)).year;
      state.collaborateurs.forEach(function (c) {
        const carnet = carnetOf(state, c); const total = weekTotal(carnet, key);
        if (total <= 0) return;
        const rows = weekRows(carnet, key);
        rows.push({ kind: 'total', label: 'TOTAL SEMAINE', heures: total, jours: dayTotals(carnet, key) });
        blocks.push({ id: c.id, titre: tableTitle(c), profilNom: c.nom, rows: rows, total: total });
      });
    } else if (mode === 'mois') {
      model.monthKey = key; model.label = monthLabelCap(key); model.periode = model.label;
      model.docTitle = 'Pointages collaborateurs  •  ' + model.label;
      const p = parseMonthKey(key); model.fileTag = capitalize(MOIS[p.m]) + '_' + p.y;
      state.collaborateurs.forEach(function (c) {
        const carnet = carnetOf(state, c); const wm = weeksOfMonth(key);
        const firstIn = wm.filter(function (k) { return weekTotal(carnet, k) > 0; })[0] || null;
        if (!firstIn) return;
        const b = monthRows(carnet, key, firstIn);
        const rows = b.rows.slice(); rows.push({ kind: 'grand', heures: b.total });
        blocks.push({ id: c.id, titre: tableTitle(c), profilNom: c.nom, rows: rows, total: b.total });
      });
    } else {
      model.label = 'Historique';
      let gFirst = null, gLast = null;
      state.collaborateurs.forEach(function (c) { const cr = carnetOf(state, c); const f = earliestWeek(cr), l = latestWeek(cr); if (f && (!gFirst || f < gFirst)) gFirst = f; if (l && (!gLast || l > gLast)) gLast = l; });
      state.collaborateurs.forEach(function (c) {
        const carnet = carnetOf(state, c); const first = earliestWeek(carnet), last = latestWeek(carnet);
        if (!first) return;
        const startMK = monthKeyOfWeek(first), endMK = monthKeyOfWeek(last);
        let mk = startMK, total = 0, guard = 0; const rows = [];
        while (mk <= endMK && guard < 240) {
          const b = monthRows(carnet, mk, mk === startMK ? first : null);
          if (b.total > 0) { b.rows.forEach(function (r) { rows.push(r); }); total += b.total; } mk = shiftMonth(mk, 1); guard++;
        }
        total = round2(total); rows.push({ kind: 'grand', heures: total });
        blocks.push({ id: c.id, titre: tableTitle(c), profilNom: c.nom, rows: rows, total: total });
      });
      if (gFirst && gLast) { model.periode = 'du ' + shortDate(fromISODate(gFirst)) + ' ' + fromISODate(gFirst).getFullYear() + ' au ' + shortDate(addDays(fromISODate(gLast), 6)) + ' ' + addDays(fromISODate(gLast), 6).getFullYear(); model.docTitle = 'Pointages collaborateurs  •  ' + model.periode; }
      else model.docTitle = 'Pointages collaborateurs';
      model.fileTag = 'Historique';
    }
    model.blocks = blocks;
    model.hasData = blocks.length > 0;
    model.grand = round2(blocks.reduce(function (s, b) { return s + b.total; }, 0));
    if (blocks.length === 1) model.exportName = blocks[0].profilNom; else model.exportName = 'Equipe';
    return model;
  }

  global.MHLogic = {
    JOURS: JOURS, MOIS: MOIS, MOIS_MAJ: MOIS_MAJ, MOIS_ABR: MOIS_ABR, COULEURS: COULEURS,
    toISODate: toISODate, fromISODate: fromISODate, addDays: addDays, startOfWeek: startOfWeek, weekKeyOf: weekKeyOf, weekEnd: weekEnd,
    isoWeek: isoWeek, weekLabel: weekLabel, monthKeyOfDate: monthKeyOfDate, monthKeyOfWeek: monthKeyOfWeek, monthLabel: monthLabel, monthLabelCap: monthLabelCap,
    weeksOfMonth: weeksOfMonth, shiftMonth: shiftMonth, shortDate: shortDate, weekRangeShort: weekRangeShort, dayLongLabel: dayLongLabel, capitalize: capitalize,
    round2: round2, fmtNum: fmtNum, fmtHeures: fmtHeures, uid: uid,
    defaultState: defaultState, normalizeState: normalizeState, newCollaborateur: newCollaborateur, addCollab: addCollab, activeCollabs: activeCollabs, getCollab: getCollab, carnetOf: carnetOf, collabHasHours: collabHasHours, removeCollabPermanent: removeCollabPermanent, collabTotal: collabTotal,
    ensureWeek: ensureWeek, getHours: getHours, setHours: setHours, cleanupWeek: cleanupWeek,
    dayTotal: dayTotal, weekTotal: weekTotal, typeTotal: typeTotal, weekDaysWorked: weekDaysWorked, weekBreakdown: weekBreakdown, dayTotals: dayTotals,
    allWeekKeys: allWeekKeys, earliestWeek: earliestWeek, latestWeek: latestWeek,
    teamWeekKeys: teamWeekKeys, teamWeekTotal: teamWeekTotal, teamMonthTotal: teamMonthTotal, teamTotal: teamTotal, teamWeekCollabs: teamWeekCollabs,
    closedWeekKeys: closedWeekKeys, newlyClosed: newlyClosed, markAnnounced: markAnnounced, runAutoClosures: runAutoClosures, genererCloture: genererCloture, clotureModifiee: clotureModifiee, dateClotureTexte: dateClotureTexte,
    tableTitle: tableTitle, buildModel: buildModel
  };
})(typeof window !== 'undefined' ? window : globalThis);
