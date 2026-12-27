/* অগ্রগতি পেজ — বিষয় ও পত্র অনুযায়ী সম্পন্ন/বাকি অধ্যায়ের হিসাব */
(function () {
  'use strict';

  const P = window.Porar;
  const panels = document.getElementById('subjectPanels');
  if (!P || !panels) return;

  const state = P.state;
  const { bn, esc, cssEscape, subjIcon, ICON, BY_ID } = P;
  const PAPER_LABEL = { 1: '১ম পত্র', 2: '২য় পত্র' };

  function checkRow(c) {
    const done = !!state.done[c.id];
    return '<li class="check-row' + (done ? ' is-done' : '') + '">' +
      '<button class="chip-check" type="button" data-id="' + c.id + '" aria-pressed="' + done + '" aria-label="' +
        esc(c.name) + (done ? ' — বাকি হিসেবে করো' : ' — সম্পন্ন হিসেবে চিহ্নিত করো') + '">' + ICON.check + '</button>' +
      '<span class="check-text">' +
        '<span class="check-name">' + esc(c.name) + '</span>' +
        '<span class="check-meta">অধ্যায় ' + bn(c.no) + ' · ' + bn(c.q) + ' প্রশ্ন' + (c.days > 1 ? ' · ' + bn(c.days) + ' দিন' : '') + '</span>' +
      '</span>' +
      '<span class="pill' + (done ? ' pill-done' : '') + '">' + (done ? 'সম্পন্ন' : 'বাকি') + '</span>' +
    '</li>';
  }

  function panelHTML(sub) {
    const list = P.CHAPTERS.filter(c => c.subject === sub.id);
    const done = list.filter(c => !!state.done[c.id]).length;
    const pct = Math.round((done / list.length) * 100);

    const groups = [1, 2].map(paper => {
      const pl = list.filter(c => c.paper === paper);
      const pd = pl.filter(c => !!state.done[c.id]).length;
      return '<div class="paper-group">' +
        '<h4 class="paper-title">' + PAPER_LABEL[paper] + ' <span>' + bn(pd) + '/' + bn(pl.length) + ' সম্পন্ন</span></h4>' +
        '<ul class="check-list">' + pl.map(checkRow).join('') + '</ul>' +
      '</div>';
    }).join('');

    return '<article class="subject-panel sub-' + sub.id + '">' +
      '<header class="panel-head">' +
        '<div class="panel-title">' + subjIcon(sub.id, 'sicon-lg') +
          '<div><h3>' + sub.name + '</h3><p>' + bn(list.length) + 'টি অধ্যায় · ' + bn(done) + 'টি সম্পন্ন</p></div>' +
        '</div>' +
        '<div class="panel-progress">' +
          '<span class="strack" role="img" aria-label="' + bn(pct) + ' শতাংশ সম্পন্ন"><i style="width:' + pct + '%"></i></span>' +
          '<span class="panel-count">' + bn(done) + '/' + bn(list.length) + '</span>' +
        '</div>' +
      '</header>' +
      '<div class="paper-groups">' + groups + '</div>' +
    '</article>';
  }

  function render() {
    panels.innerHTML = P.SUBJECTS.map(panelHTML).join('');
  }

  panels.addEventListener('click', function (e) {
    const btn = e.target.closest('.chip-check');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!BY_ID.has(id)) return;
    P.toggleDone(id);
    const next = panels.querySelector('.chip-check[data-id="' + cssEscape(id) + '"]');
    if (next) next.focus({ preventScroll: true });
  });

  P.onChange(render);
  render();
})();
