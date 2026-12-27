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
  days: c.subject === 'chem' ? 3 : 1
}));
const BY_ID = new Map(CHAPTERS.map(c => [c.id, c]));
const TOTAL_DAYS = 30, CAP = 3, CHEM_DAYS = 3;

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
  const phy = lists.phy, bio = lists.bio;

  lists.chem.forEach((c, i) => {
    const start = i * CHEM_DAYS;
    if (start + CHEM_DAYS > D) { overflow.push(c.id); return; }
    for (let d = start; d < start + CHEM_DAYS; d++) days[d].push({ id: c.id, part: { i: d - start + 1, n: CHEM_DAYS } });
  });

  const bothCount = Math.min(D, Math.max(0, phy.length + bio.length - D));
  const bothDays = new Set();
  for (let k = 0; k < bothCount; k++) bothDays.add(Math.min(D - 1, Math.floor(((k + 0.5) * D) / bothCount)));
  for (let d = 0; bothDays.size < bothCount && d < D; d++) bothDays.add(d);

  let phyOnly = Math.max(0, phy.length - bothCount);
  let bioOnly = Math.max(0, bio.length - bothCount);
  const phyDays = [], bioDays = [];
  let turn = bioOnly >= phyOnly ? 'bio' : 'phy';
  for (let d = 0; d < D; d++) {
    if (bothDays.has(d)) { phyDays.push(d); bioDays.push(d); continue; }
    if (bioOnly > 0 && (turn === 'bio' || phyOnly === 0)) { bioDays.push(d); bioOnly--; turn = 'phy'; }
    else if (phyOnly > 0) { phyDays.push(d); phyOnly--; turn = 'bio'; }
    else if (bioOnly > 0) { bioDays.push(d); bioOnly--; }
  }
  phy.forEach((c, i) => { const d = phyDays[i]; if (d === undefined) { overflow.push(c.id); return; } days[d].push({ id: c.id, part: null }); });
  bio.forEach((c, i) => { const d = bioDays[i]; if (d === undefined) { overflow.push(c.id); return; } days[d].push({ id: c.id, part: null }); });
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
CHAPTERS.filter(c => c.subject === 'chem').forEach(c => check(c.days === 3, 'chem 3 days: ' + c.id));
CHAPTERS.filter(c => c.subject !== 'chem').forEach(c => check(c.days === 1, 'non-chem 1 day: ' + c.id));

// ২. প্রাথমিক অগ্রাধিকার বণ্টন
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
    check(subs.filter(s => s === 'chem').length === 1, label + ' day ' + (i + 1) + ' has exactly 1 chemistry chapter');
    check(subs.filter(s => s === 'phy').length <= 1 && subs.filter(s => s === 'bio').length <= 1, label + ' day ' + (i + 1) + ' no duplicate subject');
    check(new Set(subs).size >= 2, label + ' day ' + (i + 1) + ' has at least 2 subjects');
    check(new Set(d.map(e => e.id)).size === d.length, label + ' day ' + (i + 1) + ' no duplicate chapter');
  });

  // পরপর দুই দিনে একই একটি বিষয় একা না আসা
  for (let i = 1; i < plan.days.length; i++) {
    const a = new Set(plan.days[i - 1].map(subjOf));
    const b = new Set(plan.days[i].map(subjOf));
    check(!(a.size === 2 && b.size === 2 && [...a].sort().join() === [...b].sort().join()),
      label + ' days ' + i + ' & ' + (i + 1) + ' repeat the same two-subject set');
  }

  const threeSubjectDays = plan.days.filter(d => new Set(d.map(subjOf)).size === 3).length;
  console.log(label + ' days with all 3 subjects:', threeSubjectDays, '/ 30');
  check(threeSubjectDays === 14, label + ': 14 days have all three subjects, got ' + threeSubjectDays);

  // প্রতিটি অধ্যায় ঠিক days সংখ্যক দিনে, রসায়ন টানা দিনে
  const occ = {};
  plan.days.forEach((d, di) => d.forEach(e => (occ[e.id] = occ[e.id] || []).push(di)));
  CHAPTERS.forEach(c => {
    const o = occ[c.id] || [];
    check(o.length === c.days, label + ': ' + c.id + ' occurs ' + o.length + ' times, expected ' + c.days);
    for (let i = 1; i < o.length; i++) check(o[i] === o[i - 1] + 1, label + ': ' + c.id + ' consecutive days');
  });

  // দেওয়া ক্রম রক্ষিত: আগের দিনের অধ্যায়ের অবস্থান পরের দিনের চেয়ে আগে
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
inspect(buildPlan(reversed), 'reverse', reversed);        // উল্টো ক্রমেও রুটিন তৈরি হয়
inspect(buildPlan(bookOrder), 'book-order', bookOrder);

console.log(fail === 0 ? 'ALL CHECKS PASSED' : fail + ' CHECK(S) FAILED');
process.exit(fail ? 1 : 0);
