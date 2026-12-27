/* পড়ার প্ল্যান — মূল স্ক্রিপ্ট
 * তথ্য, ৩০ দিনের হিসাব, localStorage ও নেভবার। সব পেজ এই ফাইলটি ব্যবহার করে।
 */
(function () {
  'use strict';

  const DATA = window.PLAN_DATA;
  const SUBJECTS = DATA.subjects;
  const SUBJECT_BY_ID = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
  const SUBJECT_ORDER = { phy: 0, chem: 1, bio: 2 };
  const PAPER_LABEL = { 1: '১ম পত্র', 2: '২য় পত্র' };

  const CHAPTERS = DATA.chapters.map(c => Object.assign({}, c, {
    subjectName: SUBJECT_BY_ID[c.subject].name,
    paperLabel: PAPER_LABEL[c.paper],
    /* data.js-এ days দেওয়া না থাকলে অধ্যায়টি ১ দিনের */
    days: Math.max(1, Number(c.days) || 1),
    topics: Array.isArray(c.topics) ? c.topics : null
  }));
  const BY_ID = new Map(CHAPTERS.map(c => [c.id, c]));
  const ALL_IDS = CHAPTERS.map(c => c.id);

  /* টিকের চাবি: ১ দিনের অধ্যায়ে অধ্যায়ের id, একাধিক দিনের অধ্যায়ে প্রতিটি দিনের অংশ আলাদা (id#১, id#২ ...) */
  const taskKey = (id, partIndex) => (partIndex ? id + '#' + partIndex : id);
  function chapterKeys(id) {
    const c = BY_ID.get(id);
    if (!c) return [];
    if (c.days <= 1) return [id];
    const keys = [];
    for (let k = 1; k <= c.days; k++) keys.push(taskKey(id, k));
    return keys;
  }
  const chapterDone = id => {
    const keys = chapterKeys(id);
    return keys.length > 0 && keys.every(k => !!state.done[k]);
  };
  const isTaskDone = (id, partIndex) => !!state.done[taskKey(id, partIndex)];

  const TOTAL_DAYS = 30;     // মোট কত দিনের রুটিন
  const STORAGE_KEY = 'porar-plan-v1';
  const FILTERS = ['all', 'phy', 'chem', 'bio'];

  /* ---------------- ছোট সহায়ক ---------------- */

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const bn = v => String(v).replace(/\d/g, d => BN_DIGITS[+d]);
  const esc = s => String(s).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
  ));
  const cssEscape = s => (window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'));

  const subjIcon = (id, extra) =>
    '<svg class="sicon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="#ic-' + id + '"></use></svg>';

  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.6l4.1 4.1L18.6 7.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.1l2.7 5.6 6.1.8-4.5 4.3 1.2 6.1L12 17l-5.5 2.9 1.2-6.1L3.2 9.5l6.1-.8z" fill="currentColor"/></svg>',
    grip: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="1.6"/><circle cx="15" cy="7" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="17" r="1.6"/><circle cx="15" cy="17" r="1.6"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  const starRow = p => {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += '<span class="star-wrap ' + (i <= p ? 'on' : 'off') + '">' + ICON.star + '</span>';
    }
    return html;
  };

  /* ---------------- প্রাথমিক অবস্থা ---------------- */

  /* প্রতিটি পত্রে প্রশ্নসংখ্যা অনুযায়ী সাজিয়ে ৫ থেকে ১ তারার ঘরে ভাগ করা হয় */
  function defaultPriority() {
    const priority = {};
    const groups = new Map();
    CHAPTERS.forEach(c => {
      const key = c.subject + '-' + c.paper;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    });
    groups.forEach(list => {
      const sorted = list.slice().sort((a, b) => b.q - a.q || a.no - b.no);
      sorted.forEach((c, i) => {
        priority[c.id] = 5 - Math.min(4, Math.floor((i * 5) / sorted.length));
      });
    });
    return priority;
  }

  function defaultOrder(priority) {
    return CHAPTERS.slice().sort((a, b) =>
      priority[b.id] - priority[a.id] ||
      SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] ||
      a.paper - b.paper ||
      a.no - b.no
    ).map(c => c.id);
  }

  function freshState() {
    const priority = defaultPriority();
    return { priority: priority, order: defaultOrder(priority), done: {}, filter: 'all' };
  }

  function loadState() {
    const base = freshState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      const priority = Object.assign({}, base.priority);
      if (saved && saved.priority) {
        ALL_IDS.forEach(id => {
          const p = Math.round(Number(saved.priority[id]));
          if (p >= 1 && p <= 5) priority[id] = p;
        });
      }
      let order = Array.isArray(saved && saved.order) ? saved.order.filter(id => BY_ID.has(id)) : [];
      order = Array.from(new Set(order));
      base.order.forEach(id => { if (!order.includes(id)) order.push(id); });
      order.sort((a, b) => priority[b] - priority[a]); // স্থির সাজানো: সমান তারায় আগের ক্রম থাকে

      const done = {};
      if (saved && saved.done) CHAPTERS.forEach(c => {
        const keys = chapterKeys(c.id);
        if (saved.done[c.id]) {
          /* আগের সংস্করণে অধ্যায়ের একটি id-তেই সব দিনের টিক ছিল — সেটি সব দিনে ছড়িয়ে দাও */
          keys.forEach(k => { done[k] = true; });
        } else {
          keys.forEach(k => { if (saved.done[k]) done[k] = true; });
        }
      });
      const filter = saved && FILTERS.includes(saved.filter) ? saved.filter : 'all';
      return { priority: priority, order: order, done: done, filter: filter };
    } catch (err) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        priority: state.priority,
        order: state.order,
        done: state.done,
        filter: state.filter
      }));
    } catch (err) { /* স্টোরেজ বন্ধ থাকলে চালিয়ে যাও */ }
  }

  /* ---------------- রুটিন তৈরির হিসাব ----------------
   * নিয়ম:
   *  ১. রসায়নের অধ্যায়গুলো অগ্রাধিকারের ক্রমে একটির পর একটি বসে, প্রতিটি
   *     data.js-এ দেওয়া days সংখ্যক টানা দিন ধরে (মোট ২৩ দিন)।
   *  ২. পদার্থবিজ্ঞান ও জীববিজ্ঞানের অধ্যায়গুলোও অগ্রাধিকারের ক্রমেই বসে;
   *     একটি অধ্যায়ের কয়েকটি দিন পরপর দিনে পড়ে।
   *  ৩. প্রতিদিনই অন্তত দুটি বিষয় থাকে (রসায়ন না থাকলে পদার্থবিজ্ঞান ও
   *     জীববিজ্ঞান দুটোই), একই দিনে একই বিষয়ের দুটি অধ্যায় বসে না আর
   *     পরপর দিনে একই দুটি বিষয়ের সেট আসে না।
   */
  function buildPlan() {
    const days = Array.from({ length: TOTAL_DAYS }, () => []);
    const overflow = [];
    const D = TOTAL_DAYS;

    const lists = { phy: [], chem: [], bio: [] };
    state.order.forEach(id => {
      const c = BY_ID.get(id);
      if (c && lists[c.subject]) lists[c.subject].push(c);
    });

    /* ১. রসায়ন — একটির পর একটি, প্রতিটি নিজের days সংখ্যক দিন ধরে */
    let cursor = 0;
    const chemDay = new Set();
    lists.chem.forEach(c => {
      const n = c.days;
      if (cursor + n > D) { overflow.push(c.id); return; }
      for (let k = 0; k < n; k++) {
        const part = n > 1
          ? { i: k + 1, n: n, topics: c.topics && c.topics[k] ? c.topics[k] : null }
          : null;
        days[cursor + k].push({ id: c.id, part: part });
        chemDay.add(cursor + k);
      }
      cursor += n;
    });

    /* ২. পদার্থবিজ্ঞান ও জীববিজ্ঞান — অধ্যায়ের প্রতিটি দিন আলাদা একটি কলামে */
    const streams = { phy: [], bio: [] };
    ['phy', 'bio'].forEach(sub => {
      lists[sub].forEach(c => {
        for (let k = 0; k < c.days; k++) streams[sub].push({ c: c, k: k });
      });
    });
    const ip = { phy: 0, bio: 0 };
    const partner = [];
    const chemTotal = chemDay.size;
    const freeTotal = D - chemTotal;
    /* রসায়নের দিনে কয়টি দিনে দুটি বিষয়ই (পদার্থবিজ্ঞান + জীববিজ্ঞান) থাকবে */
    let bothLeft = streams.phy.length + streams.bio.length - 2 * freeTotal - chemTotal;
    let chemLeft = chemTotal;

    for (let d = 0; d < D; d++) {
      const daysLeft = D - d;
      const free = !chemDay.has(d);
      const rem = sub => streams[sub].length - ip[sub];
      let futureFree = 0;
      for (let x = d + 1; x < D; x++) if (!chemDay.has(x)) futureFree++;

      let takePhy = false;
      let takeBio = false;

      if (free) {
        /* রসায়ন নেই — দুটি বিষয়ই থাকতে হবে */
        takePhy = takeBio = true;
      } else {
        const remP = rem('phy');
        const remB = rem('bio');
        /* আগের দিনের অধ্যায়ের পরের অংশ হলে আজই নিতে হবে */
        const contP = ip.phy > 0 && ip.phy < streams.phy.length &&
          streams.phy[ip.phy - 1].c === streams.phy[ip.phy].c;
        const contB = ip.bio > 0 && ip.bio < streams.bio.length &&
          streams.bio[ip.bio - 1].c === streams.bio[ip.bio].c;
        const mustP = contP || remP >= daysLeft;
        const mustB = contB || remB >= daysLeft;
        /* দুটি বিষয়ের দিনগুলো রসায়নের দিনে ছড়িয়ে দাও, যাতে একই বিষয়ের জোড়া বারবার না আসে */
        const canBoth = remP - 1 >= futureFree && remB - 1 >= futureFree &&
          ip.phy < streams.phy.length && ip.bio < streams.bio.length;
        const wantBoth = bothLeft > 0 && bothLeft * 2 >= chemLeft && canBoth;

        if (mustP && mustB) {
          takePhy = takeBio = true;
        } else if (mustP) {
          takePhy = true;
          takeBio = wantBoth;
        } else if (mustB) {
          takeBio = true;
          takePhy = wantBoth;
        } else if (wantBoth) {
          takePhy = takeBio = true;
        } else {
          /* দুটোর যেকোনো একটি; কাল যদি একটি বিষয়ই ছিল, আজ অন্য বিষয়টিকে আগে নাও */
          const y = partner[d - 1] || '';
          let pick = '';
          const canP = ip.phy < streams.phy.length && remP - 1 >= futureFree;
          const canB = ip.bio < streams.bio.length && remB - 1 >= futureFree;
          if (canP && canB) {
            if (y === 'phy') pick = 'bio';
            else if (y === 'bio') pick = 'phy';
            else pick = remP >= remB ? 'phy' : 'bio';
          } else if (canP) pick = 'phy';
          else if (canB) pick = 'bio';
          if (pick === 'phy') takePhy = true;
          else if (pick === 'bio') takeBio = true;
        }
        if (takePhy && takeBio) bothLeft--;
        chemLeft--;
      }

      if (takePhy && ip.phy < streams.phy.length) {
        const u = streams.phy[ip.phy++];
        days[d].push({ id: u.c.id, part: u.c.days > 1 ? { i: u.k + 1, n: u.c.days, topics: null } : null });
      } else {
        takePhy = false;
      }
      if (takeBio && ip.bio < streams.bio.length) {
        const u = streams.bio[ip.bio++];
        days[d].push({ id: u.c.id, part: u.c.days > 1 ? { i: u.k + 1, n: u.c.days, topics: null } : null });
      } else {
        takeBio = false;
      }
      partner[d] = takePhy && takeBio ? 'both' : takePhy ? 'phy' : takeBio ? 'bio' : '';
    }

    ['phy', 'bio'].forEach(sub => {
      for (let k = ip[sub]; k < streams[sub].length; k++) overflow.push(streams[sub][k].c.id);
    });

    return { days: days, overflow: overflow };
  }

  /* ---------------- অবস্থা ---------------- */

  let state = loadState();
  let plan = buildPlan();
  const listeners = [];

  const matchesFilter = id => state.filter === 'all' || BY_ID.get(id).subject === state.filter;

  function summary() {
    const total = CHAPTERS.length;
    const done = ALL_IDS.filter(chapterDone).length;
    return { total: total, done: done, remaining: total - done, percent: Math.round((done / total) * 100) };
  }

  /* সব পেজের সাধারণ হিসাব (রিং, বার, সংখ্যা) একসাথে হালনাগাদ */
  function renderCommon() {
    const s = summary();

    document.querySelectorAll('.js-ring').forEach(wrap => {
      const arc = wrap.querySelector('.js-ring-arc');
      if (!arc) return;
      const r = Number(arc.getAttribute('r')) || 62;
      const c = 2 * Math.PI * r;
      arc.style.strokeDasharray = c.toFixed(1);
      arc.style.strokeDashoffset = (c * (1 - s.done / s.total)).toFixed(1);
      arc.style.opacity = s.done === 0 ? '0' : '1';
      const d = wrap.querySelector('.js-ring-done');
      const t = wrap.querySelector('.js-ring-total');
      if (d) d.textContent = bn(s.done);
      if (t) t.textContent = '/ ' + bn(s.total);
    });

    let note;
    if (s.done === 0) note = 'শুরু করতে যেকোনো অধ্যায়ে টিক দাও।';
    else if (s.remaining === 0) note = 'সব অধ্যায় শেষ! এখন শুধু রিভিশন।';
    else note = 'আর ' + bn(s.remaining) + 'টি অধ্যায় বাকি। এভাবেই চালিয়ে যাও।';
    document.querySelectorAll('.js-stat-note').forEach(el => { el.textContent = note; });

    const stats = {
      total: bn(s.total),
      done: bn(s.done),
      remaining: bn(s.remaining),
      percent: bn(s.percent) + '%'
    };
    document.querySelectorAll('[data-stat]').forEach(el => {
      const key = el.dataset.stat;
      if (key in stats) el.textContent = stats[key];
    });

    document.querySelectorAll('.js-subject-bars').forEach(el => {
      el.innerHTML = SUBJECTS.map(sub => {
        const list = CHAPTERS.filter(c => c.subject === sub.id);
        const d = list.filter(c => chapterDone(c.id)).length;
        const pct = Math.round((d / list.length) * 100);
        return '<div class="sbar sub-' + sub.id + '">' +
          '<span class="sname">' + subjIcon(sub.id) + sub.name + '</span>' +
          '<span class="strack" role="img" aria-label="' + bn(pct) + ' শতাংশ সম্পন্ন"><i style="width:' + pct + '%"></i></span>' +
          '<span class="scount">' + bn(d) + '/' + bn(list.length) + '</span>' +
          '</div>';
      }).join('');
    });
  }

  /* সেভ করো, রুটিন নতুন করে সাজাও, সব পেজের হিসাব ও পেজের নিজের অংশ হালনাগাদ করো
   * reason: 'done' = শুধু একটি অধ্যায়ের টিক বদলেছে, 'plan' = অগ্রাধিকার/ক্রম বদলেছে,
   * 'reset' = সব নতুন করে শুরু। পেজগুলো reason দেখে কম কাজ করতে পারে। */
  function commit(reason, id) {
    saveState();
    if (reason !== 'done') plan = buildPlan();
    renderCommon();
    listeners.forEach(fn => fn(reason || 'plan', id || ''));
  }

  /* রুটিনের একটি নির্দিষ্ট দিনের অংশের টিক (key = taskKey(id, partIndex)) */
  function toggleDone(key) {
    const next = !state.done[key];
    if (next) state.done[key] = true;
    else delete state.done[key];
    commit('done', key);
    return next;
  }

  /* পুরো অধ্যায় একসাথে সম্পন্ন/বাকি (অগ্রাধিকার ও অগ্রগতি পেজের অধ্যায়ভিত্তিক টিক) */
  function toggleChapter(id) {
    const keys = chapterKeys(id);
    if (!keys.length) return false;
    const next = !chapterDone(id);
    keys.forEach(k => { if (next) state.done[k] = true; else delete state.done[k]; });
    commit('done', id);
    return next;
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* কিছু না */ }
    /* একই state অবজেক্টের ভেতরেই বদল করা হয়, যাতে পেজের স্ক্রিপ্টগুলোর ধরা রাখা রেফারেন্সও বৈধ থাকে */
    const base = freshState();
    state.priority = base.priority;
    state.order = base.order;
    state.done = base.done;
    state.filter = base.filter;
    commit('reset');
  }

  /* ---------------- বাইরের পেজের জন্য ---------------- */

  window.Porar = {
    SUBJECTS: SUBJECTS,
    SUBJECT_BY_ID: SUBJECT_BY_ID,
    CHAPTERS: CHAPTERS,
    BY_ID: BY_ID,
    TOTAL_DAYS: TOTAL_DAYS,
    bn: bn,
    esc: esc,
    cssEscape: cssEscape,
    subjIcon: subjIcon,
    ICON: ICON,
    starRow: starRow,
    matchesFilter: matchesFilter,
    get state() { return state; },
    get plan() { return plan; },
    summary: summary,
    save: saveState,
    commit: commit,
    taskKey: taskKey,
    chapterKeys: chapterKeys,
    chapterDone: chapterDone,
    isTaskDone: isTaskDone,
    toggleDone: toggleDone,
    toggleChapter: toggleChapter,
    reset: reset,
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); }
  };

  /* ---------------- নেভবার: হ্যামবার্গার মেনু ও রিসেট ---------------- */

  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navMenu.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'মেনু বন্ধ করো' : 'মেনু খোলো');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      setMenu(!navMenu.classList.contains('is-open'));
    });
    navMenu.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) setMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.navbar')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      setMenu(false);
      const ok = window.confirm('সব অগ্রাধিকার আর সম্পন্নের দাগ মুছে নতুন করে শুরু করবে?');
      if (!ok) return;
      reset();
    });
  }

  /* ---------------- নাম ও স্বাগতম ----------------
   * নাম আলাদা কী-তে জমা থাকে, তাই "শুরু থেকে" চাপলেও নাম আর স্বাগতম মুছে যায় না।
   * নাম না থাকলে সাইটে ঢুকেই জিজ্ঞেস করে; নাম দিলে সব পেজে উপরে স্বাগতম দেখায়। */

  const NAME_KEY = 'porar-plan-name-v1';
  const NAME_MAX = 30;
  let userName = '';

  function cleanName(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, NAME_MAX);
  }

  function loadName() {
    try { return cleanName(localStorage.getItem(NAME_KEY)); } catch (err) { return ''; }
  }

  function storeName(name) {
    try { localStorage.setItem(NAME_KEY, name); } catch (err) { /* স্টোরেজ বন্ধ থাকলে চলবে */ }
  }

  const greetHost = document.getElementById('greet');

  function renderGreet() {
    if (!greetHost) return;
    if (!userName) { greetHost.hidden = true; greetHost.innerHTML = ''; return; }
    greetHost.hidden = false;
    greetHost.innerHTML =
      '<div class="greet-inner">' +
        '<img src="assets/logo.svg" width="34" height="34" alt="">' +
        '<p class="greet-text">হ্যালো <b>' + esc(userName) + '</b>, তোমাকে এখানে স্বাগতম। পড়ালেখা করো, আশা করি ভালো কিছু হবে।</p>' +
        '<button class="greet-edit" type="button" data-greet-edit>নাম বদলাও</button>' +
      '</div>';
  }

  let nameModal = null;
  let nameInput = null;
  let nameError = null;

  function buildNameModal() {
    nameModal = document.createElement('div');
    nameModal.className = 'name-modal';
    nameModal.hidden = true;
    nameModal.innerHTML =
      '<div class="name-card" role="dialog" aria-modal="true" aria-labelledby="nameTitle">' +
        '<img src="assets/logo.svg" width="46" height="46" alt="">' +
        '<h2 id="nameTitle">তোমার নাম কী?</h2>' +
        '<p>নাম দিলে প্রতিবার সাইটে ঢুকলেই তোমাকে নাম ধরে স্বাগতম জানানো হবে।</p>' +
        '<form class="name-form" novalidate>' +
          '<div class="name-field">' +
            '<label for="nameInput">তোমার নাম</label>' +
            '<input id="nameInput" name="name" type="text" maxlength="' + NAME_MAX + '" autocomplete="name" placeholder="যেমন: রাফি" enterkeyhint="done">' +
          '</div>' +
          '<p class="name-error" role="alert"></p>' +
          '<div class="name-actions">' +
            '<button class="btn" type="button" data-name-cancel hidden>বাতিল</button>' +
            '<button class="btn btn-primary" type="submit">শুরু করো</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(nameModal);

    nameInput = nameModal.querySelector('#nameInput');
    nameError = nameModal.querySelector('.name-error');
    const form = nameModal.querySelector('.name-form');
    const cancelBtn = nameModal.querySelector('[data-name-cancel]');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = cleanName(nameInput.value);
      if (!name) {
        nameError.textContent = 'আগে তোমার নাম লেখো।';
        nameInput.focus();
        return;
      }
      userName = name;
      storeName(name);
      closeNameModal();
      renderGreet();
    });

    nameInput.addEventListener('input', function () { nameError.textContent = ''; });
    cancelBtn.addEventListener('click', closeNameModal);

    nameModal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && userName) { e.preventDefault(); closeNameModal(); return; }
      if (e.key === 'Tab') {
        const items = Array.prototype.slice.call(nameModal.querySelectorAll('input, button'))
          .filter(el => !el.hidden && !el.disabled);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    /* modal-এর বাইরে ক্লিক করলে নাম থাকলে বন্ধ হবে, নাম না থাকলে হবে না */
    nameModal.addEventListener('click', function (e) {
      if (e.target === nameModal && userName) closeNameModal();
    });

    nameModal._submitBtn = submitBtn;
  }

  function openNameModal() {
    if (!nameModal) buildNameModal();
    nameModal.hidden = false;
    document.body.classList.add('modal-open');
    nameError.textContent = '';
    nameInput.value = userName;
    nameModal.querySelector('[data-name-cancel]').hidden = !userName;
    nameModal._submitBtn.textContent = userName ? 'সেভ করো' : 'শুরু করো';
    nameInput.focus();
    nameInput.select();
  }

  function closeNameModal() {
    if (!nameModal) return;
    nameModal.hidden = true;
    document.body.classList.remove('modal-open');
  }

  if (greetHost) {
    greetHost.addEventListener('click', function (e) {
      if (e.target.closest('[data-greet-edit]')) openNameModal();
    });
  }

  /* ---------------- শুরু ---------------- */

  renderCommon();

  userName = loadName();
  renderGreet();
  if (!userName) openNameModal();
})();
