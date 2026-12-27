/* পড়ার প্ল্যান — ৩০ দিনের স্টাডি প্ল্যানার
 * সব হিসাব ব্রাউজারেই চলে। অগ্রাধিকার, সাজানো ক্রম ও সম্পন্নের তথ্য localStorage-এ জমা থাকে।
 */
(function () {
  'use strict';

  const DATA = window.PLAN_DATA;
  const SUBJECTS = DATA.subjects;
  const SUBJECT_BY_ID = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
  const SUBJECT_ORDER = { phy: 0, chem: 1, bio: 2 };

  const CHAPTERS = DATA.chapters.map(c => Object.assign({}, c, {
    subjectName: SUBJECT_BY_ID[c.subject].name,
    paperLabel: c.paper === 1 ? '১ম পত্র' : '২য় পত্র',
    /* রসায়নের প্রতিটি অধ্যায় ৩ দিন ধরে, বাকিরা ১ দিন */
    days: c.subject === 'chem' ? 3 : 1
  }));
  const BY_ID = new Map(CHAPTERS.map(c => [c.id, c]));
  const ALL_IDS = CHAPTERS.map(c => c.id);

  const TOTAL_DAYS = 30;     // মোট কত দিনের রুটিন
  const DAY_CAPACITY = 3;    // একদিনে সর্বোচ্চ কতটি অধ্যায়
  const STORAGE_KEY = 'porar-plan-v1';
  const FILTERS = ['all', 'phy', 'chem', 'bio'];

  /* ---------------- ছোট সহায়ক ---------------- */

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const bn = v => String(v).replace(/\d/g, d => BN_DIGITS[+d]);
  const esc = s => String(s).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
  ));
  const cssEscape = s => (window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'));

  const subjIcon = id => '<svg class="sicon" aria-hidden="true"><use href="#ic-' + id + '"></use></svg>';

  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.6l4.1 4.1L18.6 7.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.1l2.7 5.6 6.1.8-4.5 4.3 1.2 6.1L12 17l-5.5 2.9 1.2-6.1L3.2 9.5l6.1-.8z" fill="currentColor"/></svg>',
    grip: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="1.6"/><circle cx="15" cy="7" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="17" r="1.6"/><circle cx="15" cy="17" r="1.6"/></svg>'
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
  const CHEM_DAYS = 3;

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

  /* ---------------- অবস্থা ও DOM ---------------- */

  let state = loadState();
  let plan = buildPlan();

  const els = {
    board: document.getElementById('board'),
    plan: document.getElementById('plan'),
    planNote: document.getElementById('planNote'),
    subjectBars: document.getElementById('subjectBars'),
    ringProgress: document.getElementById('ringProgress'),
    ringDone: document.getElementById('ringDone'),
    ringTotal: document.getElementById('ringTotal'),
    statNote: document.getElementById('statNote'),
    filterBar: document.getElementById('filterBar'),
    resetBtn: document.getElementById('resetBtn')
  };

  const matchesFilter = id => state.filter === 'all' || BY_ID.get(id).subject === state.filter;
  const isDone = id => !!state.done[id];

  /* ---------------- রেন্ডার: অগ্রগতি ---------------- */

  function renderStats() {
    const total = CHAPTERS.length;
    const done = ALL_IDS.filter(isDone).length;
    const remaining = total - done;

    const radius = 62;
    const circumference = 2 * Math.PI * radius;
    els.ringProgress.style.strokeDasharray = circumference.toFixed(1);
    els.ringProgress.style.strokeDashoffset = (circumference * (1 - done / total)).toFixed(1);
    els.ringProgress.style.opacity = done === 0 ? '0' : '1';
    els.ringDone.textContent = bn(done);
    els.ringTotal.textContent = '/ ' + bn(total);

    if (done === 0) els.statNote.textContent = 'শুরু করতে যেকোনো অধ্যায়ে টিক দাও।';
    else if (remaining === 0) els.statNote.textContent = 'সব অধ্যায় শেষ! এখন শুধু রিভিশন।';
    else els.statNote.textContent = 'আর ' + bn(remaining) + 'টি অধ্যায় বাকি। এভাবেই চালিয়ে যাও।';

    els.subjectBars.innerHTML = SUBJECTS.map(sub => {
      const list = CHAPTERS.filter(c => c.subject === sub.id);
      const d = list.filter(c => isDone(c.id)).length;
      const pct = Math.round((d / list.length) * 100);
      return '<div class="sbar sub-' + sub.id + '">' +
        '<span class="sname">' + subjIcon(sub.id) + sub.name + '</span>' +
        '<span class="strack" role="img" aria-label="' + bn(pct) + ' শতাংশ সম্পন্ন"><i style="width:' + pct + '%"></i></span>' +
        '<span class="scount">' + bn(d) + '/' + bn(list.length) + '</span>' +
        '</div>';
    }).join('');
  }

  /* ---------------- রেন্ডার: ফিল্টার ---------------- */

  function renderFilter() {
    Array.from(els.filterBar.querySelectorAll('.filter-chip')).forEach(btn => {
      const on = btn.dataset.filter === state.filter;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
  }

  /* ---------------- রেন্ডার: অগ্রাধিকার বোর্ড ---------------- */

  function makeChip(id) {
    const c = BY_ID.get(id);
    const done = isDone(id);
    const p = state.priority[id];
    const el = document.createElement('div');
    el.className = 'chip sub-' + c.subject + (done ? ' is-done' : '');
    el.dataset.id = id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label',
      c.name + ', ' + c.subjectName + ' ' + c.paperLabel + ', অধ্যায় ' + bn(c.no) +
      ', অগ্রাধিকার ' + bn(p) + ' তারা, ' + (done ? 'সম্পন্ন' : 'বাকি') +
      '। সরাতে তীর চিহ্ন চাপো।');
    el.innerHTML =
      '<button class="chip-check" type="button" aria-pressed="' + done + '" aria-label="' +
        esc(c.name) + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো') + '">' + ICON.check + '</button>' +
      '<span class="chip-text">' +
        '<span class="chip-name">' + esc(c.name) + '</span>' +
        '<span class="chip-meta">' + subjIcon(c.subject) + c.subjectName + ' ' + c.paperLabel + ' · অধ্যায় ' + bn(c.no) +
          ' · ' + bn(c.q) + ' প্রশ্ন' + (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') + '</span>' +
      '</span>' +
      '<span class="grip" aria-hidden="true">' + ICON.grip + '</span>';
    return el;
  }

  function renderBoard() {
    const frag = document.createDocumentFragment();
    for (let p = 5; p >= 1; p--) {
      const ids = state.order.filter(id => state.priority[id] === p && matchesFilter(id));

      let stars = '';
      for (let i = 1; i <= 5; i++) {
        stars += '<span class="star-wrap ' + (i <= p ? 'on' : 'off') + '">' + ICON.star + '</span>';
      }

      const lane = document.createElement('div');
      lane.className = 'lane';
      lane.dataset.priority = String(p);
      lane.innerHTML =
        '<div class="lane-head">' +
          '<div class="lane-stars" aria-label="অগ্রাধিকার ' + bn(p) + ' তারা">' + stars + '</div>' +
          '<span class="lane-count">' + (ids.length ? bn(ids.length) + 'টি অধ্যায়' : 'খালি') + '</span>' +
        '</div>' +
        '<div class="lane-body"></div>';

      const body = lane.querySelector('.lane-body');
      ids.forEach(id => body.appendChild(makeChip(id)));
      frag.appendChild(lane);
    }
    els.board.replaceChildren(frag);
  }

  /* ---------------- রেন্ডার: ৩০ দিনের রুটিন ---------------- */

  function makeTask(entry) {
    const c = BY_ID.get(entry.id);
    const done = isDone(entry.id);
    const li = document.createElement('li');
    li.className = 'task sub-' + c.subject + (done ? ' is-done' : '');
    li.dataset.id = entry.id;
    li.innerHTML =
      '<button class="task-check" type="button" data-id="' + entry.id + '" aria-pressed="' + done + '" aria-label="' +
        esc(c.name) + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো') + '">' + ICON.check + '</button>' +
      '<span class="task-text">' +
        '<span class="task-name">' + esc(c.name) + '</span>' +
        '<span class="task-meta">' + subjIcon(c.subject) + c.subjectName + ' ' + c.paperLabel + ' · অধ্যায় ' + bn(c.no) +
          (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') +
          (entry.part ? ' <em class="part">দিন ' + bn(entry.part.i) + '/' + bn(entry.part.n) + '</em>' : '') +
        '</span>' +
      '</span>';
    return li;
  }

  function renderPlan() {
    const frag = document.createDocumentFragment();
    let shownDays = 0;

    plan.days.forEach((entries, index) => {
      const list = entries.filter(e => matchesFilter(e.id));
      if (state.filter !== 'all' && list.length === 0) return;
      shownDays++;

      const doneCount = list.filter(e => isDone(e.id)).length;
      const allDone = list.length > 0 && doneCount === list.length;

      const card = document.createElement('article');
      card.className = 'day-card' + (allDone ? ' is-done' : '');
      card.innerHTML =
        '<header class="day-head">' +
          '<span class="day-label"><span class="day-word">দিন</span> <b>' + bn(index + 1) + '</b></span>' +
          '<span class="day-count">' + (list.length ? bn(doneCount) + '/' + bn(list.length) + ' সম্পন্ন' : 'বিশ্রাম') + '</span>' +
        '</header>';

      const ul = document.createElement('ul');
      ul.className = 'tasks';
      list.forEach(e => ul.appendChild(makeTask(e)));
      if (!list.length) {
        const empty = document.createElement('li');
        empty.className = 'task-empty';
        empty.textContent = 'এই দিনে কোনো অধ্যায় নেই।';
        ul.appendChild(empty);
      }
      card.appendChild(ul);
      frag.appendChild(card);
    });

    if (!shownDays) {
      const empty = document.createElement('p');
      empty.className = 'plan-empty';
      empty.textContent = 'এই বিষয়ের কোনো অধ্যায় পাওয়া যায়নি।';
      frag.appendChild(empty);
    }
    els.plan.replaceChildren(frag);

    if (state.filter === 'all') {
      els.planNote.hidden = true;
    } else {
      els.planNote.hidden = false;
      els.planNote.textContent = 'শুধু ' + SUBJECT_BY_ID[state.filter].name +
        '-এর অধ্যায় আছে এমন ' + bn(shownDays) + 'টি দিন দেখানো হচ্ছে।';
    }
  }

  function renderAll() {
    renderStats();
    renderFilter();
    renderBoard();
    renderPlan();
  }

  /* ---------------- সম্পন্ন / বাকি ---------------- */

  function toggleDone(id) {
    const active = document.activeElement;
    const refocusTask = !!(active && active.classList && active.classList.contains('task-check'));

    if (state.done[id]) delete state.done[id];
    else state.done[id] = true;

    saveState();
    renderAll();

    const sel = refocusTask
      ? '.task-check[data-id="' + cssEscape(id) + '"]'
      : '.chip[data-id="' + cssEscape(id) + '"] .chip-check';
    const target = document.querySelector(sel);
    if (target) target.focus({ preventScroll: true });
  }

  /* ---------------- ক্রম ও অগ্রাধিকার বদল ---------------- */

  /* id-কে নতুন অগ্রাধিকার ঘরে বসাও; anchorId-এর পরে (অথবা আগে, অথবা খালি ঘরের শেষে) */
  function moveChapter(id, newPriority, anchor) {
    const order = state.order.filter(x => x !== id);
    let index;

    if (anchor && anchor.afterId) {
      index = order.indexOf(anchor.afterId) + 1;
      if (index === 0) index = order.length;
    } else if (anchor && anchor.beforeId) {
      index = order.indexOf(anchor.beforeId);
      if (index === -1) index = order.length;
    } else {
      index = order.length;
      for (let i = 0; i < order.length; i++) {
        if (state.priority[order[i]] === newPriority) index = i + 1;
      }
    }

    order.splice(index, 0, id);
    state.order = order;
    state.priority[id] = newPriority;

    saveState();
    plan = buildPlan();
    renderAll();
  }

  function moveByKeyboard(id, delta) {
    const current = state.priority[id];
    const next = Math.min(5, Math.max(1, current + delta));
    if (next === current) return;
    moveChapter(id, next, null);
    const chip = els.board.querySelector('.chip[data-id="' + cssEscape(id) + '"]');
    if (chip) chip.focus({ preventScroll: false });
  }

  /* ---------------- টেনে সরানো (মাউস + টাচ, Pointer Events) ---------------- */

  let drag = null;
  let dragRaf = 0;

  els.board.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('.chip-check')) return;

    const chip = e.target.closest('.chip');
    if (!chip) return;

    /* টাচ/পেনে শুধু গ্রিপ থেকে টেনে সরানো যাবে, যাতে স্বাভাবিক স্ক্রল না আটকে যায় */
    if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;

    drag = {
      id: chip.dataset.id,
      chip: chip,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      offsetX: 0,
      offsetY: 0,
      started: false,
      ghost: null,
      placeholder: null,
      slotSize: null
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  });

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;

    if (!drag.started) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (dx * dx + dy * dy < 49) return; // ৭ পিক্সেলের কম নড়াচড়া = ক্লিক
      startDrag(e);
    }
    e.preventDefault();
    positionDrag();
  }

  function startDrag(e) {
    const chip = drag.chip;
    const rect = chip.getBoundingClientRect();
    drag.started = true;
    drag.offsetX = drag.startX - rect.left;
    drag.offsetY = drag.startY - rect.top;
    drag.slotSize = { width: rect.width, height: rect.height };

    const ghost = chip.cloneNode(true);
    ghost.classList.add('chip-ghost');
    ghost.removeAttribute('tabindex');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = rect.width + 'px';
    ghost.style.left = (e.clientX - drag.offsetX) + 'px';
    ghost.style.top = (e.clientY - drag.offsetY) + 'px';
    document.body.appendChild(ghost);
    drag.ghost = ghost;

    const placeholder = document.createElement('div');
    placeholder.className = 'drop-slot';
    placeholder.style.width = rect.width + 'px';
    placeholder.style.height = rect.height + 'px';
    chip.parentNode.insertBefore(placeholder, chip);
    drag.placeholder = placeholder;

    chip.classList.add('is-origin');
    document.body.classList.add('is-dragging');

    dragRaf = requestAnimationFrame(dragLoop);
  }

  /* পর্দার উপরে-নিচে টানলে অটো-স্ক্রল, যাতে লম্বা বোর্ডেও ঘর বদলানো যায় */
  function dragLoop() {
    if (!drag || !drag.started) return;
    const edge = 96;
    const y = drag.lastY;
    let dy = 0;
    if (y < edge) dy = -Math.ceil((edge - y) / 7);
    else if (y > window.innerHeight - edge) dy = Math.ceil((y - (window.innerHeight - edge)) / 7);
    if (dy !== 0) {
      const before = window.scrollY;
      window.scrollBy(0, dy);
      if (window.scrollY !== before) positionDrag();
    }
    dragRaf = requestAnimationFrame(dragLoop);
  }

  /* x, y বিন্দুতে কার্ডগুলোতে ঢোকানোর জায়গা বের করো */
  function insertionIndex(cards, x, y) {
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect();
      if (y < r.top) return i;
      if (y <= r.bottom && x < r.left + r.width / 2) return i;
    }
    return cards.length;
  }

  function positionDrag() {
    if (!drag || !drag.started) return;
    drag.ghost.style.left = (drag.lastX - drag.offsetX) + 'px';
    drag.ghost.style.top = (drag.lastY - drag.offsetY) + 'px';

    const under = document.elementFromPoint(drag.lastX, drag.lastY);
    const lane = under && under.closest ? under.closest('.lane') : null;
    const placeholder = drag.placeholder;

    if (!lane) {
      drag.overLane = null;
      if (placeholder.parentNode) placeholder.remove();
      return;
    }

    drag.overLane = lane;
    const body = lane.querySelector('.lane-body');
    const cards = Array.from(body.querySelectorAll('.chip')).filter(c => !c.classList.contains('is-origin'));
    const index = insertionIndex(cards, drag.lastX, drag.lastY);

    if (index < cards.length) body.insertBefore(placeholder, cards[index]);
    else body.appendChild(placeholder);
  }

  function stopDrag() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    if (dragRaf) cancelAnimationFrame(dragRaf);
    dragRaf = 0;

    const current = drag;
    drag = null;
    if (!current) return;

    if (current.ghost && current.ghost.parentNode) current.ghost.remove();
    document.body.classList.remove('is-dragging');
    current.chip.classList.remove('is-origin');
    if (current.placeholder && current.placeholder.parentNode) current.placeholder.remove();
    return current;
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;

    /* প্লেসহোল্ডার সরানোর আগেই তার আগের-পরের কার্ড দেখে নাও */
    const placeholder = drag.placeholder;
    let afterId = null;
    let beforeId = null;
    if (placeholder && placeholder.parentNode) {
      const prev = placeholder.previousElementSibling;
      const next = placeholder.nextElementSibling;
      if (prev && prev.classList.contains('chip') && !prev.classList.contains('is-origin')) afterId = prev.dataset.id;
      if (next && next.classList.contains('chip') && !next.classList.contains('is-origin')) beforeId = next.dataset.id;
    }

    const wasStarted = drag.started;
    const info = stopDrag();
    if (!wasStarted || !info) return;

    const lane = info.overLane;
    if (!lane) return; // ঘরের বাইরে ছাড়া হয়েছে — কিছু বদলাবে না

    const targetPriority = Number(lane.dataset.priority);
    moveChapter(info.id, targetPriority, afterId ? { afterId: afterId } : (beforeId ? { beforeId: beforeId } : null));

    const chip = els.board.querySelector('.chip[data-id="' + cssEscape(info.id) + '"]');
    if (chip) chip.focus({ preventScroll: true });
  }

  function onPointerCancel(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    stopDrag();
  }

  /* ---------------- অন্যান্য ইভেন্ট ---------------- */

  els.board.addEventListener('click', function (e) {
    const btn = e.target.closest('.chip-check');
    if (!btn) return;
    const chip = btn.closest('.chip');
    if (chip) toggleDone(chip.dataset.id);
  });

  els.board.addEventListener('keydown', function (e) {
    const chip = e.target.closest('.chip');
    if (!chip || e.target.closest('.chip-check')) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleDone(chip.dataset.id);
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const delta = (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? 1 : -1;
    moveByKeyboard(chip.dataset.id, delta);
  });

  els.plan.addEventListener('click', function (e) {
    const btn = e.target.closest('.task-check');
    if (btn) toggleDone(btn.dataset.id);
  });

  els.filterBar.addEventListener('click', function (e) {
    const btn = e.target.closest('.filter-chip');
    if (!btn) return;
    state.filter = btn.dataset.filter;
    saveState();
    renderFilter();
    renderBoard();
    renderPlan();
  });

  els.resetBtn.addEventListener('click', function () {
    const ok = window.confirm('সব অগ্রাধিকার আর সম্পন্নের দাগ মুছে নতুন করে শুরু করবে?');
    if (!ok) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* কিছু না */ }
    state = freshState();
    plan = buildPlan();
    saveState();
    renderAll();
  });

  /* ---------------- হ্যামবার্গার মেনু (মোবাইল) ---------------- */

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

  /* ---------------- শুরু ---------------- */

  renderAll();
})();
