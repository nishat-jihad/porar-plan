// যাচাই: ৩০ দিনের হিসাব ঠিক আছে কি না (data.js + app.js-এর নিয়ম অনুযায়ী)
import { readFileSync } from 'fs';

const win = {};
const dataSrc = readFileSync(new URL('../data.js', import.meta.url), 'utf8');
new Function('window', dataSrc)(win);
const DATA = win.PLAN_DATA;

const SUBJECT_BY_ID = Object.fromEntries(DATA.subjects.map(s => [s.id, s]));
const CHAPTERS = DATA.chapters.map(c => ({
  ...c,
  subjectName: SUBJECT_BY_ID[c.subject].name,
  days: Math.max(1, Number(c.days) || 1),
  topics: Array.isArray(c.topics) ? c.topics : null
}));
const BY_ID = new Map(CHAPTERS.map(c => [c.id, c]));
const TOTAL_DAYS = 30, CAP = 3;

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
    sorted.forEach((c, i) => { priority[c.id] = 5 - Math.min(4, Math.floor((i * 5) / sorted.length)); });
  });
  return priority;
}
const priority = defaultPriority();
const SUBJECT_ORDER = { phy: 0, chem: 1, bio: 2 };
const order = CHAPTERS.slice().sort((a, b) =>
  priority[b.id] - priority[a.id] || SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] ||
  a.paper - b.paper || a.no - b.no).map(c => c.id);

/* app.js-এর buildPlan-এর হুবহু নিয়ম */
function buildPlan(order) {
  const days = Array.from({ length: TOTAL_DAYS }, () => []);
  const overflow = [];
  const D = TOTAL_DAYS;
  const lists = { phy: [], chem: [], bio: [] };
  order.forEach(id => { const c = BY_ID.get(id); if (c && lists[c.subject]) lists[c.subject].push(c); });

  let cursor = 0;
  const chemDay = new Set();
  lists.chem.forEach(c => {
    const n = c.days;
    if (cursor + n > D) { overflow.push(c.id); return; }
    for (let k = 0; k < n; k++) {
      const part = n > 1 ? { i: k + 1, n: n, topics: c.topics && c.topics[k] ? c.topics[k] : null } : null;
      days[cursor + k].push({ id: c.id, part });
      chemDay.add(cursor + k);
    }
    cursor += n;
  });

  const streams = { phy: [], bio: [] };
  ['phy', 'bio'].forEach(sub => {
    lists[sub].forEach(c => { for (let k = 0; k < c.days; k++) streams[sub].push({ c, k }); });
  });
  const ip = { phy: 0, bio: 0 };
  const partner = [];
  const chemTotal = chemDay.size;
  const freeTotal = D - chemTotal;
  let bothLeft = streams.phy.length + streams.bio.length - 2 * freeTotal - chemTotal;
  let chemLeft = chemTotal;

  for (let d = 0; d < D; d++) {
    const daysLeft = D - d;
    const free = !chemDay.has(d);
    const rem = sub => streams[sub].length - ip[sub];
    let futureFree = 0;
    for (let x = d + 1; x < D; x++) if (!chemDay.has(x)) futureFree++;

    let takePhy = false, takeBio = false;
    if (free) {
      takePhy = takeBio = true;
    } else {
      const remP = rem('phy'), remB = rem('bio');
      const contP = ip.phy > 0 && ip.phy < streams.phy.length && streams.phy[ip.phy - 1].c === streams.phy[ip.phy].c;
      const contB = ip.bio > 0 && ip.bio < streams.bio.length && streams.bio[ip.bio - 1].c === streams.bio[ip.bio].c;
      const mustP = contP || remP >= daysLeft;
      const mustB = contB || remB >= daysLeft;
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
    } else takePhy = false;
    if (takeBio && ip.bio < streams.bio.length) {
      const u = streams.bio[ip.bio++];
      days[d].push({ id: u.c.id, part: u.c.days > 1 ? { i: u.k + 1, n: u.c.days, topics: null } : null });
    } else takeBio = false;
    partner[d] = takePhy && takeBio ? 'both' : takePhy ? 'phy' : takeBio ? 'bio' : '';
  }

  ['phy', 'bio'].forEach(sub => {
    for (let k = ip[sub]; k < streams[sub].length; k++) overflow.push(streams[sub][k].c.id);
  });

  return { days, overflow };
}

let fail = 0;
const check = (cond, msg) => { if (!cond) { fail++; console.log('FAIL: ' + msg); } };

// ১. ডেটা
const ids = new Set(DATA.chapters.map(c => c.id));
check(ids.size === DATA.chapters.length, 'chapter ids unique');
check(DATA.chapters.length === 54, 'total chapters = 54, got ' + DATA.chapters.length);
const bySubject = {};
DATA.chapters.forEach(c => bySubject[c.subject] = (bySubject[c.subject] || 0) + 1);
console.log('chapters per subject:', bySubject);
check(bySubject.phy === 21 && bySubject.chem === 10 && bySubject.bio === 23, 'subject counts 21/10/23');

// ২. দিনসংখ্যা — ব্যবহারকারীর দেওয়া হিসাব
const expectDays = {
  'chem1-1': 1, 'chem1-2': 3, 'chem1-3': 3, 'chem1-4': 3, 'chem1-5': 1,
  'chem2-1': 3, 'chem2-2': 4, 'chem2-3': 3, 'chem2-4': 1, 'chem2-5': 1,
  'phy2-2': 1, 'phy2-3': 2,
  'bio2-7': 2, 'bio2-9': 1, 'bio2-10': 2
};
Object.entries(expectDays).forEach(([id, d]) => {
  check(BY_ID.get(id).days === d, id + ' days = ' + d + ', got ' + BY_ID.get(id).days);
});
CHAPTERS.forEach(c => check(c.days >= 1, c.id + ' has at least 1 day'));
const sumDays = sub => CHAPTERS.filter(c => c.subject === sub).reduce((s, c) => s + c.days, 0);
const chemDaysTotal = sumDays('chem');
console.log('task-days:', { phy: sumDays('phy'), chem: chemDaysTotal, bio: sumDays('bio') });
check(chemDaysTotal === 23, 'chemistry total days = 23, got ' + chemDaysTotal);
check(chemDaysTotal <= TOTAL_DAYS, 'chemistry fits in 30 days');

// ৩. রসায়নের ১ দিনের বেশি অধ্যায়ে টপিক ভাগ আছে কি না
CHAPTERS.filter(c => c.subject === 'chem' && c.days > 1).forEach(c => {
  check(Array.isArray(c.topics), c.id + ' has topics');
  check(c.topics && c.topics.length === c.days, c.id + ' topics rows = ' + c.days);
  (c.topics || []).forEach((row, i) => {
    check(Array.isArray(row) && row.length > 0, c.id + ' day ' + (i + 1) + ' has topics');
    (row || []).forEach(t => check(typeof t === 'string' && t.trim().length > 0, c.id + ' topic text'));
  });
});

// ৪. প্রাথমিক অগ্রাধিকার বণ্টন
const tierCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
Object.values(priority).forEach(p => tierCount[p]++);
check([1, 2, 3, 4, 5].every(t => tierCount[t] > 0), 'all 5 tiers filled');

function inspect(plan, label, orderUsed) {
  check(plan.overflow.length === 0, label + ': no overflow, got ' + plan.overflow.length);
  const subjOf = e => BY_ID.get(e.id).subject;
  const loads = plan.days.map(d => d.length);
  console.log(label + ' per-day loads:', loads.join(','));
  const subjLine = plan.days.map(d => d.map(subjOf).join('+')).join(' | ');
  console.log(label + ' subjects per day:', subjLine);

  plan.days.forEach((d, i) => {
    const subs = d.map(subjOf);
    check(d.length >= 2 && d.length <= CAP, label + ' day ' + (i + 1) + ' has 2..3 chapters, got ' + d.length);
    check(subs.filter(s => s === 'chem').length <= 1, label + ' day ' + (i + 1) + ' has at most 1 chemistry chapter');
    check(subs.filter(s => s === 'phy').length <= 1 && subs.filter(s => s === 'bio').length <= 1, label + ' day ' + (i + 1) + ' no duplicate subject');
    check(new Set(subs).size >= 2, label + ' day ' + (i + 1) + ' has at least 2 subjects');
    if (!subs.includes('chem')) {
      check(subs.includes('phy') && subs.includes('bio'), label + ' day ' + (i + 1) + ' without chemistry has both phy and bio');
    }
    check(new Set(d.map(e => e.id)).size === d.length, label + ' day ' + (i + 1) + ' no duplicate chapter');

    d.forEach(e => {
      const c = BY_ID.get(e.id);
      if (c.subject === 'chem' && c.days > 1) {
        check(e.part && e.part.n === c.days, label + ' day ' + (i + 1) + ' chem part n for ' + c.id);
        check(e.part && e.part.i >= 1 && e.part.i <= c.days, label + ' day ' + (i + 1) + ' chem part i for ' + c.id);
        check(e.part && Array.isArray(e.part.topics) && e.part.topics.length > 0, label + ' day ' + (i + 1) + ' topics shown for ' + c.id);
      } else if (c.days === 1) {
        check(e.part === null, label + ' day ' + (i + 1) + ' single-day chapter has no part');
      } else {
        check(e.part && e.part.n === c.days, label + ' day ' + (i + 1) + ' part n for ' + c.id);
      }
    });
  });

  // রসায়নের দিনে পরপর একই দুটি বিষয়ের সেট (রসায়ন+ফিজিক্স বা রসায়ন+বায়ো) না আসা
  for (let i = 1; i < plan.days.length; i++) {
    const a = new Set(plan.days[i - 1].map(subjOf));
    const b = new Set(plan.days[i].map(subjOf));
    if (!a.has('chem') || !b.has('chem')) continue;
    check(!(a.size === 2 && b.size === 2 && [...a].sort().join() === [...b].sort().join()),
      label + ' days ' + i + ' & ' + (i + 1) + ' repeat the same two-subject set');
  }

  const threeSubjectDays = plan.days.filter(d => new Set(d.map(subjOf)).size === 3).length;
  console.log(label + ' days with all 3 subjects:', threeSubjectDays, '/ 30');
  check(threeSubjectDays === 10, label + ': 10 days have all three subjects, got ' + threeSubjectDays);
  check(plan.days.filter(d => !d.some(e => subjOf(e) === 'chem')).length === 7, label + ': 7 days without chemistry');

  // প্রতিটি অধ্যায় ঠিক days সংখ্যক দিনে এবং টানা দিনে
  const occ = {};
  plan.days.forEach((d, di) => d.forEach(e => (occ[e.id] = occ[e.id] || []).push(di)));
  CHAPTERS.forEach(c => {
    const o = occ[c.id] || [];
    check(o.length === c.days, label + ': ' + c.id + ' occurs ' + o.length + ' times, expected ' + c.days);
    for (let i = 1; i < o.length; i++) check(o[i] === o[i - 1] + 1, label + ': ' + c.id + ' consecutive days');
  });

  // দেওয়া ক্রম রক্ষিত: আগের অধ্যায়ের অবস্থান পরের অধ্যায়ের চেয়ে আগে
  const firstDay = id => Math.min(...occ[id]);
  ['phy', 'bio', 'chem'].forEach(sub => {
    const seq = orderUsed.filter(id => BY_ID.get(id).subject === sub);
    for (let i = 1; i < seq.length; i++) {
      check(firstDay(seq[i - 1]) <= firstDay(seq[i]), label + ': ' + sub + ' order in days');
    }
  });
}

const reversed = order.slice().reverse();
const bookOrder = order.slice().sort((a, b) =>
  CHAPTERS.findIndex(c => c.id === a) - CHAPTERS.findIndex(c => c.id === b));
inspect(buildPlan(order), 'default', order);
inspect(buildPlan(reversed), 'reverse', reversed);
inspect(buildPlan(bookOrder), 'book-order', bookOrder);

// ৫. অগ্রাধিকার বদলালে (যেমন চল তড়িৎ/চলন ও অঙ্গচালন/প্রতিরক্ষা আগে-পরে হলে) রুটিন ভাঙে না
const shuffled = order.slice();
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = (i * 7 + 3) % (i + 1);
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}
inspect(buildPlan(shuffled), 'shuffled', shuffled);

console.log(fail === 0 ? 'ALL CHECKS PASSED' : fail + ' CHECK(S) FAILED');
process.exit(fail ? 1 : 0);
