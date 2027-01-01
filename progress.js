/* অগ্রগতি পেজ — বিষয় ও পত্র অনুযায়ী সম্পন্ন/বাকি অধ্যায়ের হিসাব */
(function () {
  'use strict';

  const P = window.Porar;
  const panels = document.getElementById('subjectPanels');
  if (!P || !panels) return;

  const state = P.state;
  const { bn, esc, cssEscape, subjIcon, ICON, BY_ID, SUBJECT_BY_ID } = P;
  const PAPER_LABEL = { 1: '১ম পত্র', 2: '২য় পত্র' };

  const BY_SUBJECT = {};
  P.SUBJECTS.forEach(sub => {
    BY_SUBJECT[sub.id] = P.CHAPTERS.filter(c => c.subject === sub.id);
  });

  function checkLabel(c, done) {
    return c.name + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো');
  }

  function checkRow(c) {
    const done = P.chapterDone(c.id);
    return '<li class="check-row' + (done ? ' is-done' : '') + '">' +
      '<button class="chip-check" type="button" data-id="' + c.id + '" aria-pressed="' + done + '" aria-label="' +
        esc(checkLabel(c, done)) + '">' + ICON.check + '</button>' +
      '<span class="check-text">' +
        '<span class="check-name">' + esc(c.name) + '</span>' +
        '<span class="check-meta">অধ্যায় ' + bn(c.no) + (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') + '</span>' +
      '</span>' +
      '<span class="pill' + (done ? ' pill-done' : '') + '">' + (done ? 'সম্পন্ন' : 'বাকি') + '</span>' +
    '</li>';
  }

  function countsFor(list) {
    const done = list.filter(c => P.chapterDone(c.id)).length;
    return { done: done, pct: Math.round((done / list.length) * 100) };
  }

  function panelHTML(sub) {
    const list = BY_SUBJECT[sub.id];
    const head = countsFor(list);

    const groups = [1, 2].map(paper => {
      const pl = list.filter(c => c.paper === paper);
      const pd = pl.filter(c => P.chapterDone(c.id)).length;
      return '<div class="paper-group">' +
        '<h4 class="paper-title">' + PAPER_LABEL[paper] + ' <span>' + bn(pd) + '/' + bn(pl.length) + ' সম্পন্ন</span></h4>' +
        '<ul class="check-list">' + pl.map(checkRow).join('') + '</ul>' +
      '</div>';
    }).join('');

    return '<article class="subject-panel sub-' + sub.id + '" data-subject="' + sub.id + '">' +
      '<header class="panel-head">' +
        '<div class="panel-title">' + subjIcon(sub.id, 'sicon-lg') +
          '<div><h3>' + sub.name + '</h3><p>' + bn(list.length) + 'টি অধ্যায় · ' + bn(head.done) + 'টি সম্পন্ন</p></div>' +
        '</div>' +
        '<div class="panel-progress">' +
          '<span class="strack" role="img" aria-label="' + bn(head.pct) + ' শতাংশ সম্পন্ন"><i style="width:' + head.pct + '%"></i></span>' +
          '<span class="panel-count">' + bn(head.done) + '/' + bn(list.length) + '</span>' +
        '</div>' +
      '</header>' +
      '<div class="paper-groups">' + groups + '</div>' +
    '</article>';
  }

  /* প্রতিটি অধ্যায়ের জন্য একটি ঘর; শেষ হলে বিষয়ের রঙে ভরে */
  function renderMap() {
    const map = document.getElementById('chapterMap');
    if (!map) return;
    map.innerHTML = P.SUBJECTS.map(sub => {
      const list = BY_SUBJECT[sub.id];
      const done = countsFor(list).done;
      return '<div class="map-row sub-' + sub.id + '">' +
        '<span class="map-name">' + subjIcon(sub.id) + sub.name + '</span>' +
        '<span class="map-count">' + bn(done) + '/' + bn(list.length) + '</span>' +
        '<span class="map-cells" role="img" aria-label="' + bn(list.length) + 'টির মধ্যে ' + bn(done) + 'টি সম্পন্ন">' +
          list.map(c => '<i' + (P.chapterDone(c.id) ? ' class="on"' : '') + ' title="' + esc(c.name) + '"></i>').join('') +
        '</span></div>';
    }).join('');
  }

  function render() {
    renderMap();
    panels.innerHTML = P.SUBJECTS.map(panelHTML).join('');
  }

  /* একটি বিষয়ের প্যানেলের হিসাব (বার, সংখ্যা, পত্রভিত্তিক গণনা) হালনাগাদ */
  function updatePanel(panel, sub) {
    const list = BY_SUBJECT[sub.id];
    const head = countsFor(list);

    panel.querySelector('.panel-title p').textContent =
      bn(list.length) + 'টি অধ্যায় · ' + bn(head.done) + 'টি সম্পন্ন';
    panel.querySelector('.panel-count').textContent = bn(head.done) + '/' + bn(list.length);

    const track = panel.querySelector('.panel-progress .strack');
    track.setAttribute('aria-label', bn(head.pct) + ' শতাংশ সম্পন্ন');
    track.firstElementChild.style.width = head.pct + '%';

    panel.querySelectorAll('.paper-group').forEach((group, i) => {
      const pl = list.filter(c => c.paper === i + 1);
      const pd = pl.filter(c => P.chapterDone(c.id)).length;
      group.querySelector('.paper-title span').textContent = bn(pd) + '/' + bn(pl.length) + ' সম্পন্ন';
    });
  }

  /* টিক বদলালে পুরো তালিকা আবার না বানিয়ে শুধু সংশ্লিষ্ট সারি ও প্যানেল হালনাগাদ */
  function updateDone(id) {
    const c = BY_ID.get(id);
    if (!c) return;
    renderMap();
    const done = P.chapterDone(id);
    panels.querySelectorAll('.chip-check[data-id="' + cssEscape(id) + '"]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(done));
      btn.setAttribute('aria-label', checkLabel(c, done));
      const row = btn.closest('.check-row');
      row.classList.toggle('is-done', done);
      const pill = row.querySelector('.pill');
      pill.classList.toggle('pill-done', done);
      pill.textContent = done ? 'সম্পন্ন' : 'বাকি';
      const panel = row.closest('.subject-panel');
      if (panel) updatePanel(panel, SUBJECT_BY_ID[c.subject]);
    });
  }

  panels.addEventListener('click', function (e) {
    const btn = e.target.closest('.chip-check');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!BY_ID.has(id)) return;
    P.toggleChapter(id);
    const next = panels.querySelector('.chip-check[data-id="' + cssEscape(id) + '"]');
    if (next) next.focus({ preventScroll: true });
  });

  P.onChange(function (reason, id) {
    if (reason === 'done' && id) { updateDone(id); return; }
    render();
  });
  render();
})();
