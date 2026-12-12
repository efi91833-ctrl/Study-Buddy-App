/* Genetics — Inherited Diseases test.
 *
 * The same 27 diseases as Efraim's original stand-alone "Inherited Diseases"
 * quiz, with the same names and the same answer for each. During the test only
 * the name is shown. After an answer, `about` (one or two sentences on what the
 * disease is) and `synonym` are revealed.
 *
 * Data only: the test screen is InheritedDiseasesQuiz in index.html.
 * Exposes window.INHERITED_DISEASES.
 */
(function () {
  'use strict';

  const MODES = {
    AD: 'Autosomal dominant',
    AR: 'Autosomal recessive',
    XR: 'X-linked recessive',
    XD: 'X-linked dominant',
  };

  const LIST = [
    // ── Autosomal dominant ──
    { mode: 'AD', name: 'Achondroplasia',
      about: 'The most common short-limbed dwarfism. A gain-of-function FGFR3 mutation slows growth-plate cartilage, so the long bones stay short while the trunk and head are near normal. Most cases are new mutations.' },
    { mode: 'AD', name: 'Brachydactyly',
      about: 'Short fingers and toes because some phalanges or metacarpals/metatarsals are shortened. Usually harmless and isolated.' },
    { mode: 'AD', name: 'Dentinogenesis Imperfecta',
      about: 'Faulty dentin (DSPP gene): the teeth look translucent, blue-grey to amber, and wear down or break easily.' },
    { mode: 'AD', name: 'Familial adenomatous polyposis', synonym: 'FAP',
      about: 'A mutation in the APC tumour-suppressor gene gives hundreds to thousands of colon polyps from adolescence. Without colectomy, colorectal cancer is almost certain by about 40.' },
    { mode: 'AD', name: 'Familial hypercholesterolemia',
      about: 'A defective LDL receptor means LDL is not cleared from the blood: very high LDL cholesterol, tendon xanthomas and coronary heart disease at a young age.' },
    { mode: 'AD', name: 'Huntington disease', synonym: 'Huntington chorea',
      about: 'An expanded CAG repeat in the HTT gene destroys neurons of the caudate and putamen. Starts around 30–50 with chorea, psychiatric changes and dementia; shows anticipation.' },
    { mode: 'AD', name: 'Hereditary non-polyposis colorectal cancer', synonym: 'Lynch syndrome',
      about: 'A mutation in a DNA mismatch-repair gene (MLH1, MSH2 and others) causes colorectal cancer at a young age with few polyps, plus endometrial, ovarian and stomach cancer.' },
    { mode: 'AD', name: 'Marfan syndrome',
      about: 'A connective-tissue disorder from FBN1 (fibrillin-1) mutations: tall with long limbs and fingers (arachnodactyly), lens dislocation, and aortic root dilatation that can dissect.' },
    { mode: 'AD', name: 'Neurofibromatosis', synonym: 'NF1, von Recklinghausen',
      about: 'Loss of the NF1 tumour suppressor (neurofibromin): café-au-lait spots, axillary freckling, skin neurofibromas and Lisch nodules on the iris.' },
    { mode: 'AD', name: 'Polycystic kidney disease (adult)', synonym: 'PKD',
      about: 'PKD1 or PKD2 mutations: cysts slowly fill both kidneys, giving hypertension and kidney failure in adulthood. Liver cysts and brain (berry) aneurysms are common.' },
    { mode: 'AD', name: 'Polydactyly',
      about: 'An extra finger or toe, most often on the little-finger side. It can be isolated or part of a syndrome.' },
    { mode: 'AD', name: 'Retinoblastoma',
      about: 'A malignant retinal tumour of young children (white pupil reflex). In the hereditary form one RB1 copy is mutated from birth and a second hit in the retina starts the tumour, often in both eyes.' },
    { mode: 'AD', name: 'Von Hippel-Lindau', synonym: 'VHL',
      about: 'Loss of the VHL tumour suppressor: haemangioblastomas of the cerebellum and retina, clear-cell renal cell carcinoma and phaeochromocytoma.' },
    // ── Autosomal recessive ──
    { mode: 'AR', name: 'Adrenogenital syndrome', synonym: 'CAH',
      about: 'Congenital adrenal hyperplasia, usually 21-hydroxylase deficiency: low cortisol and aldosterone, too many androgens. Girls are born with ambiguous genitalia; newborns can have salt-wasting crises.' },
    { mode: 'AR', name: 'Albinism',
      about: 'Little or no melanin (often a tyrosinase defect): very light skin, hair and eyes, poor vision with nystagmus, and a high risk of sunburn and skin cancer.' },
    { mode: 'AR', name: 'Cystic fibrosis', synonym: 'CF, Mucoviscidosis',
      about: 'A defective CFTR chloride channel makes thick mucus: repeated lung infections, pancreatic insufficiency, meconium ileus, male infertility and salty sweat (sweat test).' },
    { mode: 'AR', name: 'Microcephaly',
      about: 'Primary microcephaly: the head and brain are much smaller than normal from birth because too few neurons are made, with intellectual disability.' },
    { mode: 'AR', name: 'Phenylketonuria', synonym: 'PKU, HPA',
      about: 'Phenylalanine hydroxylase does not work, so phenylalanine builds up and damages the developing brain. Found by newborn screening and treated with a low-phenylalanine diet.' },
    { mode: 'AR', name: 'Sickle cell anemia',
      about: 'A point mutation in β-globin (Glu6Val) makes HbS, which polymerises without oxygen. Sickled red cells cause haemolytic anaemia and painful vessel blockages. Carriers are protected from malaria.' },
    // ── X-linked recessive ──
    { mode: 'XR', name: 'Agammaglobulinemia', synonym: 'Bruton',
      about: 'A BTK mutation stops B cells from maturing, so there are almost no antibodies. Boys get repeated bacterial infections from about 6 months, when the mother\'s antibodies are gone.' },
    { mode: 'XR', name: 'Becker muscular dystrophy', synonym: 'BMD',
      about: 'Dystrophin is shortened but still partly works, so the muscle weakness starts later and is milder than in Duchenne; patients usually walk into adulthood.' },
    { mode: 'XR', name: 'Color blindness', synonym: 'Daltonism',
      about: 'Red-green colour vision defect from changed opsin genes on the X chromosome; about 8 % of men.' },
    { mode: 'XR', name: 'Duchenne muscular dystrophy', synonym: 'DMD',
      about: 'No dystrophin at all: muscle weakness from early childhood, Gowers sign, enlarged calves, a wheelchair by about 12, and later heart and breathing failure.' },
    { mode: 'XR', name: 'Hemophilia A',
      about: 'Factor VIII deficiency: bleeding into joints and muscles and long bleeding after injury; prolonged aPTT.' },
    { mode: 'XR', name: 'Hemophilia B', synonym: 'Christmas disease',
      about: 'Factor IX deficiency, with the same bleeding picture as hemophilia A.' },
    // ── X-linked dominant ──
    { mode: 'XD', name: 'Incontinentia pigmenti',
      about: 'An IKBKG (NEMO) mutation. Girls have skin blisters, then warty, then swirled pigmented lesions along Blaschko lines, with tooth, hair and eye defects. Usually lethal in male foetuses.' },
    { mode: 'XD', name: 'Vitamin D resistant rachitis', synonym: 'Vitamin D resistant rickets',
      about: 'X-linked hypophosphataemia (PHEX gene): the kidneys lose phosphate, giving rickets that ordinary vitamin D does not cure, with low blood phosphate.' },
  ];

  LIST.forEach(d => {
    d.id = 'inh-' + d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  });

  window.INHERITED_DISEASES = { modes: MODES, order: ['AD', 'AR', 'XR', 'XD'], list: LIST };
})();
