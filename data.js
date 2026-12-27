/*
 * অধ্যায়ের তালিকা, প্রশ্নসংখ্যা ও গুরুত্ব
 * সূত্র: Admission Info-এর "রাবি ভর্তি পরীক্ষা প্রশ্নব্যাংক বিশ্লেষণ" (২০১৩–১৪ থেকে ২০২৩–২৪ সেশন)
 *   stars: 3 = ★★★ (অনেক বেশি প্রশ্ন), 2 = ★★, 1 = ★
 *   q:     ওই অধ্যায় থেকে বিগত সেশনগুলোতে আসা মোট প্রশ্নসংখ্যা
 *   days:  অধ্যায়টি রুটিনে কত দিন ধরে পড়া হবে (না থাকলে ১ দিন)
 *   topics: দিনগুলোতে ভাগ করা টপিকের তালিকা — প্রতিটি দিনের জন্য একটি করে সারি।
 *           রসায়নের যেসব অধ্যায় ১ দিনের বেশি, সেগুলোর টপিক Admission Info-এর
 *           "RU Chemistry Full Paper Analysis" PDF-এর বারবার আসা টপিক অনুযায়ী ভাগ করা হয়েছে।
 */
window.PLAN_DATA = {
  subjects: [
    { id: 'phy',  name: 'পদার্থবিজ্ঞান', color: '#4B8391' },
    { id: 'chem', name: 'রসায়ন',        color: '#C67A4B' },
    { id: 'bio',  name: 'জীববিজ্ঞান',    color: '#5F9A6E' }
  ],
  chapters: [
    /* ---------- পদার্থবিজ্ঞান ১ম পত্র ---------- */
    { id: 'phy1-1',  subject: 'phy', paper: 1, no: 1,  name: 'ভৌত জগৎ ও পরিমাপ', q: 26, stars: 1 },
    { id: 'phy1-2',  subject: 'phy', paper: 1, no: 2,  name: 'ভেক্টর', q: 48, stars: 3 },
    { id: 'phy1-3',  subject: 'phy', paper: 1, no: 3,  name: 'গতিবিদ্যা', q: 36, stars: 3 },
    { id: 'phy1-4',  subject: 'phy', paper: 1, no: 4,  name: 'নিউটনীয় বলবিদ্যা', q: 48, stars: 3 },
    { id: 'phy1-5',  subject: 'phy', paper: 1, no: 5,  name: 'কাজ, শক্তি ও ক্ষমতা', q: 38, stars: 3 },
    { id: 'phy1-6',  subject: 'phy', paper: 1, no: 6,  name: 'মহাকর্ষ ও অভিকর্ষ', q: 30, stars: 2 },
    { id: 'phy1-7',  subject: 'phy', paper: 1, no: 7,  name: 'পদার্থের গাঠনিক ধর্ম', q: 36, stars: 3 },
    { id: 'phy1-8',  subject: 'phy', paper: 1, no: 8,  name: 'পর্যাবৃত্ত গতি', q: 28, stars: 2 },
    { id: 'phy1-9',  subject: 'phy', paper: 1, no: 9,  name: 'তরঙ্গ', q: 25, stars: 1 },
    { id: 'phy1-10', subject: 'phy', paper: 1, no: 10, name: 'আদর্শ গ্যাস ও গ্যাসের গতিতত্ত্ব', q: 36, stars: 3 },

    /* ---------- পদার্থবিজ্ঞান ২য় পত্র ---------- */
    { id: 'phy2-1',  subject: 'phy', paper: 2, no: 1,  name: 'তাপগতিবিদ্যা', q: 39, stars: 3 },
    { id: 'phy2-2',  subject: 'phy', paper: 2, no: 2,  name: 'স্থির তড়িৎ', q: 29, stars: 2 },
    { id: 'phy2-3',  subject: 'phy', paper: 2, no: 3,  name: 'চল তড়িৎ', q: 72, stars: 3, days: 2 },
    { id: 'phy2-4',  subject: 'phy', paper: 2, no: 4,  name: 'তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব', q: 15, stars: 1 },
    { id: 'phy2-5',  subject: 'phy', paper: 2, no: 5,  name: 'তড়িৎ চৌম্বকীয় আবেশ ও পরিবর্তী প্রবাহ', q: 12, stars: 1 },
    { id: 'phy2-6',  subject: 'phy', paper: 2, no: 6,  name: 'জ্যামিতিক আলোকবিজ্ঞান', q: 28, stars: 2 },
    { id: 'phy2-7',  subject: 'phy', paper: 2, no: 7,  name: 'ভৌত আলোকবিজ্ঞান', q: 34, stars: 3 },
    { id: 'phy2-8',  subject: 'phy', paper: 2, no: 8,  name: 'আধুনিক পদার্থবিজ্ঞানের সূচনা', q: 33, stars: 2 },
    { id: 'phy2-9',  subject: 'phy', paper: 2, no: 9,  name: 'পরমাণুর মডেল এবং নিউক্লিয়ার পদার্থবিজ্ঞান', q: 26, stars: 2 },
    { id: 'phy2-10', subject: 'phy', paper: 2, no: 10, name: 'সেমিকন্ডাক্টর ও ইলেকট্রনিক্স', q: 40, stars: 3 },
    { id: 'phy2-11', subject: 'phy', paper: 2, no: 11, name: 'জ্যোতির্বিজ্ঞান', q: 7, stars: 1 },

    /* ---------- রসায়ন ১ম পত্র ---------- */
    { id: 'chem1-1', subject: 'chem', paper: 1, no: 1, name: 'ল্যাবরেটরির নিরাপদ ব্যবহার', q: 8, stars: 1, days: 1 },
    { id: 'chem1-2', subject: 'chem', paper: 1, no: 2, name: 'গুণগত রসায়ন', q: 74, stars: 3, days: 3,
      topics: [
        ['দ্রাব্যতা গুণফল (Ksp) ও অধঃক্ষেপ', 'ইলেকট্রন বিন্যাস ও অযুগ্ম ইলেকট্রন'],
        ['কোয়ান্টাম সংখ্যা ও অরবিটাল', 'বোর মডেল ও হাইড্রোজেন বর্ণালী', 'তড়িৎচুম্বকীয় বিকিরণ'],
        ['তেজস্ক্রিয়তা ও নিউক্লিয়ার বিক্রিয়া', 'আইসোটোপ ও আইসোবার', 'গুণগত বিশ্লেষণ ও রাসায়নিক গণনা']
      ] },
    { id: 'chem1-3', subject: 'chem', paper: 1, no: 3, name: 'মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন', q: 94, stars: 3, days: 3,
      topics: [
        ['যৌগের সংকেত ও প্রচলিত নাম', 'পর্যায়বৃত্ত ধর্ম: আয়নিকরণ শক্তি, তড়িৎঋণাত্মকতা, আকার', 'অক্সাইডের প্রকৃতি'],
        ['সংকররণ ও আণবিক আকৃতি', 'সমযোজী বন্ধন', 'হাইড্রোজেন বন্ধন'],
        ['অবস্থান্তর মৌল ও চৌম্বক ধর্ম', 'ধাতব বন্ধন', 'অধ্যায়ের বাকি টপিক ও রিভিশন']
      ] },
    { id: 'chem1-4', subject: 'chem', paper: 1, no: 4, name: 'রাসায়নিক পরিবর্তন', q: 101, stars: 3, days: 3,
      topics: [
        ['রাসায়নিক ভারসাম্য ও লা শাতেলিয়ারের নীতি', 'Kp–Kc সম্পর্ক', 'তাপোৎপাদী ও তাপহারী বিক্রিয়া'],
        ['অ্যাসিড-ক্ষারের শক্তিমাত্রা', 'pH ও pOH গণনা', 'বাফার দ্রবণ'],
        ['বিক্রিয়ার হার ও ক্রম', 'অধ্যায়ের বাকি টপিক ও রিভিশন']
      ] },
    { id: 'chem1-5', subject: 'chem', paper: 1, no: 5, name: 'কর্মমুখী রসায়ন', q: 12, stars: 1, days: 1 },

    /* ---------- রসায়ন ২য় পত্র ---------- */
    { id: 'chem2-1', subject: 'chem', paper: 2, no: 1, name: 'পরিবেশ রসায়ন', q: 61, stars: 3, days: 3,
      topics: [
        ['আদর্শ গ্যাস সমীকরণ', 'আংশিক চাপ', 'গ্যাসের গতিতত্ত্ব ও rms বেগ'],
        ['পরিবেশ দূষণ: বায়ু ও পানি (BOD/DO, অ্যাসিড বৃষ্টি, ওজোন)'],
        ['লুইস অ্যাসিড-ক্ষার', 'অধ্যায়ের বাকি টপিক ও রিভিশন']
      ] },
    { id: 'chem2-2', subject: 'chem', paper: 2, no: 2, name: 'জৈব রসায়ন', q: 192, stars: 3, days: 4,
      topics: [
        ['অ্যালডিহাইড-কিটোনের বিক্রিয়া ও শনাক্তকরণ', 'IUPAC নামকরণ'],
        ['আইসোমারিজম', 'বেনজিন ও ইলেকট্রোফিলিক প্রতিস্থাপন'],
        ['কার্বোহাইড্রেট ও প্রোটিন', 'SN1 ও SN2 বিক্রিয়া', 'ফেনল'],
        ['কার্বক্সিলিক অ্যাসিড', 'অধ্যায়ের বাকি টপিক ও রিভিশন']
      ] },
    { id: 'chem2-3', subject: 'chem', paper: 2, no: 3, name: 'পরিমাণগত রসায়ন', q: 102, stars: 3, days: 3,
      topics: [
        ['ঘনমাত্রা ও দ্রবণ প্রস্তুত (মোলারিটি, শতকরা)', 'ppm', 'মোল ও অণু-পরমাণুর সংখ্যা'],
        ['জারণ সংখ্যা নির্ণয়', 'জারণ-বিজারণ বিক্রিয়া'],
        ['প্রশমন ও টাইট্রেশন', 'অধ্যায়ের বাকি টপিক ও রিভিশন']
      ] },
    { id: 'chem2-4', subject: 'chem', paper: 2, no: 4, name: 'তড়িৎ রসায়ন', q: 43, stars: 3, days: 1 },
    { id: 'chem2-5', subject: 'chem', paper: 2, no: 5, name: 'অর্থনৈতিক রসায়ন', q: 15, stars: 1, days: 1 },

    /* ---------- জীববিজ্ঞান ১ম পত্র ---------- */
    { id: 'bio1-1',  subject: 'bio', paper: 1, no: 1,  name: 'কোষ ও এর গঠন', q: 83, stars: 3 },
    { id: 'bio1-2',  subject: 'bio', paper: 1, no: 2,  name: 'কোষ বিভাজন', q: 25, stars: 1 },
    { id: 'bio1-3',  subject: 'bio', paper: 1, no: 3,  name: 'কোষের সায়ন', q: 40, stars: 2 },
    { id: 'bio1-4',  subject: 'bio', paper: 1, no: 4,  name: 'অণুজীব', q: 40, stars: 2 },
    { id: 'bio1-5',  subject: 'bio', paper: 1, no: 5,  name: 'শৈবাল ও ছত্রাক', q: 31, stars: 1 },
    { id: 'bio1-6',  subject: 'bio', paper: 1, no: 6,  name: 'প্রোটোফাইটা ও টেরিডোফাইটা', q: 10, stars: 1 },
    { id: 'bio1-7',  subject: 'bio', paper: 1, no: 7,  name: 'নগ্নবীজী ও আবৃতবীজী উদ্ভিদ', q: 25, stars: 1 },
    { id: 'bio1-8',  subject: 'bio', paper: 1, no: 8,  name: 'টিস্যু ও টিস্যুতন্ত্র', q: 35, stars: 1 },
    { id: 'bio1-9',  subject: 'bio', paper: 1, no: 9,  name: 'উদ্ভিদ শারীরতত্ত্ব', q: 83, stars: 3 },
    { id: 'bio1-10', subject: 'bio', paper: 1, no: 10, name: 'উদ্ভিদ প্রজনন', q: 37, stars: 2 },
    { id: 'bio1-11', subject: 'bio', paper: 1, no: 11, name: 'জীবপ্রযুক্তি', q: 53, stars: 3 },
    { id: 'bio1-12', subject: 'bio', paper: 1, no: 12, name: 'জীবের পরিবেশ, বিস্তার ও সংরক্ষণ', q: 12, stars: 1 },

    /* ---------- জীববিজ্ঞান ২য় পত্র ---------- */
    { id: 'bio2-1',  subject: 'bio', paper: 2, no: 1,  name: 'প্রাণীর বিভিন্নতা ও শ্রেণিবিন্যাস', q: 65, stars: 3 },
    { id: 'bio2-2',  subject: 'bio', paper: 2, no: 2,  name: 'প্রাণীর পরিচিতি', q: 54, stars: 3 },
    { id: 'bio2-3',  subject: 'bio', paper: 2, no: 3,  name: 'পরিপাক ও শোষণ', q: 69, stars: 3 },
    { id: 'bio2-4',  subject: 'bio', paper: 2, no: 4,  name: 'রক্ত ও সঞ্চালন', q: 77, stars: 3 },
    { id: 'bio2-5',  subject: 'bio', paper: 2, no: 5,  name: 'শ্বসন ও শ্বাসক্রিয়া', q: 21, stars: 1 },
    { id: 'bio2-6',  subject: 'bio', paper: 2, no: 6,  name: 'বর্জ্য ও নিষ্কাশন', q: 25, stars: 1 },
    { id: 'bio2-7',  subject: 'bio', paper: 2, no: 7,  name: 'চলন ও অঙ্গচালনা', q: 26, stars: 1, days: 2 },
    { id: 'bio2-8',  subject: 'bio', paper: 2, no: 8,  name: 'সমন্বয় ও নিয়ন্ত্রণ', q: 27, stars: 1 },
    { id: 'bio2-9',  subject: 'bio', paper: 2, no: 9,  name: 'মানব জীবনের ধারাবাহিকতা', q: 20, stars: 1, days: 1 },
    { id: 'bio2-10', subject: 'bio', paper: 2, no: 10, name: 'প্রতিরক্ষা (ইমিউনিটি)', q: 22, stars: 1, days: 2 },
    { id: 'bio2-11', subject: 'bio', paper: 2, no: 11, name: 'জিনতত্ত্ব ও বিবর্তন', q: 46, stars: 3 }
  ]
};
