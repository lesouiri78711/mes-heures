/* Mes Heures — interface et interactions */
(function () {
  'use strict';
  const L = window.MHLogic, E = window.MHExport;
  const STORE_KEY = 'mes-heures-v2';
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };

  /* ---------- état ---------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return L.normalizeState(JSON.parse(raw));
    } catch (e) { console.warn('Lecture impossible', e); }
    return L.defaultState();
  }
  let state;
  let ui = {
    tab: 'saisie', weekKey: L.weekKeyOf(new Date()), tableWeek: L.weekKeyOf(new Date()), tableMonth: L.monthKeyOfDate(new Date()), tableMode: 'semaine',
    activeId: null, sheet: null, busy: null, deferredInstall: null, pendingImport: null
  };
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { console.warn('Sauvegarde impossible', e); if (window.MHToast) window.MHToast('Sauvegarde impossible sur ce téléphone.'); }
  }
  state = loadState();
  if (!state.meta.lastCollab || !L.getCollab(state, state.meta.lastCollab) || state.meta.lastCollab === '') {
    const first = L.activeCollabs(state)[0] || state.collaborateurs[0] || null;
    ui.activeId = first ? first.id : null;
  } else ui.activeId = state.meta.lastCollab;
  function activeCollab() { const c = ui.activeId ? L.getCollab(state, ui.activeId) : null; return c && c.actif !== false ? c : null; }
  function carnet(c) { return L.carnetOf(state, c); }
  function setActive(id) { const c = L.getCollab(state, id); if (!c) return; ui.activeId = id; state.meta.lastCollab = id; save(); }

  /* ---------- utilitaires ---------- */
  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
  function greeting() { return new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir'; }
  function todayLabel() { const d = new Date(); return L.JOURS[(d.getDay() + 6) % 7].nom.toLowerCase() + ' ' + d.getDate() + ' ' + L.MOIS[d.getMonth()]; }
  function toast(msg) { if (window.MHToast) window.MHToast(msg); }
  let toastTimer = null;
  window.MHToast = function (msg) {
    const el = $('toast'); if (!el) return; el.textContent = msg; el.classList.add('is-visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 3200);
  };
  function backTo(sel) { setTimeout(function () { const el = document.querySelector(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40); }

  const IC = {
    chevron: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    clock: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',
    users: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.4 6-5.4s6 2.2 6 5.4"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1"/><path d="M17.5 14.9c2 .7 3.5 2.5 3.5 5.1"/></svg>',
    table: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M3 15h18M9 4v16"/></svg>',
    gear: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>',
    plus: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    warning: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l9.5 16.5h-19L12 3.5z"/><path d="M12 9.5v4.5M12 17.2v.1"/></svg>',
    bolt: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12l1-8z"/></svg>',
    trash: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7"/><path d="M10 11v5M14 11v5"/></svg>',
    edit: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    close: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    doc: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.8h8l4 4V21H6V2.8z"/><path d="M14 2.8V6.8h4M9 12h6M9 16h6"/></svg>',
    excel: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
    share: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5.5" r="2.4"/><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="18.5" r="2.4"/><path d="M8.1 10.8l7.8-4.1M8.1 13.2l7.8 4.1"/></svg>',
    download: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11M7.5 10.5L12 15l4.5-4.5M4 19.5h16"/></svg>',
    upload: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5v-11M7.5 8.5L12 4l4.5 4.5M4 19.5h16"/></svg>',
    install: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.8" width="12" height="18.4" rx="2.5"/><path d="M10.5 18.2h3M12 7v6M9.3 10.2L12 13l2.7-2.8"/></svg>',
    refresh: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/></svg>'
  };

  /* ---------- en-tête et navigation ---------- */
  function renderHeader() {
    const c = activeCollab();
    let kicker = '', title = 'Mes Heures';
    if (ui.tab === 'saisie') { kicker = greeting() + (c ? ', ' + esc(firstName(c.nom)) : '') + ' · ' + todayLabel(); title = 'Ma semaine'; }
    else if (ui.tab === 'equipe') { kicker = 'Mon équipe'; title = 'Collaborateurs'; }
    else if (ui.tab === 'tableaux') { kicker = 'Clôtures et exports'; title = 'Mes tableaux'; }
    else { kicker = 'Application'; title = 'Réglages'; }
    const avatar = c ? '<button class="header-avatar" data-action="tab" data-tab="equipe" style="background:' + c.couleur + '" aria-label="Voir l\'équipe">' + esc(initials(c.nom)) + '</button>' : '';
    $('appHeader').innerHTML = '<div class="brand-row"><div class="brand"><span class="brand-mark">' + IC.clock + '</span><span class="brand-text"><span class="brand-name">Mes Heures</span><span class="brand-sub">Pointages collaborateurs</span></span></div>' + avatar + '</div><div class="hero"><p class="hero-kicker">' + kicker + '</p><h1>' + title + '</h1></div>';
  }
  function renderTabs() {
    const tabs = [['saisie', 'Semaine', IC.clock], ['equipe', 'Équipe', IC.users], ['tableaux', 'Tableaux', IC.table], ['reglages', 'Réglages', IC.gear]];
    $('tabbar').innerHTML = tabs.map(function (t) { return '<button class="tab-btn' + (ui.tab === t[0] ? ' is-active' : '') + '" data-action="tab" data-tab="' + t[0] + '" aria-label="' + t[1] + '">' + t[2] + '<span>' + t[1] + '</span></button>'; }).join('');
  }

  /* ---------- vue Saisie ---------- */
  function collabStrip() {
    const list = L.activeCollabs(state);
    return '<div class="collab-strip" role="tablist" aria-label="Choisir le collaborateur">' + list.map(function (c) {
      const on = c.id === ui.activeId;
      return '<button class="collab-chip' + (on ? ' is-active' : '') + '" data-action="set-active" data-id="' + c.id + '"><span class="avatar avatar--sm" style="background:' + c.couleur + '">' + esc(initials(c.nom)) + '</span><span>' + esc(firstName(c.nom)) + '</span></button>';
    }).join('') + '<button class="collab-chip collab-chip--add" data-action="add-collab">' + IC.plus + '<span>Ajouter</span></button></div>';
  }
  function statusPill(key) {
    const cw = L.weekKeyOf(new Date()); const hasAny = L.teamWeekTotal(state, key) > 0; const cl = state.clotures[key];
    if (cl) {
      const mod = L.clotureModifiee(state, key);
      return '<span class="status-pill status-pill--' + (mod ? 'warn' : 'closed') + '">' + (mod ? IC.warning : IC.check) + (mod ? 'Clôturée · heures modifiées' : 'Clôturée') + '</span>';
    }
    if (key > cw) return '<span class="status-pill status-pill--future">À venir</span>';
    if (key === cw) return '<span class="status-pill status-pill--open">' + (hasAny ? 'En cours' : 'À saisir') + '</span>';
    return '<span class="status-pill status-pill--open">' + (hasAny ? 'Non clôturée' : 'Aucune heure') + '</span>';
  }
  function viewSaisie() {
    const c = activeCollab();
    if (!c) return '<section class="empty-card"><div class="empty-icon">' + IC.users + '</div><h3>Aucun collaborateur actif</h3><p>Ajoutez un collaborateur pour commencer à saisir ses heures.</p><button class="btn btn-primary" data-action="add-collab">' + IC.plus + ' Ajouter un collaborateur</button></section>';
    const cr = carnet(c); const key = ui.weekKey; const monday = L.fromISODate(key);
    const total = L.weekTotal(cr, key); const breakdown = L.weekBreakdown(cr, key); const worked = L.weekDaysWorked(cr, key);
    const affs = L.weekAffaires(cr, key); const multiAff = affs.length > 1;
    const isCurrent = key === L.weekKeyOf(new Date()); const todayKey = L.weekKeyOf(new Date()); const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
    const cls = state.clotures[key]; const mod = L.clotureModifiee(state, key);
    const iso = L.isoWeek(monday); const wkLabel = 'Semaine ' + iso.week;
    let side = '';
    if (total > 0) {
      side = breakdown.map(function (b) { return '<span class="break-chip">' + esc(b.nom) + ' <strong>' + L.fmtHeures(b.heures) + '</strong></span>'; }).join('') + '<span class="break-chip break-chip--muted">' + worked + (worked > 1 ? ' jours saisis' : ' jour saisi') + '</span>';
    } else side = '<span class="break-chip break-chip--muted">Aucune heure saisie</span>';
    let days = '';
    for (let i = 0; i < 7; i++) {
      const d = L.addDays(monday, i); const dt = L.dayTotal(cr, key, i); const parts = [];
      affs.forEach(function (af) {
        state.types.forEach(function (t) {
          const v = L.getHours(cr, key, i, t.id, af.id);
          if (v > 0) parts.push('<span class="day-part"><i style="background:' + c.couleur + '"></i>' + (multiAff && af.numero ? esc(af.numero) + ' · ' : '') + esc(t.nom) + ' · <strong>' + L.fmtHeures(v) + '</strong></span>');
        });
      });
      const isToday = key === todayKey && i === todayIdx;
      days += '<button class="day-row' + (isToday ? ' is-today' : '') + (dt > 0 ? ' has-hours' : '') + '" data-action="open-day" data-i="' + i + '" aria-label="' + L.dayLongLabel(key, i) + '">' +
        '<span class="day-date"><span class="day-dow">' + L.JOURS[i].court + '</span><span class="day-num">' + d.getDate() + '</span><span class="day-mon">' + L.MOIS_ABR[d.getMonth()] + '</span></span>' +
        '<span class="day-info"><span class="day-title">' + L.JOURS[i].nom + (isToday ? '<span class="today-tag">Aujourd\'hui</span>' : '') + '</span><span class="day-detail">' + (parts.length ? parts.join('') : '<span class="day-rest">Repos</span>') + '</span></span>' +
        '<span class="day-total">' + (dt > 0 ? '<strong>' + L.fmtNum(dt) + '</strong><small>h</small>' : '<span class="day-dash">—</span>') + '</span><span class="day-chev">' + IC.chevron + '</span></button>';
    }
    let notice = '';
    if (cls) {
      notice = '<div class="notice ' + (mod ? 'notice--warn' : 'notice--ok') + '"><span class="notice-ic">' + (mod ? IC.warning : IC.check) + '</span><div><strong>' + (mod ? 'Heures modifiées depuis la clôture' : 'Semaine clôturée') + '</strong><span>' + (mod ? 'Mettez la clôture à jour dans Tableaux.' : 'Clôture ' + (cls.origine === 'auto' ? 'automatique' : 'manuelle') + ' du ' + L.dateClotureTexte(cls.date) + '. Votre tableau est prêt.') + '</span></div></div>';
    } else if (isCurrent) {
      notice = '<div class="notice notice--info"><span class="notice-ic">' + IC.clock + '</span><div><strong>Clôture automatique dimanche soir</strong><span>Vous pouvez aussi générer la clôture quand vous voulez depuis Tableaux.</span></div></div>';
    }
    const affHtml = affs.map(function (af) {
      const at = L.affaireTotal(cr, key, af.id); const num = af.numero || 'Sans numéro';
      return '<button class="affaire-item" data-action="edit-affaire" data-id="' + esc(af.id) + '"><span class="affaire-ic">' + IC.doc + '</span><span class="affaire-copy"><span class="affaire-label">N° d\'affaire</span><strong>' + esc(num) + '</strong></span><span class="affaire-hours">' + L.fmtHeures(at) + '</span><span class="day-chev">' + IC.chevron + '</span></button>';
    }).join('') + '<button class="affaire-add" data-action="add-affaire">' + IC.plus + '<span>Ajouter une autre affaire</span></button>';
    return '<div class="saisie-wrap">' + collabStrip() +
      '<section class="week-card">' +
        '<div class="week-nav"><button class="round-btn" data-action="prev-week" aria-label="Semaine précédente">' + IC.back + '</button><div class="week-center"><span class="week-eyebrow">' + wkLabel + ' <em>' + L.weekRangeShort(key) + '</em></span><span class="week-collab"><i style="background:' + c.couleur + '"></i>' + esc(c.nom) + '</span></div><button class="round-btn" data-action="next-week" aria-label="Semaine suivante">' + IC.chevron + '</button></div>' +
        '<div class="week-hero"><div class="week-total"><span class="big-num">' + L.fmtNum(total) + '</span><span class="big-unit">h</span><span class="big-label">Total de la semaine</span></div><div class="week-side">' + side + '</div></div>' +
        '<div class="week-foot"><div>' + statusPill(key) + '</div>' + (!isCurrent ? '<button class="link-btn" data-action="this-week">Revenir à cette semaine</button>' : '<span class="week-foot-note">Mise à jour automatique</span>') + '</div>' +
      '</section>' +
      '<div class="section-head section-head--affaires"><h2>Affaires de la semaine</h2><span>' + affs.length + (affs.length > 1 ? ' affaires' : ' affaire') + '</span></div>' +
      '<section class="affaire-list" aria-label="Affaires de la semaine">' + affHtml + '</section>' +
      '<div class="quick-row"><button class="btn btn-soft btn-wide" data-action="open-quick">' + IC.bolt + ' Remplir rapidement la semaine</button></div>' +
      notice +
      '<div class="section-head"><h2>Détail des journées</h2><span>Touchez un jour pour saisir</span></div>' +
      '<section class="day-list" aria-label="Jours de la semaine">' + days + '</section>' +
      '<p class="foot-hint">Vous pouvez saisir plusieurs numéros d\'affaires dans la même semaine. Chaque affaire garde ses heures et ses lignes chantier jour / nuit dans le tableau.</p>' +
    '</div>';
  }

  /* ---------- vue Équipe ---------- */
  function teamSummary() {
    const active = L.activeCollabs(state); const tw = L.teamWeekTotal(state, L.weekKeyOf(new Date()));
    return '<section class="team-summary"><div><span class="team-count">' + active.length + '</span><span>' + (active.length > 1 ? 'collaborateurs actifs' : 'collaborateur actif') + '</span></div><div class="team-sum-right"><strong>' + L.fmtHeures(tw) + '</strong><span>cette semaine</span></div></section>';
  }
  function viewEquipe() {
    const active = L.activeCollabs(state); const archived = state.collaborateurs.filter(function (c) { return c.actif === false; });
    let h = '<div class="equipe-wrap">' + teamSummary() + '<button class="btn btn-primary btn-wide" data-action="add-collab">' + IC.plus + ' Ajouter un collaborateur</button>';
    h += '<div class="section-head"><h2>Équipe actuelle</h2><span>' + active.length + '</span></div>';
    if (!active.length) h += '<section class="empty-card"><p>Aucun collaborateur actif.</p></section>';
    h += '<section class="team-list">' + active.map(function (c) {
      const cr = carnet(c); const wk = L.weekTotal(cr, L.weekKeyOf(new Date())); const totalAll = L.collabTotal(c);
      return '<article class="collab-card"><div class="collab-card-top"><span class="avatar avatar--lg" style="background:' + c.couleur + '">' + esc(initials(c.nom)) + '</span><div class="collab-id"><h3>' + esc(c.nom) + '</h3><p>' + (c.qualification ? esc(c.qualification) : 'Qualification non renseignée') + (c.agence ? ' · ' + esc(c.agence) : '') + '</p><p class="collab-affaire">Affaire habituelle ' + (c.affaire ? esc(c.affaire) : '—') + ' · ' + L.fmtHeures(wk) + ' cette semaine · ' + L.fmtHeures(totalAll) + ' au total</p></div></div>' +
        '<div class="collab-card-actions"><button class="mini-btn mini-btn--primary" data-action="select-collab" data-id="' + c.id + '">' + IC.clock + ' Saisir ses heures</button><button class="mini-btn" data-action="edit-collab" data-id="' + c.id + '">' + IC.edit + ' Modifier</button><button class="mini-btn mini-btn--danger" data-action="ask-archive" data-id="' + c.id + '">' + IC.trash + ' Retirer</button></div></article>';
    }).join('') + '</section>';
    if (archived.length) {
      h += '<div class="section-head section-head--archive"><h2>Anciens collaborateurs</h2><span>Conservés dans l\'historique</span></div><section class="archive-list">' + archived.map(function (c) {
        return '<article class="archive-row"><span class="avatar avatar--sm" style="background:' + c.couleur + '">' + esc(initials(c.nom)) + '</span><div class="archive-info"><strong>' + esc(c.nom) + '</strong><span>' + L.fmtHeures(L.collabTotal(c)) + ' enregistrées</span></div><button class="mini-btn" data-action="reactivate" data-id="' + c.id + '">Réintégrer</button><button class="icon-btn icon-btn--danger" data-action="ask-delete" data-id="' + c.id + '" aria-label="Supprimer définitivement">' + IC.trash + '</button></article>';
      }).join('') + '</section>';
    }
    h += '<p class="foot-hint">Un collaborateur qui quitte l\'équipe reste dans les tableaux des semaines qu\'il a travaillées. Vous pouvez le retirer de la liste active sans effacer ses heures.</p></div>';
    return h;
  }

  /* ---------- vue Tableaux ---------- */
  function closureList() {
    const keys = Object.keys(state.clotures).filter(function (k) { return L.teamWeekTotal(state, k) > 0 || state.clotures[k].total > 0; }).sort().reverse();
    if (!keys.length) return '';
    return '<div class="section-head"><h2>Clôtures</h2><span>' + keys.length + '</span></div><section class="closure-list">' + keys.slice(0, 8).map(function (k) {
      const cl = state.clotures[k]; const mod = L.clotureModifiee(state, k); const tot = L.teamWeekTotal(state, k); const nbNow = L.teamWeekCollabs(state, k).length;
      return '<button class="closure-item' + (mod ? ' is-modified' : '') + '" data-action="open-closure" data-key="' + k + '"><span class="closure-check">' + (mod ? IC.warning : IC.check) + '</span><span class="closure-info"><strong>Semaine ' + L.isoWeek(L.fromISODate(k)).week + ' <em>' + L.weekRangeShort(k) + '</em></strong><span>' + nbNow + (nbNow > 1 ? ' collaborateurs' : ' collaborateur') + ' · ' + L.fmtHeures(tot) + ' · ' + (cl.origine === 'auto' ? 'Automatique' : 'Manuelle') + (mod ? ' · à mettre à jour' : '') + '</span></span><span class="day-chev">' + IC.chevron + '</span></button>';
    }).join('') + '</section>';
  }
  function pickerHTML() {
    if (ui.tableMode === 'semaine') {
      return '<div class="period-picker"><button class="round-btn" data-action="prev-table-week" aria-label="Semaine précédente">' + IC.back + '</button><div class="period-center"><strong>Semaine ' + L.isoWeek(L.fromISODate(ui.tableWeek)).week + '</strong><span>' + L.weekRangeShort(ui.tableWeek) + '</span></div><button class="round-btn" data-action="next-table-week" aria-label="Semaine suivante">' + IC.chevron + '</button></div>';
    }
    if (ui.tableMode === 'mois') {
      return '<div class="period-picker"><button class="round-btn" data-action="prev-table-month" aria-label="Mois précédent">' + IC.back + '</button><div class="period-center"><strong>' + L.monthLabelCap(ui.tableMonth) + '</strong><span>Total du mois</span></div><button class="round-btn" data-action="next-table-month" aria-label="Mois suivant">' + IC.chevron + '</button></div>';
    }
    return '';
  }
  function modeSegmented() {
    const modes = [['semaine', 'Semaine'], ['mois', 'Mois'], ['historique', 'Historique']];
    return '<div class="segmented" role="tablist" aria-label="Type de tableau">' + modes.map(function (m) { return '<button class="seg-btn' + (ui.tableMode === m[0] ? ' is-active' : '') + '" data-action="set-table-mode" data-mode="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>';
  }
  function previewHTML(model) {
    let h = '';
    model.blocks.forEach(function (b) {
      h += '<div class="preview-block"><div class="preview-block-title">' + esc(b.titre) + '</div><div class="preview-scroll"><table class="apercu"><thead><tr><th>Semaine</th><th>Affaire</th><th>Heures<br>travaillées</th><th class="th-left">Intitulé</th><th>Lundi</th><th>mardi</th><th>mercredi</th><th>jeudi</th><th>vendredi</th><th>samedi</th><th>dimanche</th></tr></thead><tbody>';
      b.rows.forEach(function (r) {
        if (r.kind === 'data') {
          h += '<tr><td>' + esc(r.semaine) + '</td><td>' + esc(r.affaire) + '</td><td class="num strong">' + L.fmtNum(r.heures) + '</td><td class="left">' + esc(r.intitule) + '</td>' + r.jours.map(function (v) { return '<td class="num">' + (v > 0 ? L.fmtNum(v) : '') + '</td>'; }).join('') + '</tr>';
        } else if (r.kind === 'total') {
          h += '<tr class="row-total"><td colspan="2" class="left strong">' + esc(r.label) + '</td><td class="num strong">' + L.fmtNum(r.heures) + '</td><td></td>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { const v = r.jours ? r.jours[i] : 0; return '<td class="num strong">' + (v > 0 ? L.fmtNum(v) : '') + '</td>'; }).join('') + '</tr>';
        } else if (r.kind === 'grand') {
          h += '<tr class="row-grand"><td colspan="2" class="left strong right-align">Total</td><td class="num strong">' + L.fmtNum(r.heures) + '</td><td colspan="8"></td></tr>';
        }
      });
      h += '</tbody></table></div></div>';
    });
    return h;
  }
  function viewTableaux() {
    const model = L.buildModel(state, ui.tableMode, ui.tableMode === 'semaine' ? ui.tableWeek : (ui.tableMode === 'mois' ? ui.tableMonth : null));
    let h = '<div class="tableaux-wrap">' + closureList() + modeSegmented();
    if (ui.tableMode === 'historique') h += '<div class="hist-banner"><span>' + IC.table + '</span><div><strong>Récapitulatif complet</strong><span>' + (model.hasData ? esc(model.periode) : 'Toutes vos heures, mois par mois') + '</span></div></div>';
    else h += pickerHTML();
    if (!model.hasData) {
      let msg = 'Aucune heure saisie pour cette période.';
      if (ui.tableMode === 'historique') msg = 'Pas encore d\'heures enregistrées. Commencez par saisir votre première semaine.';
      else if (ui.tableMode === 'mois') msg = 'Aucune heure saisie en ' + L.monthLabel(ui.tableMonth) + '.';
      else msg = 'Aucune heure saisie pour la semaine ' + L.isoWeek(L.fromISODate(ui.tableWeek)).week + '.';
      h += '<section class="empty-card"><div class="empty-icon">' + IC.table + '</div><h3>Rien à générer pour l\'instant</h3><p>' + msg + '</p><button class="btn btn-primary" data-action="go-saisie">' + IC.clock + ' Saisir des heures</button></section>' + '</div>';
      return h;
    }
    // Bandeau clôture (vue semaine)
    if (ui.tableMode === 'semaine') {
      const cl = state.clotures[ui.tableWeek]; const mod = cl && L.clotureModifiee(state, ui.tableWeek);
      if (!cl) {
        const isFuture = ui.tableWeek > L.weekKeyOf(new Date());
        h += '<section class="closure-panel closure-panel--open"><div class="closure-panel-head"><span class="closure-panel-ic">' + IC.doc + '</span><div><strong>Semaine non clôturée</strong><span>' + (isFuture ? 'Vous pouvez générer la clôture à l\'avance.' : 'La clôture se fait automatiquement dimanche soir. Vous pouvez la lancer maintenant.') + '</span></div></div><button class="btn btn-accent btn-wide" data-action="generate-closure"' + (ui.busy ? ' disabled' : '') + '>' + IC.check + ' ' + (ui.busy === 'cloture' ? 'Génération de la clôture…' : 'Générer la clôture') + '</button></section>';
      } else if (mod) {
        h += '<section class="closure-panel closure-panel--warn"><div class="closure-panel-head"><span class="closure-panel-ic">' + IC.warning + '</span><div><strong>Heures modifiées depuis la clôture</strong><span>Clôture ' + (cl.origine === 'auto' ? 'automatique' : 'manuelle') + ' du ' + L.dateClotureTexte(cl.date) + '. Mettez-la à jour pour refléter les heures actuelles.</span></div></div><button class="btn btn-accent btn-wide" data-action="generate-closure"' + (ui.busy ? ' disabled' : '') + '>' + IC.refresh + ' ' + (ui.busy === 'cloture' ? 'Mise à jour…' : 'Mettre à jour la clôture') + '</button></section>';
      } else {
        h += '<section class="closure-panel closure-panel--closed"><div class="closure-panel-head"><span class="closure-panel-ic">' + IC.check + '</span><div><strong>Semaine clôturée</strong><span>Clôture ' + (cl.origine === 'auto' ? 'automatique' : 'manuelle') + ' du ' + L.dateClotureTexte(cl.date) + '. Le tableau est prêt à être envoyé.</span></div></div></section>';
      }
    }
    // Aperçu
    h += '<div class="preview-card" id="preview-card"><div class="preview-head"><div><span class="preview-eyebrow">Aperçu du tableau</span><h2>' + esc(model.label) + '</h2></div><span class="total-badge">' + (model.blocks.length > 1 ? 'Total équipe ' : 'Total ') + '<strong>' + L.fmtHeures(model.grand) + '</strong></span></div><p class="swipe-hint">Faites glisser le tableau pour voir toutes les colonnes.</p>' + previewHTML(model) + '</div>';
    // Actions
    h += '<div class="export-actions"><button class="btn btn-primary btn-wide" data-action="export-pdf"' + (ui.busy ? ' disabled' : '') + '>' + IC.doc + ' ' + (ui.busy === 'pdf' ? 'Création du PDF…' : (ui.tableMode === 'semaine' && state.clotures[ui.tableWeek] && !L.clotureModifiee(state, ui.tableWeek) ? 'Télécharger le PDF de clôture' : 'Télécharger le PDF')) + '</button><div class="export-row"><button class="btn btn-outline" data-action="export-xlsx"' + (ui.busy ? ' disabled' : '') + '>' + IC.excel + ' ' + (ui.busy === 'xlsx' ? 'Création…' : 'Excel') + '</button><button class="btn btn-outline" data-action="export-share"' + (ui.busy ? ' disabled' : '') + '>' + IC.share + ' Partager</button></div></div>';
    h += '<p class="foot-hint">Le PDF et l\'Excel reprennent votre modèle : Semaine, Affaire, Heures travaillées, Intitulé, les sept jours, puis les totaux. Chaque collaborateur a son propre bloc.</p></div>';
    return h;
  }

  /* ---------- vue Réglages ---------- */
  function viewReglages() {
    let h = '<div class="reglages-wrap">';
    h += '<div class="section-head"><h2>Lignes d\'heures</h2><span>Intitulés du tableau</span></div><section class="card settings-card"><p class="card-intro">Ces intitulés apparaissent dans la colonne « Intitulé ». Renommez-les librement, par exemple « Chantier nuit (à partir de 21h) ».</p>';
    h += state.types.map(function (t, i) { return '<div class="type-row"><span class="type-dot" style="background:' + (i === 0 ? '#0E7490' : (i === 1 ? '#C2410C' : L.COULEURS[i % L.COULEURS.length])) + '"></span><input class="type-input" data-type-input="' + t.id + '" value="' + esc(t.nom) + '" maxlength="70" aria-label="Intitulé de la ligne ' + (i + 1) + '"><button class="icon-btn icon-btn--danger" data-action="ask-delete-type" data-id="' + t.id + '" aria-label="Supprimer cette ligne"' + (state.types.length <= 1 ? ' disabled' : '') + '>' + IC.trash + '</button></div>'; }).join('');
    if (state.types.length < 8) h += '<button class="btn btn-soft btn-wide btn-small" data-action="add-type">' + IC.plus + ' Ajouter une ligne d\'heures</button>';
    h += '</section>';
    h += '<div class="section-head"><h2>Mes données</h2><span>Sur ce téléphone</span></div><section class="card settings-card"><p class="card-intro">Vos heures sont enregistrées uniquement dans ce téléphone. Faites une sauvegarde avant de changer d\'appareil.</p><button class="btn btn-outline btn-wide" data-action="backup">' + IC.download + ' Sauvegarder mes données</button><button class="btn btn-outline btn-wide" data-action="pick-import">' + IC.upload + ' Restaurer une sauvegarde</button><button class="btn btn-ghost-danger btn-wide" data-action="ask-reset">' + IC.trash + ' Effacer toutes les données</button><input type="file" id="importFile" accept="application/json,.json" hidden></section>';
    h += '<div class="section-head"><h2>Application</h2><span>Installable</span></div><section class="card settings-card"><p class="card-intro">Installez Mes Heures sur l\'écran d\'accueil : elle s\'ouvre comme une application et fonctionne sans connexion.</p>';
    if (ui.deferredInstall) h += '<button class="btn btn-primary btn-wide" data-action="install">' + IC.install + ' Installer l\'application</button>'; else h += '<div class="install-tip"><strong>Android</strong> : menu du navigateur → « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».</div><div class="install-tip"><strong>iPhone</strong> : bouton Partager → « Sur l\'écran d\'accueil ».</div>';
    h += '</section><footer class="about"><span class="about-mark">' + IC.clock + '</span><div><strong>Mes Heures</strong><span>Pointages collaborateurs · version 1.1</span><span>Clôture automatique le dimanche soir, ou à la demande.</span></div></footer></div>';
    return h;
  }

  /* ---------- feuilles (modales) ---------- */
  function openSheet(cfg) { ui.sheet = cfg; renderSheet(); const bd = $('sheetBackdrop'), sh = $('sheet'); bd.classList.remove('hidden'); sh.classList.remove('hidden'); requestAnimationFrame(function () { bd.classList.add('is-open'); sh.classList.add('is-open'); }); document.body.classList.add('sheet-open'); }
  function closeSheet() {
    ui.sheet = null; const bd = $('sheetBackdrop'), sh = $('sheet'); bd.classList.remove('is-open'); sh.classList.remove('is-open'); document.body.classList.remove('sheet-open');
    setTimeout(function () { if (!ui.sheet) { bd.classList.add('hidden'); sh.classList.add('hidden'); } }, 220); if (window.MHAfterClose) { const f = window.MHAfterClose; window.MHAfterClose = null; f(); }
  }
  function sheetCloseBtn() { return '<button class="sheet-close" data-action="close-sheet" aria-label="Fermer">' + IC.close + '</button>'; }
  function renderSheet() {
    const sh = $('sheet'); if (!ui.sheet) { sh.innerHTML = ''; return; }
    const s = ui.sheet; let html = '';
    if (s.type === 'day') { html = sheetDay(s); }
    else if (s.type === 'quick') { html = sheetQuick(s); }
    else if (s.type === 'affaire') { html = sheetAffaire(s); }
    else if (s.type === 'collab') { html = sheetCollab(s); }
    else if (s.type === 'confirm') { html = sheetConfirm(s); }
    else if (s.type === 'ready') { html = sheetReady(s); }
    else if (s.type === 'welcome') { html = sheetWelcome(s); }
    sh.innerHTML = html;
  }
  function sheetDay(s) {
    const c = L.getCollab(state, s.collabId); if (!c) return ''; const cr = carnet(c); const key = s.weekKey; const d = s.dayIdx;
    const affs = L.weekAffaires(cr, key); const dt = L.dayTotal(cr, key, d);
    let h = '<div class="sheet-grab"></div><div class="sheet-head"><div><span class="sheet-eyebrow">Semaine ' + L.isoWeek(L.fromISODate(key)).week + ' · ' + esc(firstName(c.nom)) + '</span><h2>' + L.dayLongLabel(key, d) + '</h2></div>' + sheetCloseBtn() + '</div><div class="sheet-body">';
    affs.forEach(function (af) {
      const at = L.affaireTotal(cr, key, af.id); const num = af.numero || 'Sans numéro';
      h += '<div class="affaire-edit-head"><div class="affaire-edit-title"><span class="affaire-edit-label">Affaire</span><strong>' + esc(num) + '</strong></div><span class="affaire-edit-total">' + L.fmtHeures(at) + ' cette semaine</span></div>';
      state.types.forEach(function (t, i) {
        const v = L.getHours(cr, key, d, t.id, af.id); const color = i === 0 ? '#0E7490' : (i === 1 ? '#C2410C' : L.COULEURS[i % L.COULEURS.length]);
        const presets = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10];
        h += '<div class="type-edit"><div class="type-edit-head"><span class="type-dot" style="background:' + color + '"></span><div class="type-edit-name">' + esc(t.nom) + '</div></div>' +
          '<div class="stepper-row"><button class="step-btn" data-action="step-day" data-type="' + t.id + '" data-affaire="' + esc(af.id) + '" data-delta="-0.5" aria-label="Diminuer"' + (v <= 0 ? ' disabled' : '') + '>−</button><div class="step-val">' + L.fmtNum(v) + '<small>h</small></div><button class="step-btn" data-action="step-day" data-type="' + t.id + '" data-affaire="' + esc(af.id) + '" data-delta="0.5" aria-label="Augmenter">+</button></div>' +
          '<div class="presets">' + presets.map(function (p) { return '<button class="preset' + (Math.abs(v - p) < 0.001 ? ' is-active' : '') + '" data-action="set-day" data-type="' + t.id + '" data-affaire="' + esc(af.id) + '" data-val="' + p + '">' + p + ' h</button>'; }).join('') + '</div></div>';
      });
    });
    h += '<button class="btn btn-soft btn-wide btn-small add-affaire-day" data-action="add-affaire">' + IC.plus + ' Ajouter une autre affaire</button>';
    h += '<div class="sheet-total"><span>Total de la journée</span><strong>' + L.fmtHeures(dt) + '</strong></div><div class="sheet-actions"><button class="btn btn-ghost-danger" data-action="clear-day">Effacer</button><button class="btn btn-primary" data-action="close-sheet">Terminé</button></div><p class="sheet-note">Les heures sont enregistrées automatiquement sur ce téléphone. Le total de la journée additionne toutes les affaires.</p></div>';
    return h;
  }
  function sheetQuick(s) {
    const c = L.getCollab(state, s.collabId); if (!c) return ''; const cr = carnet(c); const monday = L.fromISODate(s.weekKey);
    const affs = L.weekAffaires(cr, s.weekKey); const cur = affs.filter(function (a) { return a.id === s.affaireId; })[0] || affs[0];
    if (cur && s.affaireId !== cur.id) s.affaireId = cur.id;
    let h = '<div class="sheet-grab"></div><div class="sheet-head"><div><span class="sheet-eyebrow">Semaine ' + L.isoWeek(monday).week + ' · ' + esc(firstName(c.nom)) + '</span><h2>Remplir ma semaine</h2></div>' + sheetCloseBtn() + '</div><div class="sheet-body"><p class="sheet-intro">Choisissez l\'affaire, les jours, puis les heures à appliquer sur chaque ligne.</p>';
    h += '<div class="quick-affaires" aria-label="Choisir l\'affaire">' + affs.map(function (af) { return '<button class="quick-affaire' + (af.id === s.affaireId ? ' is-active' : '') + '" data-action="quick-affaire" data-id="' + esc(af.id) + '"><span>Affaire</span><strong>' + esc(af.numero || 'Sans numéro') + '</strong></button>'; }).join('') + '</div>';
    h += '<div class="quick-days">' + L.JOURS.map(function (j, i) { return '<button class="day-toggle' + (s.days[i] ? ' is-on' : '') + '" data-action="quick-toggle-day" data-i="' + i + '"><span>' + j.court + '</span><strong>' + L.addDays(monday, i).getDate() + '</strong></button>'; }).join('') + '</div>';
    state.types.forEach(function (t, i) {
      const v = s.values[t.id] || 0; const color = i === 0 ? '#0E7490' : (i === 1 ? '#C2410C' : L.COULEURS[i % L.COULEURS.length]);
      h += '<div class="type-edit type-edit--compact"><div class="type-edit-head"><span class="type-dot" style="background:' + color + '"></span><div class="type-edit-name">' + esc(t.nom) + '</div></div><div class="stepper-row"><button class="step-btn" data-action="quick-step" data-type="' + t.id + '" data-delta="-0.5" aria-label="Diminuer"' + (v <= 0 ? ' disabled' : '') + '>−</button><div class="step-val">' + L.fmtNum(v) + '<small>h</small></div><button class="step-btn" data-action="quick-step" data-type="' + t.id + '" data-delta="0.5" aria-label="Augmenter">+</button></div><div class="presets">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (p) { return '<button class="preset' + (Math.abs(v - p) < 0.001 ? ' is-active' : '') + '" data-action="quick-set" data-type="' + t.id + '" data-val="' + p + '">' + p + ' h</button>'; }).join('') + '</div></div>';
    });
    h += '<p class="sheet-note">Les heures choisies remplacent celles des jours sélectionnés pour l\'affaire <strong>' + esc(cur ? (cur.numero || 'Sans numéro') : '') + '</strong> uniquement. Une ligne laissée à 0 h n\'est pas modifiée.</p><button class="btn btn-primary btn-wide" data-action="quick-apply">Appliquer aux jours sélectionnés</button></div>';
    return h;
  }
  function sheetAffaire(s) {
    const c = L.getCollab(state, s.collabId); if (!c) return ''; const cr = carnet(c); const key = s.weekKey;
    const af = s.mode === 'edit' ? (L.weekAffaires(cr, key).filter(function (a) { return a.id === s.id; })[0] || null) : null;
    const virt = !!(af && af.virtuel); const total = af ? L.affaireTotal(cr, key, af.id) : 0;
    let h = '<div class="sheet-grab"></div><div class="sheet-head"><div><span class="sheet-eyebrow">Semaine ' + L.isoWeek(L.fromISODate(key)).week + ' · ' + esc(firstName(c.nom)) + '</span><h2>' + (s.mode === 'new' ? 'Ajouter une affaire' : 'Modifier l\'affaire') + '</h2></div>' + sheetCloseBtn() + '</div><div class="sheet-body">';
    h += '<p class="sheet-intro">Cette affaire sera ajoutée uniquement à cette semaine. Vous pourrez saisir des heures chantier jour ou nuit sur chacune de ses lignes.</p>';
    h += '<label class="field"><span>Numéro d\'affaire <em>*</em></span><input id="af-num" type="text" autocomplete="off" value="' + esc(af ? af.numero : '') + '" placeholder="ex. 2600888" maxlength="40"></label>';
    if (s.mode === 'edit' && af && !virt) h += '<div class="sheet-total"><span>Heures déjà saisies</span><strong>' + L.fmtHeures(total) + '</strong></div>';
    h += '<button class="btn btn-primary btn-wide" data-action="save-affaire" data-id="' + (af && !virt ? af.id : '') + '">' + (s.mode === 'new' ? 'Ajouter cette affaire' : 'Enregistrer le numéro') + '</button>';
    if (s.mode === 'edit' && af && !virt) h += '<button class="btn btn-ghost-danger btn-wide" data-action="ask-remove-affaire" data-id="' + af.id + '">' + IC.trash + ' Retirer cette affaire de la semaine</button>';
    h += '<p class="sheet-note">Le numéro d\'affaire apparaît dans la colonne « Affaire » du tableau, sur chaque ligne d\'heures correspondante.</p></div>';
    return h;
  }
  function sheetCollab(s) {
    const editing = !s.isNew; const c = editing ? L.getCollab(state, s.id) : null; const ref = c || activeCollab() || {};
    const nom = c ? c.nom : ''; const qual = c ? c.qualification : ''; const ag = c ? c.agence : ''; const af = c ? c.affaire : (ref.affaire || '');
    let h = '<div class="sheet-grab"></div><div class="sheet-head"><div><span class="sheet-eyebrow">' + (editing ? 'Fiche collaborateur' : 'Nouvel arrivant') + '</span><h2>' + (editing ? 'Modifier le collaborateur' : 'Ajouter un collaborateur') + '</h2></div>' + sheetCloseBtn() + '</div><div class="sheet-body" id="collabForm">';
    h += '<label class="field"><span>Nom complet <em>*</em></span><input id="cf-nom" type="text" autocomplete="off" value="' + esc(nom) + '" placeholder="Prénom NOM" maxlength="80"></label>';
    h += '<label class="field"><span>Qualification</span><input id="cf-qual" type="text" autocomplete="off" value="' + esc(qual) + '" placeholder="ex. électricien intérimaire" maxlength="80"></label>';
    h += '<label class="field"><span>Agence</span><input id="cf-agence" type="text" autocomplete="off" value="' + esc(ag) + '" placeholder="ex. CRIT BEAUVAIS" maxlength="80"><div class="suggest-row"><button type="button" class="suggest" data-action="fill-field" data-field="cf-agence" data-value="CRIT BEAUVAIS">CRIT BEAUVAIS</button><button type="button" class="suggest" data-action="fill-field" data-field="cf-agence" data-value="ADEQUAT">ADEQUAT</button></div></label>';
    h += '<label class="field"><span>N° d\'affaire habituel</span><input id="cf-affaire" type="text" inputmode="text" autocomplete="off" value="' + esc(af) + '" placeholder="ex. 2600499" maxlength="40"></label>';
    h += '<p class="sheet-note">Ces informations figurent en tête du bloc de ce collaborateur. Le numéro habituel est proposé par défaut ; vous pouvez ajouter d\'autres affaires semaine par semaine dans l\'onglet Semaine.</p><button class="btn btn-primary btn-wide" data-action="save-collab" data-id="' + (editing ? c.id : '') + '">' + (editing ? 'Enregistrer les modifications' : 'Ajouter à l\'équipe') + '</button>';
    if (editing) h += '<button class="btn btn-ghost-danger btn-wide" data-action="ask-archive" data-id="' + c.id + '">' + IC.trash + ' Retirer ce collaborateur de l\'équipe</button>';
    h += '</div>'; return h;
  }
  function sheetConfirm(s) {
    return '<div class="sheet-grab"></div><div class="confirm-body"><span class="confirm-ic">' + IC.warning + '</span><h2>' + esc(s.title) + '</h2><p>' + s.text + '</p><div class="sheet-actions"><button class="btn btn-outline" data-action="close-sheet">Annuler</button><button class="btn ' + (s.danger ? 'btn-danger' : 'btn-primary') + '" data-action="confirm-ok" data-confirm="' + s.confirm + '">' + esc(s.confirmLabel || 'Confirmer') + '</button></div></div>';
  }
  function sheetReady(s) {
    const keys = s.keys || []; let lines = '';
    keys.forEach(function (k) { const tot = L.teamWeekTotal(state, k); lines += '<div class="ready-line"><span>' + IC.check + '</span><div><strong>Semaine ' + L.isoWeek(L.fromISODate(k)).week + ' · ' + L.weekRangeShort(k) + '</strong><small>' + L.fmtHeures(tot) + '</small></div></div>'; });
    return '<div class="sheet-grab"></div><div class="ready-body"><span class="ready-medal">' + IC.check + '</span><h2>Clôture automatique effectuée</h2><p>' + (keys.length > 1 ? 'Les semaines suivantes sont terminées et leurs tableaux sont prêts :' : 'La semaine est terminée. Le tableau de clôture est prêt à être consulté ou envoyé.') + '</p>' + lines + '<div class="sheet-actions sheet-actions--stack"><button class="btn btn-primary btn-wide" data-action="ready-view">Voir le tableau</button><button class="btn btn-outline btn-wide" data-action="close-sheet">Plus tard</button></div></div>';
  }
  function sheetWelcome(s) {
    const c = activeCollab() || state.collaborateurs[0];
    let h = '<div class="welcome-wrap"><div class="welcome-mark">' + IC.clock + '</div><span class="welcome-eyebrow">Bienvenue</span><h2>Mes Heures</h2><p class="welcome-text">Le carnet de pointage de votre équipe. Saisissez les heures de chacun sur votre téléphone, le tableau se génère tout seul.</p>';
    h += '<div class="welcome-features"><div><span>' + IC.users + '</span><p><strong>Plusieurs collaborateurs</strong>Chacun a sa fiche, son bloc et peut avoir plusieurs affaires dans la même semaine.</p></div><div><span>' + IC.clock + '</span><p><strong>Clôture automatique</strong>Chaque dimanche soir, ou à la demande.</p></div><div><span>' + IC.doc + '</span><p><strong>PDF et Excel</strong>Le même modèle que votre tableau, prêt à envoyer.</p></div></div>';
    h += '<div class="welcome-form"><span class="welcome-form-title">Premier collaborateur</span><label class="field"><span>Nom complet <em>*</em></span><input id="cf-nom" type="text" autocomplete="off" value="' + esc(c ? c.nom : 'Jean Wilner Maignant') + '" placeholder="Prénom NOM" maxlength="80"></label><label class="field"><span>Qualification</span><input id="cf-qual" type="text" autocomplete="off" value="' + esc(c ? c.qualification : '') + '" placeholder="ex. électricien intérimaire" maxlength="80"></label><label class="field"><span>Agence</span><input id="cf-agence" type="text" autocomplete="off" value="' + esc(c ? c.agence : '') + '" placeholder="ex. CRIT BEAUVAIS" maxlength="80"><div class="suggest-row"><button type="button" class="suggest" data-action="fill-field" data-field="cf-agence" data-value="CRIT BEAUVAIS">CRIT BEAUVAIS</button><button type="button" class="suggest" data-action="fill-field" data-field="cf-agence" data-value="ADEQUAT">ADEQUAT</button></div></label><label class="field"><span>N° d\'affaire principal</span><input id="cf-affaire" type="text" inputmode="text" autocomplete="off" value="' + esc(c ? c.affaire : '2600499') + '" placeholder="ex. 2600499" maxlength="40"></label></div>';
    h += '<button class="btn btn-accent btn-wide btn-welcome" data-action="welcome-submit">Ouvrir mon carnet</button><p class="welcome-foot">Vos données restent sur ce téléphone. Vous pourrez modifier ces informations dans Réglages.</p></div>';
    return h;
  }

  /* ---------- rendu principal ---------- */
  function render() {
    renderHeader(); renderTabs();
    const v = $('view');
    if (ui.tab === 'saisie') v.innerHTML = viewSaisie();
    else if (ui.tab === 'equipe') v.innerHTML = viewEquipe();
    else if (ui.tab === 'tableaux') v.innerHTML = viewTableaux();
    else v.innerHTML = viewReglages();
    renderSheet();
  }

  /* ---------- actions ---------- */
  function prevWeek(delta) {
    const cur = ui.tab === 'tableaux' ? ui.tableWeek : ui.weekKey;
    const next = L.toISODate(L.addDays(L.fromISODate(cur), 7 * delta));
    if (ui.tab === 'tableaux') ui.tableWeek = next; else ui.weekKey = next;
    render();
  }
  function shiftTableMonth(delta) { ui.tableMonth = L.shiftMonth(ui.tableMonth, delta); render(); }
  function setTab(tab) { ui.tab = tab; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function addCollabSheet() { openSheet({ type: 'collab', isNew: true }); setTimeout(function () { const el = $('cf-nom'); if (el) el.focus(); }, 260); }
  function editCollabSheet(id) { openSheet({ type: 'collab', isNew: false, id: id }); }
  function quickValuesFor(cr, key, affaireId) {
    const vals = {};
    state.types.forEach(function (t) { let v = 0; for (let i = 0; i < 7; i++) { const h = L.getHours(cr, key, i, t.id, affaireId); if (h > 0 && v === 0) v = h; } vals[t.id] = v; });
    return vals;
  }
  function openAffaireSheet(mode, id, returnDay) {
    const c = activeCollab(); if (!c) return;
    openSheet({ type: 'affaire', mode: mode, id: id || null, collabId: c.id, weekKey: ui.weekKey, returnDay: returnDay || null });
    setTimeout(function () { const el = $('af-num'); if (el) { el.focus(); el.select(); } }, 260);
  }
  function saveAffaireFromForm(id) {
    const s = ui.sheet; if (!s || s.type !== 'affaire') return; const c = L.getCollab(state, s.collabId); if (!c) return; const cr = carnet(c);
    const inp = $('af-num'); const num = (inp && inp.value || '').trim();
    if (!num) { toast('Indiquez le numéro d\'affaire.'); if (inp) inp.focus(); return; }
    const res = s.mode === 'new' ? L.addAffaire(cr, s.weekKey, num) : L.updateAffaire(cr, s.weekKey, s.id, num);
    if (!res.ok) { if (res.reason === 'duplicate') toast('Ce numéro d\'affaire est déjà dans cette semaine.'); else toast('Indiquez un numéro d\'affaire valide.'); if (inp) inp.focus(); return; }
    const wasNew = s.mode === 'new'; const ret = s.returnDay || null;
    save(); closeSheet(); render();
    if (wasNew) toast(res.created ? 'Affaire ' + num + ' ajoutée à la semaine.' : 'Cette affaire est déjà dans la semaine.'); else toast('Numéro d\'affaire mis à jour.');
    if (ret) setTimeout(function () { openSheet(ret); }, 30);
  }
  function askRemoveAffaire(collabId, weekKey, affaireId) {
    const c = L.getCollab(state, collabId); if (!c) return; const cr = carnet(c); const af = L.findAffaire(cr, weekKey, affaireId); if (!af) return;
    const total = L.affaireTotal(cr, weekKey, affaireId); const num = af.numero || 'Sans numéro';
    const txt = total > 0 ? 'Les <strong>' + L.fmtHeures(total) + '</strong> enregistrées sur cette affaire seront retirées de la semaine. Les autres affaires et leurs heures ne sont pas modifiées.' : 'Cette affaire ne contient aucune heure. Elle sera simplement retirée de cette semaine.';
    openSheet({ type: 'confirm', title: 'Retirer l\'affaire ' + esc(num) + ' ?', text: txt, confirmLabel: 'Retirer l\'affaire', confirm: 'remove-affaire:' + collabId + '|' + weekKey + '|' + affaireId, danger: total > 0 });
  }
  function doRemoveAffaire(collabId, weekKey, affaireId) {
    const c = L.getCollab(state, collabId); if (!c) return; const cr = carnet(c);
    L.removeAffaire(cr, weekKey, affaireId); save(); closeSheet(); render(); toast('Affaire retirée de la semaine.');
  }
  function saveCollabFromForm(id) {
    const nom = ($('cf-nom').value || '').trim(); const qual = ($('cf-qual').value || '').trim(); const ag = ($('cf-agence').value || '').trim(); const af = ($('cf-affaire').value || '').trim();
    if (!nom) { toast('Indiquez le nom du collaborateur.'); $('cf-nom').focus(); return; }
    if (id) { const c = L.getCollab(state, id); if (c) { c.nom = nom; c.qualification = qual; c.agence = ag; c.affaire = af; } save(); closeSheet(); render(); toast('Fiche mise à jour.'); }
    else { const c = L.addCollab(state, { nom: nom, qualification: qual, agence: ag, affaire: af }); setActive(c.id); save(); closeSheet(); render(); toast(c.nom + ' ajouté à l\'équipe.'); }
  }
  function archiveCollab(id) {
    const c = L.getCollab(state, id); if (!c) return;
    c.actif = false;
    if (ui.activeId === id) { const next = L.activeCollabs(state)[0] || null; ui.activeId = next ? next.id : null; state.meta.lastCollab = ui.activeId || ''; }
    save(); closeSheet(); render(); toast(c.nom + ' retiré de l\'équipe. Ses heures restent dans l\'historique.');
  }
  function reactivateCollab(id) { const c = L.getCollab(state, id); if (!c) return; c.actif = true; save(); render(); toast(c.nom + ' réintègre l\'équipe.'); }
  function deleteCollab(id) { const c = L.getCollab(state, id); L.removeCollabPermanent(state, id); if (ui.activeId === id) { const f = L.activeCollabs(state)[0]; ui.activeId = f ? f.id : null; } save(); closeSheet(); render(); toast((c ? c.nom : 'Collaborateur') + ' supprimé définitivement.'); }
  function askArchive(id) { const c = L.getCollab(state, id); if (!c) return; const has = L.collabHasHours(c); const txt = has ? 'Ses heures déjà saisies sont conservées dans les tableaux et l\'historique. Vous pourrez le réintégrer à tout moment.' : 'Aucune heure n\'est enregistrée pour lui. Vous pourrez le réintégrer ou le supprimer depuis les anciens collaborateurs.'; openSheet({ type: 'confirm', title: 'Retirer ' + esc(firstName(c.nom)) + ' de l\'équipe ?', text: txt, confirmLabel: 'Retirer de l\'équipe', confirm: 'archive:' + id, danger: false }); }
  function askDelete(id) { const c = L.getCollab(state, id); if (!c) return; openSheet({ type: 'confirm', title: 'Supprimer définitivement ?', text: 'Les heures de <strong>' + esc(c.nom) + '</strong> (' + L.fmtHeures(L.collabTotal(c)) + ') seront effacées. Cette action est irréversible.', confirmLabel: 'Supprimer définitivement', confirm: 'delete:' + id, danger: true }); }
  function askReset() { openSheet({ type: 'confirm', title: 'Effacer toutes les données ?', text: 'Tous les collaborateurs, leurs heures et leurs clôtures seront supprimés de ce téléphone. Cette action est définitive.', confirmLabel: 'Tout effacer', confirm: 'reset', danger: true }); }
  function askDeleteType(id) {
    const t = state.types.filter(function (x) { return x.id === id; })[0]; if (!t) return; let used = false;
    state.collaborateurs.forEach(function (c) { Object.keys(c.semaines).forEach(function (k) { const w = c.semaines[k]; (w.affaires || []).forEach(function (af) { af.jours.forEach(function (d) { if (Number(d[id]) > 0) used = true; }); }); }); });
    if (used) openSheet({ type: 'confirm', title: 'Supprimer cette ligne ?', text: 'Des heures sont enregistrées sur <strong>« ' + esc(t.nom) + ' »</strong>. En supprimant la ligne, ces heures seront effacées de tous les collaborateurs.', confirmLabel: 'Supprimer la ligne', confirm: 'delete-type:' + id, danger: true });
    else doDeleteType(id);
  }
  function doDeleteType(id) {
    state.types = state.types.filter(function (t) { return t.id !== id; });
    state.collaborateurs.forEach(function (c) { Object.keys(c.semaines).forEach(function (k) { const w = c.semaines[k]; (w.affaires || []).forEach(function (af) { af.jours.forEach(function (d) { delete d[id]; }); }); if (!(w.affaires || []).some(function (af) { return af.jours.some(function (d) { return Object.keys(d).length; }); })) delete c.semaines[k]; }); });
    save(); closeSheet(); render(); toast('Ligne supprimée.');
  }
  function backup() { const d = new Date(); const name = 'Mes_Heures_Sauvegarde_' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json'; E.downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), name); toast('Sauvegarde téléchargée.'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function handleImportFile(file) {
    if (!file) return; const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(reader.result); if (!parsed || (!Array.isArray(parsed.collaborateurs) && !parsed.profil)) throw new Error('format');
        ui.pendingImport = L.normalizeState(parsed);
        openSheet({ type: 'confirm', title: 'Restaurer cette sauvegarde ?', text: 'Les données actuelles de ce téléphone seront remplacées par la sauvegarde : <strong>' + ui.pendingImport.collaborateurs.length + ' collaborateur(s)</strong>.', confirmLabel: 'Restaurer', confirm: 'import', danger: false });
      } catch (e) { toast('Ce fichier n\'est pas une sauvegarde valide.'); }
      const inp = $('importFile'); if (inp) inp.value = '';
    };
    reader.readAsText(file);
  }
  function doImport() {
    if (!ui.pendingImport) return; state = ui.pendingImport; ui.pendingImport = null; const first = L.activeCollabs(state)[0] || state.collaborateurs[0]; ui.activeId = first ? first.id : null; state.meta.lastCollab = ui.activeId || ''; state.meta.onboarded = true; save(); closeSheet(); render(); toast('Sauvegarde restaurée.');
  }

  function footerCloture(key) {
    const cl = state.clotures[key]; if (!cl) return 'Généré le ' + nowFR();
    if (L.clotureModifiee(state, key)) return 'Heures modifiées depuis la clôture du ' + L.dateClotureTexte(cl.date) + '  •  mise à jour requise';
    let t = 'Clôture ' + (cl.origine === 'auto' ? 'automatique' : 'manuelle') + ' du ' + L.dateClotureTexte(cl.date);
    if (cl.derniereGeneration && cl.derniereGeneration !== cl.date) t += '  •  mise à jour le ' + L.dateClotureTexte(cl.derniereGeneration);
    return t;
  }
  function nowFR() { const d = new Date(); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' à ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function currentModel() { return L.buildModel(state, ui.tableMode, ui.tableMode === 'semaine' ? ui.tableWeek : (ui.tableMode === 'mois' ? ui.tableMonth : null)); }
  async function runExport(kind) {
    if (ui.busy) return; ui.busy = kind; render();
    try {
      const model = currentModel(); const footer = ui.tableMode === 'semaine' ? footerCloture(ui.tableWeek) : null;
      if (kind === 'pdf') { const pdf = await E.makePdf(model, footer ? { footer: footer } : {}); E.downloadBlob(pdf.blob, pdf.filename); toast('PDF téléchargé.'); }
      else if (kind === 'xlsx') { const x = E.makeXlsx(model); E.downloadBlob(x.blob, x.filename); toast('Fichier Excel téléchargé.'); }
      else if (kind === 'share') { const pdf = await E.makePdf(model, footer ? { footer: footer } : {}); const res = await E.shareFile(pdf.blob, pdf.filename, E.resumeTexte(model)); if (res === 'copied') toast('Résumé copié. Le partage de fichier n\'est pas disponible ici.'); }
    } catch (e) { if (e && e.name === 'AbortError') { /* partage annulé */ } else { console.error(e); toast('La génération a échoué. Réessayez.'); } }
    ui.busy = null; render();
  }
  async function generateClosure() {
    if (ui.busy) return; const key = ui.tableWeek; if (L.teamWeekTotal(state, key) <= 0) { toast('Aucune heure à clôturer sur cette semaine.'); return; }
    ui.busy = 'cloture'; render();
    try {
      const wasModified = L.clotureModifiee(state, key); L.genererCloture(state, key, new Date()); save(); render();
      const model = L.buildModel(state, 'semaine', key); const pdf = await E.makePdf(model, { footer: footerCloture(key) }); E.downloadBlob(pdf.blob, pdf.filename);
      toast((wasModified ? 'Clôture mise à jour' : 'Clôture de la semaine ' + L.isoWeek(L.fromISODate(key)).week + ' générée') + '. PDF téléchargé.');
    } catch (e) { console.error(e); toast('La clôture est enregistrée, mais le PDF n\'a pas pu être généré.'); }
    ui.busy = null; render();
  }
  function checkAuto() {
    const added = L.runAutoClosures(state, new Date()); if (added.length) { save(); if (!ui.sheet && state.meta.onboarded) { render(); if (ui.tab === 'saisie' || ui.tab === 'tableaux') render(); } return added; } return [];
  }
  function showReadyIfNeeded(keys) { if (keys && keys.length && !ui.sheet) openSheet({ type: 'ready', keys: keys }); }

  /* ---------- événements ---------- */
  document.addEventListener('click', async function (e) {
    const el = e.target.closest('[data-action]'); if (!el) return; const a = el.dataset.action;
    if (a === 'close-sheet') { if (ui.sheet && (ui.sheet.type === 'welcome')) return; closeSheet(); return; }
    if (a === 'tab') { setTab(el.dataset.tab); return; }
    if (a === 'set-active') { const id = el.dataset.id; setActive(id); ui.tab = 'saisie'; render(); return; }
    if (a === 'select-collab') { const id = el.dataset.id; setActive(id); ui.tab = 'saisie'; render(); return; }
    if (a === 'add-collab') { addCollabSheet(); return; }
    if (a === 'edit-collab') { editCollabSheet(el.dataset.id); return; }
    if (a === 'add-affaire') { const c = activeCollab(); if (!c) return; const cur = ui.sheet; const ret = (cur && cur.type === 'day') ? { type: 'day', collabId: cur.collabId, weekKey: cur.weekKey, dayIdx: cur.dayIdx } : null; openAffaireSheet('new', null, ret); return; }
    if (a === 'edit-affaire') { openAffaireSheet('edit', el.dataset.id, null); return; }
    if (a === 'save-affaire') { saveAffaireFromForm(el.dataset.id || null); return; }
    if (a === 'ask-remove-affaire') { const s = ui.sheet; if (!s || s.type !== 'affaire') return; askRemoveAffaire(s.collabId, s.weekKey, el.dataset.id); return; }
    if (a === 'fill-field') { const f = $(el.dataset.field); if (f) { f.value = el.dataset.value; f.dispatchEvent(new Event('input', { bubbles: true })); } return; }
    if (a === 'save-collab') { saveCollabFromForm(el.dataset.id || null); return; }
    if (a === 'ask-archive') { askArchive(el.dataset.id); return; }
    if (a === 'ask-delete') { askDelete(el.dataset.id); return; }
    if (a === 'reactivate') { reactivateCollab(el.dataset.id); return; }
    if (a === 'confirm-ok') { const v = el.dataset.confirm || ''; if (v.indexOf('archive:') === 0) archiveCollab(v.slice(8)); else if (v.indexOf('delete:') === 0) deleteCollab(v.slice(7)); else if (v.indexOf('delete-type:') === 0) doDeleteType(v.slice(12)); else if (v.indexOf('remove-affaire:') === 0) { const p = v.slice(15).split('|'); doRemoveAffaire(p[0], p[1], p[2]); } else if (v === 'reset') { state = L.defaultState(); state.meta.onboarded = true; const f = state.collaborateurs[0]; ui.activeId = f.id; state.meta.lastCollab = f.id; ui.weekKey = L.weekKeyOf(new Date()); ui.tableWeek = ui.weekKey; ui.tableMonth = L.monthKeyOfDate(new Date()); save(); closeSheet(); render(); toast('Toutes les données ont été effacées.'); } else if (v === 'import') { doImport(); } return; }
    if (a === 'welcome-submit') { const c = activeCollab() || state.collaborateurs[0]; const cv = $('cf-nom'); if (cv) { const nom = (cv.value || '').trim(); if (!nom) { toast('Indiquez votre nom.'); cv.focus(); return; } c.nom = nom; c.qualification = ($('cf-qual').value || '').trim(); c.agence = ($('cf-agence').value || '').trim(); c.affaire = ($('cf-affaire').value || '').trim(); state.meta.onboarded = true; state.meta.lastCollab = c.id; ui.activeId = c.id; save(); closeSheet(); const added = L.runAutoClosures(state, new Date()); if (added.length) { save(); render(); openSheet({ type: 'ready', keys: added }); } else render(); toast('Bienvenue ! Votre carnet est prêt.'); } return; }
    if (a === 'prev-week') { prevWeek(-1); return; } if (a === 'next-week') { prevWeek(1); return; }
    if (a === 'this-week') { ui.weekKey = L.weekKeyOf(new Date()); render(); return; }
    if (a === 'open-day') { openSheet({ type: 'day', collabId: ui.activeId, weekKey: ui.weekKey, dayIdx: Number(el.dataset.i) }); return; }
    if (a === 'step-day') {
      const s = ui.sheet; if (!s || s.type !== 'day') return; const c = L.getCollab(state, s.collabId); const cr = carnet(c); const tid = el.dataset.type; const aid = el.dataset.affaire || null;
      const cur = L.getHours(cr, s.weekKey, s.dayIdx, tid, aid); let nv = Math.round((cur + Number(el.dataset.delta)) * 2) / 2; if (nv < 0) nv = 0; if (nv > 24) nv = 24;
      const total = L.dayTotal(cr, s.weekKey, s.dayIdx); if (total - cur + nv > 24) { toast('Une journée ne peut pas dépasser 24 h.'); return; }
      L.setHours(cr, s.weekKey, s.dayIdx, tid, nv, aid); save(); render(); return;
    }
    if (a === 'set-day') {
      const s = ui.sheet; if (!s || s.type !== 'day') return; const c = L.getCollab(state, s.collabId); const cr = carnet(c); const tid = el.dataset.type; const aid = el.dataset.affaire || null; const val = Number(el.dataset.val);
      const total = L.dayTotal(cr, s.weekKey, s.dayIdx); const cur = L.getHours(cr, s.weekKey, s.dayIdx, tid, aid); if (total - cur + val > 24) { toast('Une journée ne peut pas dépasser 24 h.'); return; }
      L.setHours(cr, s.weekKey, s.dayIdx, tid, val, aid); save(); render(); return;
    }
    if (a === 'clear-day') { const s = ui.sheet; if (!s || s.type !== 'day') return; const c = L.getCollab(state, s.collabId); if (!c) return; const cr = carnet(c); const affs = L.storedAffaires(cr, s.weekKey); affs.forEach(function (af) { state.types.forEach(function (t) { L.setHours(cr, s.weekKey, s.dayIdx, t.id, 0, af.id); }); }); save(); render(); return; }
    if (a === 'open-quick') {
      const c = activeCollab(); if (!c) return; const cr = carnet(c); const affs = L.weekAffaires(cr, ui.weekKey); const pick = affs.filter(function (af) { return L.affaireTotal(cr, ui.weekKey, af.id) > 0; })[0] || affs[0];
      openSheet({ type: 'quick', collabId: c.id, weekKey: ui.weekKey, affaireId: pick ? pick.id : null, values: quickValuesFor(cr, ui.weekKey, pick ? pick.id : null), days: [true, true, true, true, true, false, false] }); return;
    }
    if (a === 'quick-toggle-day') { const s = ui.sheet; if (!s || s.type !== 'quick') return; s.days[Number(el.dataset.i)] = !s.days[Number(el.dataset.i)]; renderSheet(); return; }
    if (a === 'quick-step') { const s = ui.sheet; if (!s || s.type !== 'quick') return; const tid = el.dataset.type; let nv = Math.round(((s.values[tid] || 0) + Number(el.dataset.delta)) * 2) / 2; if (nv < 0) nv = 0; if (nv > 24) nv = 24; s.values[tid] = nv; renderSheet(); return; }
    if (a === 'quick-set') { const s = ui.sheet; if (!s || s.type !== 'quick') return; s.values[el.dataset.type] = Number(el.dataset.val); renderSheet(); return; }
    if (a === 'quick-affaire') { const s = ui.sheet; if (!s || s.type !== 'quick') return; const c = L.getCollab(state, s.collabId); if (!c) return; const cr = carnet(c); s.affaireId = el.dataset.id; s.values = quickValuesFor(cr, s.weekKey, s.affaireId); renderSheet(); return; }
    if (a === 'quick-apply') { applyQuick(); return; }
    if (a === 'prev-table-week') { prevWeek(-1); return; } if (a === 'next-table-week') { prevWeek(1); return; }
    if (a === 'prev-table-month') { shiftTableMonth(-1); return; } if (a === 'next-table-month') { shiftTableMonth(1); return; }
    if (a === 'set-table-mode') { ui.tableMode = el.dataset.mode; render(); return; }
    if (a === 'open-closure') { ui.tableMode = 'semaine'; ui.tableWeek = el.dataset.key; render(); backTo('#preview-card'); return; }
    if (a === 'go-saisie') { if (ui.tableMode === 'semaine') ui.weekKey = ui.tableWeek; else if (ui.tableMode === 'mois') { const cw = L.weekKeyOf(new Date()); ui.weekKey = L.monthKeyOfWeek(cw) === ui.tableMonth ? cw : (L.weeksOfMonth(ui.tableMonth)[0] || cw); } ui.tab = 'saisie'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (a === 'generate-closure') { await generateClosure(); return; }
    if (a === 'export-pdf') { await runExport('pdf'); return; } if (a === 'export-xlsx') { await runExport('xlsx'); return; } if (a === 'export-share') { await runExport('share'); return; }
    if (a === 'ready-view') { const keys = (ui.sheet && ui.sheet.keys) || []; const latest = keys[0]; closeSheet(); if (latest) { ui.tableMode = 'semaine'; ui.tableWeek = latest; } ui.tab = 'tableaux'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (a === 'add-type') { if (state.types.length >= 8) { toast('Huit lignes au maximum.'); return; } const n = { id: L.uid('t'), nom: 'Nouvelle ligne' }; state.types.push(n); save(); render(); const inp = document.querySelector('[data-type-input="' + n.id + '"]'); if (inp) { inp.focus(); inp.select(); } return; }
    if (a === 'ask-delete-type') { askDeleteType(el.dataset.id); return; }
    if (a === 'reset-private-type') return;
    if (a === 'backup') { backup(); return; }
    if (a === 'pick-import') { const inp = $('importFile'); if (inp) inp.click(); return; }
    if (a === 'ask-reset') { askReset(); return; }
    if (a === 'install') { if (ui.deferredInstall) { ui.deferredInstall.prompt(); try { await ui.deferredInstall.userChoice; } catch (err) {} ui.deferredInstall = null; render(); } return; }
  });
  document.addEventListener('input', function (e) {
    const el = e.target.closest('[data-type-input]'); if (el) { const t = state.types.filter(function (x) { return x.id === el.dataset.typeInput; })[0]; if (t) { t.nom = el.value; save(); } }
  });
  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-type-input]'); if (el) { const t = state.types.filter(function (x) { return x.id === el.dataset.typeInput; })[0]; if (t) { if (!t.nom.trim()) t.nom = 'Ligne d\'heures'; el.value = t.nom; save(); } return; }
    if (e.target && e.target.id === 'importFile') { handleImportFile(e.target.files && e.target.files[0]); return; }
  });
  $('sheetBackdrop').addEventListener('click', function () { if (ui.sheet && ui.sheet.type !== 'welcome') closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ui.sheet && ui.sheet.type !== 'welcome') closeSheet(); });

  function applyQuick() {
    const s = ui.sheet; if (!s || s.type !== 'quick') return; const c = L.getCollab(state, s.collabId); if (!c) return; const cr = carnet(c);
    const chosen = state.types.filter(function (t) { return (s.values[t.id] || 0) > 0; });
    if (!s.days.some(Boolean)) { toast('Choisissez au moins un jour.'); return; }
    if (!chosen.length) { toast('Choisissez au moins une ligne avec des heures.'); return; }
    if (!s.affaireId) { const first = L.weekAffaires(cr, s.weekKey)[0]; s.affaireId = first ? first.id : '__default__'; }
    const map = {}; chosen.forEach(function (t) { map[t.id] = s.values[t.id]; });
    for (let i = 0; i < 7; i++) {
      if (!s.days[i]) continue;
      let newTarget = 0;
      state.types.forEach(function (t) { newTarget += map[t.id] !== undefined ? map[t.id] : L.getHours(cr, s.weekKey, i, t.id, s.affaireId); });
      const curTarget = L.affaireDayTotal(cr, s.weekKey, s.affaireId, i); const total = L.dayTotal(cr, s.weekKey, i);
      if (total - curTarget + newTarget > 24.0001) { toast('Le total de ' + L.JOURS[i].nom.toLowerCase() + ' dépasserait 24 h.'); return; }
    }
    const curAff = L.weekAffaires(cr, s.weekKey).filter(function (af) { return af.id === s.affaireId; })[0]; const num = curAff ? (curAff.numero || '') : '';
    for (let i = 0; i < 7; i++) { if (!s.days[i]) continue; chosen.forEach(function (t) { L.setHours(cr, s.weekKey, i, t.id, s.values[t.id], s.affaireId); }); }
    save(); closeSheet(); render(); toast(num ? 'Semaine remplie pour l\'affaire ' + num + '.' : 'Semaine remplie.');
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ui.deferredInstall = e; if (ui.tab === 'reglages') render(); });
  window.addEventListener('appinstalled', function () { ui.deferredInstall = null; toast('Mes Heures est installée sur votre téléphone.'); });

  /* ---------- démarrage ---------- */
  (function init() {
    const added = L.runAutoClosures(state, new Date()); if (added.length) save();
    render();
    if (!state.meta.onboarded) { openSheet({ type: 'welcome' }); }
    else if (added.length) { setTimeout(function () { showReadyIfNeeded(added); }, 300); }
    setInterval(function () { const a = checkAuto(); if (a.length && !ui.sheet) { render(); showReadyIfNeeded(a); } }, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { const a = checkAuto(); if (a.length) { render(); showReadyIfNeeded(a); } } });
  })();

  /* Service worker (hors ligne) */
  if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function (e) { console.warn('SW non enregistré', e); }); }); }
})();
