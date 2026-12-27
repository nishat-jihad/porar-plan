/* রুটিন পেজ — ৩০ দিনের অধ্যায়ের তালিকা */
(function () {
  'use strict';

  const P = window.Porar;
  const els = {
    plan: document.getElementById('plan'),
    planNote: document.getElementById('planNote'),
    filterBar: document.getElementById('filterBar')
  };
  if (!P || !els.plan) return;

  const state = P.state;
  const { bn, esc, cssEscape, subjIcon, ICON, BY_ID, SUBJECT_BY_ID } = P;

  function renderFilter() {
    if (!els.filterBar) return;
    Array.from(els.filterBar.querySelectorAll('.filter-chip')).forEach(btn => {
      const on = btn.dataset.filter === state.filter;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
  }

  function checkLabel(c, done) {
    return c.name + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো');
  }

  function makeTask(entry) {
    const c = BY_ID.get(entry.id);
    const partIndex = entry.part ? entry.part.i : 0;
    const key = P.taskKey(entry.id, partIndex);
    const done = !!state.done[key];
    const li = document.createElement('li');
    li.className = 'task sub-' + c.subject + (done ? ' is-done' : '');
    li.dataset.id = entry.id;
    li.dataset.key = key;
    li.innerHTML =
      '<button class="task-check" type="button" data-key="' + esc(key) + '" aria-pressed="' + done + '" aria-label="' +
        esc(checkLabel(c, done)) + '">' + ICON.check + '</button>' +
      '<span class="task-text">' +
        '<span class="task-name">' + esc(c.name) + '</span>' +
        '<span class="task-meta">' + subjIcon(c.subject) + c.subjectName + ' ' + c.paperLabel + ' · অধ্যায় ' + bn(c.no) +
          (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') +
          (entry.part ? ' <em class="part">দিন ' + bn(entry.part.i) + '/' + bn(entry.part.n) + '</em>' : '') +
        '</span>' +
        (entry.part && entry.part.topics && entry.part.topics.length
          ? '<ul class="task-topics">' + entry.part.topics.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>'
          : '') +
      '</span>';
    return li;
  }

  function renderPlan() {
    const frag = document.createDocumentFragment();
    let shownDays = 0;

    P.plan.days.forEach((entries, index) => {
      const list = entries.filter(e => P.matchesFilter(e.id));
      if (state.filter !== 'all' && list.length === 0) return;
      shownDays++;

      const doneCount = list.filter(e => !!state.done[P.taskKey(e.id, e.part ? e.part.i : 0)]).length;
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

    if (els.planNote) {
      if (state.filter === 'all') {
        els.planNote.hidden = true;
      } else {
        els.planNote.hidden = false;
        els.planNote.textContent = 'শুধু ' + SUBJECT_BY_ID[state.filter].name +
          '-এর অধ্যায় আছে এমন ' + bn(shownDays) + 'টি দিন দেখানো হচ্ছে।';
      }
    }
  }

  /* একটি দিনের কার্ডের গণনা ও রঙ হালনাগাদ */
  function updateDayCard(card) {
    const tasks = card.querySelectorAll('.task');
    if (!tasks.length) return;
    let done = 0;
    tasks.forEach(t => { if (t.classList.contains('is-done')) done++; });
    card.classList.toggle('is-done', done === tasks.length);
    const count = card.querySelector('.day-count');
    if (count) count.textContent = bn(done) + '/' + bn(tasks.length) + ' সম্পন্ন';
  }

  /* টিক বদলালে ৩০ দিনের পুরো রুটিন আবার না বানিয়ে শুধু বদলানো সারি ও তাদের দিনের কার্ড হালনাগাদ */
  function updateDone() {
    const cards = new Set();
    els.plan.querySelectorAll('.task').forEach(task => {
      const done = !!state.done[task.dataset.key];
      if (task.classList.contains('is-done') === done) return;
      task.classList.toggle('is-done', done);
      const c = BY_ID.get(task.dataset.id);
      const btn = task.querySelector('.task-check');
      if (btn && c) {
        btn.setAttribute('aria-pressed', String(done));
        btn.setAttribute('aria-label', checkLabel(c, done));
      }
      const card = task.closest('.day-card');
      if (card) cards.add(card);
    });
    cards.forEach(updateDayCard);
  }

  els.plan.addEventListener('click', function (e) {
    const btn = e.target.closest('.task-check');
    if (!btn) return;
    const key = btn.dataset.key;
    P.toggleDone(key);
    const next = els.plan.querySelector('.task-check[data-key="' + cssEscape(key) + '"]');
    if (next) next.focus({ preventScroll: true });
  });

  if (els.filterBar) {
    els.filterBar.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      if (state.filter === btn.dataset.filter) return;
      state.filter = btn.dataset.filter;
      P.save();
      renderFilter();
      renderPlan();
    });
  }

  P.onChange(function (reason, id) {
    if (reason === 'done') { updateDone(); return; }
    renderFilter();
    renderPlan();
  });

  renderFilter();
  renderPlan();
})();
