/* হোম পেজ — বিষয়ের কার্ডে অগ্রগতির সারসংক্ষেপ */
(function () {
  'use strict';

  const P = window.Porar;
  const host = document.getElementById('subjectCards');
  if (!P || !host) return;

  const state = P.state;
  const { bn, subjIcon } = P;

  function subjectCard(sub) {
    const list = P.CHAPTERS.filter(c => c.subject === sub.id);
    const done = list.filter(c => !!state.done[c.id]).length;
    const pct = Math.round((done / list.length) * 100);
    const p1 = list.filter(c => c.paper === 1);
    const p2 = list.filter(c => c.paper === 2);
    const d1 = p1.filter(c => !!state.done[c.id]).length;
    const d2 = p2.filter(c => !!state.done[c.id]).length;

    return '<article class="subject-card sub-' + sub.id + '">' +
      '<div class="subject-card-head">' + subjIcon(sub.id, 'sicon-lg') +
        '<div><h3>' + sub.name + '</h3><p>' + bn(list.length) + 'টি অধ্যায়</p></div>' +
      '</div>' +
      '<div class="subject-bar">' +
        '<span class="strack" role="img" aria-label="' + bn(pct) + ' শতাংশ সম্পন্ন"><i style="width:' + pct + '%"></i></span>' +
        '<span class="scount">' + bn(done) + '/' + bn(list.length) + '</span>' +
      '</div>' +
      '<p class="subject-papers">১ম পত্র ' + bn(d1) + '/' + bn(p1.length) + ' · ২য় পত্র ' + bn(d2) + '/' + bn(p2.length) + '</p>' +
    '</article>';
  }

  function render() {
    host.innerHTML = P.SUBJECTS.map(subjectCard).join('');
  }

  P.onChange(render);
  render();
})();
