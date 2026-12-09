/* ============================================================
   Study Buddy — Service Worker  v4
   - Caches all assets on install (best-effort, won't fail if one image is missing)
   - All scripts are vendored locally — no internet required
   - Cache-first strategy for all GET requests
   ============================================================ */

const CACHE_NAME = 'study-buddy-v152';

/* All local files to pre-cache on install.
   IMPORTANT: this list must contain every <script src> in index.html. Seven
   data files (medinfo, brain labels, MRI quiz, vein formation, histology
   slides/ids, hematopoiesis) were missing here, so those modules broke when the
   app was opened offline even though the rest of it worked. */
const LOCAL_ASSETS = [
  '/index.html',
  '/manifest.json',
  '/labels.json',
  '/progress.js',
  '/histology-questions.js',
  '/anatomy-questions.js',
  '/embryo-questions.js',
  '/czech-questions.js',
  '/medinfo-questions.js',
  '/czechQuestionBanks.js',
  '/muscle-bank.js',
  '/artery-game.js',
  '/artery-assembly-data.js',
  '/timeline-data.js',
  '/dissection-questions.js',
  '/brain-atlas-data.js',
  '/brain-labels.js',
  '/brain-mri-quiz-data.js',
  '/vein-formation-data.js',
  '/histology-slides-data.js',
  '/histology-slide-ids.js',
  '/hematopoiesis-map-data.js',
  '/physiology-tf.js',
  '/physiology-tf-block2.js',
  '/physiology-formulas.js',
  '/physiology-ranges.js',
  '/physiology-glossary.js',
  '/images/physiology/circulation-dual-system.jpg',
  '/images/physiology/circulation-organ-beds.jpg',
  '/artery-3d-topology.js',
  '/artery-3d-geometry.js',
  '/artery-3d.js',
  /* Vendored scripts — fully offline, no CDN needed */
  '/vendor/react.min.js',
  '/vendor/react-dom.min.js',
  '/vendor/babel.min.js',
  '/vendor/pdf.min.js',
  '/vendor/pdf.worker.min.js',
  '/vendor/three.min.js',
  '/vendor/fonts/eb-garamond-400.woff2',
  '/vendor/fonts/eb-garamond-500.woff2',
  '/vendor/fonts/ibm-plex-mono-400.woff2',
  '/vendor/fonts/ibm-plex-mono-500.woff2',
  '/images/muscles/obliquus-capitis-inferior-gilroy-crop.png',
  '/images/muscles/pelvic-floor.jpg',
  '/images/muscles/gluteal-region.jpg',
  '/images/muscles/medial-thigh-deep.jpg',
  '/images/muscles/medial-thigh-superficial.jpg',
  '/images/muscles/anterior-thigh.jpg',
  '/images/muscles/posterior-thigh.jpg',
  '/images/muscles/anterior-leg.jpg',
  '/images/muscles/lateral-leg.jpg',
  '/images/muscles/posterior-leg-superficial.jpg',
  '/images/muscles/posterior-leg-deep.jpg',
  '/images/muscles/dorsal-foot.jpg',
  '/images/muscles/sole-layer1.jpg',
  '/images/muscles/sole-deep-layers.jpg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/Peritoneum/DAF36D83-A190-4AB5-9951-CA9DA4957481.png',
  '/Peritoneum/Vertebra.png',
  '/Peritoneum/Gemini_Generated_Image_lt3305lt3305lt33.png',
  '/Peritoneum/Gemini_Generated_Image_owcvupowcvupowcv.png',
  '/Peritoneum/vertebra-cropped.png',
  '/Peritoneum/vertebra-cut.png',
  '/Peritoneum/rib-cropped.png',
  '/Wound-man,_16th_Century_Wellcome_L0010200.webp',
  /* Real MRI axial slices — 221 slices (IXI-T1) */
  '/mri-slices/axial_000.jpg','/mri-slices/axial_001.jpg','/mri-slices/axial_002.jpg',
  '/mri-slices/axial_003.jpg','/mri-slices/axial_004.jpg','/mri-slices/axial_005.jpg',
  '/mri-slices/axial_006.jpg','/mri-slices/axial_007.jpg','/mri-slices/axial_008.jpg',
  '/mri-slices/axial_009.jpg','/mri-slices/axial_010.jpg','/mri-slices/axial_011.jpg',
  '/mri-slices/axial_012.jpg','/mri-slices/axial_013.jpg','/mri-slices/axial_014.jpg',
  '/mri-slices/axial_015.jpg','/mri-slices/axial_016.jpg','/mri-slices/axial_017.jpg',
  '/mri-slices/axial_018.jpg','/mri-slices/axial_019.jpg','/mri-slices/axial_020.jpg',
  '/mri-slices/axial_021.jpg','/mri-slices/axial_022.jpg','/mri-slices/axial_023.jpg',
  '/mri-slices/axial_024.jpg','/mri-slices/axial_025.jpg','/mri-slices/axial_026.jpg',
  '/mri-slices/axial_027.jpg','/mri-slices/axial_028.jpg','/mri-slices/axial_029.jpg',
  '/mri-slices/axial_030.jpg','/mri-slices/axial_031.jpg','/mri-slices/axial_032.jpg',
  '/mri-slices/axial_033.jpg','/mri-slices/axial_034.jpg','/mri-slices/axial_035.jpg',
  '/mri-slices/axial_036.jpg','/mri-slices/axial_037.jpg','/mri-slices/axial_038.jpg',
  '/mri-slices/axial_039.jpg','/mri-slices/axial_040.jpg','/mri-slices/axial_041.jpg',
  '/mri-slices/axial_042.jpg','/mri-slices/axial_043.jpg','/mri-slices/axial_044.jpg',
  '/mri-slices/axial_045.jpg','/mri-slices/axial_046.jpg','/mri-slices/axial_047.jpg',
  '/mri-slices/axial_048.jpg','/mri-slices/axial_049.jpg','/mri-slices/axial_050.jpg',
  '/mri-slices/axial_051.jpg','/mri-slices/axial_052.jpg','/mri-slices/axial_053.jpg',
  '/mri-slices/axial_054.jpg','/mri-slices/axial_055.jpg','/mri-slices/axial_056.jpg',
  '/mri-slices/axial_057.jpg','/mri-slices/axial_058.jpg','/mri-slices/axial_059.jpg',
  '/mri-slices/axial_060.jpg','/mri-slices/axial_061.jpg','/mri-slices/axial_062.jpg',
  '/mri-slices/axial_063.jpg','/mri-slices/axial_064.jpg','/mri-slices/axial_065.jpg',
  '/mri-slices/axial_066.jpg','/mri-slices/axial_067.jpg','/mri-slices/axial_068.jpg',
  '/mri-slices/axial_069.jpg','/mri-slices/axial_070.jpg','/mri-slices/axial_071.jpg',
  '/mri-slices/axial_072.jpg','/mri-slices/axial_073.jpg','/mri-slices/axial_074.jpg',
  '/mri-slices/axial_075.jpg','/mri-slices/axial_076.jpg','/mri-slices/axial_077.jpg',
  '/mri-slices/axial_078.jpg','/mri-slices/axial_079.jpg','/mri-slices/axial_080.jpg',
  '/mri-slices/axial_081.jpg','/mri-slices/axial_082.jpg','/mri-slices/axial_083.jpg',
  '/mri-slices/axial_084.jpg','/mri-slices/axial_085.jpg','/mri-slices/axial_086.jpg',
  '/mri-slices/axial_087.jpg','/mri-slices/axial_088.jpg','/mri-slices/axial_089.jpg',
  '/mri-slices/axial_090.jpg','/mri-slices/axial_091.jpg','/mri-slices/axial_092.jpg',
  '/mri-slices/axial_093.jpg','/mri-slices/axial_094.jpg','/mri-slices/axial_095.jpg',
  '/mri-slices/axial_096.jpg','/mri-slices/axial_097.jpg','/mri-slices/axial_098.jpg',
  '/mri-slices/axial_099.jpg','/mri-slices/axial_100.jpg','/mri-slices/axial_101.jpg',
  '/mri-slices/axial_102.jpg','/mri-slices/axial_103.jpg','/mri-slices/axial_104.jpg',
  '/mri-slices/axial_105.jpg','/mri-slices/axial_106.jpg','/mri-slices/axial_107.jpg',
  '/mri-slices/axial_108.jpg','/mri-slices/axial_109.jpg','/mri-slices/axial_110.jpg',
  '/mri-slices/axial_111.jpg','/mri-slices/axial_112.jpg','/mri-slices/axial_113.jpg',
  '/mri-slices/axial_114.jpg','/mri-slices/axial_115.jpg','/mri-slices/axial_116.jpg',
  '/mri-slices/axial_117.jpg','/mri-slices/axial_118.jpg','/mri-slices/axial_119.jpg',
  '/mri-slices/axial_120.jpg','/mri-slices/axial_121.jpg','/mri-slices/axial_122.jpg',
  '/mri-slices/axial_123.jpg','/mri-slices/axial_124.jpg','/mri-slices/axial_125.jpg',
  '/mri-slices/axial_126.jpg','/mri-slices/axial_127.jpg','/mri-slices/axial_128.jpg',
  '/mri-slices/axial_129.jpg','/mri-slices/axial_130.jpg','/mri-slices/axial_131.jpg',
  '/mri-slices/axial_132.jpg','/mri-slices/axial_133.jpg','/mri-slices/axial_134.jpg',
  '/mri-slices/axial_135.jpg','/mri-slices/axial_136.jpg','/mri-slices/axial_137.jpg',
  '/mri-slices/axial_138.jpg','/mri-slices/axial_139.jpg','/mri-slices/axial_140.jpg',
  '/mri-slices/axial_141.jpg','/mri-slices/axial_142.jpg','/mri-slices/axial_143.jpg',
  '/mri-slices/axial_144.jpg','/mri-slices/axial_145.jpg','/mri-slices/axial_146.jpg',
  '/mri-slices/axial_147.jpg','/mri-slices/axial_148.jpg','/mri-slices/axial_149.jpg',
  '/mri-slices/axial_150.jpg','/mri-slices/axial_151.jpg','/mri-slices/axial_152.jpg',
  '/mri-slices/axial_153.jpg','/mri-slices/axial_154.jpg','/mri-slices/axial_155.jpg',
  '/mri-slices/axial_156.jpg','/mri-slices/axial_157.jpg','/mri-slices/axial_158.jpg',
  '/mri-slices/axial_159.jpg','/mri-slices/axial_160.jpg','/mri-slices/axial_161.jpg',
  '/mri-slices/axial_162.jpg','/mri-slices/axial_163.jpg','/mri-slices/axial_164.jpg',
  '/mri-slices/axial_165.jpg','/mri-slices/axial_166.jpg','/mri-slices/axial_167.jpg',
  '/mri-slices/axial_168.jpg','/mri-slices/axial_169.jpg','/mri-slices/axial_170.jpg',
  '/mri-slices/axial_171.jpg','/mri-slices/axial_172.jpg','/mri-slices/axial_173.jpg',
  '/mri-slices/axial_174.jpg','/mri-slices/axial_175.jpg','/mri-slices/axial_176.jpg',
  '/mri-slices/axial_177.jpg','/mri-slices/axial_178.jpg','/mri-slices/axial_179.jpg',
  '/mri-slices/axial_180.jpg','/mri-slices/axial_181.jpg','/mri-slices/axial_182.jpg',
  '/mri-slices/axial_183.jpg','/mri-slices/axial_184.jpg','/mri-slices/axial_185.jpg',
  '/mri-slices/axial_186.jpg','/mri-slices/axial_187.jpg','/mri-slices/axial_188.jpg',
  '/mri-slices/axial_189.jpg','/mri-slices/axial_190.jpg','/mri-slices/axial_191.jpg',
  '/mri-slices/axial_192.jpg','/mri-slices/axial_193.jpg','/mri-slices/axial_194.jpg',
  '/mri-slices/axial_195.jpg','/mri-slices/axial_196.jpg','/mri-slices/axial_197.jpg',
  '/mri-slices/axial_198.jpg','/mri-slices/axial_199.jpg','/mri-slices/axial_200.jpg',
  '/mri-slices/axial_201.jpg','/mri-slices/axial_202.jpg','/mri-slices/axial_203.jpg',
  '/mri-slices/axial_204.jpg','/mri-slices/axial_205.jpg','/mri-slices/axial_206.jpg',
  '/mri-slices/axial_207.jpg','/mri-slices/axial_208.jpg','/mri-slices/axial_209.jpg',
  '/mri-slices/axial_210.jpg','/mri-slices/axial_211.jpg','/mri-slices/axial_212.jpg',
  '/mri-slices/axial_213.jpg','/mri-slices/axial_214.jpg','/mri-slices/axial_215.jpg',
  '/mri-slices/axial_216.jpg','/mri-slices/axial_217.jpg','/mri-slices/axial_218.jpg',
  '/mri-slices/axial_219.jpg','/mri-slices/axial_220.jpg',
  /* Blood vessels */
  '/Blood%20vessels/Abdomenal%20Aorta.jpg',
  '/Blood%20vessels/Abdominal%20Aorta.jpg',
  '/Blood%20vessels/Aortic%20Arch.jpg',
  '/Blood%20vessels/Brain.jpg',
  '/Blood%20vessels/Femail%20Repoductive.jpg',
  '/Blood%20vessels/Head%20.jpg',
  '/Blood%20vessels/Head%20Blood%20Supply.jpg',
  '/Blood%20vessels/Head%20Drainage.jpg',
  '/Blood%20vessels/Maxillary%20Artery.jpg',
  '/Blood%20vessels/Portal%20Vein.jpg',
  '/Blood%20vessels/Thoracic%20Aorta.jpg',
  '/Blood%20vessels/Veneus%20Drainage.jpg',
  '/Blood%20vessels/Screenshot%202026-05-14%20at%206.40.03.png',
  /* Cardiac Vessels */
  '/CardiacVessels/cardiac-vessels.jpg',
  /* Cross section */
  '/Cross%20section/Cross-section1.jpg',
  '/Cross%20section/Cross-section2.jpg',
  '/Cross%20section/Cross-section3.jpg',
  '/Cross%20section/Cross-section4.jpg',
  '/Cross%20section/Cross-section5.jpg',
  /* General */
  '/General/11.jpg',
  '/General/12.jpg',
  '/General/13.jpg',
  '/General/14.jpg',
  '/General/15.jpg',
  '/General/16.jpg',
  '/General/17.jpg',
  '/General/18.jpg',
  /* Lymph drainage */
  '/Lymph%20drainage/Lower%20part.jpg',
  '/Lymph%20drainage/Upper%20part.jpg',
  /* Nerve */
  '/Nerve/11.jpg',
  '/Nerve/12.jpg',
  '/Nerve/13.jpg',
  '/Nerve/14.jpg',
  '/Nerve/15.jpg',
  /* Organs Syntopy */
  '/Oragns%20Sytopy/Lung%20Impression.jpg',
  /* Radiography */
  '/Radiography/Radiography1.jpg',
  '/Radiography/Radiography2.jpg',
  '/Radiography/Radiography3.jpg',
  '/Radiography/Radiography4.jpg',
  '/Radiography/Radiography5.jpg',
  '/Radiography/Radiography6.jpg',
  '/Radiography/Radiography7.jpg',
  '/Radiography/Radiography8.jpg',
  '/Radiography/Radiography9.jpg',
  '/Radiography/Radiography10.jpg',
  '/Radiography/Radiography11.jpg',
  '/Radiography/Radiography12.jpg',
  '/Radiography/Radiography13.jpg',
  '/Radiography/Radiography14.jpg',
  '/Radiography/Radiography15.jpg',
  /* Skull Openings */
  '/Skull%20Openings/External.jpg',
  '/Skull%20Openings/Internal.jpg',
  /* Topography */
  '/Topography/Abdominal%20Projections.jpg',
  '/Topography/Carotid%20triangle.jpeg',
  '/Topography/Heart%20Asscultation.png',
  '/Topography/Infra-temporal%20fossa.JPG',
  '/Topography/Liver%20segments.jpg',
  '/Topography/Lung%20recesses.jpg',
  '/Topography/Mediastinum.jpg',
  '/Topography/Orbit.jpg',
  '/Topography/Uterus%20Angles.jpg',
  '/Topography/Screenshot%202026-05-14%20at%206.29.06.png',
  '/Topography/Screenshot%202026-05-14%20at%206.36.29.png',
  /* Upper limb muscles */
  '/images/muscles/trapezius-levator-rhomboids.jpg',
  '/images/muscles/latissimus-teres-major.jpg',
  '/images/muscles/subclavius-pec-minor-serratus.jpg',
  '/images/muscles/pec-major-coracobrachialis.jpg',
  '/images/muscles/deltoid.jpg',
  '/images/muscles/rotator-cuff.jpg',
  '/images/muscles/biceps-brachialis.jpg',
  '/images/muscles/triceps-anconeus.jpg',
  '/images/muscles/anterior-forearm.jpg',
  '/images/muscles/posterior-forearm-radialis.jpg',
  '/images/muscles/posterior-forearm-extensors.jpg',
  '/images/muscles/thenar-hypothenar.jpg',
  '/images/muscles/deep-hand.jpg',
  /* Back muscles */
  '/images/muscles/short-nuchal-muscles.jpg',
  '/images/muscles/splenius-muscles.jpg',
  '/images/muscles/serratus-posterior.jpg',
  '/images/muscles/erector-spinae.jpg',
  '/images/muscles/transversospinalis.jpg',
  '/images/muscles/deep-segmental-back.jpg',
  /* Thorax and abdomen muscles */
  '/images/muscles/thoracic-wall.jpg',
  '/images/muscles/diaphragm.jpg',
  '/images/muscles/abdominal-wall.jpg',
  '/images/muscles/posterior-abdominal-wall.jpg',
  /* Facial expression muscles */
  '/images/muscles/facial-expression.jpg',
  /* Head, neck, and tongue muscles */
  '/images/muscles/mastication-muscles.jpg',
  '/images/muscles/suprahyoid-infrahyoid.jpg',
  '/images/muscles/superficial-neck.jpg',
  '/images/muscles/deep-neck-prevertebral.jpg',
  '/images/muscles/tongue-oral-floor.jpg',
  '/images/muscles/soft-palate.jpg',
  '/images/muscles/pharyngeal-muscles.jpg',
  '/images/muscles/laryngeal-muscles.jpg',
  /* Extraocular muscles */
  '/images/muscles/extraocular-muscles.jpg',
  /* Middle ear muscles */
  '/images/muscles/middle-ear-muscles.jpg',
  /* Atlas Recall — Rohen Color Atlas, Trunk, Upper & Lower Limb (183 plates) */
  '/atlas-recall/app_data.json',
  '/vhd-pin-quiz/data.json',
  '/atlas-recall/composites/p187_comp.jpg','/atlas-recall/composites/p188_comp.jpg','/atlas-recall/composites/p189_comp.jpg',
  '/atlas-recall/composites/p190_comp.jpg','/atlas-recall/composites/p191_comp.jpg','/atlas-recall/composites/p192_comp.jpg',
  '/atlas-recall/composites/p193_comp.jpg','/atlas-recall/composites/p194_comp.jpg','/atlas-recall/composites/p195_comp.jpg',
  '/atlas-recall/composites/p196_comp.jpg','/atlas-recall/composites/p197_comp.jpg','/atlas-recall/composites/p198_comp.jpg',
  '/atlas-recall/composites/p199_comp.jpg','/atlas-recall/composites/p200_comp.jpg','/atlas-recall/composites/p201_comp.jpg',
  '/atlas-recall/composites/p202_comp.jpg','/atlas-recall/composites/p203_comp.jpg','/atlas-recall/composites/p204_comp.jpg',
  '/atlas-recall/composites/p205_comp.jpg','/atlas-recall/composites/p206_comp.jpg','/atlas-recall/composites/p207_comp.jpg',
  '/atlas-recall/composites/p208_comp.jpg','/atlas-recall/composites/p209_comp.jpg','/atlas-recall/composites/p210_comp.jpg',
  '/atlas-recall/composites/p211_comp.jpg','/atlas-recall/composites/p212_comp.jpg','/atlas-recall/composites/p213_comp.jpg',
  '/atlas-recall/composites/p214_comp.jpg','/atlas-recall/composites/p215_comp.jpg','/atlas-recall/composites/p216_comp.jpg',
  '/atlas-recall/composites/p217_comp.jpg','/atlas-recall/composites/p218_comp.jpg','/atlas-recall/composites/p219_comp.jpg',
  '/atlas-recall/composites/p220_comp.jpg','/atlas-recall/composites/p221_comp.jpg','/atlas-recall/composites/p222_comp.jpg',
  '/atlas-recall/composites/p223_comp.jpg','/atlas-recall/composites/p224_comp.jpg','/atlas-recall/composites/p225_comp.jpg',
  '/atlas-recall/composites/p226_comp.jpg','/atlas-recall/composites/p227_comp.jpg','/atlas-recall/composites/p228_comp.jpg',
  '/atlas-recall/composites/p229_comp.jpg','/atlas-recall/composites/p230_comp.jpg','/atlas-recall/composites/p231_comp.jpg',
  '/atlas-recall/composites/p232_comp.jpg','/atlas-recall/composites/p233_comp.jpg','/atlas-recall/composites/p234_comp.jpg',
  '/atlas-recall/composites/p368_comp.jpg','/atlas-recall/composites/p369_comp.jpg','/atlas-recall/composites/p370_comp.jpg',
  '/atlas-recall/composites/p371_comp.jpg','/atlas-recall/composites/p372_comp.jpg','/atlas-recall/composites/p373_comp.jpg',
  '/atlas-recall/composites/p374_comp.jpg','/atlas-recall/composites/p375_comp.jpg','/atlas-recall/composites/p376_comp.jpg',
  '/atlas-recall/composites/p377_comp.jpg','/atlas-recall/composites/p378_comp.jpg','/atlas-recall/composites/p379_comp.jpg',
  '/atlas-recall/composites/p380_comp.jpg','/atlas-recall/composites/p381_comp.jpg','/atlas-recall/composites/p382_comp.jpg',
  '/atlas-recall/composites/p383_comp.jpg','/atlas-recall/composites/p384_comp.jpg','/atlas-recall/composites/p385_comp.jpg',
  '/atlas-recall/composites/p386_comp.jpg','/atlas-recall/composites/p387_comp.jpg','/atlas-recall/composites/p388_comp.jpg',
  '/atlas-recall/composites/p389_comp.jpg','/atlas-recall/composites/p390_comp.jpg','/atlas-recall/composites/p391_comp.jpg',
  '/atlas-recall/composites/p392_comp.jpg','/atlas-recall/composites/p393_comp.jpg','/atlas-recall/composites/p394_comp.jpg',
  '/atlas-recall/composites/p395_comp.jpg','/atlas-recall/composites/p396_comp.jpg','/atlas-recall/composites/p397_comp.jpg',
  '/atlas-recall/composites/p398_comp.jpg','/atlas-recall/composites/p399_comp.jpg','/atlas-recall/composites/p400_comp.jpg',
  '/atlas-recall/composites/p401_comp.jpg','/atlas-recall/composites/p402_comp.jpg','/atlas-recall/composites/p403_comp.jpg',
  '/atlas-recall/composites/p404_comp.jpg','/atlas-recall/composites/p405_comp.jpg','/atlas-recall/composites/p406_comp.jpg',
  '/atlas-recall/composites/p407_comp.jpg','/atlas-recall/composites/p408_comp.jpg','/atlas-recall/composites/p409_comp.jpg',
  '/atlas-recall/composites/p410_comp.jpg','/atlas-recall/composites/p411_comp.jpg','/atlas-recall/composites/p412_comp.jpg',
  '/atlas-recall/composites/p413_comp.jpg','/atlas-recall/composites/p414_comp.jpg','/atlas-recall/composites/p415_comp.jpg',
  '/atlas-recall/composites/p416_comp.jpg','/atlas-recall/composites/p417_comp.jpg','/atlas-recall/composites/p418_comp.jpg',
  '/atlas-recall/composites/p419_comp.jpg','/atlas-recall/composites/p420_comp.jpg','/atlas-recall/composites/p421_comp.jpg',
  '/atlas-recall/composites/p422_comp.jpg','/atlas-recall/composites/p423_comp.jpg','/atlas-recall/composites/p424_comp.jpg',
  '/atlas-recall/composites/p425_comp.jpg','/atlas-recall/composites/p426_comp.jpg','/atlas-recall/composites/p427_comp.jpg',
  '/atlas-recall/composites/p428_comp.jpg','/atlas-recall/composites/p429_comp.jpg','/atlas-recall/composites/p430_comp.jpg',
  '/atlas-recall/composites/p431_comp.jpg','/atlas-recall/composites/p432_comp.jpg','/atlas-recall/composites/p433_comp.jpg',
  '/atlas-recall/composites/p434_comp.jpg','/atlas-recall/composites/p435_comp.jpg','/atlas-recall/composites/p436_comp.jpg',
  '/atlas-recall/composites/p437_comp.jpg','/atlas-recall/composites/p438_comp.jpg','/atlas-recall/composites/p439_comp.jpg',
  '/atlas-recall/composites/p440_comp.jpg','/atlas-recall/composites/p441_comp.jpg','/atlas-recall/composites/p442_comp.jpg',
  '/atlas-recall/composites/p443_comp.jpg','/atlas-recall/composites/p444_comp.jpg','/atlas-recall/composites/p445_comp.jpg',
  '/atlas-recall/composites/p446_comp.jpg','/atlas-recall/composites/p447_comp.jpg','/atlas-recall/composites/p448_comp.jpg',
  '/atlas-recall/composites/p449_comp.jpg','/atlas-recall/composites/p450_comp.jpg','/atlas-recall/composites/p451_comp.jpg',
  '/atlas-recall/composites/p452_comp.jpg','/atlas-recall/composites/p453_comp.jpg','/atlas-recall/composites/p454_comp.jpg',
  '/atlas-recall/composites/p455_comp.jpg','/atlas-recall/composites/p456_comp.jpg','/atlas-recall/composites/p457_comp.jpg',
  '/atlas-recall/composites/p458_comp.jpg','/atlas-recall/composites/p459_comp.jpg','/atlas-recall/composites/p460_comp.jpg',
  '/atlas-recall/composites/p461_comp.jpg','/atlas-recall/composites/p462_comp.jpg','/atlas-recall/composites/p463_comp.jpg',
  '/atlas-recall/composites/p464_comp.jpg','/atlas-recall/composites/p465_comp.jpg','/atlas-recall/composites/p466_comp.jpg',
  '/atlas-recall/composites/p467_comp.jpg','/atlas-recall/composites/p468_comp.jpg','/atlas-recall/composites/p469_comp.jpg',
  '/atlas-recall/composites/p470_comp.jpg','/atlas-recall/composites/p471_comp.jpg','/atlas-recall/composites/p472_comp.jpg',
  '/atlas-recall/composites/p473_comp.jpg','/atlas-recall/composites/p474_comp.jpg','/atlas-recall/composites/p475_comp.jpg',
  '/atlas-recall/composites/p476_comp.jpg','/atlas-recall/composites/p477_comp.jpg','/atlas-recall/composites/p478_comp.jpg',
  '/atlas-recall/composites/p479_comp.jpg','/atlas-recall/composites/p480_comp.jpg','/atlas-recall/composites/p481_comp.jpg',
  '/atlas-recall/composites/p482_comp.jpg','/atlas-recall/composites/p483_comp.jpg','/atlas-recall/composites/p484_comp.jpg',
  '/atlas-recall/composites/p485_comp.jpg','/atlas-recall/composites/p486_comp.jpg','/atlas-recall/composites/p487_comp.jpg',
  '/atlas-recall/composites/p488_comp.jpg','/atlas-recall/composites/p489_comp.jpg','/atlas-recall/composites/p490_comp.jpg',
  '/atlas-recall/composites/p491_comp.jpg','/atlas-recall/composites/p492_comp.jpg','/atlas-recall/composites/p493_comp.jpg',
  '/atlas-recall/composites/p494_comp.jpg','/atlas-recall/composites/p495_comp.jpg','/atlas-recall/composites/p496_comp.jpg',
  '/atlas-recall/composites/p497_comp.jpg','/atlas-recall/composites/p498_comp.jpg','/atlas-recall/composites/p499_comp.jpg',
  '/atlas-recall/composites/p500_comp.jpg','/atlas-recall/composites/p501_comp.jpg','/atlas-recall/composites/p502_comp.jpg',
];

/* Cache one URL, silently ignoring failures */
function tryCacheOne(cache, url) {
  return fetch(url)
    .then(res => { if (res && res.ok) cache.put(url, res); })
    .catch(() => {});
}

/* ── Install: pre-cache everything (best-effort — never fails install) ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      /* Cache each asset individually so one 404 doesn't abort the whole install */
      await Promise.allSettled(
        LOCAL_ASSETS.map(url => tryCacheOne(cache, url))
      );
    })
  );
  self.skipWaiting();
});

/* ── Activate: remove old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

/* ── Fetch: cache-first, fall back to network, then cache the result ── */
self.addEventListener('fetch', event => {
  /* Only handle GET — let POST /save-labels go straight to network */
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      /* Not in cache — try network */
      return fetch(event.request).then(response => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        /* Fully offline and not cached */
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});
