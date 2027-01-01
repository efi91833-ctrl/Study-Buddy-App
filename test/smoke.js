/* Headless smoke test for Study Buddy.
 *
 * The app's own <script type="text/babel"> block is far too slow to transpile
 * inside jsdom, so this pre-compiles it with @babel/core and runs the result in
 * a jsdom window that already has React, the question banks, and progress.js.
 * A test hook at the end exports the internals we want to assert on.
 */
const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ── extract + compile the app ───────────────────────────────────────────────
const html = read('index.html');
const OPEN = '<script type="text/babel">';
const i = html.indexOf(OPEN);
const j = html.indexOf('</scr' + 'ipt>', i);
const jsx = html.slice(i + OPEN.length, j);

console.log('compiling app (' + Math.round(jsx.length / 1024) + ' KB of JSX)...');
const t0 = Date.now();
let code;
try {
  code = babel.transformSync(jsx, {
    presets: [[require('@babel/preset-react'), { runtime: 'classic' }]],
    configFile: false, babelrc: false, sourceType: 'script', compact: false,
  }).code;
} catch (e) {
  console.error('COMPILE FAILED:', e.message);
  process.exit(1);
}
console.log('compiled in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's\n');

// ── build a window ──────────────────────────────────────────────────────────
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push('jsdomError: ' + (e.message || e)));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ').slice(0, 200)));

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc,
});
const w = dom.window;
w.fetch = () => Promise.reject(new Error('offline in test'));
// jsdom ships no IndexedDB; the book shelf and photo store use it. Stub it so
// those effects fail quietly instead of taking down the test process.
w.indexedDB = { open: () => ({ onupgradeneeded: null, onsuccess: null, onerror: null }) };
w.addEventListener('unhandledrejection', () => {});
process.on('unhandledRejection', () => {});

function run(src, label) {
  try { w.eval(src); } catch (e) { console.error('EVAL FAILED in ' + label + ': ' + e.message); process.exit(1); }
}

run(read('vendor/react.min.js'), 'react');
run(read('vendor/react-dom.min.js'), 'react-dom');
run(read('progress.js'), 'progress.js');
[
  'histology-questions.js', 'anatomy-questions.js', 'embryo-questions.js',
  'czech-questions.js', 'medinfo-questions.js', 'czechQuestionBanks.js',
  'muscle-bank.js', 'artery-game.js', 'artery-assembly-data.js', 'timeline-data.js',
  'dissection-questions.js', 'brain-atlas-data.js', 'brain-labels.js',
  'brain-mri-quiz-data.js', 'vein-formation-data.js', 'histology-slides-data.js',
  'histology-slide-ids.js', 'hematopoiesis-map-data.js', 'physiology-tf.js', 'physiology-tf-block2.js', 'physiology-formulas.js', 'physiology-ranges.js', 'physiology-glossary.js',
  'genetics-written.js', 'genetics-inheritance.js', 'genetics-flashcards.js', 'genetics-flashcard-pictures.js', 'genetics-flashcard-pictures-2.js', 'genetics-flashcard-pictures-3.js', 'genetics-flashcard-pictures-4.js', 'genetics-flashcard-pictures-5.js', 'genetics-flashcard-pictures-6.js', 'genetics-flashcard-pictures-7.js', 'genetics-flashcard-pictures-8.js',
].forEach(f => run(read(f), f));

// Expose the internals the test needs, then evaluate the app.
run(
  code + '\n;window.__test = { buildExam, poolFor, shuffleOptions, isCorrect, hasAnswer, ' +
  'QUESTION_BANK, dedupeByStem, sessionBreakdown, WEAK_FOCUS_SIZE, ' +
  'ExamScreen, ResultsBanner, WeakAreaCard, QuestionCard, YEARS, ' +
  'isTfSelection, tfGroupByStem, TrueFalseExam, FormulaBuilder, fxCheck, fxPreview, ' +
  'fbCalcCorrect, fbParseNumber, SUBJECT_PAGES, RangesGame, rgGrade, rgMakeScale, physioTermsIn, ' +
  'PhysioAbout, UnitQuestion, RgMapPanel, stemFlagKey, isStemFlagged, flaggedCount, ' +
  'PhysiologySandbox, SANDBOX_URL, PAGE_INSTRUCTIONS, SubjectPage, VhdPinQuiz, vpqGroupData, vpqUnits, VPQ_SECTIONS, VPQ_EXAM_SET, ' +
  'InheritedDiseasesQuiz, idGroup, GeneticsWrittenExam, GeneticsFlashcards, fcTopics, fcBlocks, fcKey, fcInline, fcMixCards, fcMixTitle, FC_FLAGS, fcMigrate, fcLoadMix, fcFront, FcPicture };',
  'app'
);

// ── assertions ──────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : '')); }
};

const T = w.__test;
const P = w.Progress;
const SUBJ = 'Histology';

console.log('=== boot ===');
check('app code evaluated', !!T);
check('progress module present', !!P);
check('question banks loaded', (w.histoExtraExams || []).length > 0,
      'exams=' + (w.histoExtraExams || []).length);

console.log('\n=== progress module ===');
P.reset();
const qA = { id: 'x-1', question: 'What is the mode of 1,1,2?', topic: 'Stats', subtopic: 'Mode' };
const qB = { id: 'x-2', question: 'Define sensitivity.', topic: 'Stats', subtopic: 'Sensitivity' };

check('starts empty', P.summary('T').attempts === 0);
P.record('T', qA, true);
check('records a correct answer', P.summary('T').correct === 1);
check('one correct answer masters the question', P.isMastered('T', qA));
[false, false, false].forEach(() => P.record('T', qB, false));
check('repeated wrong answers do not master', !P.isMastered('T', qB));
check('weak subtopic detected', P.weakAreas('T').some(g => g.name === 'Sensitivity'));
check('strong subtopic not flagged weak', !P.weakAreas('T').some(g => g.name === 'Mode'));
check('weak question outweighs mastered', P.weightFor('T', qB) > P.weightFor('T', qA),
      P.weightFor('T', qB).toFixed(2) + ' vs ' + P.weightFor('T', qA).toFixed(2));
check('progress survives an id change', P.isMastered('T', Object.assign({}, qA, { id: 'zzz' })));
check('a different stem is a different question',
      !P.isMastered('T', Object.assign({}, qA, { question: 'Something else?' })));
P.flush();
check('persisted to localStorage', !!JSON.parse(w.localStorage.getItem('sb_progress_v2') || '{}').subjects.T);

console.log('\n=== exam building ===');
P.reset();
const full = T.buildExam(SUBJ, 0);
check('curated exam returns questions', full.questions.length > 0, 'n=' + full.questions.length);
check('nothing hidden on a fresh subject', full.hidden === 0);
check('exam is not flagged exhausted', !full.exhausted);

// master half the exam, rebuild, and confirm those drop out
const half = full.questions.slice(0, Math.floor(full.questions.length / 2));
half.forEach(q => P.record(SUBJ, q, true));
const after = T.buildExam(SUBJ, 0);
check('mastered questions are excluded',
      after.questions.length === full.questions.length - half.length,
      `${after.questions.length} left of ${full.questions.length}, mastered ${half.length}`);
check('hidden count reported', after.hidden === half.length, 'hidden=' + after.hidden);
const stillThere = after.questions.filter(q => half.some(h => h.id === q.id));
check('no mastered question reappears', stillThere.length === 0, stillThere.length + ' leaked');

// master everything -> falls back to the full set rather than an empty screen
full.questions.forEach(q => P.record(SUBJ, q, true));
const exhausted = T.buildExam(SUBJ, 0);
check('all-mastered falls back to full set', exhausted.exhausted && exhausted.questions.length === full.questions.length);

console.log('\n=== weak-area targeting ===');
P.reset();
const pool = T.poolFor(SUBJ, 'weak');
check('subject pool is deduped', pool.length === T.dedupeByStem(pool).length);
/* Mark a decent slice of the pool as consistently wrong and the rest as
 * consistently right, then confirm the draw leans toward the wrong ones.
 * Averaged over several builds because the draw is deliberately random. */
const wrongSet = new Set(pool.filter((_, i) => i % 10 === 0).map(q => q.id));   // 10% of the pool
pool.forEach(q => {
  const bad = wrongSet.has(q.id);
  P.record(SUBJ, q, !bad);
  if (bad) P.record(SUBJ, q, false);
});
const weakExam = T.buildExam(SUBJ, 'weak');
check('weak exam is capped at WEAK_FOCUS_SIZE', weakExam.questions.length <= T.WEAK_FOCUS_SIZE,
      'n=' + weakExam.questions.length);
check('weak exam is flagged focused', weakExam.focused === true);

let drawn = 0, total = 0;
for (let k = 0; k < 20; k++) {
  const e = T.buildExam(SUBJ, 'weak');
  drawn += e.questions.filter(q => wrongSet.has(q.id)).length;
  total += e.questions.length;
}
const share = drawn / total;                       // observed
const chance = wrongSet.size / pool.length;        // ~0.10 if selection were uniform
check('weak questions dominate the draw', share > chance * 3,
      `${(share * 100).toFixed(0)}% of drawn questions were weak vs ${(chance * 100).toFixed(0)}% by chance`);
check('correctly-answered questions are largely excluded', share > 0.5,
      `${(share * 100).toFixed(0)}% weak`);

console.log('\n=== option shuffling ===');
const sample = { A: 'alpha', B: 'beta', C: 'gamma', D: 'delta' };
const orders = new Set();
for (let k = 0; k < 200; k++) orders.add(T.shuffleOptions(sample).map(o => o.letter).join(''));
check('order actually varies', orders.size > 1, orders.size + ' distinct orders seen');
const one = T.shuffleOptions(sample);
check('all options survive the shuffle', one.length === 4);
check('display labels are positional A-D', one.map(o => o.label).join('') === 'ABCD');
check('original letters preserved for scoring',
      one.map(o => o.letter).sort().join('') === 'ABCD');
check('text stays attached to its original letter',
      one.every(o => o.text === sample[o.letter]));

console.log('\n=== scoring ===');
const q = { id: 'z', question: 'q', correct: 'C', options: sample };
check('correct answer scores', T.isCorrect(q, 'C'));
check('wrong answer does not', !T.isCorrect(q, 'A'));
check('unanswered is not an answer', !T.hasAnswer(undefined) && !T.hasAnswer([]));
check('multi-select needs the exact set',
      T.isCorrect({ correct: ['A', 'B'] }, ['B', 'A']) && !T.isCorrect({ correct: ['A', 'B'] }, ['A']));

console.log('\n=== skipped questions are neutral ===');
P.reset();
const qs = T.buildExam(SUBJ, 0).questions.slice(0, 4);
const answers = {};
answers[qs[0].id] = qs[0].correct;                                  // right
answers[qs[1].id] = qs[1].correct === 'A' ? 'B' : 'A';              // wrong
// qs[2], qs[3] left unanswered
const res = P.recordExam(SUBJ, 'unit test', qs, answers, { isCorrect: T.isCorrect, hasAnswer: T.hasAnswer });
check('only answered questions counted', res.answered === 2, JSON.stringify(res));
check('skipped questions reported', res.skipped === 2);
check('skipped question has no record', !P.recordFor(SUBJ, qs[2]));
check('skipped question is not marked wrong', P.summary(SUBJ).attempts === 2);
check('exam history written', P.history(SUBJ).length === 1);

console.log('\n=== results breakdown ===');
const bd = T.sessionBreakdown(qs, answers);
check('breakdown covers answered questions only',
      bd.reduce((s, g) => s + g.n, 0) === 2, JSON.stringify(bd.map(g => [g.name, g.n])));
check('breakdown sorted worst first', bd.length < 2 || bd[0].accuracy <= bd[bd.length - 1].accuracy);

console.log('\n=== physiology true/false ===');
P.reset();
const PH = 'Physiology';
const phys = T.QUESTION_BANK[PH];
check('Physiology subject exists', !!phys);
check('Physiology filed under 2nd Year', T.YEARS.some(y => y.name === '2nd Year' && y.subjects.includes(PH)));
check('whole block tests first: "1st - Block Test" and "2nd - Block Test"',
      phys.exams.slice(0, 2).map(e => e.name + ':' + e.type).join(',') === '1st - Block Test:tf,2nd - Block Test:tf');
check('every Physiology exam is True/False', phys.exams.every(e => e.type === 'tf'));
const parts = phys.exams.filter(e => e.part);
check('five subject exams (2 in block 1, 3 in block 2), marked as parts',
      parts.map(e => e.name).join('|') === '1st Block · Blood pressure & heart|1st Block · Blood & coagulation|2nd Block · Membrane potential|2nd Block · Respiration|2nd Block · Simulation',
      parts.map(e => e.name).join('|'));
const stemCount = e => T.tfGroupByStem(e.questions).length;
check('1st block subjects add up to the whole block (119 stems)',
      parts.slice(0, 2).reduce((n, e) => n + stemCount(e), 0) === 119 && parts.slice(0, 2).reduce((n, e) => n + e.questions.length, 0) === phys.exams[0].questions.length);
check('2nd block subjects add up to the whole block (140 stems: MP 43, Respiration 63, Simulation 34)',
      parts.slice(2).map(stemCount).join() === '43,63,34' && parts.slice(2).reduce((n, e) => n + e.questions.length, 0) === phys.exams[1].questions.length);
check('each subject exam holds only its own topic', parts.every(e => new Set(e.questions.map(q => q.topic)).size === 1));
check('subject exams route to the True/False screen', parts.every(e => T.isTfSelection(PH, phys.exams.indexOf(e))));
const DR_ABC_MOVED = [104, 105, 117, 118, 122, 124];
check('1st - Block Test holds 119 questions in order (1-125 without the 6 DR ABC ones, which moved to block 2)',
      T.tfGroupByStem(phys.exams[0].questions).map(g => g.num).join() === Array.from({ length: 125 }, (_, k) => k + 1).filter(n => !DR_ABC_MOVED.includes(n)).join());
const pg = T.SUBJECT_PAGES.Physiology.groups;
check('subject page has one tab per block, whole test first, then its subjects',
      pg.map(g => g.label).join() === '1st Block Test,2nd Block Test'
      && pg[0].names.join('|') === '1st - Block Test|1st Block · Blood pressure & heart|1st Block · Blood & coagulation'
      && pg[1].names.join('|') === '2nd - Block Test|2nd Block · Membrane potential|2nd Block · Respiration|2nd Block · Simulation'
      && pg.every(g => g.names.every(n => phys.exams.some(e => e.name === n))));
const allSt = phys.exams[0].questions;
check('two topics tagged in block 1 (Blood, Cardiovascular); no DR ABC', [...new Set(allSt.map(q => q.topic))].sort().join() === 'Blood,Cardiovascular');
check('601 statements across 119 stems', allSt.length === 601 && T.tfGroupByStem(allSt).length === 119,
      allSt.length + ' / ' + T.tfGroupByStem(allSt).length);
const norm = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
check('every statement has a unique progress key', new Set(allSt.map(q => norm(q.question))).size === allSt.length);
check('every statement is topic/subtopic tagged', allSt.every(q => q.topic && q.subtopic));
check('every statement is scored', allSt.every(q => q.correct));
check('Q94 now scored from the empty professor key (all false)', allSt.filter(q => q.stemNum === 94).every(q => q.correct === 'F'));

// ── 2nd block (physiology-tf-block2.js) ──
const b2 = phys.exams[1].questions;
const b2Groups = T.tfGroupByStem(b2);
check('2nd - Block Test holds 140 stems numbered 201-340 in order',
      b2Groups.map(g => g.num).join() === Array.from({ length: 140 }, (_, k) => k + 201).join());
check('2nd block: 656 statements, every one scored', b2.length === 656 && b2.every(q => q.correct), b2.length);
check('2nd block: only its three subjects as topics', [...new Set(b2.map(q => q.topic))].sort().join() === 'Membrane potential,Respiration,Simulation');
check('2nd block: membrane potential and respiration topics present',
      ['Membrane potential', 'Respiration'].every(t => b2.some(q => q.topic === t)));
check('2nd block: every statement has an explanation', b2.every(q => q.explanation));
check('2nd block: unique progress keys inside the block', new Set(b2.map(q => norm(q.question))).size === b2.length);
const b1Stems = new Set(allSt.map(q => q.stem));
check('2nd block: 14 stems shared word for word with block 1 (shared progress)',
      b2Groups.filter(g => b1Stems.has(g.stem)).length === 14);
const drAbc = ['Condition assessment (triage)', 'Hypotension & bradycardia', 'Perfusion assessment', 'SBAR communication'];
check('DR ABC questions live only in block 2, under Simulation, with no pointer back to block 1',
      b2Groups.filter(g => drAbc.includes(g.subtopic)).length === 6
      && b2Groups.filter(g => drAbc.includes(g.subtopic)).every(g => g.topic === 'Simulation' && !/1st Block Test/.test(g.note || ''))
      && !allSt.some(q => drAbc.includes(q.subtopic)));
check('2nd block: no stem appears twice inside the block', new Set(b2Groups.map(g => g.stem.toLowerCase())).size === b2Groups.length);
check('2nd block: no stem number collides with block 1', b2Groups.every(g => g.num > 200));
const litStem = g => /^Student notes/.test(g.ref) || ['ID 710', 'ID 1972', 'ID 4821', 'ID 1630', 'ID 4574'].includes(g.ref) || g.stem === 'Membrane potential:';
check('2nd block: every answer not taken from the professor\'s photos says it is literature-based',
      b2Groups.filter(litStem).length === 58 && b2Groups.filter(litStem).every(g => /literature \(Guyton & Hall\), not on the provided images|from the literature \(Guyton & Hall\), not from the provided images/.test(g.note || '')));
check('2nd block: explanations that follow the professor\'s key over the textbook are marked', b2.filter(q => /Source: the professor's key, not Guyton & Hall/.test(q.explanation)).length === 15);
check('all-questions pool dedupes the shared stems (125 + 120 stems)',
      T.tfGroupByStem(T.poolFor(PH, 'all')).length === 245, T.tfGroupByStem(T.poolFor(PH, 'all')).length);
check('T/F routing: 2nd block test', T.isTfSelection(PH, 1));
check('T/F routing: block test', T.isTfSelection(PH, 0) && T.isTfSelection(PH, 'weak'));
check('T/F routing: weak-area session', T.isTfSelection(PH, 'weak'));
check('T/F routing leaves other subjects alone', !T.isTfSelection(SUBJ, 0) && !T.isTfSelection(SUBJ, 'weak'));
const blood = T.buildExam(PH, 0).questions;
const firstStem = blood.filter(q => q.stemNum === blood[0].stemNum);
const tfAns = {};
firstStem.forEach((q, k) => { tfAns[q.id] = k === 0 ? (q.correct === 'T' ? 'F' : 'T') : q.correct; });
const tfRes = P.recordExam(PH, 'tf test', firstStem, tfAns, { isCorrect: T.isCorrect, hasAnswer: T.hasAnswer });
check('per-statement scoring', tfRes.answered === firstStem.length && tfRes.correct === firstStem.length - 1, JSON.stringify(tfRes));
const bloodAfter = T.buildExam(PH, 0).questions;
check('correct statements are hidden next time, wrong one stays',
      bloodAfter.length === blood.length - (firstStem.length - 1) && bloodAfter.some(q => q.id === firstStem[0].id));
const bloodAll = T.buildExam(PH, 0, { includeMastered: true });
check('"All questions" keeps the correctly answered statements',
      bloodAll.questions.length === blood.length && bloodAll.hidden === 0 && !bloodAll.exhausted);
check('"All questions" leaves weak-area sessions alone',
      T.buildExam(PH, 'weak', { includeMastered: true }).focused);
check('weak areas tracked by subtopic', P.weakAreas(PH).length === 0 && P.summary(PH).attempts === firstStem.length);

console.log('\n=== physiology flags ===');
const q5 = T.tfGroupByStem(phys.exams[0].questions).find(g => g.num === 5);
check('nothing flagged at start', T.flaggedCount(PH) === 0 && T.poolFor(PH, 'flagged').length === 0);
P.setFlag(PH, T.stemFlagKey(q5.stem), true);
check('flagging a question counts it once', T.flaggedCount(PH) === 1 && T.isStemFlagged(PH, q5.stem));
check('flagged pool holds all statements of that question',
      T.poolFor(PH, 'flagged').length === q5.items.length && T.poolFor(PH, 'flagged').every(s => s.stemNum === 5));
check('flag is saved to storage straight away', /"flags"/.test(w.localStorage.getItem('sb_progress_v2') || ''));
q5.items.forEach(s => s.correct && P.record(PH, s, true));
const fb = T.buildExam(PH, 'flagged');
check('flagged session shows the question even when mastered', fb.flagged && fb.questions.length === q5.items.length);
P.reset(PH);
check('resetting progress keeps flags', T.flaggedCount(PH) === 1);
check('flagged session opens the True/False screen', T.isTfSelection(PH, 'flagged'));
check('export includes flags', /"flags"/.test(P.exportData()));

console.log('\n=== formula builder ===');
const FB = w.PHYSIO_FORMULAS || [];
check('formula data loaded', FB.length === 20, 'n=' + FB.length);
const fx = (id, t) => T.fxCheck(byIdF[id], t).status;
const byIdF = Object.fromEntries(FB.map(f => [f.id, f]));
check('every formula accepts its own reference forms', FB.every(f => f.refs.every(r => T.fxCheck(f, f.target + ' = ' + r.expr).status === 'ok')));
check('typed formula: any order and spelling', fx('co', 'CO = HR × SV') === 'ok' && fx('co', 'Q = SV HR') === 'ok' && fx('flow', 'Q = dP/R') === 'ok');
check('typed formula: rearranged and name in words', fx('flow', 'ΔP = F × R') === 'ok' && fx('co', 'Cardiac output = SV × HR') === 'ok');
check('typed formula: both MAP forms and mixed forms', fx('map', 'MAP = DP + ⅓PP') === 'ok' && fx('map', 'MAP = 0.6 DP + 0.4 SP') === 'ok' && fx('map', 'MAP = (SP + 2DP)/3') === 'ok');
check('typed formula: Poiseuille with implicit multiplication', fx('pois', 'F = πΔPr⁴/(8ηl)') === 'ok');
check('typed formula: wrong answers rejected', fx('flow', 'F = ΔP × R') === 'wrong' && fx('sv', 'SV = ESV − EDV') === 'wrong' && fx('map', 'MAP = (SP + DP)/2') === 'wrong');
check('typed formula: identities rejected', fx('flow', 'F = F') === 'wrong');
check('typed formula: missing constant is "close"', fx('mcv', 'MCV = Hct/RBC') === 'close');
check('typed formula: unreadable input is not graded', fx('co', 'CO = SV × (HR') === 'error');
check('typed formula: brackets matter', fx('tpr', 'TPR = MAP − RAP/CO') === 'wrong' && fx('tpr', 'TPR = (MAP − RAP)/CO') === 'ok');
check('preview shows how the text was read', T.fxPreview('Q = πΔPr^4/(8ηl)').text === 'Q = π × ΔP × r⁴ ÷ (8 × η × l)');
check('calc answers graded by range', FB.every(f => f.calcs.every(c => T.fbCalcCorrect(c, c.accept[0]) && !T.fbCalcCorrect(c, c.accept[1] * 1.5 + 1))));
check('comma decimals parsed', T.fbParseNumber('5,04') === 5.04);
check('Formula Builder is a Physiology tool', T.SUBJECT_PAGES.Physiology.tools().some(t => t.type === 'formula_builder'));

console.log('\n=== ranges game ===');
const RG = w.PHYSIO_RANGES || {};
check('range data loaded', (RG.labs || []).length === 37 && (RG.map || []).length === 12);
check('every range has lo < hi and a source', RG.labs.every(it => it.lo < it.hi && it.source));
const na = RG.labs.find(it => it.id === 'na');
check('exact range is spot on', T.rgGrade(na, 135, 145) === 'spot');
check('slightly off is still spot on', T.rgGrade(na, 134, 146) === 'spot');
check('a few units off is close', T.rgGrade(na, 132, 148) === 'close');
check('far off is off', T.rgGrade(na, 120, 160) === 'off');
const pha = RG.labs.find(it => it.id === 'ph_a');
check('both arterial pH ranges accepted', T.rgGrade(pha, 7.35, 7.45) === 'spot' && T.rgGrade(pha, 7.25, 7.45) === 'spot');
let scaleOk = true, centers = new Set();
for (let k = 0; k < 40; k++) RG.labs.forEach(it => {
  const sc = T.rgMakeScale(it);
  if (!(sc.min <= it.lo && sc.max >= it.hi)) scaleOk = false;
  if (it.floor != null && sc.min < it.floor) scaleOk = false;
  if (it.ceil != null && sc.max > it.ceil) scaleOk = false;
  if (it.id === 'na') centers.add(sc.min);
});
check('scale always contains the normal range and respects limits', scaleOk);
check('scale position varies between rounds', centers.size > 2, 'distinct mins ' + centers.size);
check('every map location has a range or a single value', RG.map.every(n => n.range || n.mean));
check('map range ends contain their own value', RG.map.filter(n => n.range).every(n =>
  ['low', 'high'].every(k => n.range[k].accept[0] <= n.range[k].value && n.range[k].value <= n.range[k].accept[1])));
check('at least 9 map locations ask for a range', RG.map.filter(n => n.range).length >= 9);
check('map uses the two OpenStax figures with credits', (RG.mapImages || []).length === 2 && RG.mapImages.every(i => /OpenStax/.test(i.credit) && i.src && i.w && i.h));
check('every map location has a hotspot on a figure, inside the image', RG.map.every(n => n.spots.length &&
  n.spots.every(sp => RG.mapImages.some(i => i.id === sp.img) && sp.x > 0 && sp.x < 100 && sp.y > 0 && sp.y < 100)));

console.log('\n=== units + glossary ===');
const GL = w.PHYSIO_GLOSSARY || {};
const unitOk = it => Array.isArray(it.units) && it.units.length === 4 && new Set(it.units).size === 4;
check('every range has 4 unit options, correct one matches', RG.labs.every(it => unitOk(it) && it.units[0] === (it.unit || 'no unit')));
check('every map location has unit options (mmHg first)', RG.map.every(n => unitOk(n) && n.units[0] === 'mmHg'));
check('every formula has unit options', (w.PHYSIO_FORMULAS || []).every(unitOk));
const allTerms = [...RG.labs, ...RG.map, ...(w.PHYSIO_FORMULAS || [])].flatMap(x => x.terms || []);
check('every linked term exists in the glossary', allTerms.length > 50 && allTerms.every(t => GL[t]), allTerms.filter(t => !GL[t]).join());
check('every glossary entry explains meaning, importance and difference', Object.values(GL).every(e => e.full && e.why && e.vs));
check('abbreviations found in T/F text', T.physioTermsIn('To calculate MCHC, which data are useful? INR and aPTT').join() .includes('MCHC')
      && T.physioTermsIn('INR and aPTT').length === 2);
check('MCH does not match inside MCHC', !T.physioTermsIn('MCHC only').includes('MCH'));
check('CO does not match CO2', !T.physioTermsIn('O2 and CO2 transport').includes('CO'));
check('Ranges is a Physiology tool', T.SUBJECT_PAGES.Physiology.tools().some(t => t.type === 'ranges_game'));

// Physiology Sandbox: a separate page (ES modules + 3D data) opened in a frame
check('Physiology Sandbox is a Physiology tool', T.SUBJECT_PAGES.Physiology.tools().some(t => t.type === 'physiology_sandbox'));
check('Physiology Sandbox has instructions', (T.PAGE_INSTRUCTIONS.physiology_sandbox || {}).steps?.length >= 3);

// Dissection Pin Quiz: VH Dissector pin data, grouped into the menu sections
// ── Genetics: Inherited Diseases test ──
{
  const ID = w.INHERITED_DISEASES;
  const L = ID ? ID.list : [];
  check('Inherited Diseases data loaded (59 diseases)', L.length === 59, L.length);
  check('every disease has a mode, a count and its three texts', L.every(d => ID.order.includes(d.mode) && Number.isInteger(d.repeated) && d.repeated >= 0 &&
    d.what.length > 20 && d.effects.length > 10 && d.frequency.length > 10 && d.about === undefined));
  check('disease ids are unique', new Set(L.map(d => d.id)).size === L.length);
  check('mode counts are 23/25/9/2', ['AD', 'AR', 'XR', 'XD'].map(m => L.filter(d => d.mode === m).length).join('/') === '23/25/9/2');
  check('groups are 30 repeated more / 29 repeated less', T.idGroup(L, 'more').length === 30 && T.idGroup(L, 'less').length === 29);
  /* flags, mistakes and the round in progress are stored under these ids */
  const OLD = 'achondroplasia brachydactyly dentinogenesis-imperfecta familial-adenomatous-polyposis familial-hypercholesterolemia huntington-disease hereditary-non-polyposis-colorectal-cancer marfan-syndrome neurofibromatosis polycystic-kidney-disease-adult polydactyly retinoblastoma von-hippel-lindau adrenogenital-syndrome albinism cystic-fibrosis microcephaly phenylketonuria sickle-cell-anemia agammaglobulinemia becker-muscular-dystrophy color-blindness duchenne-muscular-dystrophy hemophilia-a hemophilia-b incontinentia-pigmenti vitamin-d-resistant-rachitis'.split(' ');
  const gone = OLD.filter(x => !L.some(d => d.id === 'inh-' + x));
  check('the 27 original disease ids still exist (saved flags keep working)', OLD.length === 27 && !gone.length, gone.join(' '));
  check('Inherited Diseases is a Genetics tool', T.SUBJECT_PAGES.Genetics.tools().some(t => t.type === 'inherited_diseases'));
  check('Inherited Diseases has instructions', (T.PAGE_INSTRUCTIONS.inherited_diseases || {}).steps?.length >= 3);
  check('Genetics has no A/B/C/D banks', T.QUESTION_BANK.Genetics.exams.length === 0);
  check('no emoji in the inherited-diseases data', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(JSON.stringify(ID)));
}
// ── Genetics: Flashcards (question on the front, answer + explanation on the back) ──
{
  const FC = w.GENETICS_FLASHCARDS || [];
  const fields = ['topic', 'topicTitle', 'question', 'group', 'prompt'];
  check('Flashcards data loaded (1025 cards, Topics 1-19)', FC.length >= 1025, FC.length);
  check('every card has topic, title, question, group, prompt and answer', FC.every(c => fields.every(f => c[f] !== undefined && c[f] !== '') && typeof c.explanation === 'string' &&
    typeof c.answer === 'string' && (c.answer !== '' || T.fcBlocks(c.explanation).length > 0)));
  check('no card still uses the old front/back fields', FC.every(c => c.front === undefined && c.back === undefined));
  const tops = T.fcTopics(FC);
  const tc = tops.map(t => t.topic + ':' + t.cards.length).join(' ');
  check('topics 1-4 have 16 / 28 / 28 / 19 cards (or more)', /^1:(\d+) 2:(\d+) 3:(\d+) 4:(\d+)( |$)/.test(tc) && [16, 28, 28, 19].every((n, i) => tops[i].cards.length >= n), tc);
  check('topic 4 is "Prokaryotes and viruses" with its three groups', tops[3] && tops[3].title === 'Prokaryotes and viruses' &&
    ['Prokaryotic genome', 'Prokaryotic transcription', 'Prokaryotic translation'].every(n => tops[3].groups.some(g => g.name === n)));
  check('topic 4 also has its five newer groups (41+ cards)', tops[3] && tops[3].cards.length >= 41 &&
    ['Gene regulation in prokaryotes', 'Bacterial biology', 'Antibiotics', 'Horizontal gene transfer', 'Molecular engineering'].every(n => tops[3].groups.some(g => g.name === n)));
  check('topic 4 has a Viruses group with 11+ cards', tops[3] && (tops[3].groups.find(g => g.name === 'Viruses') || { cards: [] }).cards.length >= 11);
  const t6 = tops.find(t => t.topic === 6);
  const T6_ORDER = ['Variation and inheritance', 'Types of mutation', 'Somatic mutation timing', 'Causes of spontaneous mutation',
    'Induced mutation', 'Small-scale mutations', 'Effects on function', 'Chromosome-level changes',
    'Birth defects and teratology', 'DNA repair pathways', 'Repair mechanisms step by step', 'How the cell responds to DNA damage',
    'Repair genes and their inherited defects', 'Genes and cancer risk', 'Diseases from failed DNA maintenance',
    'Programmed DNA breaks in B and T lymphocytes', 'The three kinds of genetic disorder', 'How mutations damage function',
    'Examples by protein function'];
  check('topic 6 "Mutations, mutagens and DNA repair" comes after topic 5, with its nineteen groups in order', !!t6 && t6.title === 'Mutations, mutagens and DNA repair' &&
    tops.indexOf(t6) === tops.findIndex(t => t.topic === 5) + 1 &&
    T6_ORDER.map(n => t6.groups.findIndex(g => g.name === n)).every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), t6 && t6.groups.map(g => g.name).join(' | '));
  const t7 = tops.find(t => t.topic === 7);
  const T7_ORDER = ["Mendel's experiments", 'Mendelian laws', 'Beyond simple dominance', 'Gene interactions',
    'Types of gene interaction and their ratios', 'Linkage', "When Mendel's laws don't hold", 'Extranuclear inheritance',
    'The mitochondrial genome', 'Origin of mitochondria', 'Inheritance dynamics of mitochondrial DNA', 'Mitochondrial diseases'];
  check('topic 7 "Mendelian and non-Mendelian inheritance" comes after topic 6, with its twelve groups in order', !!t7 && t7.title === 'Mendelian and non-Mendelian inheritance' &&
    tops.indexOf(t7) === tops.findIndex(t => t.topic === 6) + 1 &&
    T7_ORDER.map(n => t7.groups.findIndex(g => g.name === n)).every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), t7 && t7.groups.map(g => g.name).join(' | '));
  const t8 = tops.find(t => t.topic === 8);
  const T8_ORDER = ['Genealogical method', 'Inheritance patterns', 'Autosomal diseases', 'X-linked diseases',
    'X chromosome and sex determination', 'Crossing experiments', 'Laboratory and mapping methods', 'Twin studies'];
  check('topic 8 "Human pedigrees and inheritance patterns" comes after topic 7, with its eight groups in order', !!t8 && t8.title === 'Human pedigrees and inheritance patterns' &&
    tops.indexOf(t8) === tops.findIndex(t => t.topic === 7) + 1 &&
    T8_ORDER.map(n => t8.groups.findIndex(g => g.name === n)).every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), t8 && t8.groups.map(g => g.name).join(' | '));
  {
    const ORDERS = {
      9: ['Polygenic and multifactorial inheritance', 'Gene-environment interactions', 'Additive model of polygenic inheritance', 'Multifactorial inheritance',
        'Examples of multifactorial diseases', 'Heritability', 'Multifactorial diseases and disorders'],
      10: ['Gene mapping and the human genome', 'Linkage analysis', 'Methods of linkage analysis', 'Genetic association', 'Genetic maps', 'Physical mapping', 'Human Genome Project'],
      11: ['Molecular methods and DNA diagnostics', 'Methods of nucleic acid analysis', 'DNA polymorphisms', 'Recombinant DNA', 'Methods of direct diagnostics',
        'Terms of direct diagnostics', 'Indirect diagnostics'],
      12: ['Chromosomes, cytogenetics and chromosomal disorders', 'Human karyotype', 'Chromosome examination', 'Staining methods', 'Molecular cytogenetics',
        'Which method would you choose?', 'Indications for chromosome analysis', 'Would you test this person?', 'Causes of chromosome aberrations',
        'Changes in chromosome number', 'Changes in chromosome structure', 'Types of structural aberrations', 'Down, Edwards and Patau syndromes', 'Sex chromosome syndromes'],
      13: ['Sex determination, development and aging', 'Chromosomal sex determination', 'Development of sex', 'Ontogenesis', 'Genes that control development', 'Body plan', 'Gene families',
        'Teratogens', 'Congenital anomalies', 'Aging'],
      14: ['Biochemical genetics and gene-environment medicine', 'Inborn errors of metabolism', 'Human haemoglobins', 'Haemoglobin diseases', 'Pharmacogenetics', 'Ecogenetics'],
      15: ['Immunogenetics', 'Cells of the immune system', 'Immunophenotyping', 'Immune response', 'Genetic control of the immune response',
        'Structure of antibodies', 'Classes of antibodies', 'Diversity of antibodies', 'What antibodies do', 'B-cell and T-cell receptors',
        'Major histocompatibility complex', 'Transplantation', 'Blood group systems', 'Rh system', 'Immunotolerance', 'Immunodeficiencies'],
      16: ['Cancer genetics', 'Characteristics of cancer cells', 'Tumour growth', 'Causes of tumours', 'Proto-oncogenes and oncogenes', 'Tumour suppressor genes',
        'Genome stability', 'Chromosomal aberrations in cancer', 'Hereditary cancer', 'The immune system and cancer', 'Screening and prevention', 'Gene therapy of cancer'],
      17: ['Population genetics', 'Hardy-Weinberg equilibrium', 'Genetic drift', 'Mutations in population genetics', 'Selection', 'Migration and gene flow',
        'Inbreeding', 'Genetic polymorphism'],
      18: ['Evolution', 'Mechanisms of evolution', 'Species', 'Speciation', 'Origin of life', 'Evolution of genes and genomes', 'Human evolution'],
      19: ['Clinical genetics', 'Aims of medical genetics', 'Genetic consultation', 'Ethics and law', 'Prevention before pregnancy', 'Prenatal screening',
        'Prenatal diagnosis', 'Newborn screening', 'Therapy of hereditary diseases'],
    };
    [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].forEach(n => {
      const tt = tops.find(t => t.topic === n), [title, ...groups] = ORDERS[n];
      check('topic ' + n + ' "' + title + '" comes after topic ' + (n - 1) + ', with its groups in order', !!tt && tt.title === title &&
        tops.indexOf(tt) === tops.findIndex(t => t.topic === n - 1) + 1 &&
        groups.map(g => tt.groups.findIndex(x => x.name === g)).every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), tt && tt.groups.map(g => g.name).join(' | '));
    });
    const ex = FC.filter(c => /^Example of a multifactorial disease: /.test(c.prompt));
    const lead = ex.length ? T.fcFront(ex[0].prompt) : null;
    check('"Example of a multifactorial disease:" shows on its own line above the question (4 cards)', ex.length === 4 &&
      JSON.stringify(lead).includes('fc-term-lead') && JSON.stringify(lead).includes('Example of a multifactorial disease:') &&
      T.fcFront('What is a virion?') === 'What is a virion?');
    const heads = FC.filter(c => c.topic === 12 && /^(Which method would you choose\?|Would you test this (person|couple)'s chromosomes\?): /.test(c.prompt));
    check('Topic 12 fronts with a heading ("Which method would you choose?:") show it on its own line (9 cards)', heads.length === 9 &&
      heads.every(c => { const j = JSON.stringify(T.fcFront(c.prompt)); return j.includes('fc-term-lead') && j.includes(c.prompt.split(': ')[0] + ':'); }));
    const fronts = JSON.stringify(FC.filter(c => c.topic < 12).map(c => T.fcFront(c.prompt)));
    check('the fronts of Topics 1-11 look as before (only the 4 "Example of" cards have a heading line)', (fronts.match(/fc-term-lead/g) || []).length === 4);
  }
  // pictures on the back (genetics-flashcard-pictures.js)
  {
    const P = w.GENETICS_FLASHCARD_PICTURES || {}, keys = Object.keys(P), ids = new Set(FC.map(c => c.id));
    check('flashcard pictures loaded (860), each with alt text and an svg', keys.length === 860 && keys.every(k => P[k] && typeof P[k].alt === 'string' && P[k].alt && /^<svg[\s\S]*<\/svg>\s*$/.test(P[k].svg)), keys.length);
    check('every picture id belongs to an existing card', keys.every(k => ids.has(k)), keys.filter(k => !ids.has(k)).join(' '));
    check('all 62 Topic 12 cards have a picture', FC.filter(c => c.topic === 12).every(c => P[c.id]));
    check('all 84 Topic 13 and all 82 Topic 14 cards have a picture', FC.filter(c => c.topic === 13).length === 84 && FC.filter(c => c.topic === 14).length === 82 &&
      FC.filter(c => c.topic === 13 || c.topic === 14).every(c => P[c.id]));
    check('all 51 Topic 18 and all 50 Topic 19 cards have a picture', FC.filter(c => c.topic === 18).length === 51 && FC.filter(c => c.topic === 19).length === 50 &&
      FC.filter(c => c.topic === 18 || c.topic === 19).every(c => P[c.id]));
    check('all 63 Topic 16 and all 44 Topic 17 cards have a picture', FC.filter(c => c.topic === 16).length === 63 && FC.filter(c => c.topic === 17).length === 44 &&
      FC.filter(c => c.topic === 16 || c.topic === 17).every(c => P[c.id]));
    check('all 114 Topic 15 cards have a picture', FC.filter(c => c.topic === 15).length === 114 && FC.filter(c => c.topic === 15).every(c => P[c.id]));
    check('no card explanation carries import instructions (ga20f232c repaired)', FC.every(c => !/^# |add-flashcards\.py/m.test(c.explanation || '')) &&
      /Should we change human traits by genetic engineering\?$/.test((FC.find(c => c.id === 'ga20f232c') || {}).explanation || ''));
    const withPic = FC.find(c => P[c.id]), noPic = FC.find(c => !P[c.id]);
    const el = T.FcPicture({ id: withPic.id });
    check('a card with a picture shows it as an image above the answer; a card without one shows nothing', !!el && el.props.className === 'fc-pic' &&
      el.props.alt === P[withPic.id].alt && el.props.src.startsWith('data:image/svg+xml') && T.FcPicture({ id: noPic.id }) === null);
    check('a picture never changes the card data', FC.every(c => c.pic === undefined && c.svg === undefined));
  }
  const cis = FC.find(c => /^Two linked genes are both heterozygous/.test(c.prompt));
  const cb = cis ? T.fcBlocks(cis.explanation) : [];
  check('table followed by bullets on one card (cis and trans)', cb.length === 2 && cb[0].kind === 'table' && cb[0].rows.length === 3 && cb[1].kind === 'ul');
  const pen = FC.find(c => /^One term says whether people with a genotype show the trait at all/.test(c.prompt));
  const eb = pen ? T.fcBlocks(pen.explanation).find(b => b.kind === 'ul') : null;
  check('nested list (penetrance: 2 sub-bullets under the first bullet)', !!eb && (eb.items[0].sub || []).length === 2);
  const ames = FC.find(c => c.answer === 'The Ames test.');
  const it = ames ? T.fcInline(T.fcBlocks(ames.explanation)[0].items[0].text) : [];
  check('*italic* is rendered as italics (Salmonella typhimurium in the Ames test card)',
    JSON.stringify(it).includes('"type":"i"') && JSON.stringify(it).includes('Salmonella typhimurium') && !JSON.stringify(it).includes('*Salmonella'));
  const t5 = tops.find(t => t.topic === 5);
  const T5_ORDER = ['Mitosis', 'When mitosis goes wrong', 'Recombination', 'DNA damage', 'Spermatogenesis', 'Oogenesis',
    'Apoptosis: basics', 'Apoptosis: regulators', 'Apoptosis: pathways', 'Apoptosis: clinical'];
  check('topic 5 groups in order: Recombination, DNA damage, Spermatogenesis, Oogenesis, then the four Apoptosis groups', !!t5 &&
    T5_ORDER.map(n => t5.groups.findIndex(g => g.name === n)).every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), t5 && t5.groups.map(g => g.name).join(' | '));
  check('topic 5 "Cell cycle, cell division and apoptosis": Mitosis first, then "When mitosis goes wrong"', !!t5 && t5.title === 'Cell cycle, cell division and apoptosis' &&
    t5.groups.findIndex(g => g.name === 'Mitosis') >= 0 && t5.groups.findIndex(g => g.name === 'Mitosis') < t5.groups.findIndex(g => g.name === 'When mitosis goes wrong'));
  check('topic 1 groups in order', tops[0].groups.map(g => g.name).join('|') === 'Cell structure|Prokaryotes|Proteins');
  check('card keys are unique', new Set(FC.map(T.fcKey)).size === FC.length);
  // A front is a question or, from Topic 7 on, sometimes just a term (on purpose); never the answer itself.
  check('every front has text and is never the answer itself', FC.every(c => c.prompt.trim().length > 2 && c.prompt !== c.answer));
  const cmp = FC.find(c => /^Compare the Holliday model and the double-strand break model/.test(c.prompt));
  const tb = cmp ? T.fcBlocks(cmp.explanation).find(b => b.kind === 'table') : null;
  check('recombination comparison: the answer is a table (header + 3 rows, 3 columns)', !!tb && tb.rows.length === 4 && tb.rows.every(r => r.length === 3));
  // difficulty flags and topic mixing
  const fl = {};
  const t1 = FC.filter(c => c.topic === 1), t3 = FC.filter(c => c.topic === 3);
  fl[T.fcKey(t1[0])] = 'hard'; fl[T.fcKey(t1[1])] = 'easy'; fl[T.fcKey(t3[0])] = 'hard';
  check('mix: topics 1 + 2, all cards = 16 + 28', T.fcMixCards(FC, [1, 2], 'all', fl).length === FC.filter(c => c.topic <= 2).length);
  check('mix: only hard cards of the chosen topics', T.fcMixCards(FC, [1, 2], 'hard', fl).length === 1 && T.fcMixCards(FC, [1, 3], 'hard', fl).length === 2);
  check('mix: not-flagged leaves out flagged cards', T.fcMixCards(FC, [1], 'unflagged', fl).length === t1.length - 2);
  check('mix: several kinds at once (Hard + Easy), and [] means all cards', T.fcMixCards(FC, [1], ['hard', 'easy'], fl).length === 2 &&
    T.fcMixCards(FC, [1, 3], ['hard', 'unflagged'], fl).length === t1.length + t3.length - 1 && T.fcMixCards(FC, [1], [], fl).length === t1.length);
  check('mix title lists combined kinds', T.fcMixTitle([1, 2], [1, 2, 3, 4, 5, 6, 7, 8], ['hard', 'medium']) === 'Mix · Topics 1, 2 · Hard + Medium');
  {
    // an older saved mix choice (one filter) still loads
    try { w.localStorage.setItem('sb_genetics_cards_mix_v1', JSON.stringify({ topics: [1, 2, 99], filter: 'medium' })); } catch (e) {}
    const m = T.fcLoadMix([1, 2, 3]);
    check('older saved mix choice still loads (one filter becomes a list)', m.topics.join() === '1,2' && m.filters.join() === 'medium');
    try { w.localStorage.removeItem('sb_genetics_cards_mix_v1'); } catch (e) {}
  }
  check('mix title names the topics and the filter', T.fcMixTitle([3, 1], [1, 2, 3, 4, 5, 6, 7, 8], 'hard') === 'Mix · Topics 1, 3 · Hard' &&
    T.fcMixTitle([1, 2, 3, 4, 5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8], 'all') === 'Mix · All topics');
  check('three flags: hard, medium, easy', T.FC_FLAGS.map(f => f.id).join() === 'hard,medium,easy');
  // progress must survive every update: each card has a permanent id
  check('every card has a permanent id (g + 8 hex), all unique', FC.every(c => /^g[0-9a-f]{8}$/.test(c.id)) && new Set(FC.map(c => c.id)).size === FC.length);
  check('progress and flags are saved under the id', FC.every(c => T.fcKey(c) === c.id));
  {
    const known = read('test/flashcard-ids.txt').split('\n').map(l => l.trim()).filter(l => /^g[0-9a-f]{8}$/.test(l));
    const ids = new Set(FC.map(c => c.id));
    const lost = known.filter(id => !ids.has(id));
    check('no card id has disappeared since the last update (else its progress would be lost; remove a line from test/flashcard-ids.txt only for a card deleted on purpose)',
      known.length >= 364 && lost.length === 0, lost.join(' '));
  }
  {
    const same = FC.find(c => !c.was), reworded = FC.find(c => c.was && c.was.length);
    const store = {};
    store[same.topic + '|' + same.prompt] = { s: 'got', t: 1 };
    store[reworded.topic + '|' + reworded.was[0]] = { s: 'again', t: 2 };
    const changed = T.fcMigrate(store, FC);
    check('progress saved before ids is moved to the id (same front, and a reworded front)',
      changed && store[same.id] && store[same.id].s === 'got' && store[reworded.id] && store[reworded.id].s === 'again' &&
      store[same.topic + '|' + same.prompt] !== undefined);
    const again = T.fcMigrate(store, FC);
    check('progress already under the id is never overwritten', !again && store[same.id].s === 'got');
  }
  const pol = FC.find(c => /^Core enzyme \(2α/.test(c.answer));
  const ul = pol ? T.fcBlocks(pol.explanation).find(b => b.kind === 'ul') : null;
  check('RNA polymerase card: answer first, subunits as bullets', !!ul && ul.items.length === 4);
  check('Flashcards is a Genetics tool, second after the simulator', T.SUBJECT_PAGES.Genetics.tools().map(t => t.type).slice(0, 2).join() === 'genetics_written,genetics_flashcards');
  check('Flashcards has instructions', (T.PAGE_INSTRUCTIONS.genetics_flashcards || {}).steps?.length >= 3);
  check('no emoji in the flashcard data', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(JSON.stringify(FC)));
}
check('Dissection Pin Quiz is an Anatomy tool', T.SUBJECT_PAGES.Anatomy.tools().some(t => t.type === 'vhd_pin_quiz'));
check('Dissection Pin Quiz has instructions', (T.PAGE_INSTRUCTIONS.vhd_pin_quiz || {}).steps?.length >= 3);
{
  const raw = JSON.parse(read('vhd-pin-quiz/data.json'));
  const g = T.vpqGroupData(raw);
  const ids = Object.keys(g.byId);
  const secCount = id => g.groups[id].reduce((a, x) => a + x.ids.length, 0);
  const placed = T.VPQ_SECTIONS.reduce((a, s) => a + secCount(s.id), 0);
  check('pin quiz: every photo lands in exactly one menu section', ids.length === raw.items.length && placed === ids.length);
  check('pin quiz: abdomen, thorax and pelvis all have photos', secCount('abdomen') > 0 && secCount('thorax') > 0 && secCount('pelvis') > 0);
  check('pin quiz: exam set sections exist', T.VPQ_EXAM_SET.every(id => g.groups[id] && g.groups[id].length));
  const pins = T.vpqUnits(ids, 'pin', g.byId);
  check('pin quiz: one question per pin in one-pin mode', pins.length === raw.items.reduce((a, it) => a + it[3].length, 0));
  check('pin quiz: photo urls point at vhdissector', ids.every(id => /^https:\/\/www\.vhdissector\.com\/.+\/quizzes\/images\//.test(g.byId[id].url)));
}
{
  const dir = path.join(ROOT, 'physiology-sandbox');
  const sbHtml = fs.existsSync(path.join(ROOT, T.SANDBOX_URL)) ? read(T.SANDBOX_URL) : '';
  check('sandbox page exists and is a full document', /^<!doctype html>/i.test(sbHtml) && /<\/html>\s*$/.test(sbHtml));
  const im = /<script type="importmap">([\s\S]*?)<\/script>/.exec(sbHtml);
  let imports = {}; try { imports = JSON.parse(im[1]).imports; } catch (e) {}
  const targets = Object.values(imports);
  check('sandbox loads three.js from its own vendor folder (works offline)', targets.length === 3 && targets.every(u => u.startsWith('./vendor/')), targets.join(' '));
  const files = [
    imports.three, imports['three-mesh-bvh'], imports['three/addons/'] + 'controls/OrbitControls.js',
    imports['three/addons/'] + 'loaders/GLTFLoader.js', imports['three/addons/'] + 'environments/RoomEnvironment.js',
    imports['three/addons/'] + 'utils/BufferGeometryUtils.js',
    './app.js', './sim.js', './zanatomy-heart-vessels.glb.gz.txt', './zanatomy-meta.json', './heart-voxels.json', './heart-voxels.bin.gz.txt',
  ].filter(Boolean);
  const missing = files.filter(f => !fs.existsSync(path.join(dir, f)));
  check('every sandbox module and data file is present', files.length === 12 && !missing.length, missing.join(' '));
  const appSrc = fs.existsSync(path.join(dir, 'app.js')) ? fs.readFileSync(path.join(dir, 'app.js'), 'utf8') : '';
  const fetched = [...appSrc.matchAll(/fetch\('([^']+)'\)/g)].map(m => m[1]);
  check('files the sandbox fetches all exist', fetched.length >= 3 && fetched.every(f => fs.existsSync(path.join(dir, f))), fetched.join(' '));
}

console.log('\n=== render ===');
/* Mount the real components so a JSX/prop mistake in the new UI shows up as a
 * failure here rather than a blank screen on the iPad. */
P.reset();
const R = w.React, RD = w.ReactDOM;
const mount = (el) => {
  const host = w.document.createElement('div');
  w.document.body.appendChild(host);
  const root = RD.createRoot(host);
  w.ReactDOM.flushSync ? w.ReactDOM.flushSync(() => root.render(el)) : root.render(el);
  return host;
};

/* Inherited Diseases: answer, flag, then open the app again */
{
  const LS = w.localStorage, FS = f => w.ReactDOM.flushSync(f), L = w.INHERITED_DISEASES.list;
  const btn = (h, re) => [...h.querySelectorAll('button')].find(b => re.test(b.textContent));
  let err = null, text = '', again = '', before = '', kept = false, ended = '';
  try {
    LS.setItem('sb_inherited_flags_v1', JSON.stringify({ 'inh-marfan-syndrome': 1 }));
    const h1 = mount(R.createElement(T.InheritedDiseasesQuiz, { onBack() {} }));
    const name = h1.querySelector('.id-name').textContent, d = L.find(x => x.name === name);
    before = h1.textContent;
    const wrongMode = ['AD', 'AR', 'XR', 'XD'].find(m => m !== d.mode);
    FS(() => btn(h1, new RegExp('^' + wrongMode)).click());
    FS(() => h1.querySelector('.id-flag').click());
    text = h1.textContent;
    kept = JSON.parse(LS.getItem('sb_inherited_results_v1'))[d.id].last === false && Object.keys(JSON.parse(LS.getItem('sb_inherited_flags_v1'))).length >= 1;
    const h2 = mount(R.createElement(T.InheritedDiseasesQuiz, { onBack() {} }));
    again = h2.querySelector('.id-name').textContent === name && h2.textContent.includes('Wrong: it is ' + d.mode) && /Mistakes \(1\)/.test(h2.textContent) ? 'ok' : h2.textContent.slice(0, 200);
    /* a save with a disease that no longer exists, on the last card */
    LS.setItem('sb_inherited_session_v1', JSON.stringify({ cur: 'more', rounds: { more: { kind: 'more', ids: ['inh-gone', d.id], i: 1, pick: null, score: 1, wrong: [{ id: 'inh-gone', pick: 'AD' }], done: false } } }));
    ended = mount(R.createElement(T.InheritedDiseasesQuiz, { onBack() {} })).textContent;
    check('the card shows only the name before an answer', !before.includes(d.what) && !before.includes(d.effects));
    check('after an answer the back has the result and all three texts', text.includes('Wrong: it is ' + d.mode) && [d.what, d.effects, d.frequency].every(x => text.includes(x)), text.slice(0, 200));
    check('a session saved with a removed disease still opens', ended.includes(d.name) && ended.includes('1 / 1'), ended.slice(0, 200));
  } catch (e) { err = e; }
  check('Inherited Diseases renders and answers without throwing', !err, err && err.message);
  check('mistakes and flags are saved at once', kept);
  check('opening the app again resumes the same disease with its mistake', again === 'ok', again);
}

{
  let fErr = null, fHost = null;
  try { fHost = mount(R.createElement(w.__test.GeneticsFlashcards, { onBack() {} })); } catch (e) { fErr = e; }
  const ft = fHost ? fHost.textContent : '';
  check('Flashcards topic list renders', !fErr && /All topics/.test(ft) && /Cell biology foundations/.test(ft) && /16 cards · 0 \/ 16 got it/.test(ft), fErr ? fErr.message : ft.slice(0, 160));
  let sErr = null;
  try {
    const btn = [...fHost.querySelectorAll('button')].find(b => /Topic 3/.test(b.textContent) && /Gene expression/.test(b.textContent));
    w.ReactDOM.flushSync(() => btn.click());
  } catch (e) { sErr = e; }
  const st = fHost ? fHost.textContent : '';
  check('Flashcards session opens with a counter', !sErr && /1 \/ 28/.test(st) && /Topic 3 · Q12/.test(st), sErr ? sErr.message : st.slice(0, 200));
  {
    const first = (w.GENETICS_FLASHCARDS || []).find(c => c.topic === 3);
    const front = fHost ? fHost.querySelector('.fc-face.front') : null;
    const back = fHost ? fHost.querySelector('.fc-face.back') : null;
    check('front shows the question, not the answer', !!front && front.textContent.includes(first.prompt) && !front.textContent.includes(first.answer));
    check('back starts with the answer, explanation under it', !!back && back.querySelector('.fc-answer') && back.querySelector('.fc-answer').textContent === first.answer.replace(/\*\*/g, ''));
    const side = fHost ? fHost.querySelector('.fc-side').textContent : '';
    check('no answer appears in the topic and group list', !(w.GENETICS_FLASHCARDS || []).some(c => c.answer.length > 12 && side.includes(c.answer)));
  }
  {
    // flag the current card hard, then the sidebar offers it under "Hard cards"
    let e1 = null;
    const btns = fHost ? [...fHost.querySelectorAll('.fc-flagbtn')] : [];
    try { w.ReactDOM.flushSync(() => btns[0].click()); } catch (e) { e1 = e; }
    const saved = w.localStorage.getItem('sb_genetics_card_flags_v1') || '';
    check('session shows Hard / Medium / Easy flag buttons', btns.length === 3 && btns.map(b => b.textContent).join() === 'Hard,Medium,Easy');
    check('flagging a card saves it; the list offers Hard (1), Medium (0), Easy (0)', !e1 && /"hard"/.test(saved) &&
      fHost.querySelector('.fc-flagbtn.on') && /Hard \(1\)/.test(fHost.querySelector('.fc-side').textContent) && /Medium \(0\)/.test(fHost.querySelector('.fc-side').textContent) && /Easy \(0\)/.test(fHost.querySelector('.fc-side').textContent), e1 ? e1.message : saved);
    // open "Mix topics", start a mix of all topics, hard cards only
    let e2 = null;
    try {
      const mixBtn = [...fHost.querySelectorAll('.fc-light')].find(b => /Mix topics/.test(b.textContent));
      w.ReactDOM.flushSync(() => mixBtn.click());
      const hardSeg = [...fHost.querySelectorAll('.fc-seg-btn')].find(b => /^Hard/.test(b.textContent));
      w.ReactDOM.flushSync(() => hardSeg.click());
      w.ReactDOM.flushSync(() => fHost.querySelector('.fc-start').click());
    } catch (e) { e2 = e; }
    const mt = fHost ? fHost.textContent : '';
    check('Mix topics: tick topics, take only hard cards, start a random session', !e2 && /Mix · All topics · Hard/.test(mt) && /1 \/ 1/.test(mt), e2 ? e2.message : mt.slice(0, 200));
    try { w.localStorage.removeItem('sb_genetics_card_flags_v1'); w.localStorage.removeItem('sb_genetics_cards_mix_v1'); } catch (e) {}
  }
}
let renderErr = null;
let examHost, bannerHost, weakHost;
try {
  examHost = mount(R.createElement(w.__test.ExamScreen, { subject: SUBJ, examIndex: 0, onBack() {} }));
} catch (e) { renderErr = e; }
let tfHost, tfErr = null, fbHost, fbErr = null;
try { fbHost = mount(R.createElement(w.__test.FormulaBuilder, { onBack() {} })); } catch (e) { fbErr = e; }
let rgHost, rgErr = null, abHost, abErr = null, mpHost, mpErr = null;
try { abHost = mount(R.createElement(w.__test.PhysioAbout, { keys: ['MCHC', 'MCH'] })); } catch (e) { abErr = e; }
try {
  const n = (w.PHYSIO_RANGES.map || []).find(x => x.id === 'aorta');
  mpHost = mount(R.createElement(w.__test.RgMapPanel, { node: n, st: { unit: 'mmHg', value: [80, 120],
    scale: { min: 0, max: 200, tick: 50, step: 1, dp: 0, tickDp: 0 } }, setSt() {} }));
} catch (e) { mpErr = e; }
try { rgHost = mount(R.createElement(w.__test.RangesGame, { onBack() {} })); } catch (e) { rgErr = e; }
let sbHost = null, sbErr = null;
try { sbHost = mount(R.createElement(w.__test.PhysiologySandbox, { onBack() {} })); } catch (e) { sbErr = e; }
try {
  tfHost = mount(R.createElement(w.__test.TrueFalseExam, { subject: 'Physiology', examIndex: 0, onBack() {} }));
} catch (e) { tfErr = e; }
let spHost = null, spErr = null;
try {
  spHost = mount(R.createElement(w.__test.SubjectPage, { subject: 'Physiology', config: w.__test.SUBJECT_PAGES.Physiology, onSelectExam() {}, onBack() {} }));
} catch (e) { spErr = e; }
let tf2Host = null, tf2Err = null;
try {
  tf2Host = mount(R.createElement(w.__test.TrueFalseExam, { subject: 'Physiology', examIndex: 1, onBack() {} }));
} catch (e) { tf2Err = e; }
let tfFlagHost = null, tfShufHost = null, tfExtraErr = null;
try {
  tfFlagHost = mount(R.createElement(w.__test.TrueFalseExam, { subject: 'Physiology', examIndex: 'flagged', onBack() {} }));
  w.localStorage.setItem('sb_tf_shuffle', 'on');
  tfShufHost = mount(R.createElement(w.__test.TrueFalseExam, { subject: 'Physiology', examIndex: 0, onBack() {} }));
  w.localStorage.removeItem('sb_tf_shuffle');
} catch (e) { tfExtraErr = e; }
// createRoot renders asynchronously; give React a tick before asserting.
setTimeout(() => {
  check('ExamScreen renders without throwing', !renderErr, renderErr && renderErr.message);
  const txt = examHost ? examHost.textContent : '';
  check('exam shows questions', /Question 1/.test(txt), txt.slice(0, 120));
  check('option letters render A-D', /A[\s\S]{0,400}B/.test(txt));
  check('TrueFalseExam renders without throwing', !tfErr, tfErr && tfErr.message);
  check('FormulaBuilder renders without throwing', !fbErr, fbErr && fbErr.message);
  check('RangesGame renders without throwing', !rgErr, rgErr && rgErr.message);
  const abt = abHost ? abHost.textContent : '';
  check('glossary box shows meaning, importance and difference', !abErr && /Mean corpuscular hemoglobin concentration/.test(abt)
        && /Why it matters/.test(abt) && /Not to confuse with/.test(abt), (abErr && abErr.message) || abt.slice(0, 120));
  const mpt = mpHost ? mpHost.textContent : '';
  check('pressure map panel shows unit step, range step and mean', !mpErr && /Which unit/.test(mpt) && /pressure range/.test(mpt) && /Mean pressure/.test(mpt),
        (mpErr && mpErr.message) || mpt.slice(0, 160));
  const sbt = sbHost ? sbHost.textContent : '', sbf = sbHost && sbHost.querySelector('iframe');
  check('Physiology Sandbox screen shows the page in a frame with a way back', !sbErr && sbf && sbf.getAttribute('src') === T.SANDBOX_URL
        && /← Physiology/.test(sbt), (sbErr && sbErr.message) || sbt.slice(0, 120));
  const rgt = rgHost ? rgHost.textContent : '';
  check('Ranges home shows both tabs', /Normal ranges/.test(rgt) && /Pressure map/.test(rgt) && /Sodium/.test(rgt), rgt.slice(0, 160));
  const fbt = fbHost ? fbHost.textContent : '';
  check('Formula Builder home lists formulas by topic', /Start a mixed round/.test(fbt) && /Practise all/.test(fbt) && /Cardiac output/.test(fbt), fbt.slice(0, 160));
  const tft = tfHost ? tfHost.textContent : '';
  check('T/F opens one question at a time by default', tfHost && tfHost.querySelectorAll('.question-card').length === 1
        && /Question 1 of 119/.test(tfHost.textContent) && /Check this question/.test(tfHost.textContent));
  check('progress can log a one-by-one session', typeof P.logSession === 'function');
  const spt = spHost ? spHost.textContent : '';
  check('Physiology page shows a tab per block and the 1st block subject rows', !spErr && /1st Block Test/.test(spt) && /2nd Block Test/.test(spt)
        && /1st - Block Test/.test(spt) && /Blood pressure & heart/.test(spt) && /Blood & coagulation/.test(spt) && !/1st Block · DR ABC/.test(spt),
        (spErr && spErr.message) || spt.slice(0, 300));
  const tf2t = tf2Host ? tf2Host.textContent : '';
  check('2nd block opens one question at a time with Flag and shuffle', !tf2Err && /Question 1 of 140/.test(tf2t)
        && /Check this question/.test(tf2t) && /Shuffled/.test(tf2t) && tf2Host.querySelector('.tf-flagbtn'),
        (tf2Err && tf2Err.message) || tf2t.slice(0, 160));
  check('T/F shows In order / Shuffled and a Flag button', /In order/.test(tft) && /Shuffled/.test(tft)
        && tfHost.querySelector('.tf-flagbtn') && tfHost.querySelector('.tf-flagbtn').textContent === 'Flag');
  check('block test offers Not yet correct / All questions', /Not yet correct/.test(tft) && /All questions/.test(tft)
        && /Not yet correct/.test(tf2t) && /All questions/.test(tf2t));
  const fgt = tfFlagHost ? tfFlagHost.textContent : '';
  check('flagged session has no Not yet correct / All questions switch', !/All questions/.test(fgt));
  check('flagged session renders the flagged question, marked Flagged', !tfExtraErr && /Flagged questions/.test(fgt)
        && /Question 1 of 1/.test(fgt) && tfFlagHost.querySelector('.tf-flagbtn.on'), (tfExtraErr && tfExtraErr.message) || fgt.slice(0, 160));
  check('shuffled T/F still shows one question of 119', tfShufHost && tfShufHost.querySelectorAll('.question-card').length === 1
        && /Question 1 of 119/.test(tfShufHost.textContent) && tfShufHost.querySelector('.tf-mode-btn.on + .tf-mode-btn, .tf-mode .on'));
  check('T/F exam shows stem, statements and True/False choices',
        /True \/ False/.test(tft) && /Question 1/.test(tft) && /TrueFalse/.test(tft), tft.slice(0, 160));

  let bErr = null;
  try {
    const qs = T.buildExam(SUBJ, 0).questions.slice(0, 3);
    const ans = {}; ans[qs[0].id] = qs[0].correct;
    P.recordExam(SUBJ, 'render test', qs, ans, { isCorrect: T.isCorrect, hasAnswer: T.hasAnswer });
    bannerHost = mount(R.createElement(w.__test.ResultsBanner, {
      questions: qs, answers: ans, subject: SUBJ,
      onNext() {}, onFocusWeak() {}, onHome() {},
    }));
    weakHost = mount(R.createElement(w.__test.WeakAreaCard, {
      subject: SUBJ, onSelectExam() {}, cardStyle: {},
    }));
  } catch (e) { bErr = e; }

  setTimeout(() => {
    check('ResultsBanner renders without throwing', !bErr, bErr && bErr.message);
    const bt = bannerHost ? bannerHost.textContent : '';
    check('results show a score', /%/.test(bt) && /answered correctly/.test(bt), bt.slice(0, 140));
    check('results offer weak-area practice', /Practise Weak Areas/.test(bt));
    check('skipped questions reported in results', /skipped/.test(bt), bt.slice(0, 200));
    const wt = weakHost ? weakHost.textContent : '';
    check('progress card shows stats', /overall/.test(wt) && /mastered/.test(wt), wt.slice(0, 160));
    finish();
  }, 100);
}, 100);

function finish() {
console.log('\n=== console errors ===');
if (!errors.length) console.log('  none');
else errors.slice(0, 8).forEach(e => console.log('  ' + e.slice(0, 240)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
}
