/* Genetics — inherited diseases by mode of inheritance (AD · AR · XR · XD).
 *
 * Moved into Study Buddy from Efraim's earlier stand-alone "Inherited Diseases"
 * page. Same 27 diseases, same hints and mnemonics; the AD mnemonic got one
 * extra word ("Peanuts") because the old phrase had 12 words for 13 diseases
 * and left Polydactyly out.
 *
 * Data only. Two things read it:
 *   - window.GENETICS_INHERITANCE: the study sheet (InheritanceStudy in index.html)
 *   - window.geneticsInheritanceExams: the A/B/C/D test in QUESTION_BANK.Genetics,
 *     so it gets the normal exam screen, weak-area tracking and mastery.
 */
(function () {
  'use strict';

  const MODES = {
    AD: {
      code: 'AD', name: 'Autosomal dominant',
      pattern: 'Every generation is affected. An affected parent passes it to half of the children. Men and women are affected equally, and it can pass from father to son.',
      phrase: 'A Big Dog Found Furry Hamsters, Happily Munching Nuts, Plus Peanuts, Running Very-fast',
      words: ['A', 'Big', 'Dog', 'Found', 'Furry', 'Hamsters', 'Happily', 'Munching', 'Nuts', 'Plus', 'Peanuts', 'Running', 'Very-fast'],
    },
    AR: {
      code: 'AR', name: 'Autosomal recessive',
      pattern: 'Healthy carrier parents. Affected children cluster among siblings and the trait skips generations. Each child of two carriers has a 1/4 risk; consanguinity raises the risk.',
      phrase: 'All Albino Cats Make Peculiar Sounds',
      words: ['All', 'Albino', 'Cats', 'Make', 'Peculiar', 'Sounds'],
    },
    XR: {
      code: 'XR', name: 'X-linked recessive',
      pattern: 'Mostly males, who get it from carrier mothers. No father-to-son transmission. Every daughter of an affected man is a carrier.',
      phrase: "All Boys Can't Dodge Heavy Hits",
      words: ['All', 'Boys', "Can't", 'Dodge', 'Heavy', 'Hits'],
    },
    XD: {
      code: 'XD', name: 'X-linked dominant',
      pattern: 'An affected father passes it to all of his daughters and none of his sons. An affected mother passes it to half of her children. More females than males; some are lethal in males.',
      phrase: 'I Vaccinate',
      words: ['I', 'Vaccinate'],
    },
  };

  const DISEASES = {
    AD: [
      { name: 'Achondroplasia', hint: 'Dwarfism, FGFR3 mutation' },
      { name: 'Brachydactyly', hint: 'Short fingers and toes' },
      { name: 'Dentinogenesis imperfecta', hint: 'Brittle, discoloured teeth' },
      { name: 'Familial adenomatous polyposis', synonym: 'FAP', hint: 'Thousands of colon polyps leading to cancer' },
      { name: 'Familial hypercholesterolaemia', hint: 'High LDL, early heart disease' },
      { name: 'Huntington disease', synonym: 'Huntington chorea', hint: 'Late-onset neurodegeneration, CAG repeats' },
      { name: 'Hereditary non-polyposis colorectal cancer', synonym: 'Lynch syndrome', hint: 'Colon cancer without polyps' },
      { name: 'Marfan syndrome', hint: 'Tall, arachnodactyly, aortic root dilatation, lens subluxation' },
      { name: 'Neurofibromatosis', synonym: 'NF1, von Recklinghausen', hint: 'Café-au-lait spots, neurofibromas, Lisch nodules' },
      { name: 'Polycystic kidney disease (adult)', synonym: 'ADPKD', hint: 'Bilateral renal cysts, adult onset' },
      { name: 'Polydactyly', hint: 'Extra fingers or toes' },
      { name: 'Retinoblastoma', hint: 'Eye tumour in children, RB1 gene' },
      { name: 'Von Hippel–Lindau disease', synonym: 'VHL', hint: 'Haemangioblastomas, renal cell carcinoma' },
    ],
    AR: [
      { name: 'Adrenogenital syndrome', synonym: 'CAH', hint: '21-hydroxylase deficiency, ambiguous genitalia' },
      { name: 'Albinism', hint: 'No melanin production' },
      { name: 'Cystic fibrosis', synonym: 'CF, mucoviscidosis', hint: 'CFTR mutation, thick mucus in lungs and pancreas' },
      { name: 'Microcephaly', hint: 'Small head and brain' },
      { name: 'Phenylketonuria', synonym: 'PKU, HPA', hint: 'Cannot break down phenylalanine, newborn screening' },
      { name: 'Sickle cell anaemia', hint: 'HbS, sickle-shaped red cells' },
    ],
    XR: [
      { name: 'Agammaglobulinaemia', synonym: 'Bruton', hint: 'No B cells, recurrent infections from 6 months of age' },
      { name: 'Becker muscular dystrophy', synonym: 'BMD', hint: 'Milder dystrophin deficiency' },
      { name: 'Colour blindness', synonym: 'Daltonism', hint: 'Red-green, about 8 % of males' },
      { name: 'Duchenne muscular dystrophy', synonym: 'DMD', hint: 'Severe, no dystrophin, wheelchair by about 12' },
      { name: 'Haemophilia A', hint: 'Factor VIII deficiency' },
      { name: 'Haemophilia B', synonym: 'Christmas disease', hint: 'Factor IX deficiency' },
    ],
    XD: [
      { name: 'Incontinentia pigmenti', hint: 'Skin lesions along Blaschko lines, lethal in males' },
      { name: 'Vitamin D-resistant rickets', synonym: 'Vitamin D-resistant rachitis', hint: 'Rickets that does not respond to vitamin D' },
    ],
  };

  // Attach the mnemonic word to each disease.
  Object.keys(DISEASES).forEach(mode => {
    DISEASES[mode].forEach((d, i) => { d.mode = mode; d.word = MODES[mode].words[i]; });
  });

  window.GENETICS_INHERITANCE = { modes: MODES, order: ['AD', 'AR', 'XR', 'XD'], diseases: DISEASES };

  /* ── A/B/C/D test ──────────────────────────────────────────────
   * The four options are always the four modes, kept in the same order
   * (fixedOrder) so AD is always A, AR always B and so on. The questions
   * are mixed with a fixed seed: the order is the same every time, but the
   * modes do not come in blocks. */
  const LETTER = { AD: 'A', AR: 'B', XR: 'C', XD: 'D' };
  const OPTIONS = {
    A: 'Autosomal dominant (AD)',
    B: 'Autosomal recessive (AR)',
    C: 'X-linked recessive (XR)',
    D: 'X-linked dominant (XD)',
  };
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const questions = [];
  Object.keys(DISEASES).forEach(mode => {
    const M = MODES[mode];
    DISEASES[mode].forEach(d => {
      questions.push({
        id: 'gen-inh-' + slug(d.name),
        topic: 'Inherited diseases',
        subtopic: d.name,
        difficulty: 'Easy',
        question: d.name + (d.synonym ? ' (' + d.synonym + ')' : '') + ' — ' + d.hint.charAt(0).toLowerCase() + d.hint.slice(1) + '. How is it inherited?',
        options: OPTIONS,
        correct: LETTER[mode],
        fixedOrder: true,
        explanation: M.name + '. ' + M.pattern + ' Mnemonic for ' + mode + ': "' + M.phrase + '" — "' + d.word + '" is ' + d.name + '.',
      });
    });
  });

  // Seeded shuffle (mulberry32) so the order is mixed but stable.
  let seed = 20261212;
  const rnd = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }

  window.geneticsInheritanceExams = [{ name: 'Inherited Diseases', questions }];
})();
