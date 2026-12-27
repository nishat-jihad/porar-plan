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
    /* রসায়নের প্রতিটি অধ্যায় ৩ দিন ধরে, বাকিরা ১ দিন */
    days: c.subject === 'chem' ? 3 : 1
  }));
  const BY_ID = new Map(CHAPTERS.map(c => [c.id, c]));
  const ALL_IDS = CHAPTERS.map(c => c.id);

  const TOTAL_DAYS = 30;     // মোট কত দিনের রুটিন
  const CHEM_DAYS = 3;       // রসায়নের একটি অধ্যায় কত দিন ধরে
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
      if (saved && saved.done) ALL_IDS.forEach(id => { if (saved.done[id]) done[id] = true; });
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
   *  ১. রসায়নের প্রতিটি অধ্যায় ৩ দিন ধরে (১০টি × ৩ = ৩০ দিন) — প্রতিদিনই
   *     ঠিক একটি রসায়নের অধ্যায় থাকে।
   *  ২. পদার্থবিজ্ঞান ও জীববিজ্ঞানের অধ্যায়গুলো এমনভাবে দিনে ভাগ হয় যাতে
   *     প্রতিদিনই অন্তত একটি থাকে, একই দিনে একই বিষয়ের দুটি অধ্যায় না পড়ে
   *     আর পরপর দিনে একই বিষয় একা না আসে। জায়গা থাকলে একদিনে তিন বিষয়ই পড়ে।
   *  ৩. যে বিষয়ের অধ্যায়ের অগ্রাধিকার বেশি, সেটি ওই বিষয়ের আগের দিনে বসে।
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
    const phy = lists.phy;
    const bio = lists.bio;

    /* ১. রসায়ন — একটির পর একটি, প্রতিটি CHEM_DAYS দিন ধরে */
    lists.chem.forEach((c, i) => {
      const start = i * CHEM_DAYS;
      if (start + CHEM_DAYS > D) { overflow.push(c.id); return; }
      for (let d = start; d < start + CHEM_DAYS; d++) {
        days[d].push({ id: c.id, part: { i: d - start + 1, n: CHEM_DAYS } });
      }
    });

    /* ২. পদার্থবিজ্ঞান ও জীববিজ্ঞান — কোন দিনে কোন বিষয় থাকবে */
    const bothCount = Math.min(D, Math.max(0, phy.length + bio.length - D));
    const bothDays = new Set();
    for (let k = 0; k < bothCount; k++) {
      bothDays.add(Math.min(D - 1, Math.floor(((k + 0.5) * D) / bothCount)));
    }
    for (let d = 0; bothDays.size < bothCount && d < D; d++) bothDays.add(d);

    /* বাকি দিনে একটি করে বিষয়, পালা করে — পরপর একই বিষয় আসে না */
    let phyOnly = Math.max(0, phy.length - bothCount);
    let bioOnly = Math.max(0, bio.length - bothCount);
    const phyDays = [];
    const bioDays = [];
    let turn = bioOnly >= phyOnly ? 'bio' : 'phy';
    for (let d = 0; d < D; d++) {
      if (bothDays.has(d)) { phyDays.push(d); bioDays.push(d); continue; }
      if (bioOnly > 0 && (turn === 'bio' || phyOnly === 0)) { bioDays.push(d); bioOnly--; turn = 'phy'; }
      else if (phyOnly > 0) { phyDays.push(d); phyOnly--; turn = 'bio'; }
      else if (bioOnly > 0) { bioDays.push(d); bioOnly--; }
    }

    /* ৩. অগ্রাধিকার ক্রমে অধ্যায়গুলো ওই দিনগুলোতে বসানো */
    phy.forEach((c, i) => {
      const d = phyDays[i];
      if (d === undefined) { overflow.push(c.id); return; }
      days[d].push({ id: c.id, part: null });
    });
    bio.forEach((c, i) => {
      const d = bioDays[i];
      if (d === undefined) { overflow.push(c.id); return; }
      days[d].push({ id: c.id, part: null });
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
    const done = ALL_IDS.filter(id => !!state.done[id]).length;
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
        const d = list.filter(c => state.done[c.id]).length;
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

  function toggleDone(id) {
    const next = !state.done[id];
    if (next) state.done[id] = true;
    else delete state.done[id];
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
    CHEM_DAYS: CHEM_DAYS,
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
    toggleDone: toggleDone,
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
