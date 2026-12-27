/* অগ্রাধিকার পেজ — অধ্যায় টেনে বা ▲▼ চেপে ৫★ থেকে ১★ ঘরে সরানো */
(function () {
  'use strict';

  const P = window.Porar;
  const els = {
    board: document.getElementById('board'),
    filterBar: document.getElementById('filterBar')
  };
  if (!P || !els.board) return;

  const state = P.state;
  const { bn, esc, cssEscape, subjIcon, ICON, starRow, BY_ID } = P;

  /* ---------------- রেন্ডার ---------------- */

  function renderFilter() {
    if (!els.filterBar) return;
    Array.from(els.filterBar.querySelectorAll('.filter-chip')).forEach(btn => {
      const on = btn.dataset.filter === state.filter;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
  }

  function chipLabel(c, p, done) {
    return c.name + ', ' + c.subjectName + ' ' + c.paperLabel + ', অধ্যায় ' + bn(c.no) +
      ', অগ্রাধিকার ' + bn(p) + ' তারা, ' + (done ? 'সম্পন্ন' : 'বাকি');
  }

  function checkLabel(c, done) {
    return c.name + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো');
  }

  /* টিক বদলালে পুরো বোর্ড আবার না বানিয়ে শুধু কার্ডটি হালনাগাদ */
  function updateDone(id) {
    const c = BY_ID.get(id);
    const done = !!state.done[id];
    const chip = els.board.querySelector('.chip[data-id="' + cssEscape(id) + '"]');
    if (!c || !chip) return;
    chip.classList.toggle('is-done', done);
    chip.setAttribute('aria-label', chipLabel(c, state.priority[id], done));
    const btn = chip.querySelector('.chip-check');
    if (btn) {
      btn.setAttribute('aria-pressed', String(done));
      btn.setAttribute('aria-label', checkLabel(c, done));
    }
  }

  function makeChip(id) {
    const c = BY_ID.get(id);
    const done = !!state.done[id];
    const p = state.priority[id];
    const el = document.createElement('div');
    el.className = 'chip sub-' + c.subject + (done ? ' is-done' : '');
    el.dataset.id = id;
    el.tabIndex = 0;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', chipLabel(c, p, done));
    el.innerHTML =
      '<button class="chip-check" type="button" aria-pressed="' + done + '" aria-label="' +
        esc(c.name) + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো') + '">' + ICON.check + '</button>' +
      '<span class="chip-text">' +
        '<span class="chip-name">' + esc(c.name) + '</span>' +
        '<span class="chip-meta">' + subjIcon(c.subject) + c.subjectName + ' ' + c.paperLabel + ' · অধ্যায় ' + bn(c.no) +
          (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') + '</span>' +
      '</span>' +
      '<span class="chip-tools">' +
        '<button class="chip-move" type="button" data-move="up" aria-label="' + esc(c.name) + ' — অগ্রাধিকার বাড়াও"' + (p >= 5 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
        '<button class="chip-move" type="button" data-move="down" aria-label="' + esc(c.name) + ' — অগ্রাধিকার কমান"' + (p <= 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
        '<span class="grip" title="ধরে টানো" aria-hidden="true">' + ICON.grip + '</span>' +
      '</span>';
    return el;
  }

  function renderBoard() {
    const frag = document.createDocumentFragment();
    for (let p = 5; p >= 1; p--) {
      const ids = state.order.filter(id => state.priority[id] === p && P.matchesFilter(id));

      const lane = document.createElement('div');
      lane.className = 'lane';
      lane.dataset.priority = String(p);
      lane.innerHTML =
        '<div class="lane-head">' +
          '<div class="lane-stars" aria-label="অগ্রাধিকার ' + bn(p) + ' তারা">' + starRow(p) + '</div>' +
          '<span class="lane-count">' + (ids.length ? bn(ids.length) + 'টি অধ্যায়' : 'খালি') + '</span>' +
        '</div>' +
        '<div class="lane-body"></div>';

      const body = lane.querySelector('.lane-body');
      ids.forEach(id => body.appendChild(makeChip(id)));
      frag.appendChild(lane);
    }
    els.board.replaceChildren(frag);
  }

  function focusChip(id, move) {
    const chip = els.board.querySelector('.chip[data-id="' + cssEscape(id) + '"]');
    if (!chip) return;
    if (move) {
      const btn = chip.querySelector('.chip-move[data-move="' + move + '"]:not([disabled])');
      if (btn) { btn.focus({ preventScroll: true }); return; }
    }
    chip.focus({ preventScroll: true });
  }

  /* ---------------- ক্রম ও অগ্রাধিকার বদল ---------------- */

  /* id-কে নতুন অগ্রাধিকার ঘরে বসাও; anchor না থাকলে ঘরের শেষে */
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

    P.commit();
  }

  function stepPriority(id, delta, move) {
    const current = state.priority[id];
    const next = Math.min(5, Math.max(1, current + delta));
    if (next === current) return;
    moveChapter(id, next, null);
    focusChip(id, move);
  }

  function toggleDoneWithFocus(id) {
    P.toggleDone(id);
    const btn = els.board.querySelector('.chip[data-id="' + cssEscape(id) + '"] .chip-check');
    if (btn) btn.focus({ preventScroll: true });
  }

  /* ---------------- টেনে সরানো (Pointer Events: মাউস + টাচ) ---------------- */

  let drag = null;
  let dragRaf = 0;
  const AUTO_SCROLL_EDGE = 84;

  els.board.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const chip = e.target.closest('.chip');
    if (!chip) return;
    if (e.target.closest('.chip-check, .chip-move')) return;

    /* টাচ/পেনে শুধু ডান দিকের হাতল (grip) থেকে টানলে সরবে, নইলে পেজ স্ক্রল হবে */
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
      overLane: null
    };

    try { chip.setPointerCapture(e.pointerId); } catch (err) { /* কিছু না */ }
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onWindowBlur);

    if (e.pointerType === 'mouse') e.preventDefault();
  });

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;

    if (!drag.started) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (dx * dx + dy * dy < 36) return; // ৬ পিক্সেলের কম নড়াচড়া = ক্লিক
      startDrag();
    }
    e.preventDefault();
    positionDrag();
  }

  function startDrag() {
    const chip = drag.chip;
    const rect = chip.getBoundingClientRect();
    drag.started = true;
    drag.offsetX = Math.min(Math.max(drag.startX - rect.left, 0), rect.width);
    drag.offsetY = Math.min(Math.max(drag.startY - rect.top, 0), rect.height);

    const ghost = chip.cloneNode(true);
    ghost.classList.add('chip-ghost');
    ghost.classList.add('sub-' + BY_ID.get(drag.id).subject);
    ghost.removeAttribute('tabindex');
    ghost.removeAttribute('role');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = rect.width + 'px';
    ghost.style.left = (drag.lastX - drag.offsetX) + 'px';
    ghost.style.top = (drag.lastY - drag.offsetY) + 'px';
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
    const y = drag.lastY;
    let dy = 0;
    if (y < AUTO_SCROLL_EDGE) dy = -Math.ceil((AUTO_SCROLL_EDGE - y) / 7);
    else if (y > window.innerHeight - AUTO_SCROLL_EDGE) dy = Math.ceil((y - (window.innerHeight - AUTO_SCROLL_EDGE)) / 7);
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

  function setOverLane(lane) {
    if (drag.overLane === lane) return;
    if (drag.overLane) drag.overLane.classList.remove('is-over');
    drag.overLane = lane;
    if (lane) lane.classList.add('is-over');
  }

  function positionDrag() {
    if (!drag || !drag.started) return;
    drag.ghost.style.left = (drag.lastX - drag.offsetX) + 'px';
    drag.ghost.style.top = (drag.lastY - drag.offsetY) + 'px';

    const under = document.elementFromPoint(drag.lastX, drag.lastY);
    const lane = under && under.closest ? under.closest('.lane') : null;
    setOverLane(lane);
    if (!lane) return; // ঘরের বাইরে — প্লেসহোল্ডার যেখানে আছে সেখানেই থাকুক, লাফাবে না

    const body = lane.querySelector('.lane-body');
    const placeholder = drag.placeholder;

    /* প্লেসহোল্ডার সরিয়ে মাপা হয়, নইলে সেটি জায়গা নিয়ে কার্ডগুলোকে সরিয়ে দেয় আর
       জায়গা বারবার লাফাতে থাকে। সরানো-বসানো একই ফ্রেমে হয়, তাই পর্দায় লাফ দেখা যায় না। */
    if (placeholder.parentNode) placeholder.remove();
    const cards = Array.from(body.querySelectorAll('.chip')).filter(c => !c.classList.contains('is-origin'));
    const index = insertionIndex(cards, drag.lastX, drag.lastY);

    if (index < cards.length) body.insertBefore(placeholder, cards[index]);
    else body.appendChild(placeholder);
  }

  function stopDrag(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('blur', onWindowBlur);
    if (dragRaf) cancelAnimationFrame(dragRaf);
    dragRaf = 0;

    const current = drag;
    drag = null;
    if (!current) return null;

    if (e) {
      try {
        if (current.chip.hasPointerCapture && current.chip.hasPointerCapture(e.pointerId)) {
          current.chip.releasePointerCapture(e.pointerId);
        }
      } catch (err) { /* কিছু না */ }
    }
    if (current.ghost && current.ghost.parentNode) current.ghost.remove();
    document.body.classList.remove('is-dragging');
    current.chip.classList.remove('is-origin');
    if (current.placeholder && current.placeholder.parentNode) current.placeholder.remove();
    if (current.overLane) current.overLane.classList.remove('is-over');
    return current;
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;

    const wasStarted = drag.started;
    const lane = drag.overLane;
    let afterId = null;
    let beforeId = null;
    const placeholder = drag.placeholder;

    /* প্লেসহোল্ডার সরানোর আগেই তার আগের-পরের কার্ড দেখে নাও */
    if (wasStarted && lane && placeholder && placeholder.parentNode) {
      const prev = placeholder.previousElementSibling;
      const next = placeholder.nextElementSibling;
      if (prev && prev.classList.contains('chip') && !prev.classList.contains('is-origin')) afterId = prev.dataset.id;
      if (next && next.classList.contains('chip') && !next.classList.contains('is-origin')) beforeId = next.dataset.id;
    }

    const info = stopDrag(e);
    if (!wasStarted || !info || !lane) return; // শুধু ক্লিক, বা ঘরের বাইরে ছাড়া — কিছু বদলাবে না

    const targetPriority = Number(lane.dataset.priority);
    moveChapter(info.id, targetPriority, afterId ? { afterId: afterId } : (beforeId ? { beforeId: beforeId } : null));
    focusChip(info.id);
  }

  function onPointerCancel(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    stopDrag(e);
  }

  function onWindowBlur() {
    if (drag) stopDrag(null);
  }

  /* ---------------- ক্লিক ও কীবোর্ড ---------------- */

  els.board.addEventListener('click', function (e) {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const id = chip.dataset.id;

    if (e.target.closest('.chip-check')) {
      toggleDoneWithFocus(id);
      return;
    }
    const mv = e.target.closest('.chip-move');
    if (mv && !mv.disabled) {
      stepPriority(id, mv.dataset.move === 'up' ? 1 : -1, mv.dataset.move);
    }
  });

  els.board.addEventListener('keydown', function (e) {
    const chip = e.target.closest('.chip');
    if (!chip || e.target !== chip) return;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleDoneWithFocus(chip.dataset.id);
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const delta = (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? 1 : -1;
    const current = state.priority[chip.dataset.id];
    const next = Math.min(5, Math.max(1, current + delta));
    if (next === current) return;
    moveChapter(chip.dataset.id, next, null);
    focusChip(chip.dataset.id);
  });

  if (els.filterBar) {
    els.filterBar.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      if (state.filter === btn.dataset.filter) return;
      state.filter = btn.dataset.filter;
      P.save();
      renderFilter();
      renderBoard();
    });
  }

  /* ---------------- শুরু ---------------- */

  P.onChange(function (reason, id) {
    if (reason === 'done' && id) { updateDone(id); return; }
    renderFilter();
    renderBoard();
  });

  renderFilter();
  renderBoard();
})();
