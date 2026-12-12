/* Genetics — written part of the final exam (simulation).
 *
 * Every question here comes from a past paper Efraim photographed (Tests XI,
 * XIII, XIV and IL in the old 15-question format, and Papers 03, B and C in the
 * newer 9-question PROBLEMS / ANSWERS format). Nothing was added. Figures are
 * redrawn as SVG from the photos (pedigrees, gels, chromosome diagrams); the two
 * karyotypes are cropped from the photos with no handwriting on them.
 *
 * Data only: the exam screen lives in index.html (GeneticsWrittenExam).
 * Loaded as a plain script before the Babel block; exposes
 * window.GENETICS_WRITTEN.
 */
(function () {
  'use strict';

  /* ── Pedigree renderer ────────────────────────────────────────────
   * Tiny line format, one statement per line:
   *   n ID x gen sex [flags]      node. sex m | f | u (diamond)
   *        flags: a affected · d deceased · p proband arrow · q "?" under it
   *               dot dotted outline (foetus) · ab spontaneous abortion
   *               l=TEXT number written beside the symbol
   *   c A B [cc] [div] [nc]       couple line (cc = consanguineous double line,
   *                               div = divorced, nc = no children)
   *   k A+B > X Y Z               children of a couple
   *   k A > X Y                   children of one shown parent
   *   s X Y                       sibs whose parents are not drawn
   *   t A+B > X Y [mz]            twins from one point (mz = identical)
   *   g I II III                  generation labels down the left
   * x is in columns (1 col = 46 px), gen is 0-based.
   */
  const COL = 46, ROW = 92, SZ = 26, PADX = 20, PADY = 26;

  function parsePed(src) {
    const nodes = {}, couples = [], kids = [], sibs = [], twins = [];
    let gens = null;
    src.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
      const t = line.split(/\s+/);
      if (t[0] === 'n') {
        const n = { id: t[1], x: +t[2], g: +t[3], s: t[4] };
        t.slice(5).forEach(f => {
          if (f.startsWith('l=')) n.label = f.slice(2).replace(/_/g, ' ');
          else n[f] = true;
        });
        nodes[n.id] = n;
      } else if (t[0] === 'c') {
        couples.push({ a: t[1], b: t[2], cc: t.includes('cc'), div: t.includes('div'), nc: t.includes('nc') });
      } else if (t[0] === 'k' || t[0] === 't') {
        const gt = t.indexOf('>');
        const par = t[1].split('+');
        const list = t.slice(gt + 1).filter(x => x !== 'mz');
        (t[0] === 'k' ? kids : twins).push({ par, list, mz: t.includes('mz') });
      } else if (t[0] === 's') {
        sibs.push(t.slice(1));
      } else if (t[0] === 'g') {
        gens = t.slice(1);
      }
    });
    return { nodes, couples, kids, sibs, twins, gens };
  }

  const X = n => PADX + 34 + n.x * COL;
  const Y = n => PADY + n.g * ROW;

  function symbol(n) {
    const cx = X(n), cy = Y(n), h = SZ / 2;
    const fill = n.a ? '#1c1c1a' : '#fff';
    const dash = n.dot ? ' stroke-dasharray="2.5 2.5"' : '';
    let s = '';
    if (n.ab) {
      s += `<polygon points="${cx},${cy - 9} ${cx - 8},${cy + 6} ${cx + 8},${cy + 6}" fill="#1c1c1a"/>`;
    } else if (n.s === 'm') {
      s += `<rect x="${cx - h}" y="${cy - h}" width="${SZ}" height="${SZ}" fill="${fill}" stroke="#1c1c1a" stroke-width="1.8"${dash}/>`;
    } else if (n.s === 'f') {
      s += `<circle cx="${cx}" cy="${cy}" r="${h}" fill="${fill}" stroke="#1c1c1a" stroke-width="1.8"${dash}/>`;
    } else {
      s += `<polygon points="${cx},${cy - h - 2} ${cx + h + 2},${cy} ${cx},${cy + h + 2} ${cx - h - 2},${cy}" fill="${fill}" stroke="#1c1c1a" stroke-width="1.8"${dash}/>`;
    }
    if (n.d) s += `<line x1="${cx - h - 6}" y1="${cy + h + 6}" x2="${cx + h + 6}" y2="${cy - h - 6}" stroke="#1c1c1a" stroke-width="1.6"/>`;
    if (n.p) s += `<line x1="${cx - h - 16}" y1="${cy + h + 14}" x2="${cx - h - 3}" y2="${cy + h + 1}" stroke="#1c1c1a" stroke-width="1.8"/>` +
                  `<polygon points="${cx - h - 2},${cy + h} ${cx - h - 10},${cy + h + 2} ${cx - h - 4},${cy + h + 8}" fill="#1c1c1a"/>`;
    if (n.label) s += `<text x="${cx + h + 2}" y="${cy + h + 9}" font-size="11" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">${n.label}</text>`;
    if (n.q) s += `<text x="${cx}" y="${cy + h + 19}" font-size="15" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">?</text>`;
    return s;
  }

  function lines(p) {
    const L = [], N = p.nodes;
    const ln = (x1, y1, x2, y2) => L.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1c1c1a" stroke-width="1.8"/>`);
    const h = SZ / 2;
    p.couples.forEach(c => {
      const a = N[c.a], b = N[c.b];
      const [l, r] = X(a) < X(b) ? [a, b] : [b, a];
      const y = Y(a);
      if (c.cc) { ln(X(l) + h, y - 2.5, X(r) - h, y - 2.5); ln(X(l) + h, y + 2.5, X(r) - h, y + 2.5); }
      else ln(X(l) + h, y, X(r) - h, y);
      const mx = (X(l) + X(r)) / 2;
      if (c.div) { ln(mx - 6, y + 8, mx - 1, y - 8); ln(mx + 1, y + 8, mx + 6, y - 8); }
      if (c.nc) { ln(mx, y, mx, y + 26); ln(mx - 10, y + 26, mx + 10, y + 26); }
    });
    const drop = (par) => {
      if (par.length === 2) {
        const a = N[par[0]], b = N[par[1]];
        return { x: (X(a) + X(b)) / 2, y: Y(a) };
      }
      const a = N[par[0]];
      return { x: X(a), y: Y(a) + h };
    };
    p.kids.forEach(k => {
      const o = drop(k.par);
      const ks = k.list.map(id => N[id]);
      const yb = Y(ks[0]) - h - 20;
      ln(o.x, o.y, o.x, yb);
      const xs = ks.map(X).concat([o.x]);
      ln(Math.min(...xs), yb, Math.max(...xs), yb);
      ks.forEach(n => ln(X(n), yb, X(n), Y(n) - (n.ab ? 9 : n.s === 'u' ? h + 2 : h)));
    });
    p.twins.forEach(k => {
      const o = drop(k.par);
      const ks = k.list.map(id => N[id]);
      const yb = Y(ks[0]) - h - 34;
      ln(o.x, o.y, o.x, yb);
      ks.forEach(n => ln(o.x, yb, X(n), Y(n) - h));
      if (k.mz) ln((o.x + X(ks[0])) / 2, (yb + Y(ks[0]) - h) / 2, (o.x + X(ks[1])) / 2, (yb + Y(ks[1]) - h) / 2);
    });
    p.sibs.forEach(list => {
      const ks = list.map(id => N[id]);
      const yb = Y(ks[0]) - h - 14;
      ln(X(ks[0]), yb, X(ks[ks.length - 1]), yb);
      ks.forEach(n => ln(X(n), yb, X(n), Y(n) - h));
    });
    return L.join('');
  }

  /* gel: { label: 'allele' | 'bp' | '', rows: ['13','12',...], lanes: { nodeId: [rowIndex, ...] },
   *        thick: { nodeId: true } }  — lanes sit under their symbols, as on the papers. */
  function gelSvg(p, gel, top) {
    const N = p.nodes, ids = Object.keys(gel.lanes);
    const xs = ids.map(id => X(N[id]));
    const x0 = Math.min(...xs) - 30, x1 = Math.max(...xs) + 30;
    const rowH = gel.rowH || 22, pad = 14;
    const h = pad * 2 + rowH * (gel.rows.length - 1);
    let s = `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${h}" fill="#fff" stroke="#1c1c1a" stroke-width="1.6"/>`;
    gel.rows.forEach((r, i) => {
      const y = top + pad + i * rowH;
      if (gel.showRows !== false && r !== '') s += `<text x="${x0 - 6}" y="${y + 4}" font-size="11" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#1c1c1a">${r}</text>`;
    });
    if (gel.label) s += `<text x="${x0 - 34}" y="${top + pad + 4}" font-size="11" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#1c1c1a">${gel.label}</text>`;
    ids.forEach(id => {
      const x = X(N[id]);
      gel.lanes[id].forEach(ri => {
        const y = top + pad + ri * rowH;
        s += `<rect x="${x - 14}" y="${y - (gel.thick && gel.thick[id] ? 2.6 : 1.4)}" width="28" height="${gel.thick && gel.thick[id] ? 5.2 : 2.8}" fill="#1c1c1a"/>`;
      });
    });
    const ax = x1 + 22;
    s += `<line x1="${ax}" y1="${top + 2}" x2="${ax}" y2="${top + h - 8}" stroke="#1c1c1a" stroke-width="1.6"/>` +
         `<polygon points="${ax - 6},${top + h - 12} ${ax + 6},${top + h - 12} ${ax},${top + h}" fill="#1c1c1a"/>` +
         `<text x="${ax + 9}" y="${top + 10}" font-size="15" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">−</text>` +
         `<text x="${ax + 9}" y="${top + h + 2}" font-size="13" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">+</text>`;
    return { svg: s, h, x1: ax + 22 };
  }

  function pedigree(src, opts) {
    opts = opts || {};
    const p = parsePed(src);
    const all = Object.values(p.nodes);
    const maxX = Math.max(...all.map(X)) + SZ + 26;
    const maxG = Math.max(...all.map(n => n.g));
    let body = lines(p) + all.map(symbol).join('');
    let height = PADY + maxG * ROW + SZ + 30;
    let width = maxX;
    let shift = 0;
    if (opts.gel) {
      const g = gelSvg(p, opts.gel, height - 6);
      const minLane = Math.min(...Object.keys(opts.gel.lanes).map(id => X(p.nodes[id]))) - 30;
      const need = opts.gel.label ? 84 : (opts.gel.showRows === false ? 8 : 34);
      shift = Math.max(0, need - minLane);
      body += g.svg;
      height += g.h + 10;
      width = Math.max(width, g.x1);
    }
    if (shift) { body = `<g transform="translate(${shift} 0)">${body}</g>`; width += shift; }
    if (p.gens) {
      body += p.gens.map((g, i) => `<text x="${PADX}" y="${PADY + i * ROW + 5}" font-size="13" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">${g}</text>`).join('');
    }
    const title = opts.title ? `<text x="${PADX}" y="16" font-size="13" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">${opts.title}</text>` : '';
    const dy = opts.title ? 14 : 0;
    return `<svg viewBox="0 0 ${width} ${height + dy}" width="${width}" style="max-width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" role="img">${title}<g transform="translate(0 ${dy})">${body}</g></svg>`;
  }

  /* fig. 1 — normal chromosome (N) and its homologue with an aberration (A).
   * Each arm is a string of gene letters; the centromere sits between the arms. */
  function chromo(nL, nR, aL, aR) {
    const bar = (x, l, r, tag) => {
      const lw = l.length * 15 + 14, rw = r.length * 15 + 14, cx = x + lw;
      const letters = (str, x0) => str.split('').map((c, i) =>
        `<text x="${x0 + 10 + i * 15}" y="26" font-size="15" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">${c}</text>`).join('');
      return letters(l, x) + letters(r, cx + 4) +
        `<rect x="${x}" y="36" width="${lw}" height="9" fill="#fff" stroke="#1c1c1a" stroke-width="1.5"/>` +
        `<rect x="${cx}" y="36" width="${rw}" height="9" fill="#fff" stroke="#1c1c1a" stroke-width="1.5"/>` +
        `<circle cx="${cx}" cy="40.5" r="4.2" fill="#1c1c1a"/>` +
        `<text x="${cx}" y="66" font-size="14" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">(${tag})</text>`;
    };
    const w1 = (nL.length + nR.length) * 15 + 28;
    const w2 = (aL.length + aR.length) * 15 + 28;
    const W = w1 + w2 + 70;
    return `<svg viewBox="0 0 ${W} 74" width="${W}" style="max-width:100%;height:auto" xmlns="http://www.w3.org/2000/svg">` +
      bar(10, nL, nR, 'N') + bar(w1 + 50, aL, aR, 'A') + `</svg>`;
  }

  /* fig. 2 of Test XI — PCR fragment with a constant and a variable (*) Pst I site. */
  function primerMap() {
    const t = (x, y, s, a) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" ${a ? 'text-anchor="' + a + '"' : ''} font-family="Arial, Helvetica, sans-serif" fill="#1c1c1a">${s}</text>`;
    return `<svg viewBox="0 0 420 112" width="420" style="max-width:100%;height:auto" xmlns="http://www.w3.org/2000/svg">` +
      t(12, 18, 'primer') + `<line x1="14" y1="34" x2="70" y2="34" stroke="#1c1c1a" stroke-width="2"/><polygon points="70,29 82,34 70,39" fill="#1c1c1a"/>` +
      `<line x1="12" y1="62" x2="400" y2="62" stroke="#1c1c1a" stroke-width="2"/>` +
      `<line x1="130" y1="54" x2="130" y2="70" stroke="#1c1c1a" stroke-width="2"/><line x1="190" y1="54" x2="190" y2="70" stroke="#1c1c1a" stroke-width="2"/>` +
      t(190, 48, '*', 'middle') + t(70, 90, '30 bp', 'middle') + t(160, 90, '15 bp', 'middle') + t(290, 90, '60 bp', 'middle') +
      `<line x1="345" y1="84" x2="398" y2="84" stroke="#1c1c1a" stroke-width="2"/><polygon points="345,79 333,84 345,89" fill="#1c1c1a"/>` +
      t(398, 106, 'primer', 'end') + t(398, 18, 'fig. 2', 'end') + `</svg>`;
  }

  /* ── Answer checking helpers (used by the exam screen) ───────────── */
  const norm = s => String(s || '').toLowerCase().replace(/[\s.]+/g, '').replace(/[‐-―−]/g, '-');

  // "1/12", "8.3 %", "0.083", "1:12" → number in 0..1 (null if not a number)
  function parseRisk(s) {
    s = String(s || '').trim().replace(',', '.');
    if (!s) return null;
    if (s.includes('=')) s = s.split('=').pop().trim();   // "2pq = 0.0165" -> "0.0165"
    if (/^\s*0\s*(%|$|\(|[a-z])/i.test(s)) return 0;     // "0", "0 %", "0 (no risk)"
    let m = s.match(/(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)/);
    if (m) { const v = (+m[1]) / (+m[2]); return isFinite(v) ? v : null; }
    m = s.match(/(\d+(?:\.\d+)?)\s*%/);
    if (m) return +m[1] / 100;
    m = s.match(/^\D*?(\d+(?:\.\d+)?)/);
    if (m) { const v = +m[1]; return v > 1 ? v / 100 : v; }
    return null;
  }
  function riskIs(value, tol) {
    return s => {
      const v = parseRisk(s);
      if (v == null) return null;
      const t = tol != null ? tol : Math.max(0.0015, value * 0.04);
      return Math.abs(v - value) <= t;
    };
  }
  // HLA: answer = list of genotypes, each a pair of haplotypes like 'A8B4'
  function hlaIs(genotypes) {
    const key = g => g.map(h => h.toUpperCase()).sort().join('/');
    const want = genotypes.map(key).sort().join(' | ');
    return s => {
      const parts = String(s || '').toUpperCase().split(/\bOR\b|\bAND\b|;|\n|,|&/).map(p => p.match(/A\s*\d+\s*B\s*\d+/g)).filter(Boolean)
        .map(hs => hs.map(h => h.replace(/\s+/g, '')));
      if (!parts.length) return null;
      if (parts.some(p => p.length !== 2)) return false;
      return parts.map(key).sort().join(' | ') === want;
    };
  }
  // generation III members, e.g. "III/2, III/4, III/5" or "2, 4, 5"
  function membersIs(nums) {
    const want = nums.slice().sort().join(',');
    return s => {
      const txt = String(s || '').replace(/\bIII\b|3rd|third/gi, ' ');
      const got = (txt.match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= 9);
      if (!got.length) return /none|nobody|no one/i.test(s) ? want === '' : null;
      return [...new Set(got)].sort().join(',') === want;
    };
  }
  function aaIs(list) {
    const want = list.map(a => a.toLowerCase()).join('-');
    return s => {
      const got = (String(s || '').toLowerCase().match(/[a-z]{3}/g) || []).join('-');
      if (!got) return null;
      return got === want;
    };
  }
  function freqsIs(map) {
    return s => {
      const re = /(AaBb|Aabb|aaBb|aabb)\s*[:=\-–]?\s*(\d+(?:[.,]\d+)?)/g;
      const got = {}; let m;
      while ((m = re.exec(String(s || '')))) got[m[1]] = parseFloat(m[2].replace(',', '.'));
      const keys = Object.keys(map);
      if (!Object.keys(got).length) return null;
      return keys.every(k => got[k] != null && Math.abs(got[k] - map[k]) <= 1.1) &&
             Object.keys(got).every(k => map[k] != null);
    };
  }
  const has = (...words) => s => { const t = norm(s); if (!t) return null; return words.every(w => (Array.isArray(w) ? w.flat() : [w]).some(x => t.includes(norm(x)))); };
  const yesIs = want => s => {
    const t = norm(s); if (!t) return null;
    const no = /^(no|not|non)|noninformative|notinformative|uninformative|^ne$/.test(t);
    const yes = /^(yes|ano|informative)/.test(t) && !no;
    if (!no && !yes) return null;
    return want ? yes : no;
  };

  window.GW_RENDER = { pedigree, chromo, primerMap };
  window.GW_CHECK = { parseRisk, riskIs, hlaIs, membersIs, aaIs, freqsIs, has, yesIs, norm };
})();
(function () {
  'use strict';
  const R = window.GW_RENDER, C = window.GW_CHECK;

  /* ── shared figures ───────────────────────────────────────────── */
  const PED_HAEMO_FEMALE_FOETUS = R.pedigree(`
    g I. II.
    n I1 2 0 m l=1
    n I2 4.4 0 f p l=2
    n I3 8.6 0 m a l=3
    c I1 I2
    s I2 I3
    n II1 0 1 m a l=1
    n II2 6.4 1 f dot l=2
    k I1+I2 > II1 II2`, { title: 'pedigree I', gel: { rows: ['', ''], showRows: false,
      lanes: { II1: [1], I1: [0], I2: [1], II2: [0, 1], I3: [1] }, thick: { I2: true } } });

  const PED_HAEMO_MALE_FOETUS = R.pedigree(`
    n I1 2.4 0 m
    n I2 5 0 f p
    n I3 9.4 0 m a
    c I1 I2
    s I2 I3
    n II1 0 1 m a
    n II2 7.2 1 m dot
    k I1+I2 > II1 II2`, { title: 'Pedigree I', gel: { rows: ['', ''], showRows: false,
      lanes: { II1: [0], I1: [0], I2: [0, 1], II2: [1], I3: [0] } } });

  const PED_III_15 = `
    g I II III IV V
    n I1 3 0 f l=1
    n I2 5.2 0 m l=2
    n II1 0.5 1 f l=1
    n II2 3 1 m l=2
    n II3 5.2 1 f l=3
    n II4 7.7 1 m l=4
    n III1 0.5 2 f l=1
    n III2 2.6 2 m a l=2
    n III3 5.8 2 m l=3
    n III4 8.4 2 f l=4
    n IV1 0.4 3 m l=1
    n IV2 2.4 3 m l=2
    n IV3 5.6 3 f l=3
    n IV4 8 3 f l=4
    n V1 4 4 u p l=1
    c I1 I2
    k I1+I2 > II2 II3
    c II1 II2
    c II3 II4
    k II1+II2 > III2
    k II3+II4 > III3
    c III1 III2
    c III3 III4
    k III1+III2 > IV1 IV2
    k III3+III4 > IV3 IV4
    c IV2 IV3 cc
    k IV2+IV3 > V1`;

  const PED_II_CA = `
    g I II III
    n III1 0 2 m l=1
    n III2 1.4 2 f l=2
    n III3 2.8 2 f l=3
    n II1 4.3 1 f
    n II2 5.7 1 m a
    n I1 7.1 0 m
    n I2 8.5 0 f a
    n II3 9.9 1 f a
    n II4 11.3 1 m
    n III4 12.7 2 f l=4
    n III5 14.1 2 m l=5
    n III6 15.5 2 m l=6
    c I1 I2
    k I1+I2 > II2 II3
    c II1 II2
    c II3 II4
    k II1+II2 > III1 III2 III3
    k II3+II4 > III4 III5 III6`;

  const PED_PKD_EXTRA = (lanes, thick) => R.pedigree(`
    n F 4.4 0 m a
    n M 6.8 0 f
    c F M
    n S 0 1 m a
    n D1 2.2 1 f a
    n P 9.2 1 f p
    k F+M > S D1 P`, { title: 'Pedigree I', gel: { rows: ['', ''], showRows: false, lanes, thick } });

  const KARYO_DOWN_F = { img: 'images/genetics/karyotype-test-IL.jpg', caption: 'Karyotype' };
  const KARYO_DOWN_M = { img: 'images/genetics/karyotype-test-XIV.jpg', caption: 'Karyotype (the edge of the photo cuts off pair 19)' };

  /* ── shared option lists (answer sheet, question 4) ───────────── */
  const EFFECT = ['no effect', 'change of amino acid', 'new stop codon', 'frame shift'];
  const MUTTYPE = ['deletion', 'adition', 'transition', 'transversion'];

  const why4 = {
    sub: 'A single base was swapped for another base, so the reading frame stays the same: a frame shift needs an insertion or deletion of a number of bases that is not a multiple of three.',
    del: 'Nothing was removed: the length of the sequence is unchanged, it is a substitution.',
    add: 'Nothing was inserted: the length of the sequence is unchanged, it is a substitution.',
  };

  /* ── shared question: progeny AaBb x aabb, 20 / 74 / 84 / 22 ───── */
  const Q_LINK_20_74 = {
    id: 'gw-link-20-74-84-22', topic: 'Linkage and map distance',
    html: `In a progeny of heterozygotes <i>AaBb</i> and homozygotes <i>aabb</i> the following segregation ratio was found: 20 individuals had both dominant traits (A and B), 74 had phenotype A but not B, 84 had phenotype B but not A and 22 individuals had neither A nor B phenotype.
      <div class="gw-sub">a) Write progeny genotypes and their frequency in percent.</div>
      <div class="gw-sub">b) Determine the map distance between A and B loci in cM.</div>
      <div class="gw-sub">c) Determine the linkage phase.</div>`,
    parts: [
      { k: 'a', type: 'text', label: 'a) Progeny genotypes and their frequency in percent:', wide: true,
        model: 'AaBb 10 %, Aabb 37 %, aaBb 42 %, aabb 11 %', check: C.freqsIs({ AaBb: 10, Aabb: 37, aaBb: 42, aabb: 11 }),
        explain: 'In a test cross every phenotype shows the gamete the heterozygous parent gave. Total = 20 + 74 + 84 + 22 = 200. AB = AaBb 20/200 = 10 %, A not B = Aabb 74/200 = 37 %, B not A = aaBb 84/200 = 42 %, neither = aabb 22/200 = 11 %.' },
      { k: 'b', type: 'text', label: 'b) Map distance:', model: '21 cM', check: C.riskIs(0.21, 0.006),
        explain: 'The two small classes are the recombinants: AaBb (20) + aabb (22) = 42 of 200 = 21 % recombination = 21 cM.',
        wrong: ['79 cM: that is the share of parental (non-recombinant) offspring, not the distance.', '42 cM: 42 is the number of recombinant individuals, it still has to be divided by 200.'] },
      { k: 'c', type: 'text', label: 'c) Linkage phase:', model: 'trans (repulsion): the parent carried Ab / aB',
        check: C.has([['trans', 'repulsion']]),
        explain: 'The large classes (Ab 74 and aB 84) are the parental chromosomes, so the heterozygote had A with b and a with B on the same chromosome: trans phase (repulsion).',
        wrong: ['cis: cis (coupling) would make AB and ab the large classes; here they are the small, recombinant ones.'] },
    ],
  };

  /* ───────────────────────────────────────────────────────────────
   *  TEST No. IL
   * ─────────────────────────────────────────────────────────────── */
  const IL = {
    id: 'IL', format: 'old', title: 'Test IL', testNo: 'IL',
    questions: [
      { n: 1, id: 'gw-IL-1', topic: 'Blood groups and paternity',
        html: `The mother has blood groups A, N, her child A, N. Write the AB0 and MN phenotypes of the men, who are
          <div class="gw-sub">a) possible fathers</div><div class="gw-sub">b) excluded as fathers</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers:', model: '0, A, B and AB, each with MN or N',
            explain: 'MN: mother and child are both N (NN), so the father must have given N: he is N (NN) or MN. AB0: the child is A. If the mother gave A, the father may have given A or 0, which a man of any AB0 phenotype can carry (A, B as B0, AB, 0). So every AB0 phenotype is possible.' },
          { k: 'b', type: 'text', label: 'b) excluded as fathers:', model: 'every man with phenotype M (whatever his AB0 group)',
            check: C.has('m'), explain: 'Only the MN system excludes anyone: a man with phenotype M (MM) has no N allele to give. No AB0 phenotype is excluded (a BB man would be, but phenotype B also includes B0 men).',
            wrong: ['"B" or "BB": the phenotype B includes B0 men, who can pass 0. Only the genotype BB is excluded, and the question asks for phenotypes.'] },
        ] },
      Object.assign({ n: 2 }, Q_LINK_20_74),
      { n: 3, id: 'gw-IL-3', topic: 'Population genetics (Hardy–Weinberg)', consensus: "We had a problem with this question: the past answers disagreed. The four groups add up to 430 donors; with 430, allele A = 0.137 and allele B = 0.091, so all four statements are \"no\".",
        html: `In a database of blood donors of a small hospital there are 255 individuals with blood group 0, 99 donors with blood group A, 64 donors with blood group B and 12 donors with blood group AB. In this population sample, frequency of
          <div class="gw-sub">a) allele A is 0.15</div><div class="gw-sub">b) allele B is 0.1</div>
          <div class="gw-sub">c) recessive homozygotes is 0.0625</div><div class="gw-sub">d) heterozygotes is higher compared to homozygotes</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, false, false, false], why: [
          'No. N = 255 + 99 + 64 + 12 = 430. r(0) = √(255/430) = 0.770; q(A) = √((255+99)/430) − r = 0.907 − 0.770 = 0.137, not 0.15. (0.15 would come out only with 225 donors of group 0 and N = 400.)',
          'No. p(B) = √((255+64)/430) − r = 0.861 − 0.770 = 0.091, not 0.1.',
          'No. Recessive homozygotes are the 00 people: r² = 255/430 = 0.593. 0.0625 is not any genotype frequency here.',
          'No. Heterozygotes = 2pq + 2pr + 2qr = 0.025 + 0.141 + 0.211 = 0.377; homozygotes = 0.593 + 0.019 + 0.008 = 0.620. Homozygotes are more common.',
        ] }],
        explain: 'Use r = √(f 0) first, then (q + r)² = f(0) + f(A) and (p + r)² = f(0) + f(B). Always add up the sample yourself (430 here) instead of assuming 400.' },
      { n: 4, id: 'gw-IL-4', topic: 'Mutations and the genetic code',
        html: `A segment of working (noncoding, negative) DNA strand has the following nucleotide sequence:
          <div class="gw-seq">3´ <span class="gw-frame">C</span>AA AGG TGT AAA TGC GGA 5´</div>
          Assume that the first nucleotide from 3´ end has been mutated to T.
          <div class="gw-sub">a) Write the sequence of aminoacids resulting from translation of the mutated DNA</div>
          <div class="gw-sub">b) What would the ultimate effect be? (Choose from the terms, and check the appropriate box with X)</div>
          <div class="gw-sub">c) How do we call this type of mutation? (Choose from the terms, and check the appropriate box with X)</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Sequence of aminoacids:', wide: true, model: 'Ile – Ser – Thr – Phe – Thr – Pro',
            check: C.aaIs(['ile', 'ser', 'thr', 'phe', 'thr', 'pro']),
            explain: 'The template strand is read 3´→5´ and the mRNA is its complement 5´→3´. Mutated template 3´ TAA AGG TGT AAA TGC GGA 5´ gives mRNA 5´ AUU UCC ACA UUU ACG CCU 3´ = Ile Ser Thr Phe Thr Pro. (Before the mutation the first codon was GUU = Val.)',
            wrong: ['Reading the strand directly as mRNA (CAA = Gln …) ignores that this is the non-coding (template) strand.'] },
          { k: 'b', type: 'choice', label: 'b)', options: EFFECT, answer: 1, why: [
            'Not silent: GUU (Val) became AUU (Ile), a different amino acid.',
            'Yes: Val → Ile, one amino acid changes (missense).',
            'AUU is not a stop codon (stops are UAA, UAG, UGA).',
            why4.sub] },
          { k: 'c', type: 'choice', label: 'c)', options: MUTTYPE, answer: 2, why: [
            why4.del, why4.add,
            'Yes: C → T is pyrimidine → pyrimidine, which is a transition.',
            'A transversion swaps a purine for a pyrimidine (or back). C and T are both pyrimidines.'] },
        ] },
      { n: 5, id: 'gw-IL-5', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The parents have a son who is affected by <b>haemophilia A</b>. The mother has a brother also affected by haemophilia A and she is pregnant again. Below <b>(pedigree I)</b> the results of indirect DNA diagnostics are shown (RFLP - Southern blot hybridisation), using an extragenic polymorphism with probability of recombination 1%. Prenatal examination showed the foetus sex is female.
          <div class="gw-fig">${PED_HAEMO_FEMALE_FOETUS}</div>
          Answer the following questions:
          <div class="gw-sub">a) Are the results informative for determination of the foetus's genotype?</div>
          If your answer for a) is yes, then determine:
          <div class="gw-sub">b) What will be the genotype of the foetus? (Use symbols X<sup>+</sup> for normal allele and X<sup>h</sup> for mutant allele)</div>
          <div class="gw-sub">c) What is the probability that the foetus would be carrier of haemophilia A?</div>
          If your answer for a) is no, then the questions b) and c) should be answered using the rules for genealogy evaluation only.`,
        parts: [
          { k: 'a', type: 'text', label: 'a)', model: 'No, not informative', check: C.yesIs(false),
            explain: 'The mother (I/2) has one thick band: she is homozygous for the marker, so both of her X chromosomes carry the same marker allele. Whatever X the foetus got from her, it shows the same band, so the marker cannot tell the mutant X from the normal one.',
            wrong: ['"Yes": the foetus does show two bands, but the lower one comes from the mother, who has that allele on both X chromosomes.'] },
          { k: 'b', type: 'text', label: 'b)', model: 'X⁺X⁺ or X⁺Xʰ (phenotypically healthy)',
            explain: 'The foetus is a girl, so she gets the father\'s normal X⁺ for sure. From the mother she gets X⁺ or Xʰ with equal chance.' },
          { k: 'c', type: 'text', label: 'c)', model: '50 %', check: C.riskIs(0.5, 0.01),
            explain: 'The mother is an obligate carrier (affected son and affected brother). Genealogy only: a daughter of a carrier mother is a carrier with probability 1/2. The 1 % recombination is not used because the test is not informative.',
            wrong: ['99 % or 1 %: those would apply only if the test were informative.'] },
        ] },
      { n: 6, id: 'gw-IL-6', topic: 'DNA diagnostics in a pedigree (PCR)',
        html: `The <b>pedigree II</b> (next page) shows the family with an autosomal dominant disease with late onset and the results of indirect DNA diagnostics – PCR analysis of a (CA)<sub>n</sub> intragenic polymorphism. Determine which members of 3<sup>rd</sup> generation are carriers of the mutant allele.
          <div class="gw-fig">${R.pedigree(PED_II_CA, { title: 'pedigree II.', gel: { label: 'allele', rows: ['13', '12', '7', '2', '3'],
            lanes: { III1: [0, 2], III2: [2], III3: [0, 3], II1: [2, 3], II2: [0, 2], I1: [0, 1], I2: [1, 2], II3: [1, 2], II4: [3, 4], III4: [2, 3], III5: [2, 4], III6: [1, 3] } } })}</div>`,
        parts: [{ k: 'a', type: 'text', label: '6.', wide: true, model: 'III/2, III/4 and III/5', check: C.membersIs([2, 4, 5]),
          explain: 'Find the allele that travels with the disease. I/1 (healthy) is 13/12, I/2 (affected) is 12/7. Both affected children carry 7 from their mother (II/2 = 13/7, II/3 = 12/7) and 13 or 12 from the father, so the mutation sits on allele 7. Left family: II/1 is 7/2, so a child carries the father\'s 7 only if it has 7 that cannot be the mother\'s: III/1 = 13/7 (13 from father, 7 from mother) — not a carrier; III/2 = 7/7 (one 7 must be from the father) — carrier; III/3 = 13/2 — not. Right family: II/4 is 2/3, so any child with 7 got it from II/3: III/4 = 7/2 and III/5 = 7/3 are carriers, III/6 = 12/2 is not.',
          wrong: ['III/1: allele 7 is there, but II/1 also has 7 and III/1 got the 13 from the father, so his 7 is the mother\'s.'] }] },
      { n: 7, id: 'gw-IL-7', topic: 'Karyotype',
        html: `Consider enclosed karyotype and determine
          <div class="gw-sub">a) cytogenetic diagnosis (write karyotype in symbols),</div><div class="gw-sub">b) clinical diagnosis (syndrome).</div>`,
        image: KARYO_DOWN_F,
        parts: [
          { k: 'a', type: 'text', label: 'a) Cytogenetic diagnosis (write karyotype in symbols):', wide: true,
            model: '46,XX,+21,der(21;21)(q10;q10)  (also written 46,XX,der(21;21),+21)',
            check: s => { const t = C.norm(s); if (!t) return null; return t.includes('46') && t.includes('xx') && /der\(21;?21\)|rob\(21;?21\)|t\(21;?21\)|i\(21q?\)/.test(t) && t.includes('+21'); },
            explain: 'Count: 46 chromosomes, two X, no Y. At position 21 there is one normal small acrocentric 21 and one large metacentric chromosome made of two 21q arms fused at the centromere — a Robertsonian translocation 21;21. Two free 21q copies plus the derivative = three doses of 21q.',
            wrong: ['47,XX,+21: there are only 46 chromosomes; the extra 21q is inside the derivative chromosome.'] },
          { k: 'b', type: 'text', label: 'b) Clinical diagnosis (syndrome):', model: 'Down syndrome (translocation form)', check: C.has([['down', 'trisomy21', 'trisomie21']]),
            explain: 'Three copies of 21q = Down syndrome. In the translocation form a carrier parent of a 21;21 translocation can only have children with Down syndrome or monosomy 21 (non-viable).' },
        ] },
      { n: 8, id: 'gw-IL-8', topic: 'Nondisjunction',
        html: `In a family where both parents have normal vision and normal karyotype a colour-blind son was born with karyotype 48, XXYY. In which parent and in which meiotic division did nondisjunction occur? (Write all possible explanations).`,
        parts: [{ k: 'a', type: 'text', label: '8.', wide: true, model: 'In both parents, in meiosis II: the mother (carrier X⁺Xᶜ) gave XᶜXᶜ (meiosis II), the father gave YY (meiosis II).',
          explain: 'The son is colour-blind, so both of his X chromosomes must carry the mutant allele (one normal X would give normal vision). The mother has normal vision, so she is a carrier X⁺Xᶜ; two identical Xᶜ copies come from her only by non-separation of sister chromatids — meiosis II. The father has only one Y; YY in the sperm also means sister chromatids stayed together — meiosis II.',
          wrong: ['Mother, meiosis I: that would give X⁺Xᶜ and the son would see colours normally.', 'Father, meiosis I: that would give XY, and the son would then have the father\'s normal X.'] }] },
      { n: 9, id: 'gw-IL-9', topic: 'Structural aberrations',
        html: `A normal chromosome (N) and its homologue with structural aberration (A) are shown in <b>fig.1</b>. What is the name of this aberration? (● - centromere)
          <div class="gw-fig">${R.chromo('ABCD', 'EFGHI', 'ABCD', 'EHGFI')}</div>`,
        parts: [{ k: 'a', type: 'text', label: '9.', wide: true, model: 'Paracentric inversion (of segment FGH)', check: C.has('paracentric', 'inver'),
          explain: 'E F G H I became E H G F I: the segment FGH is reversed, and all of it lies on one arm, away from the centromere — a paracentric inversion.',
          wrong: ['Pericentric inversion: the centromere would have to lie inside the inverted segment.'] }] },
      { n: 10, id: 'gw-IL-10', topic: 'Transplantation genetics',
        html: `Adult recipient with genotype <i>ab</i> will reject bone marrow graft with genotype:
          <div class="gw-sub">a) <i>aa</i></div><div class="gw-sub">b) <i>ab</i></div><div class="gw-sub">c) <i>bb</i></div><div class="gw-sub">d) all genotypes</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, false, false, false], why: [
          'No. The host rejects only antigens it does not have; an ab host knows both a and b. (An aa graft can attack the ab host — GvHR — but that is not rejection.)',
          'No. Identical genotype, nothing foreign.',
          'No. b is one of the host\'s own antigens.',
          'No. None of the three is rejected.'] }],
        explain: 'Host-versus-graft rejection needs an antigen in the graft that the host lacks. An F1-type host (ab) accepts grafts from either parental type.' },
      { n: 11, id: 'gw-IL-11', topic: 'HLA haplotypes and linkage',
        html: `A girl with congenital adrenal hyperplasia (CAH, AR inheritance) was born to healthy parents. The causal <i>CYP21A</i> gene is located within HLA supergene region. In the observed family the father's HLA phenotype is A1A8B2B4, mother's phenotype is A1A5B1B2 and the daughter's phenotype is A1B1B2. Write the HLA haplotypes of the foetus in a next pregnancy in case it is a healthy homozygote, heterozygote or affected by CAH. (Do not take into account the possibility of crossing-over).`,
        parts: [
          { k: 'h', type: 'text', label: 'Healthy homozygotes', hla: true, model: 'A8B4 / A5B2', check: C.hlaIs([['A8B4', 'A5B2']]),
            explain: 'The daughter is A1 only, so she has A1 from both parents. Her B1 must be from the mother (the father has no B1), so her B2 is from the father. Father passed A1B2 (mutant), keeps A8B4 (normal). Mother passed A1B1 (mutant), keeps A5B2 (normal). Healthy homozygote = both normal haplotypes.' },
          { k: 'e', type: 'text', label: 'Heterozygotes', hla: true, model: 'A8B4 / A1B1  or  A1B2 / A5B2', check: C.hlaIs([['A8B4', 'A1B1'], ['A1B2', 'A5B2']]),
            explain: 'One normal haplotype from one parent and the mutant one from the other — two possibilities.' },
          { k: 'f', type: 'text', label: 'Affected', hla: true, model: 'A1B2 / A1B1', check: C.hlaIs([['A1B2', 'A1B1']]),
            explain: 'The same two haplotypes as the affected daughter.',
            wrong: ['A1B1 / A5B2 or similar: the mother\'s B2 sits with A5, not with A1 — check which B the daughter could have got from each parent first.'] },
        ] },
      { n: 12, id: 'gw-IL-12', topic: 'Pedigree risk: autosomal dominant',
        html: `The proband is a healthy man about to marry his cousin, a woman with brachydactyly. Proband's father and fiancée's mother are sibs and both are affected by brachydactyly. Their deceased mother (proband's grandmother) was also afflicted by brachydactyly. Draw pedigree chart and estimate the risk that a child of the proband will have brachydactyly.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n G1 3 0 f a d
            n G2 5 0 m
            c G1 G2
            n F 2 1 m a
            n FW 0 1 f
            n M 6 1 f a
            n MH 8 1 m
            k G1+G2 > F M
            c FW F
            c M MH
            n P 1 2 m p
            n W 7 2 f a
            k FW+F > P
            k M+MH > W
            c P W cc
            n C 4 3 u q
            k P+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/2 (50 %)', check: C.riskIs(0.5, 0.01),
            explain: 'Brachydactyly is autosomal dominant. The proband is healthy, so he is aa. The fiancée is affected and has a healthy father, so she is Aa. Aa × aa → 1/2 of children affected. The consanguinity does not change a dominant risk.' },
        ] },
      { n: 13, id: 'gw-IL-13', topic: 'Pedigree risk: autosomal recessive',
        html: `In a consanguineous marriage of cousins (the husband's and wife's fathers are sibs), a baby is expected. The husband has an older sister, wife (proband) has a younger brother. Husband's father has phenylketonuria (PKU). Nobody else is affected by PKU in this family. Draw pedigree chart and estimate the probability that the child of this consanguineous couple would have PKU.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n G1 3.5 0 m
            n G2 5.5 0 f
            c G1 G2
            n HF 2.5 1 m a
            n HM 0.5 1 f
            n WF 6.5 1 m
            n WM 8.5 1 f
            k G1+G2 > HF WF
            c HM HF
            c WF WM
            n HS 0 2 f
            n H 2.5 2 m
            n W 6 2 f p
            n WB 8.5 2 m
            k HM+HF > HS H
            k WF+WM > W WB
            c H W cc
            n C 4.25 3 u q
            k H+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/12', check: C.riskIs(1 / 12),
            explain: 'Husband: healthy son of an affected father → certain carrier (1). Grandparents are both carriers (they have an affected son), so the wife\'s healthy father is a carrier with 2/3; the wife gets it from him with 1/2 → 1/3. Risk = 1 × 1/3 × 1/4 = 1/12.',
            wrong: ['1/24: uses 1/2 for the wife\'s father, but he is a healthy sib of an affected person, so 2/3.', '1/16: treats both spouses as 1/2 carriers.'] },
        ] },
      { n: 14, id: 'gw-IL-14', topic: 'Multifactorial risk',
        html: `Proband is a woman with bronchial asthma of allergic ethiology Allergy is considered to be a multifactorial disorder, population frequency is about 25%. From her first pregnancy, she has a son with atopic eczema (also an allergic disease). Her second pregnancy terminated by a spontaneous abortion. Her husband is healthy, his father died of myocardial infarction, but he did not suffer from allergy. Draw pedigree chart and estimate probability that the second child of the proband would have allergy.`,
        source: 'Rule: risk ≈ n × √P for n affected first-degree relatives (WikiLectures, Edwards formula).', consensus: 'We had a problem with this question: the course formula gives 2 × √0.25 = 1 (100 %). The formula is meant for rare conditions; medical sources agree that with two affected first-degree relatives the risk of allergy is much higher than the ~25 % for one, but not certain. Write the formula result (2 × 0.5 = 1) and read it as a very high risk.',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n HF 2 0 m d
            n HM 4 0 f
            c HF HM
            n H 3 1 m
            n P 6 1 f a p
            k HF+HM > H
            c H P
            n S1 3 2 m a
            n AB 4.5 2 u ab
            n C 6 2 u q
            k H+P > S1 AB C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: 'r = n × √P = 2 × √0.25 = 1 → formally 100 %, i.e. a very high risk', check: C.riskIs(1, 0.02),
            explain: 'For a multifactorial trait the risk for a first-degree relative is about √P, multiplied by the number of affected first-degree relatives. The coming child has two: the mother (asthma) and the brother (eczema). The husband\'s father is not a first-degree relative of the child, and his infarction is a different condition. The abortion is not counted.',
            wrong: ['0.5 (50 %): counts only one affected relative.', '25 %: that is just the population frequency, which applies when nobody in the family is affected.'] },
        ] },
      { n: 15, id: 'gw-IL-15', topic: 'Inbreeding and relationship coefficients',
        html: `<b>Pedigree III</b> shows the situation in a family with AR trait/disease with population incidence of 4%. Consider whether:
          <div class="gw-sub">a) the coefficient of relationship of individuals III/1 and III/4 is 1/4</div>
          <div class="gw-sub">b) the coefficient of inbreeding of individual V/1 is 1/4.</div>
          <div class="gw-sub">c) the probability that the individual II/4 is heterozygous for the recessive allele is approximately 4/50 (8 %)</div>
          <div class="gw-sub">d) the risk that the foetus V/1 would be affected by the trait/disease is 1/16.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>
          <div class="gw-fig">${R.pedigree(PED_III_15, { title: 'pedigree III.' })}</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, false, false, false], why: [
          'No. III/1 and III/4 both married into the family; they are not related, r = 0.',
          'No. IV/2 and IV/3 are second cousins (their grandparents II/2 and II/3 are sibs), r = 1/32, so F of their child = r/2 = 1/64.',
          'No. II/4 is from the population: q² = 0.04 → q = 0.2, p = 0.8, 2pq = 0.32 (16/50), not 4/50.',
          'No. IV/2 is an obligate carrier (affected father). II/2 is a carrier (he has an affected son), so one of I/1–I/2 carried it; II/3 is a carrier with 1/2, III/3 with 1/4, IV/3 with 1/8. Risk = 1 × 1/8 × 1/4 = 1/32.'] }] },
    ],
  };

  /* ───────────────────────────────────────────────────────────────
   *  TEST No. XIV
   * ─────────────────────────────────────────────────────────────── */
  const XIV = {
    id: 'XIV', format: 'old', title: 'Test XIV', testNo: 'XIV',
    questions: [
      { n: 1, id: 'gw-XIV-1', topic: 'Blood groups and paternity',
        html: `The mother has blood groups A, N, her child B, MN. Write the AB0 and MN phenotypes of the men, who are
          <div class="gw-sub">a) possible fathers</div><div class="gw-sub">b) excluded as fathers</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers:', model: 'B or AB, each with M or MN',
            explain: 'The child\'s B cannot come from an A mother, so the father gave B: he is B or AB. The child\'s M cannot come from an N (NN) mother, so the father gave M: he is M or MN.' },
          { k: 'b', type: 'text', label: 'b) excluded as fathers:', model: 'A and 0 (whatever MN group); and N (whatever AB0 group)',
            explain: 'A and 0 men have no B allele; N men have no M allele.' },
        ] },
      Object.assign({ n: 2 }, Q_LINK_20_74),
      { n: 3, id: 'gw-XIV-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `Galactosemia is an inborn error of metabolism in which infants suffer from failure to thrive, vomiting, jaundice, hepatomegaly, and cataracts. The frequency of this disorder is approximately 1/40,000 live births (0.000025). The frequency of
          <div class="gw-sub">a) dominant homozygotes is ca 33 %.</div><div class="gw-sub">b) heterozygous carriers is ca 1 %.</div>
          <div class="gw-sub">c) recessive homozygotes is ca 0.5 %.</div><div class="gw-sub">d) marriages where both (husband and wife) are heterozygotes is ca 0.10.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, true, false, false], why: [
          'No. q² = 0.000025 → q = 0.005, p = 0.995, p² = 0.990 ≈ 99 %.',
          'Yes. 2pq = 2 × 0.995 × 0.005 = 0.00995 ≈ 1 %.',
          'No. Recessive homozygotes are the patients: 0.0025 %, not 0.5 % (0.5 % is q written as a percentage).',
          'No. (2pq)² = 0.00995² ≈ 0.0001, not 0.10.'] }] },
      { n: 4, id: 'gw-XIV-4', topic: 'Mutations and the genetic code',
        html: `A segment of memory (coding, +) DNA strand has the following nucleotide sequence:
          <div class="gw-seq">5´ CA<span class="gw-frame">A</span> AGG TGT AAA TGC GGA 3´</div>
          Assume that exposure to a mutagen leads to a base substitution so that the third nucleotide (framed) in the first codon is changed to G.
          <div class="gw-sub">a) Write the sequence of aminoacids resulting from translation of the mutated DNA</div>
          <div class="gw-sub">b) What would the ultimate effect be? (Choose from the terms, and check the appropriate box with X)</div>
          <div class="gw-sub">c) How do we call this type of mutation? (Choose from the terms, and check the appropriate box with X)</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Sequence of aminoacids:', wide: true, model: 'Gln – Arg – Cys – Lys – Cys – Gly', check: C.aaIs(['gln', 'arg', 'cys', 'lys', 'cys', 'gly']),
            explain: 'The coding strand has the same sequence as the mRNA (T → U): CAG AGG UGU AAA UGC GGA = Gln Arg Cys Lys Cys Gly. Before the mutation the first codon was CAA, also Gln.' },
          { k: 'b', type: 'choice', label: 'b)', options: EFFECT, answer: 0, why: [
            'Yes: CAA and CAG both code for glutamine — a silent mutation.',
            'Both codons mean Gln, so the protein is unchanged.',
            'CAG is not a stop codon.', why4.sub] },
          { k: 'c', type: 'choice', label: 'c)', options: MUTTYPE, answer: 2, why: [
            why4.del, why4.add, 'Yes: A → G is purine → purine, a transition.', 'A and G are both purines, so this is not a transversion.'] },
        ] },
      { n: 5, id: 'gw-XIV-5', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The healthy parents have one son. He is affected by <b>haemophilia A</b>. His mother (proband) is pregnant again. Her brother is affected by haemophilia A. The male sex of foetus was determined during prenatal diagnosis, too. Below the <b>pedigree I</b> the results of indirect DNA diagnostics are shown (RFLP - Southern blot hybridisation), using an extragenic polymorphism with probability of recombination 3%.
          <div class="gw-fig">${PED_HAEMO_MALE_FOETUS}</div>
          Answer the following questions:
          <div class="gw-sub">a) Are the results informative for determination of the genotype of foetus?</div>
          If your answer for a) is yes, then determine:
          <div class="gw-sub">b) What is the genotype of the fetus? (Use symbols X<sup>+</sup> for normal allele and X<sup>h</sup> for mutant allele).</div>
          <div class="gw-sub">c) What is the probability that the second son would be affected?</div>
          If your answer for a) is no, then the questions b) and c) should be answered using the rules for genealogy evaluation only.`,
        parts: [
          { k: 'a', type: 'text', label: 'a)', model: 'Yes, informative', check: C.yesIs(true),
            explain: 'The mother is heterozygous for the marker (two bands). Her affected son has the upper band, and so does her affected brother: the mutation travels with the upper allele. The male foetus has the lower band, which can only be from the mother (a son gets no X from the father).' },
          { k: 'b', type: 'text', label: 'b)', model: 'X⁺Y', check: s => { const t = C.norm(s); if (!t) return null; return /x\+y|x\(\+\)y|x⁺y/.test(t) || /normal/.test(t) ? true : /xhy|xʰy/.test(t) ? false : null; },
            explain: 'He inherited the mother\'s X with the lower marker allele, the one linked to the normal gene.' },
          { k: 'c', type: 'text', label: 'c)', model: '3 % (only if a crossing-over happened)', check: C.riskIs(0.03, 0.004),
            explain: 'The marker is outside the gene, so it separates from the mutation in 3 % of meioses. The foetus carries the "normal" marker, so the chance he still got the mutation is the recombination frequency, 3 %.',
            wrong: ['97 %: that is the chance he is healthy.', '50 %: that is the genealogy-only answer, used only when the test is not informative.'] },
        ] },
      { n: 6, id: 'gw-XIV-6', topic: 'DNA diagnostics in a pedigree (PCR)',
        html: `The <b>pedigree II</b> shows the family with the Huntington´s disease (autosomal dominant) and the results of the DNA analysis. PCR (polymerase chain reaction) was used to amplify a fragment of huntingtin gene that is composed of 103 bp + (CAG)<sub>n</sub> bp. Determine which members of the 3<sup>rd</sup> generation will be affected.
          <div class="gw-fig">${R.pedigree(`
            g I II III
            n III1 0 2 m l=1
            n III2 1.1 2 f l=2
            n II1 2.5 1 f
            n I1 3.9 0 f
            n II2 4.9 1 m a
            n I2 6.1 0 m a
            n I3 7.2 0 m a
            n I4 8.3 0 f
            n II3 9.3 1 f a
            n II4 10.3 1 f
            n II5 11.4 1 m a
            n III3 12.4 2 f l=3
            n III4 13.5 2 f l=4
            n II6 14.8 1 f
            c I1 I2
            s I2 I3
            c I3 I4
            k I1+I2 > II2
            k I3+I4 > II3 II4 II5
            c II1 II2
            c II5 II6
            k II1+II2 > III1 III2
            k II5+II6 > III3 III4`, { title: 'Pedigree II', gel: { label: 'bp', rows: ['268', '238', '178', '157'],
              lanes: { III1: [2, 3], III2: [0, 2], II1: [2, 3], I1: [2, 3], II2: [0, 2], I2: [1, 2], I3: [1, 3], I4: [2], II3: [1, 2], II4: [2, 3], II5: [0, 2], III3: [0, 2], III4: [2], II6: [2, 3] } } })}</div>`,
        source: 'CAG ranges: GeneReviews, Huntington Disease (≤26 normal, ≥40 full penetrance).',
        parts: [{ k: 'a', type: 'text', label: '6.', wide: true, model: 'III/2 and III/3', check: C.membersIs([2, 3]),
          explain: 'This is direct diagnosis: work out the repeats. (157 − 103)/3 = 18 CAG and (178 − 103)/3 = 25 CAG are normal (≤ 26). (238 − 103)/3 = 45 CAG and (268 − 103)/3 = 55 CAG are expanded (≥ 40, full penetrance). Every affected person has a 238 or 268 band; the 268 bands in II/2 and II/5 are the fathers\' 238 alleles that expanded further when passed on by a father (anticipation). In generation III, III/2 and III/3 have 268 → they will be affected; III/1 (178/157) and III/4 (178/178) will not.',
          wrong: ['Looking for an allele shared with the affected parent (as with a linked marker) can mislead here: III/1 shares 178 with his father, but 178 is a normal allele.'] }] },
      { n: 7, id: 'gw-XIV-7', topic: 'Karyotype',
        html: `Consider enclosed karyotype and determine
          <div class="gw-sub">a) cytogenetic diagnosis (write karyotype in symbols),</div><div class="gw-sub">b) clinical diagnosis (syndrome).</div>`,
        image: KARYO_DOWN_M,
        parts: [
          { k: 'a', type: 'text', label: 'a) Cytogenetic diagnosis (write karyotype in symbols):', wide: true,
            model: '46,XY,+21,der(21;21)(q10;q10)  (also written 46,XY,der(21;21),+21)',
            check: s => { const t = C.norm(s); if (!t) return null; return t.includes('46') && t.includes('xy') && /der\(21;?21\)|rob\(21;?21\)|t\(21;?21\)|i\(21q?\)/.test(t) && t.includes('+21'); },
            explain: 'One X and one Y (male), 46 chromosomes. Pair 21 has one normal small acrocentric and one large derivative made of two 21q arms — a 21;21 Robertsonian translocation, so three doses of 21q.' },
          { k: 'b', type: 'text', label: 'b) Clinical diagnosis (syndrome):', model: 'Down syndrome (translocation form)', check: C.has([['down', 'trisomy21']]),
            explain: 'Three copies of 21q = Down syndrome.' },
        ] },
      { n: 8, id: 'gw-XIV-8', topic: 'Nondisjunction',
        html: `A colour-blind father and a mother with normal colour vision have a daughter. The daughter was born with Turner syndrome. Furthermore, she has been diagnosed as colour-blind. Mother isn't a carrier for colour-blindness. Parents have a normal karyotype. In which parent and in which meiotic division did nondisjunction occur? (Write all explanations of this pattern of inheritance)`,
        parts: [{ k: 'a', type: 'text', label: '8.', wide: true, model: 'In the mother, in meiosis I or meiosis II (the egg had no X).',
          explain: 'The girl is 45,X and colour-blind. The mother is not a carrier, so the single X carrying the colour-blindness allele came from the father. The mother therefore gave an egg with no X, which happens after nondisjunction in either meiosis I or meiosis II.',
          wrong: ['Father: if the father had contributed no sex chromosome, the girl\'s only X would be the mother\'s normal one and she would see colours normally.'] }] },
      { n: 9, id: 'gw-XIV-9', topic: 'Structural aberrations',
        html: `A normal chromosome (N) and its homologue with structural aberration (A) are shown in <b>fig.1</b>. What is the name of this aberration? (● - centromere)
          <div class="gw-fig">${R.chromo('ABCD', 'EFGHI', 'IHGFE', 'EFGHI')}</div>`,
        parts: [{ k: 'a', type: 'text', label: '9.', wide: true, model: 'Isochromosome (of the long arm EFGHI)', check: C.has(['isochrom']),
          explain: 'Both arms are the same arm (EFGHI) mirrored around the centromere and the short arm ABCD is lost: the centromere split crosswise instead of lengthwise — an isochromosome.',
          wrong: ['Duplication: a duplication repeats a segment within an arm, it does not replace the whole other arm.'] }] },
      { n: 10, id: 'gw-XIV-10', topic: 'Transplantation genetics',
        html: `Two inbred strains (A and B) of animals differ in alleles of two histocompatibility loci. The skin was transplanted from strain A to the F2 recipients.
          <div class="gw-sub">a) about 56% of skin grafts survive after transplantation</div>
          <div class="gw-sub">b) 3/4 of skin grafts are rejected after transplantation</div>
          <div class="gw-sub">c) 9/10 of skin grafts will suffer with GvHR/GvHD</div>
          <div class="gw-sub">d) 9/16 of skin grafts will suffer with HvGR</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [true, false, false, false], why: [
          'Yes. At each locus an F2 animal carries the strain-A allele with probability 3/4; it accepts the graft only if it has it at both loci: (3/4)² = 9/16 ≈ 56 %.',
          'No. Rejected = 1 − 9/16 = 7/16 ≈ 44 %.',
          'No. A skin graft contains no immune cells that could attack the host; GvHR is a risk of bone marrow or lymphocyte grafts.',
          'No. HvGR (rejection) affects 7/16 of grafts; 9/16 survive.'] }] },
      { n: 11, id: 'gw-XIV-11', topic: 'HLA haplotypes and linkage',
        html: `A girl with congenital adrenal hyperplasia (CAH) was born to healthy parents (AR inheritance). The causal <i>CYP21A</i> gene is located within HLA supergene region. In observed family the father's HLA phenotype is A2A3B1B10, mother's phenotype is A4A5B1B9 and the daughter's phenotype is A3A5B1. Write the HLA haplotypes of the foetus in next pregnancy in case it is healthy homozygote, heterozygote or affected with CAH. (Do not take into account the possibility of crossing-over)`,
        parts: [
          { k: 'h', type: 'text', label: 'Healthy homozygotes', hla: true, model: 'A2B10 / A4B9', check: C.hlaIs([['A2B10', 'A4B9']]),
            explain: 'The daughter has A3 (father) and A5 (mother) and only B1, so B1 came from both: father passed A3B1, mother passed A5B1 — the mutant haplotypes. The normal ones are the father\'s A2B10 and the mother\'s A4B9.' },
          { k: 'e', type: 'text', label: 'Heterozygotes', hla: true, model: 'A2B10 / A5B1  or  A3B1 / A4B9', check: C.hlaIs([['A2B10', 'A5B1'], ['A3B1', 'A4B9']]),
            explain: 'One normal and one mutant haplotype — two combinations.' },
          { k: 'f', type: 'text', label: 'Affected', hla: true, model: 'A3B1 / A5B1', check: C.hlaIs([['A3B1', 'A5B1']]),
            explain: 'Identical to the affected daughter.' },
        ] },
      { n: 12, id: 'gw-XIV-12', topic: 'Pedigree risk: X-linked',
        html: `The proband is a woman whose father has haemophilia A. Proband´s younger brother and proband´s mother are healthy. Proband´s husband, husband's older brother and their parents are healthy. The first son of counselled couple has normal blood clotting. Draw pedigree chart and establish the probability that second child of this couple would have haemophilia A.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n PF 0.5 0 m a
            n PM 2.5 0 f
            c PF PM
            n HF 5.5 0 m
            n HM 7.5 0 f
            c HF HM
            n PB 0.5 1 m
            n P 2.5 1 f p
            k PF+PM > PB P
            n H 5.5 1 m
            n HB 7.5 1 m
            k HF+HM > H HB
            c P H
            n S1 3.3 2 m
            n C2 4.7 2 u q
            k P+H > S1 C2`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/4 (a son 1/2, a daughter 0)', check: C.riskIs(0.25, 0.01),
            explain: 'The proband got her father\'s X, so she is an obligate carrier XʰX⁺. The husband is healthy (X⁺Y). Any child: 1/2 is a boy, and a boy gets Xʰ with 1/2 → 1/4. Daughters can be carriers but not affected. The healthy first son changes nothing — the proband\'s carrier status is already certain.',
            wrong: ['1/2: that is the risk for a son, not for "the second child" whose sex is unknown.'] },
        ] },
      { n: 13, id: 'gw-XIV-13', topic: 'Pedigree risk: autosomal recessive',
        html: `The woman (proband) got married her cousin. Wife's and husband's fathers are sibs. The husband's father has hyperphenylalaninemia (HPA). Proband's younger brother and husband's older sister are healthy. Nobody else is affected with HPA in this family. Draw pedigree chart and establish the probability that child of this counselled marriage would have hyperphenylalaninemia.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n G1 3.5 0 m
            n G2 5.5 0 f
            c G1 G2
            n HF 2.5 1 m a
            n HM 0.5 1 f
            n WF 6.5 1 m
            n WM 8.5 1 f
            k G1+G2 > HF WF
            c HM HF
            c WF WM
            n HS 0 2 f
            n H 2.5 2 m
            n W 6 2 f p
            n WB 8.5 2 m
            k HM+HF > HS H
            k WF+WM > W WB
            c H W cc
            n C 4.25 3 u q
            k H+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/12', check: C.riskIs(1 / 12),
            explain: 'Husband = healthy son of an affected father → carrier for sure. The wife\'s father is a healthy sib of an affected man → 2/3 carrier; the wife → 1/3. Risk = 1 × 1/3 × 1/4 = 1/12.' },
        ] },
      { n: 14, id: 'gw-XIV-14', topic: 'Multifactorial risk',
        html: `The proband is a woman diagnosed with arterial hypertension. Frequency of hypertension is 4% in the population. Her parents are healthy and divorced. Proband's mother is married again and she has healthy twins (boy and girl) from this second marriage. Proband would like to marry a man also affected by arterial hypertension. His older brother is healthy as well as their parents. Draw pedigree chart and establish the probability that a child of this couple would have arterial hypertension.`,
        source: 'Rule: risk ≈ n × √P for n affected first-degree relatives (WikiLectures, Edwards formula).',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n HF 0 0 m
            n HM 2 0 f
            c HF HM
            n HB 0 1 m
            n H 2 1 m a
            k HF+HM > HB H
            n PF 3.6 0 m
            n PM 5.6 0 f
            n PM2 7.6 0 m
            c PF PM div
            c PM PM2
            n P 4 1 f a p
            k PF+PM > P
            n T1 6 1 m
            n T2 7.2 1 f
            t PM+PM2 > T1 T2
            c H P
            n C 3 2 u q
            k H+P > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '2 × √0.04 = 0.4 (40 %)', check: C.riskIs(0.4, 0.01),
            explain: 'The child would have two affected first-degree relatives (both parents). √0.04 = 0.2 for each → 2 × 0.2 = 0.4.',
            wrong: ['20 %: counts only one affected parent.', '4 %: the population risk, used when no relative is affected.'] },
        ] },
      { n: 15, id: 'gw-XIV-15', topic: 'Inbreeding and relationship coefficients',
        html: `<b>Pedigree III</b> shows the situation in a family with AR trait/disease (incidence in population is 4 %). Consider whether
          <div class="gw-sub">a) the coefficient of relationship of individuals III/1 and III/4 is 1/4.</div>
          <div class="gw-sub">b) the coefficient of inbreeding of individual IV/1 is 1/4.</div>
          <div class="gw-sub">c) the probability that the individual II/4 is heterozygous for recessive allele is 4/50 (8 %).</div>
          <div class="gw-sub">d) the risk that the foetus IV/1 will have the trait/disease is 1/16.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>
          <div class="gw-fig">${R.pedigree(`
            g I II III IV
            n I1 2.2 0 m a l=1
            n I2 4.3 0 f l=2
            n I3 6.4 0 m l=3
            c I1 I2
            c I2 I3
            n II1 0 1 f l=1
            n II2 2.2 1 m l=2
            n II3 5.4 1 m l=3
            n II4 7.6 1 f l=4
            k I1+I2 > II2
            k I2+I3 > II3
            c II1 II2
            c II3 II4
            n III1 0 2 m l=1
            n III2 2.2 2 m l=2
            n III3 5.4 2 f l=3
            n III4 7.6 2 f l=4
            k II1+II2 > III1 III2
            k II3+II4 > III3 III4
            c III2 III3 cc
            n IV1 3.8 3 u p l=1
            k III2+III3 > IV1`, { title: 'Pedigree III' })}</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, false, false, false], why: [
          'No. II/2 and II/3 are half-sibs (common mother I/2 only), so III/1 and III/4 are half first cousins: r = (1/2)⁴ = 1/16.',
          'No. III/2 and III/3 are half first cousins (r = 1/16), so F of IV/1 = 1/32.',
          'No. q² = 0.04 → q = 0.2, 2pq = 0.32 (16/50), not 4/50.',
          'No. The affected man I/1 is not an ancestor of III/3: the mutant allele can reach IV/1 only from his side (II/2 → III/2). Following the course rule (married-in people are taken as non-carriers) nobody passes it on the mother\'s side, so the risk is 0, not 1/16.'] }] },
    ],
  };

  window.GW_OLD_A = [IL, XIV];
  window.GW_SHARED = { PED_III_15, PED_II_CA, PED_PKD_EXTRA, EFFECT, MUTTYPE, why4 };
})();
(function () {
  'use strict';
  const R = window.GW_RENDER, C = window.GW_CHECK, S = window.GW_SHARED;
  const { EFFECT, MUTTYPE, why4 } = S;

  /* ───────────────────────────────────────────────────────────────
   *  TEST No. XIII
   * ─────────────────────────────────────────────────────────────── */
  const XIII = {
    id: 'XIII', format: 'old', title: 'Test XIII', testNo: 'XIII',
    questions: [
      { n: 1, id: 'gw-XIII-1', topic: 'Blood groups and paternity',
        html: `The mother has blood groups AB, Rh-, her child B, Rh-. Write the AB0 and Rh phenotypes of the men who are
          <div class="gw-sub">a) possible fathers</div><div class="gw-sub">b) excluded as fathers</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers:', model: 'All of them: 0, A, B and AB, each Rh+ or Rh−',
            explain: 'The AB mother gave the child B, so the father gave B or 0. A man of any AB0 phenotype can carry B or 0 (A as A0, B, AB, 0). The child is Rh− (dd), so the father gave d: an Rh− man (dd) or an Rh+ heterozygote (Dd) can do that.' },
          { k: 'b', type: 'text', label: 'b) excluded as fathers:', model: 'Nobody can be excluded by phenotype (only the genotypes AA and DD would be excluded)',
            explain: 'Only men who could not pass B or 0 (genotype AA) or could not pass d (genotype DD) are excluded, and neither genotype can be recognised from the phenotype alone.',
            wrong: ['"Rh+": an Rh+ man can be Dd and pass d.', '"A": an A man can be A0 and pass 0.'] },
        ] },
      { n: 2, id: 'gw-XIII-2', topic: 'Linkage and map distance',
        html: `In a progeny of heterozygotes <i>AaBb</i> and homozygotes <i>aabb</i> the following segregation ratio was found: nobody has both dominant traits (A and B) together, nobody has both recessive traits (a and b), 75 individuals have phenotype A but not B and 68 individuals have phenotype B but not A.
          <div class="gw-sub">a) Write progeny genotypes and their frequency in percent.</div>
          <div class="gw-sub">b) Determine the map distance between A and B loci in cM.</div>
          <div class="gw-sub">c) Determine the linkage phase.</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Progeny genotypes and their frequency in percent:', wide: true,
            model: 'Aabb 52.4 %, aaBb 47.6 % (AaBb 0 %, aabb 0 %)', check: s => { const f = C.freqsIs({ Aabb: 52.4, aaBb: 47.6 }); const r = f(s); if (r === false) { return C.freqsIs({ AaBb: 0, Aabb: 52.4, aaBb: 47.6, aabb: 0 })(s); } return r; },
            explain: 'Total = 75 + 68 = 143. Aabb = 75/143 = 52.4 %, aaBb = 68/143 = 47.6 %. AaBb and aabb did not appear at all.' },
          { k: 'b', type: 'text', label: 'b) Map distance:', model: '0 cM (complete linkage, no recombinants)', check: s => { const t = C.norm(s); if (!t) return null; return /^0(cm)?$|^0cm|complete|norecomb/.test(t); },
            explain: 'Recombinants would be AaBb and aabb; there are none, so the recombination frequency is 0 % = 0 cM.' },
          { k: 'c', type: 'text', label: 'c) Linkage phase:', model: 'trans (repulsion): Ab / aB', check: C.has([['trans', 'repulsion']]),
            explain: 'All offspring are Ab or aB, so these are the parental chromosomes: A with b, a with B — trans.' },
        ] },
      { n: 3, id: 'gw-XIII-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `Cystic fibrosis (mucoviscidosis) is the most common autosomal recessive (AR) disease among white Americans, occurring with a frequency of 1/2500 births. Frequency of
          <div class="gw-sub">a) recessive allele is ca 0.02 (1/50)</div><div class="gw-sub">b) dominant allele is ca 0.98 (49/50)</div>
          <div class="gw-sub">c) heterozygous carriers is ca 0.4 (98/250)</div><div class="gw-sub">d) marriages where both (husband and wife) are heterozygotes is ca 0.16</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [true, true, false, false], why: [
          'Yes. q² = 1/2500 → q = 1/50 = 0.02.',
          'Yes. p = 1 − q = 49/50 = 0.98.',
          'No. 2pq = 2 × 49/50 × 1/50 = 98/2500 ≈ 0.04 (about 1 in 25). The statement has 98/250, ten times too much.',
          'No. (2pq)² = 0.0392² ≈ 0.0015, not 0.16.'] }] },
      { n: 4, id: 'gw-XIII-4', topic: 'Mutations and the genetic code',
        html: `A segment of DNA strand has the following nucleotide sequence:
          <div class="gw-seq">5´ - AT<span class="gw-frame">C</span> CAG TCT AGA TGC GGA - 3´</div>
          Assume that exposure to a mutagen leads to a base substitution so that the third nucleotide (framed) in the first codon is changed to A.
          <div class="gw-sub">a) Write the sequence of aminoacids after the mutated chain being translated.</div>
          <div class="gw-sub">b) What would the ultimate effect be? (Choose from the terms, and check the appropriate box with X)</div>
          <div class="gw-sub">c) How do we call this type of mutation? (Choose from the terms, and check the appropriate box with X)</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Sequence of aminoacids:', wide: true, model: 'Ile – Gln – Ser – Arg – Cys – Gly', check: C.aaIs(['ile', 'gln', 'ser', 'arg', 'cys', 'gly']),
            explain: 'The strand is written 5´→3´ and the frame starts at ATC, so it is read like the mRNA: AUA CAG UCU AGA UGC GGA = Ile Gln Ser Arg Cys Gly. Before the mutation ATC was also Ile.' },
          { k: 'b', type: 'choice', label: 'b)', options: EFFECT, answer: 0, why: [
            'Yes: AUC and AUA both code for isoleucine — silent.', 'Both codons mean Ile.', 'AUA is not a stop codon.', why4.sub] },
          { k: 'c', type: 'choice', label: 'c)', options: MUTTYPE, answer: 3, why: [
            why4.del, why4.add, 'C is a pyrimidine and A a purine, so it is not a transition.', 'Yes: pyrimidine (C) → purine (A) is a transversion.'] },
        ] },
      { n: 5, id: 'gw-XIII-5', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The parents have two daughters. Father and the first daughter are affected with <b>polycystic kidney disease</b>. Below the <b>pedigree I</b> the results of indirect DNA diagnostics are shown (RFLP - Southern blot hybridisation), […]agenic probe was used.
          <div class="gw-sub">a) Are the results informative for determination of heterozygosity of younger daughter (proband)?</div>
          If your answer for a) is yes, than determine:
          <div class="gw-sub">b) What is the genotype of the proband? (Use symbols a for normal allele and A for mutant allele)</div>
          <div class="gw-sub">c) What is the probability that the proband would be affected?</div>
          If your answer for a) is no, than the questions b) and c) should be answered using the rules for genealogy evaluation only.`,
        incomplete: 'In your photo of Test XIII the left edge of pedigree I is cut off: the father\'s and the first daughter\'s lanes of the gel, and the start of the word before "agenic", are not visible. The question cannot be answered without them, so it is shown but not scored. The same family appears complete in Paper 03, question 9.',
        parts: [] },
      { n: 6, id: 'gw-XIII-6', topic: 'DNA diagnostics in a pedigree (PCR)',
        html: `The <b>pedigree II</b> shows the results of DNA analysis in a family with an autosomal dominant disease - <b>polycystic kidney disease</b>. The <b>PCR</b> (polymerase chain reaction) was used. There was amplified a fragment of DNA with variable number of dinucleotide repeats <b>(CA<sub>n</sub>)</b>. The fragment is a part of the gene whose mutations lead to this disorder. Determine the members of 3<sup>rd</sup> generation which will be affected (carriers of mutant allele).
          <div class="gw-fig">${R.pedigree(S.PED_II_CA, { title: 'pedigree II', gel: { label: 'allele', rows: ['10', '9', '6', '5', '3'],
            lanes: { III1: [0, 3], III2: [1, 2], III3: [0, 1], II1: [0, 2], II2: [1, 3], I1: [1], I2: [3, 4], II3: [1, 3], II4: [2, 4], III4: [1, 2], III5: [3, 4], III6: [2, 3] } } })}</div>`,
        source: 'In the photo of this gel the lowest row (allele 3) is cut off on the right, so the second bands of II/4 and III/5 were filled in: each must be allele 3, the only allele that fits the rest of the gel.',
        parts: [{ k: 'a', type: 'text', label: '6.', wide: true, model: 'III/1, III/5 and III/6', check: C.membersIs([1, 5, 6]),
          explain: 'I/1 (healthy) is 9/9 and I/2 (affected) is 5/3. Both affected children (II/2 = 9/5, II/3 = 9/5) got 9 from their father and 5 from their mother, so the mutation is on allele 5. Allele 5 is not present in either married-in spouse (II/1 = 10/6, II/4 = 6/3), so in generation III every child with a 5 carries the mutation: III/1 (10/5), III/5 (5/3) and III/6 (6/5). III/2 (9/6), III/3 (10/9) and III/4 (9/6) do not.' }] },
      { n: 7, id: 'gw-XIII-7', topic: 'Karyotype',
        html: `Consider enclosed karyotype and determine
          <div class="gw-sub">a) cytogenetic diagnosis (write karyotype in symbols),</div><div class="gw-sub">b) clinical diagnosis (syndrome).</div>`,
        incomplete: 'The karyotype page of Test XIII is not among your photos, so this question is shown but not scored.',
        parts: [] },
      { n: 8, id: 'gw-XIII-8', topic: 'Nondisjunction',
        html: `A girl with Turner's syndrome was born. More, she has been diagnosed as colorblind. Her parents have normal color vision and normal karyotypes. In which parent and at which meiotic division did the nondisjunction occur? (Write all possible explanations)`,
        parts: [{ k: 'a', type: 'text', label: '8.', wide: true, model: 'In the father, in meiosis I or meiosis II (the sperm had no sex chromosome).',
          explain: 'The girl is 45,X and colour-blind, so her only X carries the mutant allele. The father sees colours normally, so his X is normal: her X must come from the mother, who is therefore a carrier. The father contributed no sex chromosome, which happens after nondisjunction of X and Y in meiosis I or of the sister chromatids in meiosis II.',
          wrong: ['Mother: if the egg had lacked an X, the girl\'s X would be the father\'s normal one.'] }] },
      { n: 9, id: 'gw-XIII-9', topic: 'Structural aberrations',
        html: `A normal chromosome (N) and its homologue with structural aberration (A) are shown in <b>fig.1</b>. What is the name of this aberration? (● - centromere)
          <div class="gw-fig">${R.chromo('ABCD', 'EFGHI', 'ABCD', 'EFHG')}</div>`,
        parts: [{ k: 'a', type: 'text', label: '9.', wide: true, model: 'Terminal deletion (of I) combined with a paracentric inversion (of GH)', check: C.has(['delet'], ['inver']),
          explain: 'EFGHI became EFHG: the end segment I is missing (terminal deletion) and G and H swapped places, i.e. the GH segment was turned round on the same arm (paracentric inversion).' }] },
      { n: 10, id: 'gw-XIII-10', topic: 'Transplantation genetics',
        html: `Skin graft rejection occurs after the transplantation of:
          <div class="gw-sub">a) skin with <i>aa</i> genotype to recipient with <i>ab</i> genotype</div>
          <div class="gw-sub">b) skin with <i>ab</i> genotype to recipient with <i>aa</i> genotype</div>
          <div class="gw-sub">c) skin with <i>bb</i> genotype to recipient with <i>ab</i> genotype</div>
          <div class="gw-sub">d) skin with <i>ab</i> genotype to recipient with <i>bb</i> genotype.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, true, false, true], why: [
          'No. The ab recipient has antigen a, so the aa skin is not foreign.',
          'Yes. The skin carries b, which the aa recipient does not have.',
          'No. b is one of the recipient\'s own antigens.',
          'Yes. The skin carries a, which the bb recipient does not have.'] }] },
      { n: 11, id: 'gw-XIII-11', topic: 'HLA haplotypes and linkage',
        html: `A girl with adrenogenital syndrome (AGS) was born to healthy parents (AR inheritance). The AGS gene is located within HLA supergene region. In the observed family the father's HLA phenotype is A1A2B1B10, mother's phenotype is A3A5B1B4 and the daughter's phenotype is A1A5B4B10. Write the HLA haplotypes of the foetus in next pregnancy in case it is healthy homozygote, heterozygote or affected with AGS. (Crossing over isn't assumed)`,
        parts: [
          { k: 'h', type: 'text', label: 'Healthy homozygotes', hla: true, model: 'A2B1 / A3B1', check: C.hlaIs([['A2B1', 'A3B1']]),
            explain: 'The daughter has A1 and B10 — only the father has these, so he passed A1B10 (mutant) and keeps A2B1. She has A5 and B4 from the mother: A5B4 (mutant); the mother keeps A3B1.' },
          { k: 'e', type: 'text', label: 'Heterozygotes', hla: true, model: 'A2B1 / A5B4  or  A1B10 / A3B1', check: C.hlaIs([['A2B1', 'A5B4'], ['A1B10', 'A3B1']]),
            explain: 'One normal haplotype plus one mutant haplotype.' },
          { k: 'f', type: 'text', label: 'Affected', hla: true, model: 'A1B10 / A5B4', check: C.hlaIs([['A1B10', 'A5B4']]),
            explain: 'The same as the affected daughter.' },
        ] },
      { n: 12, id: 'gw-XIII-12', topic: 'Pedigree risk: X-linked',
        html: `Healthy parents have a son (proband) that is affected with muscular dystrophy of Duchenne type. Wife's younger brother and parents are healthy. Wife's uncle (younger brother of wife's mother) died of the same illness as the proband has. Husband, his older sister and parents are healthy. Draw pedigree chart and establish the probability that second child of this couple would have Duchenne´s muscular dystrophy.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n GF 5.5 0 m
            n GM 7.5 0 f
            c GF GM
            n HFa 0 1 m
            n HMo 2 1 f
            c HFa HMo
            n WFa 4.5 1 m
            n WMo 6.5 1 f
            n U 8.5 1 m a d
            k GF+GM > WMo U
            c WFa WMo
            n HS 0 2 f
            n H 2 2 m
            k HFa+HMo > HS H
            n W 4 2 f
            n WB 6 2 m
            k WFa+WMo > W WB
            c H W
            n P 2.4 3 m a p
            n C 3.6 3 u q
            k H+W > P C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/4 (a son 1/2, a daughter 0)', check: C.riskIs(0.25, 0.01),
            explain: 'The wife has an affected son and an affected maternal uncle, so (leaving out a new mutation) she is a carrier. Husband healthy. Next child: 1/2 boy × 1/2 mutant X = 1/4.',
            wrong: ['1/2: the risk for a son only.', '1/8: would apply to a woman whose carrier status is still only 1/2; this wife already has an affected son.'] },
        ] },
      { n: 13, id: 'gw-XIII-13', topic: 'Pedigree risk: autosomal recessive',
        html: `[…] grandfather of married couple has hyperphenylalaninemia (HPA). Nobody else is affected with HPA in this family. Draw pedigree chart and establish the probability that child of this couple would have HPA.`,
        incomplete: 'The beginning of question 13 is at the bottom of page 1 of Test XIII, which is cut off in your photo, so the family relations are not known. Shown but not scored. (Paper C, question 7 is a complete question about an affected common grandfather.)',
        parts: [] },
      { n: 14, id: 'gw-XIII-14', topic: 'Multifactorial risk',
        html: `The proband is a female, which gave birth to son with neural tube defect. Frequency of this affection is 0,09 % in the population. The son died in a few days after the birth. The healthy daughter was born from proband´s second pregnancy. Proband´s younger brother and parents are healthy. Proband´s husband, husband's older brother and parents are healthy, too. Draw pedigree chart and establish the probability that the next child of this couple would have neural tube defect.`,
        source: 'Rule: risk ≈ √P for one affected first-degree relative (WikiLectures, Edwards formula).',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n HFa 0 0 m
            n HMo 2 0 f
            c HFa HMo
            n HB 0 1 m
            n H 2 1 m
            k HFa+HMo > HB H
            n PFa 3.6 0 m
            n PMo 5.6 0 f
            c PFa PMo
            n P 3.8 1 f p
            n PB 5.4 1 m
            k PFa+PMo > P PB
            c H P
            n S 2.1 2 m a d
            n D 3 2 f
            n C 3.9 2 u q
            k H+P > S D C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '√0.0009 = 0.03 (3 %)', check: C.riskIs(0.03, 0.004),
            explain: 'P = 0.09 % = 0.0009. The next child has one affected first-degree relative (the brother who died): √0.0009 = 0.03 = 3 %. The healthy sister does not lower it in this rule.',
            wrong: ['0.09 %: the population frequency, used only when no relative is affected.', '6 %: there is only one affected first-degree relative.'] },
        ] },
      { n: 15, id: 'gw-XIII-15', topic: 'Inbreeding and relationship coefficients',
        html: `<b>Pedigree III</b> shows the situation in a family with AR trait/disease with population incidence of 1 %. Consider whether
          <div class="gw-sub">a) the coefficient of relationship of individuals I/1 and III/3 is 1/2.</div>
          <div class="gw-sub">b) the coefficient of inbreeding of individual IV/1 is 1/8.</div>
          <div class="gw-sub">c) the probability that the individual III/1 is heterozygous for recessive allele is 1/4.</div>
          <div class="gw-sub">d) the risk that the foetus IV/1 will have the trait/disease is 1/16.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>
          <div class="gw-fig">${R.pedigree(`
            g I II III IV
            n I1 7 0 m a l=1
            n I2 8.6 0 f l=2
            c I1 I2
            n II1 0.3 1 f l=1
            n II2 2.2 1 m l=2
            n II3 5.6 1 m l=3
            n II4 7.8 1 f l=4
            k I1+I2 > II2 II3
            c II1 II2
            c II3 II4
            n III1 0.4 2 m l=1
            n III2 2.2 2 m l=2
            n III3 5.6 2 f l=3
            n III4 7.8 2 f l=4
            k II1+II2 > III1 III2
            k II3+II4 > III3 III4
            c III2 III3 cc
            n IV1 3.9 3 u p l=1
            k III2+III3 > IV1`, { title: 'Pedigree III' })}</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [false, false, false, true], why: [
          'No. I/1 is III/3\'s grandfather: r = (1/2)² = 1/4.',
          'No. III/2 and III/3 are first cousins (r = 1/8), so F of their child = 1/16.',
          'No. II/2 is an obligate carrier (healthy son of an affected father); with the married-in mother taken as a non-carrier, III/1 is a carrier with 1/2.',
          'Yes. II/2 and II/3 are both obligate carriers, so III/2 and III/3 are each carriers with 1/2: 1/2 × 1/2 × 1/4 = 1/16.'] }] },
    ],
  };

  /* ───────────────────────────────────────────────────────────────
   *  TEST No. XI
   * ─────────────────────────────────────────────────────────────── */
  const XI = {
    id: 'XI', format: 'old', title: 'Test XI', testNo: 'XI',
    questions: [
      { n: 1, id: 'gw-XI-1', topic: 'Blood groups and paternity',
        html: `The mother has blood groups A, Rh-, her child A, Rh+. Write the AB0 and Rh phenotypes of the men, who are
          <div class="gw-sub">a) possible fathers</div><div class="gw-sub">b) excluded as fathers</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers:', model: '0, A, B and AB — all of them Rh+',
            explain: 'The child is Rh+ and the mother Rh− (dd), so the D allele came from the father: he must be Rh+. AB0: the child is A; if the mother gave A, the father may have given A or 0, which any AB0 phenotype can carry (B as B0).' },
          { k: 'b', type: 'text', label: 'b) excluded as fathers:', model: 'every Rh− man, whatever his AB0 group', check: C.has([['rh-', 'rhneg', 'rhminus']]),
            explain: 'An Rh− man has no D to give. In AB0 nobody is excluded by phenotype (only the genotype BB would be).',
            wrong: ['"B": phenotype B includes B0 men.'] },
        ] },
      { n: 2, id: 'gw-XI-2', topic: 'Linkage and map distance',
        html: `In a progeny of heterozygotes <i>AaBb</i> and homozygotes <i>aabb</i> the following segregation ratio was found: 53 individuals have both dominant traits (A and B), 51 individuals have phenotype A but not B, 49 individuals have phenotype B but not A and 47 individuals have neither A nor B phenotype.
          <div class="gw-sub">a) Write progeny genotypes and their frequency in percent.</div>
          <div class="gw-sub">b) Determine the map distance between A and B loci in cM.</div>
          <div class="gw-sub">c) Determine the linkage phase.</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Progeny genotypes and their frequency in percent:', wide: true,
            model: 'AaBb 26.5 %, Aabb 25.5 %, aaBb 24.5 %, aabb 23.5 %', check: C.freqsIs({ AaBb: 26.5, Aabb: 25.5, aaBb: 24.5, aabb: 23.5 }),
            explain: 'Total 200: 53/200, 51/200, 49/200, 47/200.' },
          { k: 'b', type: 'text', label: 'b) Map distance:', model: '50 % recombination — the loci are not linked (independent assortment)',
            check: s => { const t = C.norm(s); if (!t) return null; return /50|unlinked|notlinked|nolinkage|independ|nolinked/.test(t); },
            explain: 'All four classes are about 25 %, so whichever pair you call recombinant it is ~50 %. 50 % recombination means the loci assort independently (different chromosomes or very far apart); a map distance cannot be given.' },
          { k: 'c', type: 'text', label: 'c) Linkage phase:', model: 'Cannot be determined (no linkage)',
            check: s => { const t = C.norm(s); if (!t) return null; return /cannot|can't|cant|no|none|notdetermin|undetermin|unlinked|notlinked/.test(t) && !/^(cis|trans)$/.test(t); },
            explain: 'A phase exists only for linked loci; with no excess of any class there are no "parental" classes to read it from.',
            wrong: ['cis because AB is the largest class: 53 vs 47 is random variation, not linkage.'] },
        ] },
      { n: 3, id: 'gw-XI-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `The population is in the C-H-W equilibrium. One half of it carriers dominant phenotype of the trait, coded for either of allele A or of allele a. The frequency of:
          <div class="gw-sub">a) recessive allele is ca 0.7</div><div class="gw-sub">b) dominant allele is ca 0.3</div>
          <div class="gw-sub">c) heterozygotes is ca 11-12%</div><div class="gw-sub">d) homozygotes AA is ca 48-49%</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [true, true, false, false], why: [
          'Yes. Half the population has the recessive phenotype: q² = 0.5 → q = 0.707 ≈ 0.7.',
          'Yes. p = 1 − 0.707 = 0.293 ≈ 0.3.',
          'No. 2pq = 2 × 0.293 × 0.707 = 0.414 ≈ 41 %.',
          'No. p² = 0.293² = 0.086 ≈ 8.6 %. (48–49 % is about what is left of the dominant half once you mistake it for AA.)'] }] },
      { n: 4, id: 'gw-XI-4', topic: 'Mutations and the genetic code',
        html: `A segment of DNA strand has the following nucleotide sequence:
          <div class="gw-seq">3´ - AAT AGT G<span class="gw-frame">T</span>C TTT TGA GGA - 5´</div>
          Assume that exposure to a mutagen leads to a base substitution so that the second nucleotide (framed) in the third codon from the 3´ end of the DNA strand is changed to C.
          <div class="gw-sub">a) Write the sequence of aminoacids after the mutated chain being translated.</div>
          <div class="gw-sub">b) What would the ultimate effect be? (Choose from the terms, and check the appropriate box with X)</div>
          <div class="gw-sub">c) How do we call this type of mutation? (Choose from the terms, and check the appropriate box with X)</div>`,
        parts: [
          { k: 'a', type: 'text', label: 'a) Sequence of aminoacids:', wide: true, model: 'Leu – Ser – Arg – Lys – Thr – Pro', check: C.aaIs(['leu', 'ser', 'arg', 'lys', 'thr', 'pro']),
            explain: 'Written 3´→5´, so this is the template strand: the mRNA is its complement, 5´ UUA UCA CAG AAA ACU CCU 3´ (Leu Ser Gln Lys Thr Pro). The framed T is the middle base of the third codon GTC; GCC is read as mRNA CGG. Result: Leu Ser Arg Lys Thr Pro (originally the third amino acid was CAG = Gln).' },
          { k: 'b', type: 'choice', label: 'b)', options: EFFECT, answer: 1, why: [
            'Not silent: CAG (Gln) became CGG (Arg).', 'Yes: Gln → Arg, one amino acid changed (missense).', 'CGG is not a stop codon.', why4.sub] },
          { k: 'c', type: 'choice', label: 'c)', options: MUTTYPE, answer: 2, why: [
            why4.del, why4.add, 'Yes: T → C is pyrimidine → pyrimidine, a transition.', 'T and C are both pyrimidines.'] },
        ] },
      { n: 5, id: 'gw-XI-5', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The parents have three children. Father, his son and the first daughter are affected by <b>polycystic kidney disease</b> (PKD). Below <b>(the pedigree I)</b> the results of indirect DNA diagnostics are shown (RFLP - Southern blot hybridisation), using an extragenic polymorphism with probability of recombination 3%.
          <div class="gw-fig">${S.PED_PKD_EXTRA({ S: [1], D1: [1], F: [1], M: [0, 1], P: [0, 1] }, { F: true })}</div>
          Answer the following questions:
          <div class="gw-sub">a) Are the results informative for determination of heterozygosity of younger daughter (proband)?</div>
          If your answer for a) is yes, than determine:
          <div class="gw-sub">b) What will be the genotype of the proband? (Use symbols a for normal allele and A for mutant allele)</div>
          <div class="gw-sub">c) What is the probability that the younger daughter (proband) is the heterozygote.</div>
          If your answer for a) is no, than the questions b) and c) should be answered using the rules for genealogy evaluation only.`,
        consensus: 'We had a problem with this question: one answer sheet wrote "yes, Aa, 98 %". The consensus in genetics texts is that when the affected parent is homozygous for the marker, none of the children are informative, so: not informative, Aa or aa, 50 %.',
        parts: [
          { k: 'a', type: 'text', label: 'a)', model: 'No, not informative', check: C.yesIs(false),
            explain: 'The affected father has a single thick band: he is homozygous for the marker, so the same marker allele sits next to his mutant and his normal gene. Every child gets that allele from him, and it cannot show which of his two chromosomes was passed on. (The proband\'s second band is from the mother.)',
            wrong: ['"Yes, 97 %": you would need the father to be heterozygous for the marker to follow his mutant chromosome.'] },
          { k: 'b', type: 'text', label: 'b)', model: 'Aa or aa', explain: 'By Mendel only: the child of an affected heterozygous father (Aa × aa) is Aa or aa.' },
          { k: 'c', type: 'text', label: 'c)', model: '50 %', check: C.riskIs(0.5, 0.01), explain: 'Aa × aa → 1/2 Aa.' },
        ] },
      { n: 6, id: 'gw-XI-6', topic: 'DNA diagnostics in a pedigree (PCR)',
        html: `The <b>pedigree II</b> (next page) shows the family with an autosomal dominant disease and the results of PCR - RFLP analysis. The fragment of DNA amplified by PCR (see <b>fig. 2</b> - next page) contains constant and variable (indicated by asterisk) restriction site for Pst I. Because the mutation of this part of gene leads to this AD disease, the Pst I polymorphism was investigated in this family. Determine the members of 3<sup>rd</sup> generation which are carriers of the mutant allele.
          <div class="gw-fig">${R.primerMap()}</div>
          <div class="gw-fig">${R.pedigree(`
            g I II III
            n I1 0 0 m a
            n I2 2 0 f
            c I1 I2
            n II1 4 1 f a
            n II2 6 1 f
            n II3 8 1 m a
            n II4 14 1 f
            k I1+I2 > II1 II2 II3
            c II3 II4
            n III1 9.5 2 f l=1
            n III2 11 2 m l=2
            n III3 12.5 2 f l=3
            k II3+II4 > III1 III2 III3`, { title: 'pedigree II' })}</div>`,
        incomplete: 'In your photos the gel under pedigree II is cut off below the 70 bp row, so the band pattern is missing. Shown but not scored.',
        parts: [] },
      { n: 7, id: 'gw-XI-7', topic: 'Karyotype',
        html: `Consider enclosed karyotype and determine
          <div class="gw-sub">a) cytogenetic diagnosis (write karyotype in symbols),</div><div class="gw-sub">b) clinical diagnosis (syndrome).</div>`,
        incomplete: 'The karyotype page of Test XI is not among your photos, so this question is shown but not scored.',
        parts: [] },
      { n: 8, id: 'gw-XI-8', topic: 'Nondisjunction',
        html: `A colorblind mother and a father with normal color vision have a son with normal vision whose karyotype is 47, XXY. Mother and father have a normal karyotype. In which parent and at which meiotic division did nondisjunction occur? (Write all possible explanations)`,
        parts: [{ k: 'a', type: 'text', label: '8.', wide: true, model: 'In the father, in meiosis I (the sperm carried both X⁺ and Y).',
          explain: 'Every X of the colour-blind mother carries the mutant allele. The son sees normally, so he must have the father\'s normal X — and he also has a Y, which only the father has. X and Y together in one sperm means the homologues did not separate: paternal meiosis I. His third chromosome, an Xᶜ, is from the mother.',
          wrong: ['Mother, meiosis II (or I): any extra X from the mother would also be Xᶜ, and the son still needs the father\'s X⁺ and Y — that is only possible if they came together.', 'Father, meiosis II: gives XX or YY sperm, never XY.'] }] },
      { n: 9, id: 'gw-XI-9', topic: 'Structural aberrations',
        html: `A normal chromosome (N) and its homologue with structural aberration (A) are shown in <b>fig.1</b>. What is the name of this aberration? (● - centromere)
          <div class="gw-fig">${R.chromo('ABCD', 'EFGHI', 'ABFE', 'DCGHI')}</div>`,
        parts: [{ k: 'a', type: 'text', label: '9.', wide: true, model: 'Pericentric inversion (of segment CDEF, including the centromere)', check: C.has('pericentric', 'inver'),
          explain: 'AB CD●EF GHI became AB FE●DC GHI: the segment C D ● E F was turned round, and it contains the centromere — a pericentric inversion. The arm lengths change, which is how it is recognised in a karyotype.',
          wrong: ['Paracentric inversion: the inverted segment would lie on one arm only.'] }] },
      { n: 10, id: 'gw-XI-10', topic: 'Transplantation genetics',
        html: `Skin graft survives permanently after transplantation of:
          <div class="gw-sub">a) skin with <i>aa</i> genotype to recipient with <i>ab</i> genotype</div>
          <div class="gw-sub">b) skin with <i>ab</i> genotype to recipient with <i>aa</i> genotype</div>
          <div class="gw-sub">c) skin with <i>ab</i> genotype to recipient with <i>ab</i> genotype</div>
          <div class="gw-sub">d) skin with <i>ab</i> genotype to recipient with <i>bb</i> genotype</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [true, false, true, false], why: [
          'Yes. Antigen a is the recipient\'s own.',
          'No. The b antigen is foreign to the aa recipient — rejection.',
          'Yes. Same genotype.',
          'No. The a antigen is foreign to the bb recipient — rejection.'] }] },
      { n: 11, id: 'gw-XI-11', topic: 'HLA haplotypes and linkage',
        html: `A girl with adrenogenital syndrome (AGS) was born to healthy parents (AR inheritance). The AGS gene is located within HLA supergene region. In observed family the father's HLA phenotype is A1A9B2B5, mother's phenotype is A1A8B3B6 and the daughter's phenotype is A8A9B5B6. Write the HLA haplotypes of the foetus in next pregnancy in case it is healthy homozygote, heterozygote or affected with AGS. (Crossing over isn't assumed)`,
        parts: [
          { k: 'h', type: 'text', label: 'Healthy homozygotes', hla: true, model: 'A1B2 / A1B3', check: C.hlaIs([['A1B2', 'A1B3']]),
            explain: 'The daughter has A9 and B5 (only the father has them) → the father passed A9B5 (mutant) and keeps A1B2. A8 and B6 are the mother\'s → she passed A8B6 (mutant) and keeps A1B3.' },
          { k: 'e', type: 'text', label: 'Heterozygotes', hla: true, model: 'A9B5 / A1B3  or  A1B2 / A8B6', check: C.hlaIs([['A9B5', 'A1B3'], ['A1B2', 'A8B6']]),
            explain: 'One mutant and one normal haplotype.' },
          { k: 'f', type: 'text', label: 'Affected', hla: true, model: 'A9B5 / A8B6', check: C.hlaIs([['A9B5', 'A8B6']]),
            explain: 'Same as the affected daughter.' },
        ] },
      { n: 12, id: 'gw-XI-12', topic: 'Pedigree risk: autosomal dominant',
        html: `The proband is the man who would like to marry his cousin. Both have normal length of their fingers. Proband´s father and fiancee's mother are sibs. Both have abnormally short fingers (brachydactyly). Their mother had the same handicap. Draw pedigree chart and establish probability that child from the planned marriage would have brachydactyly.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n G1 3 0 f a
            n G2 5 0 m
            c G1 G2
            n F 2 1 m a
            n FW 0 1 f
            n M 6 1 f a
            n MH 8 1 m
            k G1+G2 > F M
            c FW F
            c M MH
            n P 1 2 m p
            n W 7 2 f
            k FW+F > P
            k M+MH > W
            c P W cc
            n C 4 3 u q
            k P+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '0 (no risk)', check: C.riskIs(0, 0.005),
            explain: 'Brachydactyly is autosomal dominant with (here assumed) full penetrance. Both partners have normal fingers, so both are aa: they cannot pass the dominant allele, however many relatives are affected.',
            wrong: ['1/4 or 1/16: those treat the healthy partners as possible carriers, which only makes sense for a recessive trait.'] },
        ] },
      { n: 13, id: 'gw-XI-13', topic: 'Pedigree risk: autosomal recessive',
        html: `In a consanguineous marriage of cousins (the husband's mother and the wife's father are sibs) wife's younger brother has hyperphenylalaninemia (HPA). The husband (proband) has older sister. Nobody else is affected with HPA in this family. Draw pedigree chart and establish probability that child of this consanguineous couple would have HPA.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n G1 3.5 0 m
            n G2 5.5 0 f
            c G1 G2
            n HF 0.5 1 m
            n HM 2.5 1 f
            n WF 6.5 1 m
            n WM 8.5 1 f
            k G1+G2 > HM WF
            c HF HM
            c WF WM
            n HS 0 2 f
            n H 2 2 m p
            n W 6 2 f
            n WB 8 2 m a
            k HF+HM > HS H
            k WF+WM > W WB
            c H W cc
            n C 4 3 u q
            k H+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '1/24', check: C.riskIs(1 / 24),
            explain: 'Wife: healthy sister of an affected boy → carrier 2/3. Her father is an obligate carrier, so one grandparent is a carrier and the husband\'s mother (his sib) is a carrier with 1/2; the husband gets it with 1/2 → 1/4. Risk = 2/3 × 1/4 × 1/4 = 1/24.',
            wrong: ['1/36: uses 2/3 for the husband\'s mother, but her brother (the wife\'s father) is not affected — he is a carrier, so his sib is 1/2.', '1/16: uses 1/2 for the wife; her parents are both carriers, so a healthy child is a carrier with 2/3.'] },
        ] },
      { n: 14, id: 'gw-XI-14', topic: 'Multifactorial risk',
        html: `A man and a woman, would like to marry, were referred to genetic counselling. They are afflicted with mild mental retardation. Frequency of this multifactorial trait in the population is 4%. The woman has the brother and the father with normal intelligence, her mother has mild mental retardation. Man's father and father's son from his first marriage have normal intelligence; man's mother is mentally retarded. Draw pedigree chart and establish probability that child of this couple will have mental retardation.`,
        source: 'Rule: n × √P (WikiLectures, Edwards formula).',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', model: R.pedigree(`
            n MF1 0 0 f
            n MF 2 0 m
            n MM 4 0 f a
            c MF1 MF
            c MF MM
            n HS 1 1 m
            n M 3 1 m a
            k MF1+MF > HS
            k MF+MM > M
            n WF 6 0 m
            n WM 8 0 f a
            c WF WM
            n W 5.4 1 f a
            n WB 8 1 m
            k WF+WM > W WB
            c M W
            n C 4.2 2 u q
            k M+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', model: '2 × √0.04 = 0.4 (40 %)', check: C.riskIs(0.4, 0.01),
            explain: 'The child would have two affected first-degree relatives — both parents. The affected grandmothers are second-degree relatives and are not counted in this rule. 2 × 0.2 = 0.4.' },
        ] },
      { n: 15, id: 'gw-XI-15', topic: 'Inbreeding and relationship coefficients',
        html: `<b>Pedigree III</b> shows the situation in a family with AR trait/disease with population incidence of 1 %. Consider whether:
          <div class="gw-sub">a) the coefficient of relationship of individuals IV/1 and IV/4 is 1/32</div>
          <div class="gw-sub">b) the coefficient of inbreeding of individual V/1 is 1/4.</div>
          <div class="gw-sub">c) the probability that the individual II/4 is heterozygous for recessive allele is 9/50 (18 %)</div>
          <div class="gw-sub">d) the risk that the foetus V/1 will have the trait/disease is 1/16.</div>
          <div class="gw-sub">(Check the appropriate box with X)</div>
          <div class="gw-fig">${R.pedigree(S.PED_III_15, { title: 'Pedigree III' })}</div>`,
        parts: [{ k: 'g', type: 'grid', answer: [true, false, true, false], why: [
          'Yes. IV/1 and IV/4 are second cousins (common ancestors I/1 and I/2): r = 2 × (1/2)⁶ = 1/32.',
          'No. V/1\'s parents IV/2 and IV/3 are also second cousins, so F = 1/64.',
          'Yes. q² = 0.01 → q = 0.1, p = 0.9, 2pq = 0.18 = 9/50.',
          'No. IV/2 is an obligate carrier (affected father III/2). II/2 is a carrier (affected son), so one grandparent carried it; II/3 is a carrier with 1/2, III/3 with 1/4, IV/3 with 1/8. Risk = 1 × 1/8 × 1/4 = 1/32.'] }] },
    ],
  };

  window.GW_OLD_B = [XIII, XI];
})();
(function () {
  'use strict';
  const R = window.GW_RENDER, C = window.GW_CHECK, S = window.GW_SHARED;

  const ND_COLS = ['Father, meiosis I', 'Father, meiosis II', 'Mother, meiosis I', 'Mother, meiosis II'];

  const PED_COUSINS_WIFE_BROTHER = (proband) => R.pedigree(`
    n G1 3.5 0 m
    n G2 5.5 0 f
    c G1 G2
    n HF 0.5 1 m
    n HM 2.5 1 f
    n WF 6.5 1 m
    n WM 8.5 1 f
    k G1+G2 > HM WF
    c HF HM
    c WF WM
    n HS 0 2 f
    n H 2 2 m${proband === 'H' ? ' p' : ''}
    n W 6 2 f${proband === 'W' ? ' p' : ''}
    n WB 8 2 m a
    k HF+HM > HS H
    k WF+WM > W WB
    c H W cc
    n C 4 3 u q
    k H+W > C`);

  /* ───────────────────────────────────────────────────────────────
   *  PAPER 03 — "Zkouškový test z biologie a genetiky 03", translated
   * ─────────────────────────────────────────────────────────────── */
  const P03 = {
    id: 'P03', format: 'new', title: 'Paper 03', header: 'EXAMINATION TEST IN BIOLOGY AND GENETICS 03',
    note: '',
    questions: [
      { n: 1, id: 'gw-P03-1', topic: 'Blood groups and paternity',
        html: `A mother with blood group A, Rh−, gave birth to a child with blood group B, Rh−. Write the AB0 and Rh phenotypes of the men who
          <div class="gw-sub">a) are possible fathers of the child,</div><div class="gw-sub">b) are excluded from paternity of the child.</div>`,
        answerHead: 'Phenotypes of men who are:',
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers of the child', pts: 2, model: 'B and AB, Rh+ or Rh−',
            explain: 'An A mother cannot give B, so the father gave the child\'s B: he is B or AB. The child is Rh− (dd) and so is the mother; the father gave d, which an Rh− man or an Rh+ heterozygote (Dd) can do.' },
          { k: 'b', type: 'text', label: 'b) excluded from paternity of the child', pts: 2, model: 'A and 0 (whatever the Rh)',
            explain: 'A and 0 men have no B allele. Rh excludes nobody here.', wrong: ['"Rh+": an Rh+ man may be Dd.'] },
        ] },
      { n: 2, id: 'gw-P03-2', topic: 'HLA haplotypes and linkage',
        html: `Two healthy parents had a daughter with CAH (congenital adrenal hyperplasia, autosomal recessive inheritance, the causal <i>CYP21</i> gene is located within the HLA complex). The father has the HLA phenotype A1A3B4B7, the mother A1A4B5B8 and the daughter A1B7B8. Determine which haplotypes can be expected in the children of this couple (crossing-over is not assumed) who will be homozygous for the standard allele of the <i>CYP21</i> gene, heterozygous for the alleles of the <i>CYP21</i> gene, and homozygous for the mutated allele of the <i>CYP21</i> gene.`,
        answerHead: 'Haplotypes of children:',
        parts: [
          { k: 'h', type: 'text', label: 'a) homozygous for the standard CYP21 allele:', pts: 1, hlaNew: true, model: 'A3B4 / A4B5', check: C.hlaIs([['A3B4', 'A4B5']]),
            explain: 'The daughter is A1 only (A1 from both parents). B7 is the father\'s and B8 the mother\'s. So the father passed A1B7 (mutant) and keeps A3B4; the mother passed A1B8 (mutant) and keeps A4B5.' },
          { k: 'e', type: 'text', label: 'b) heterozygous in CYP21 gene alleles:', pts: 2, hlaNew: true, model: 'A1B7 / A4B5  and  A3B4 / A1B8', check: C.hlaIs([['A1B7', 'A4B5'], ['A3B4', 'A1B8']]),
            explain: 'Mutant from one parent, normal from the other: two combinations, both needed for full points.' },
          { k: 'f', type: 'text', label: 'c) homozygous for a mutated allele of the CYP21 gene:', pts: 1, hlaNew: true, model: 'A1B7 / A1B8', check: C.hlaIs([['A1B7', 'A1B8']]),
            explain: 'The same as the affected daughter.' },
        ] },
      { n: 3, id: 'gw-P03-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `Homocystinuria is a rare autosomal recessive metabolic disorder. The occurrence of this disorder of amino acid metabolism is reported with a global frequency of 1:83,000 live births, but recent studies conducted in the Czech population estimate the prevalence to be much higher (up to 1:14,400). Calculate the theoretical frequency of carriers (heterozygotes) of this disease in the Czech population using the highest estimated prevalence (assume Hardy–Weinberg equilibrium).`,
        parts: [{ k: 'r', type: 'risk', label: '', pts: 4, model: 'q = √(1/14 400) = 1/120 ≈ 0.0083; p ≈ 0.9917; 2pq ≈ 0.0165 (1.65 %, about 1 in 60)', check: C.riskIs(0.0165, 0.0008),
          explain: 'Use the higher (Czech) prevalence, as asked. q² = 1/14 400 → q = 1/120. 2pq = 2 × 119/120 × 1/120 ≈ 0.0165. Shortcut for rare traits: 2pq ≈ 2q = 1/60.',
          wrong: ['Using 1:83 000 gives about 0.7 %, the global figure, not what the question asks.', 'Giving q (0.0083) instead of 2pq.'] }] },
      { n: 4, id: 'gw-P03-4', topic: 'Pedigree risk: autosomal dominant',
        html: `The proband is a man who is affected by brachydactyly. His first-born son and his older brother are healthy. Like the proband, his father and the mother of the proband's father are affected. The proband's wife, her two younger sisters and both her parents are healthy. Draw a pedigree chart and determine the risk of brachydactyly for a daughter and a son of this couple.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n GF 0 0 m
            n GM 2 0 f a
            c GF GM
            n Fa 1 1 m a
            n Mo 3 1 f
            k GF+GM > Fa
            c Fa Mo
            n WFa 6 1 m
            n WMo 8 1 f
            c WFa WMo
            n OB 1.2 2 m
            n P 2.8 2 m a p
            k Fa+Mo > OB P
            n W 4.6 2 f
            n WS1 6.2 2 f
            n WS2 7.6 2 f
            k WFa+WMo > W WS1 WS2
            c P W
            n S1 3.2 3 m
            n C 4.2 3 u q
            k P+W > S1 C`) },
          { k: 'd', type: 'risk', label: 'Risk: daughter:', pts: 2, model: '1/2 (50 %)', check: C.riskIs(0.5, 0.01),
            explain: 'Autosomal dominant: the proband is Aa (his son is healthy, so he is not AA), his wife aa. Each child, girl or boy, has 1/2.' },
          { k: 's', type: 'risk', label: 'son:', pts: 2, model: '1/2 (50 %)', check: C.riskIs(0.5, 0.01),
            explain: 'Same as for a daughter — the trait is autosomal, sex does not matter. The healthy first-born son does not change the risk for the next child.' },
        ] },
      { n: 5, id: 'gw-P03-5', topic: 'Nondisjunction',
        html: `A son with deuteranopia was born to two unrelated parents. A cytogenetic examination revealed the son's karyotype 47,XXY. Both parents of the boy have a normal karyotype; the father also suffers from the colour-vision disorder. Mark all the possibilities that could lead to the given phenotype.`,
        parts: [{ k: 'n', type: 'ndtable', cols: ND_COLS, pts: 1, answer: [true, false, false, true], why: [
          'Yes. A sperm with Xᵈ and Y together (homologues not separated) + an egg with the mother\'s Xᵈ (she must then be a carrier) → XᵈXᵈY, colour-blind.',
          'No. Meiosis II nondisjunction in the father gives XX or YY sperm, never X with Y. XX sperm + an X egg = XXX (a girl).',
          'No. The mother has normal vision, so she is at most a carrier X⁺Xᵈ. Meiosis I keeps both homologues together → X⁺Xᵈ egg → the son would have a normal X and see colours normally.',
          'Yes. A carrier mother can give an egg with two copies of Xᵈ (sister chromatids not separated) + a Y sperm → XᵈXᵈY.'] }],
        explain: 'Deuteranopia is X-linked recessive, so a colour-blind XXY boy must have the mutant allele on both X chromosomes.' },
      { n: 6, id: 'gw-P03-6', topic: 'Transplantation genetics',
        html: `In an animal model (rat – <i>Rattus norvegicus</i>), bone marrow of genotype <i>bb</i> can cause a GvHD (Graft versus Host Disease) reaction after transplantation:
          <div class="gw-sub">a) to an adult individual of genotype <i>bb</i></div><div class="gw-sub">b) to an adult individual of genotype <i>ab</i></div>
          <div class="gw-sub">c) to an adult lethally irradiated individual of genotype <i>aa</i></div><div class="gw-sub">d) to a newborn individual of genotype <i>aa</i></div>`,
        parts: [{ k: 'g', type: 'grid', pts: 1, answer: [false, true, true, true], why: [
          'No. Graft and host are identical: the graft\'s cells see nothing foreign.',
          'Yes. The host (ab) sees nothing foreign in a bb graft, so it does not destroy it, but the graft\'s lymphocytes see the host\'s a antigen and attack — GvHR in a parent → F1 transplant.',
          'Yes. The host\'s immune system is destroyed by irradiation, so it cannot reject the graft, and the graft attacks the foreign a antigen.',
          'Yes. A newborn\'s immune system is immature and cannot reject the graft, which attacks the a antigen.'] }],
        explain: 'GvHR needs two things: an antigen in the host that the graft lacks, and a host that cannot destroy the graft (identical antigens, immunodeficiency, irradiation or immaturity).' },
      { n: 7, id: 'gw-P03-7', topic: 'Pedigree risk: autosomal recessive',
        html: `A cousin and a cousin (the woman is the proband) entered into a consanguineous marriage. The husband has an older sister, the wife a younger brother. The husband's mother and the wife's father are siblings; their younger sister has hyperphenylalaninemia (HPA). No one else in the family is affected by HPA. Draw a pedigree chart and determine the risk of hyperphenylalaninemia for children from this marriage.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n G1 3.5 0 m
            n G2 5.5 0 f
            c G1 G2
            n HF 0.5 1 m
            n HM 2.5 1 f
            n AU 4.5 1 f a
            n WF 6.5 1 m
            n WM 8.5 1 f
            k G1+G2 > HM AU WF
            c HF HM
            c WF WM
            n HS 0 2 f
            n H 2 2 m
            n W 6 2 f p
            n WB 8 2 m
            k HF+HM > HS H
            k WF+WM > W WB
            c H W cc
            n C 4 3 u q
            k H+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '1/36', check: C.riskIs(1 / 36),
            explain: 'The affected aunt means both grandparents are carriers. Her healthy sibs (the husband\'s mother and the wife\'s father) are each carriers with 2/3; each passes it on with 1/2, so husband and wife are each carriers with 1/3. Risk = 1/3 × 1/3 × 1/4 = 1/36.',
            wrong: ['1/16: treats the husband\'s mother and wife\'s father as certain carriers; they are healthy sibs of an affected person (2/3).', '1/64: uses 1/2 instead of 2/3 for the parents\' generation.'] },
        ] },
      { n: 8, id: 'gw-P03-8', topic: 'Multifactorial risk',
        html: `The proband is a woman who, from her first pregnancy, gave birth to a son with polygenically inherited spina bifida, who died shortly after birth. The frequency of this trait in the population is 0.09%. She has a healthy daughter from another pregnancy. The proband's younger brother and both parents are healthy. The second pregnancy of the proband's mother ended in spontaneous abortion. The proband's husband, his older brother and parents are healthy. Draw a pedigree chart and determine the risk of spina bifida for the proband's next child.`,
        source: 'Rule: risk ≈ √P for one affected first-degree relative (WikiLectures, Edwards formula).',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n HFa 0 0 m
            n HMo 2 0 f
            c HFa HMo
            n HB 0 1 m
            n H 2 1 m
            k HFa+HMo > HB H
            n PFa 3.6 0 m
            n PMo 5.6 0 f
            c PFa PMo
            n P 3.8 1 f p
            n AB 4.7 1 u ab
            n PB 5.6 1 m
            k PFa+PMo > P AB PB
            c H P
            n S 2.1 2 m a d
            n D 3 2 f
            n C 3.9 2 u q
            k H+P > S D C`) },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '√0.0009 = 0.03 (3 %)', check: C.riskIs(0.03, 0.004),
            explain: '0.09 % = 0.0009; one affected first-degree relative of the next child (the brother): √0.0009 = 0.03. The abortion in the grandmother\'s history is not counted.' },
        ] },
      { n: 9, id: 'gw-P03-9', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The father and the first daughter are affected by polycystic kidney disease (PKD - polycystic kidney disease). <b>Pedigree I.</b> shows the results of indirect DNA diagnostics. An intragenic probe was used. Determine:
          <div class="gw-sub">a) whether the examination is informative for determining heterozygosity in the second daughter (proband).</div>
          If you answer yes to question a), then determine:
          <div class="gw-sub">b) the genotype of the proband (use the symbols a for the normal allele, A for the mutated allele),</div>
          <div class="gw-sub">c) the probability that the proband will be affected.</div>
          However, if you answer no to question a), then answer questions b) and c) only taking into account the formal genealogical rules.
          <div class="gw-fig">${R.pedigree(`
            n F 3 0 m a
            n M 7 0 f
            c F M
            n D1 0 1 f a
            n P 10 1 f p
            k F+M > D1 P`, { title: 'Pedigree I.', gel: { rows: ['', ''], showRows: false, lanes: { D1: [0, 1], F: [0, 1], M: [0], P: [0, 1] }, thick: { M: true } } })}</div>`,
        consensus: 'We had a problem with this question: one marked paper answered "not informative, 50 %" and got no points for it. With an intragenic marker there is no recombination, so the consensus answer is: informative, Aa, about 100 %.',
        parts: [
          { k: 'a', type: 'text', label: 'a)', pts: 2, model: 'Yes, informative', check: C.yesIs(true),
            explain: 'The probe is intragenic (no recombination). The mother has one thick band — homozygous for the upper allele. The affected first daughter is upper/lower: the upper came from the mother, so the lower is the father\'s and is the one on his mutant chromosome. The father is heterozygous (upper/lower), so his two chromosomes can be told apart.',
            wrong: ['"No": a homozygous parent makes the test uninformative only if it is the parent who carries the disease; here the mother is healthy.'] },
          { k: 'b', type: 'text', label: 'b)', pts: 2, model: 'Aa', check: s => { const t = String(s || '').replace(/\s/g, ''); if (!t) return null; return /^(Aa|aA)$/.test(t); },
            explain: 'The proband is upper/lower as well; again the upper is the mother\'s, so her lower band is the father\'s mutant-linked allele.' },
          { k: 'c', type: 'text', label: 'c)', pts: 2, model: 'about 100 % (she carries the mutation; an intragenic marker cannot recombine)', check: C.riskIs(1, 0.02),
            explain: 'With an intragenic marker there is no recombination, so carrying the father\'s mutant-linked allele means carrying the mutation. ADPKD is practically fully penetrant by adulthood.',
            wrong: ['50 %: the Mendelian answer, only for an uninformative test.'] },
        ] },
    ],
  };

  /* ───────────────────────────────────────────────────────────────
   *  PAPER B — English PROBLEMS / ANSWERS paper (from Haya's file)
   * ─────────────────────────────────────────────────────────────── */
  const PB = {
    id: 'PB', format: 'new', title: 'Paper B', header: 'EXAMINATION TEST IN BIOLOGY AND GENETICS',
    note: '',
    questions: [
      { n: 1, id: 'gw-PB-1', topic: 'Blood groups and paternity',
        html: `A mother, whose blood groups are A, MN, has given birth to a child with blood groups B, N. List the AB0 and MN phenotypes of the fathers who:
          <div class="gw-sub">a) could be the biological fathers of the child,</div><div class="gw-sub">b) can be excluded from paternity of the child.</div>`,
        answerHead: 'Phenotypes of men who are:',
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers of the child', pts: 2, model: 'B or AB, each with N or MN',
            explain: 'The child\'s B must be from the father (the mother is A); the child is NN, so the father also gave N: N or MN.' },
          { k: 'b', type: 'text', label: 'b) excluded from paternity', pts: 2, model: 'A and 0 (any MN group); M (any AB0 group)',
            explain: 'A and 0 men have no B; M men (MM) have no N.' },
        ] },
      { n: 2, id: 'gw-PB-2', topic: 'HLA haplotypes and linkage',
        html: `Two healthy parents have a daughter with CAH (congenital adrenal hyperplasia, an autosomal recessive condition caused by mutations in the <i>CYP21</i> gene located within the <i>HLA</i> complex). The father's HLA phenotype is A1A9B2B5, the mother's is A1A8B3B6, and the daughter's is A8A9B5B6. Determine the expected haplotypes of the children of this couple (assuming no crossing-over events) who will be a) homozygous for the standard <i>CYP21</i> gene allele; b) heterozygous in the <i>CYP21</i> gene alleles; c) homozygous for the mutated <i>CYP21</i> gene allele.`,
        answerHead: 'Haplotypes of children:',
        parts: [
          { k: 'h', type: 'text', label: 'a) homozygous for the standard CYP21 allele:', pts: 1, hlaNew: true, model: 'A1B2 / A1B3', check: C.hlaIs([['A1B2', 'A1B3']]),
            explain: 'A9 and B5 only the father has → he passed A9B5 (mutant), keeps A1B2. A8 and B6 only the mother has → A8B6 (mutant), keeps A1B3. (Same family data as Test XI, question 11.)' },
          { k: 'e', type: 'text', label: 'b) heterozygous for CYP21 alleles', pts: 2, hlaNew: true, model: 'A9B5 / A1B3  or  A1B2 / A8B6', check: C.hlaIs([['A9B5', 'A1B3'], ['A1B2', 'A8B6']]),
            explain: 'One mutant and one normal haplotype.' },
          { k: 'f', type: 'text', label: 'c) homozygous for a CYP21 mutated allele', pts: 1, hlaNew: true, model: 'A9B5 / A8B6', check: C.hlaIs([['A9B5', 'A8B6']]),
            explain: 'As in the affected daughter.' },
        ] },
      { n: 3, id: 'gw-PB-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `Smith-Lemli-Opitz syndrome is an autosomal recessive metabolic disorder. This enzymopathy is more common in the Central European population, with a prevalence of 1:10,000. Calculate the theoretical frequency of carriers (heterozygotes) of the disorder in this population, assuming Hardy-Weinberg equilibrium.`,
        answerHead: 'Carrier frequency:',
        parts: [{ k: 'r', type: 'risk', label: '', pts: 4, model: 'q = 0.01, p = 0.99, 2pq = 0.0198 (≈ 2 %, about 1 in 50)', check: C.riskIs(0.0198, 0.0008),
          explain: 'q² = 1/10 000 → q = 0.01; 2pq = 2 × 0.99 × 0.01 = 0.0198.', wrong: ['0.01: that is q, the allele frequency.'] }] },
      { n: 4, id: 'gw-PB-4', topic: 'Pedigree risk: X-linked',
        html: `The proband is a woman whose younger brother has hemophilia A. Both proband's parents are healthy. The proband's husband, his older sister and their parents are healthy. Construct a pedigree chart and determine the risk for the daughter and son of this couple of having hemophilia A.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n HFa 0 0 m
            n HMo 2 0 f
            c HFa HMo
            n HS 0 1 f
            n H 2 1 m
            k HFa+HMo > HS H
            n PFa 3.6 0 m
            n PMo 5.6 0 f
            c PFa PMo
            n P 3.8 1 f p
            n PB 5.4 1 m a
            k PFa+PMo > P PB
            c H P
            n C 2.9 2 u q
            k H+P > C`) },
          { k: 'd', type: 'risk', label: 'Risk: daughter:', pts: 2, model: '0 (a daughter can be a carrier with 1/4, but not affected)', check: C.riskIs(0, 0.005),
            explain: 'The father is healthy, so every daughter gets his normal X and cannot have haemophilia.' },
          { k: 's', type: 'risk', label: 'son:', pts: 2, model: '1/4 (25 %)', check: C.riskIs(0.25, 0.01),
            explain: 'The proband\'s mother has an affected son, so she is taken as a carrier; the proband is a carrier with 1/2. A son gets the mutant X from a carrier with 1/2: 1/2 × 1/2 = 1/4.',
            wrong: ['1/8: the risk for a child of unknown sex; the question asks for a son.'] },
        ] },
      { n: 5, id: 'gw-PB-5', topic: 'Nondisjunction', consensus: "We had a problem with this question: one answer sheet left \"mother, meiosis II\" empty. A meiosis II error can also give an egg with no X, so all four boxes are possible.",
        html: `In a family where both parents have a normal karyotype and the father is colorblind, a daughter with Turner syndrome who is also colorblind was born. (The mother has normal color vision but is a carrier of the gene for colorblindness). Check all the possibilities that could result in the daughter's phenotype.`,
        parts: [{ k: 'n', type: 'ndtable', cols: ND_COLS, pts: 1, answer: [true, true, true, true], why: [
          'Yes. The father gives no sex chromosome (X and Y stay together in meiosis I) and the egg brings the mother\'s Xᶜ.',
          'Yes. The same nullo-sperm can arise in meiosis II; the girl\'s Xᶜ is then from the carrier mother.',
          'Yes. The mother gives an egg with no X (meiosis I); the girl\'s single X is the father\'s Xᶜ.',
          'Yes. A nullo-X egg can also come from meiosis II; the father\'s Xᶜ makes her colour-blind.'] }],
        explain: 'Both parents carry Xᶜ (the father is affected, the mother a carrier), so whichever parent lost the sex chromosome, the remaining X can be Xᶜ: all four boxes are possible.' },
      { n: 6, id: 'gw-PB-6', topic: 'Transplantation genetics',
        html: `Skin graft rejection in a rat animal model (<i>Rattus norvegicus</i>) occurs after skin transplantation of:
          <div class="gw-sub">a) genotype <i>aa</i> to an adult recipient of genotype <i>ab</i></div>
          <div class="gw-sub">b) genotype <i>ab</i> to an adult recipient of genotype <i>bb</i></div>
          <div class="gw-sub">c) genotype <i>ab</i> to a newborn recipient of genotype <i>ab</i></div>
          <div class="gw-sub">d) genotype <i>bb</i> to a newborn recipient of genotype <i>ab</i></div>`,
        parts: [{ k: 'g', type: 'grid', pts: 1, answer: [false, true, false, false], why: [
          'No. The ab recipient has a, so nothing is foreign.',
          'Yes. The a antigen is foreign to the bb adult, who rejects the skin.',
          'No. Identical genotype.',
          'No. b is the recipient\'s own antigen (and a newborn could not mount a full rejection anyway).'] }] },
      { n: 7, id: 'gw-PB-7', topic: 'Pedigree risk: autosomal recessive',
        html: `Two cousins (the woman is the proband) entered into a consanguineous marriage. The husband has an older sister. The wife has a younger brother affected by phenylketonuria (PKU). The husband's mother and wife's father are siblings. No one else in the family is affected by PKU. Draw a pedigree chart and determine the risk of PKU for the children of this marriage.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: PED_COUSINS_WIFE_BROTHER('W') },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '1/24', check: C.riskIs(1 / 24),
            explain: 'Wife = healthy sister of an affected boy → 2/3. Her father is an obligate carrier; his sister (the husband\'s mother) is a carrier with 1/2; the husband with 1/4. Risk = 2/3 × 1/4 × 1/4 = 1/24.',
            wrong: ['1/36: uses 2/3 for the husband\'s mother.'] },
        ] },
      { n: 8, id: 'gw-PB-8', topic: 'Multifactorial risk',
        html: `The proband is a man with polygenic arterial hypertension, which has a prevalence of 16% in the population. The proband has two healthy older sisters who are identical twins. His mother's second pregnancy ended in spontaneous abortion. His father suffered from hypertension and died due to a myocardial infarction. The proband's mother is healthy, as are the proband's wife and her younger brother. The parents of the proband's wife were not affected by hypertension, they died in a car accident. Construct a pedigree chart and estimate the risk for the children of this marriage to be affected by hypertension.`,
        source: 'Rule: risk ≈ √P per affected first-degree relative (WikiLectures, Edwards formula).',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n Fa 0.5 0 m a d
            n Mo 2.5 0 f
            c Fa Mo
            n T1 0 1 f
            n T2 1 1 f
            t Fa+Mo > T1 T2 mz
            n AB 2.2 1 u ab
            n P 3.2 1 m a p
            k Fa+Mo > AB P
            n WFa 5.5 0 m d
            n WMo 7.5 0 f d
            c WFa WMo
            n W 5 1 f
            n WB 6.6 1 m
            k WFa+WMo > W WB
            c P W
            n C 4.1 2 u q
            k P+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '√0.16 = 0.4 (40 %)', check: C.riskIs(0.4, 0.01),
            explain: 'A child of the couple has one affected first-degree relative, the father (proband). √0.16 = 0.4. The affected grandfather is a second-degree relative and is not added in this rule.',
            wrong: ['80 %: counts the grandfather as if he were a first-degree relative.'] },
        ] },
      { n: 9, id: 'gw-PB-9', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `In the depicted family (see <b>Pedigree I</b>), the proband's father and son are affected by hemophilia A. Below the pedigree, results of indirect DNA diagnostics are shown. A polymorphism localized outside the causative gene <i>F8</i>, with a recombination probability of 2%, was tested.
          <div class="gw-sub"><b>Determine:</b></div>
          <div class="gw-sub">a) whether the test is informative in determining whether the proband's daughter is a carrier of hemophilia A.</div>
          If you answer 'yes' to (a), then determine:
          <div class="gw-sub">b) the genotype of the proband's daughter, using symbols X<sup>+</sup> for the normal allele and X<sup>h</sup> for the mutant allele,</div>
          <div class="gw-sub">c) the probability that the proband's daughter is a carrier.</div>
          However, if you answer 'no' to (a), then questions (b) and (c) should be solved only based on formal genealogical (Mendelian) rules.
          <div class="gw-fig">${R.pedigree(`
            g I II III
            n I1 0 0 m a l=1
            n III1 1.9 2 m a l=1
            n II1 4 1 m l=1
            n II2 7.2 1 f p l=2
            n III2 9.4 2 f l=2
            n I2 14.4 0 f l=2
            c I1 I2
            k I1+I2 > II2
            c II1 II2
            k II1+II2 > III1 III2`, { title: 'Pedigree I', gel: { rows: ['', ''], showRows: false,
              lanes: { I1: [1], III1: [1], II1: [0], II2: [1], III2: [0, 1], I2: [0, 1] }, thick: { II2: true } } })}</div>`,
        source: '',
        parts: [
          { k: 'a', type: 'text', label: 'a)', pts: 2, model: 'No, not informative', check: C.yesIs(false),
            explain: 'The proband (II/2) has one thick band — she is homozygous for the marker: her mutant X (from her affected father) and her normal X (from her mother) carry the same allele. Her daughter got the upper band from her father and the lower one from the proband, but that lower allele is on both of the proband\'s X chromosomes.' },
          { k: 'b', type: 'text', label: 'b)', pts: 2, model: 'X⁺X⁺ or X⁺Xʰ',
            explain: 'The daughter has her healthy father\'s X⁺ and either of her mother\'s X chromosomes.' },
          { k: 'c', type: 'text', label: 'c)', pts: 2, model: '50 %', check: C.riskIs(0.5, 0.01),
            explain: 'The proband is an obligate carrier (her father is affected); her daughter is a carrier with 1/2. The 2 % recombination is not used.',
            wrong: ['98 % or 2 %: only for an informative test.'] },
        ] },
    ],
  };

  /* ───────────────────────────────────────────────────────────────
   *  PAPER C — English PROBLEMS / ANSWERS paper (from Guy's file)
   * ─────────────────────────────────────────────────────────────── */
  const PC = {
    id: 'PC', format: 'new', title: 'Paper C', header: 'EXAMINATION TEST IN BIOLOGY AND GENETICS',
    note: '',
    questions: [
      { n: 1, id: 'gw-PC-1', topic: 'Blood groups and paternity',
        html: `A mother, whose blood groups are A, M, has given birth to a child with blood groups AB, M. List the AB0 and MN phenotypes of the fathers who:
          <div class="gw-sub">a) could be the biological fathers of the child,</div><div class="gw-sub">b) can be excluded from paternity of the child.</div>`,
        answerHead: 'Phenotypes of men who are:',
        parts: [
          { k: 'a', type: 'text', label: 'a) possible fathers of the child', pts: 2, model: 'B or AB, each with M or MN',
            explain: 'The mother gave A, so the father gave B: B or AB. The child is MM, so the father gave M: M or MN.' },
          { k: 'b', type: 'text', label: 'b) excluded from paternity', pts: 2, model: 'A and 0 (any MN group); N (any AB0 group)',
            explain: 'A and 0 men have no B; N men (NN) have no M.' },
        ] },
      { n: 2, id: 'gw-PC-2', topic: 'HLA haplotypes and linkage',
        html: `Two healthy parents have a daughter with CAH (congenital adrenal hyperplasia, an autosomal recessive condition caused by mutations in the <i>CYP21</i> gene located within the <i>HLA</i> complex). The father's HLA phenotype is A1A7B1B10, the mother's is A1A5B2B6, and the daughter's is A5A7B6B10. Determine the expected haplotypes of the children of this couple (assuming no crossing-over events) who will be a) homozygous for the standard <i>CYP21</i> gene allele; b) heterozygous in the <i>CYP21</i> gene alleles; c) homozygous for the mutated <i>CYP21</i> gene allele.`,
        answerHead: 'Haplotypes of children:',
        parts: [
          { k: 'h', type: 'text', label: 'a) homozygous for the standard CYP21 allele:', pts: 1, hlaNew: true, model: 'A1B1 / A1B2', check: C.hlaIs([['A1B1', 'A1B2']]),
            explain: 'A7 and B10 are the father\'s → he passed A7B10 (mutant), keeps A1B1. A5 and B6 are the mother\'s → A5B6 (mutant), keeps A1B2.' },
          { k: 'e', type: 'text', label: 'b) heterozygous for CYP21 alleles', pts: 2, hlaNew: true, model: 'A7B10 / A1B2  or  A1B1 / A5B6', check: C.hlaIs([['A7B10', 'A1B2'], ['A1B1', 'A5B6']]),
            explain: 'One mutant and one normal haplotype.' },
          { k: 'f', type: 'text', label: 'c) homozygous for a CYP21 mutated allele', pts: 1, hlaNew: true, model: 'A7B10 / A5B6', check: C.hlaIs([['A7B10', 'A5B6']]),
            explain: 'As in the affected daughter.' },
        ] },
      { n: 3, id: 'gw-PC-3', topic: 'Population genetics (Hardy–Weinberg)',
        html: `Cystic fibrosis is an autosomal recessive disorder, with a prevalence of 1:2,500 in the Czech Republic. Calculate the theoretical frequency of carriers (heterozygotes) of the disorder in this population, assuming Hardy-Weinberg equilibrium.`,
        answerHead: 'Carrier frequency:',
        parts: [{ k: 'r', type: 'risk', label: '', pts: 4, model: 'q = 1/50, p = 49/50, 2pq = 0.0392 (≈ 4 %, about 1 in 25)', check: C.riskIs(0.0392, 0.0012),
          explain: 'q² = 1/2500 → q = 0.02; 2pq = 2 × 0.98 × 0.02 = 0.0392.' }] },
      { n: 4, id: 'gw-PC-4', topic: 'Pedigree risk: X-linked',
        html: `Proband is a man undergoing a preconception consultation because of hemophilia A in his family – proband's mother's brother and the son of proband's older sister have hemophilia A. No one else in the proband's family is affected. The proband's fiancée and both her parents are healthy, the fiancée's first marriage ended childless. Construct a pedigree chart and determine the risk for the daughter and son of this couple of having hemophilia A.`,
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n GF 3 0 m
            n GM 5 0 f
            c GF GM
            n PFa 1.6 1 m
            n PMo 3.4 1 f
            n U 5 1 m a
            k GF+GM > PMo U
            c PFa PMo
            n FFa 6.4 1 m
            n FMo 8.4 1 f
            c FFa FMo
            n OSH 0 2 m
            n OS 1.8 2 f
            n P 3.4 2 m p
            k PFa+PMo > OS P
            c OSH OS
            n F 5.6 2 f
            n EX 9.4 2 m
            k FFa+FMo > F
            c F EX nc
            c P F
            n N 0.9 3 m a
            k OSH+OS > N
            n C 4.5 3 u q
            k P+F > C`) },
          { k: 'd', type: 'risk', label: 'Risk daughter:', pts: 2, model: '0 %', check: C.riskIs(0, 0.005),
            explain: 'The proband is a healthy man: his single X is normal, so he cannot pass haemophilia. His daughters get his normal X; the fiancée has no family history (taken as a non-carrier).' },
          { k: 's', type: 'risk', label: 'Risk son:', pts: 2, model: '0 %', check: C.riskIs(0, 0.005),
            explain: 'A son gets the X from his mother, the healthy fiancée with no affected relatives. The haemophilia in the proband\'s family cannot reach his children through him.',
            wrong: ['1/4 or 1/8: these would apply to the proband\'s sister\'s children, not his.'] },
        ] },
      { n: 5, id: 'gw-PC-5', topic: 'Nondisjunction',
        html: `In a family where both parents have a normal karyotype and the mother is colorblind (the father has normal color vision), a son with Klinefelter syndrome who has normal color vision was born. Check all the possibilities that could result in the son's phenotype.`,
        parts: [{ k: 'n', type: 'ndtable', cols: ND_COLS, pts: 1, answer: [true, false, false, false], why: [
          'Yes. The son needs the father\'s normal X⁺ and the Y together: an X⁺Y sperm comes from meiosis I nondisjunction.',
          'No. Meiosis II gives X⁺X⁺ or YY sperm; with the mother\'s Xᶜ that is a girl or XYY with Xᶜ only (colour-blind).',
          'No. Any egg from the colour-blind mother carries only Xᶜ; an XᶜXᶜ egg + Y sperm makes a colour-blind boy.',
          'No. Same reason: the mother has no normal X to give.'] }] },
      { n: 6, id: 'gw-PC-6', topic: 'Transplantation genetics',
        html: `Skin graft rejection in a rat animal model (<i>Rattus norvegicus</i>) occurs after skin transplantation of:
          <div class="gw-sub">a) genotype <i>ab</i> to an adult recipient of genotype <i>bb</i></div>
          <div class="gw-sub">b) genotype <i>bb</i> to an adult recipient of genotype <i>ab</i></div>
          <div class="gw-sub">c) genotype <i>ab</i> to a newborn recipient of genotype <i>ab</i></div>
          <div class="gw-sub">d) genotype <i>aa</i> to a newborn recipient of genotype <i>ab</i></div>`,
        parts: [{ k: 'g', type: 'grid', pts: 1, answer: [true, false, false, false], why: [
          'Yes. a is foreign to the bb adult.',
          'No. b is the recipient\'s own antigen.',
          'No. Identical genotype.',
          'No. a is the recipient\'s own antigen.'] }] },
      { n: 7, id: 'gw-PC-7', topic: 'Pedigree risk: autosomal recessive',
        html: `Two cousins (the woman is the proband) entered into a consanguineous marriage. The husband has an older sister, the wife has a younger brother. The husband's mother and wife's father are siblings. Their father (proband's grandfather) is affected by phenylketonuria (PKU). No one else in the family is affected. Draw a pedigree chart and determine the risk of PKU for children of this couple.`,
        source: '',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n G1 3.5 0 m a
            n G2 5.5 0 f
            c G1 G2
            n HF 0.5 1 m
            n HM 2.5 1 f
            n WF 6.5 1 m
            n WM 8.5 1 f
            k G1+G2 > HM WF
            c HF HM
            c WF WM
            n HS 0 2 f
            n H 2 2 m
            n W 6 2 f p
            n WB 8 2 m
            k HF+HM > HS H
            k WF+WM > W WB
            c H W cc
            n C 4 3 u q
            k H+W > C`) },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '1/16', check: C.riskIs(1 / 16),
            explain: 'The grandfather is aa, so both of his children (the husband\'s mother and the wife\'s father) are certain carriers. Each spouse is a carrier with 1/2. Risk = 1/2 × 1/2 × 1/4 = 1/16.' },
        ] },
      { n: 8, id: 'gw-PC-8', topic: 'Multifactorial risk',
        html: `The proband is a healthy woman which has a son with intellectual disability (mental retardation, general learning disability) from her first pregnancy. The proband's younger sister and both parents have normal intellect. The proband's husband has normal intellect. The proband's husband's mother has intellectual disability. The husband's father and older brother have normal intellect. The husband's mother's first pregnancy ended in spontaneous abortion. Possible monogenic causes were excluded, therefore the intellectual disability is of the polygenic type with the population frequency of 4%. Construct a pedigree chart and estimate the risk for the children of this marriage to be affected by intellectual disability.`,
        consensus: 'We had a problem with this question: an answer of 2 % was corrected by the examiner to 20 %. √0.04 = 0.2, so the answer is 20 %.',
        parts: [
          { k: 'p', type: 'sketch', label: 'Pedigree chart:', pts: 2, model: R.pedigree(`
            n HFa 0 0 m
            n HMo 2 0 f a
            c HFa HMo
            n AB 0 1 u ab
            n HB 1 1 m
            n H 2 1 m
            k HFa+HMo > AB HB H
            n PFa 3.6 0 m
            n PMo 5.6 0 f
            c PFa PMo
            n P 3.8 1 f p
            n PS 5.4 1 f
            k PFa+PMo > P PS
            c H P
            n S 2.4 2 m a
            n C 3.4 2 u q
            k H+P > S C`) },
          { k: 'r', type: 'risk', label: 'Risk:', pts: 4, model: '√0.04 = 0.2 (20 %)', check: C.riskIs(0.2, 0.01),
            explain: 'The next child has one affected first-degree relative, the brother. √0.04 = 0.2. The husband\'s mother is the child\'s grandmother (second degree) and is not added.',
            wrong: ['2 %: a decimal slip — √0.04 is 0.2, not 0.02.', '40 %: counts the grandmother as first-degree.'] },
        ] },
      { n: 9, id: 'gw-PC-9', topic: 'Indirect DNA diagnostics (RFLP)',
        html: `The parents have three children. The father, son and first daughter are affected by AD polycystic kidney disease (ADPKD). <b>Pedigree I</b> shows the results of indirect DNA diagnostics using an extragenic polymorphism with a 2% probability of recombination with the causative gene <i>PKD1</i>.
          <div class="gw-sub"><b>Decide:</b></div>
          <div class="gw-sub">a) whether the test is informative in determining if the proband is a heterozygote for <i>PKD1</i> mutation.</div>
          If you answer 'yes' to (a), then <b>determine:</b>
          <div class="gw-sub">b) the genotype of the proband, using symbols a for the normal allele and A for the mutant allele,</div>
          <div class="gw-sub">c) the probability that the proband is affected by ADPKD.</div>
          However, if you answer 'no' to (a), then questions (b) and (c) should be solved only based on formal genealogical (Mendelian) rules.
          <div class="gw-fig">${S.PED_PKD_EXTRA({ S: [0], D1: [0], F: [0], M: [0, 1], P: [0, 1] }, { S: true, D1: true, F: true })}</div>`,
        source: '',
        parts: [
          { k: 'a', type: 'text', label: 'a)', pts: 2, model: 'No, not informative', check: C.yesIs(false),
            explain: 'The affected father shows a single thick band: both of his chromosomes carry the same marker allele, so the marker cannot follow his mutant chromosome. All three children got that same allele from him; the proband\'s second band is the mother\'s.',
            wrong: ['"Yes, Aa, 98 %": you could only say that if the father had two different marker alleles and the affected children all shared one of them.'] },
          { k: 'b', type: 'text', label: 'b)', pts: 2, model: 'Aa or aa', explain: 'Aa (affected father) × aa (healthy mother): the child is Aa or aa.' },
          { k: 'c', type: 'text', label: 'c)', pts: 2, model: '50 %', check: C.riskIs(0.5, 0.01), explain: 'Mendelian risk for a child of an affected heterozygote: 1/2.' },
        ] },
    ],
  };

  /* One pool per exam version, with every repeated question kept only once.
   * Removed as repeats of a question kept elsewhere (same family / same data):
   * the second copy of the 20/74/84/22 linkage question, the cousins-PKU question with
   * the husband's affected father, the wife's-brother HPA question, the A1A9B2B5 HLA family,
   * the 0.09 % spina bifida / neural tube defect question, the PKD family with a homozygous
   * affected father, the Klinefelter son of a colour-blind mother, and the intragenic PKD
   * family, the cystic fibrosis 1:2500 carrier question, and the second 21;21 translocation
   * karyotype (same diagnosis, the other photo was clearer). Questions whose figure or text is missing from the photos are left out too. */
  const DROP = new Set(['gw-XIV-13', 'gw-XIII-5', 'gw-XIII-7', 'gw-XIII-13', 'gw-XI-6', 'gw-XI-7',
    'gw-PB-2', 'gw-PB-7', 'gw-P03-8', 'gw-PC-5', 'gw-PC-9', 'gw-PC-3', 'gw-XIV-7']);
  const pool = (papers, version) => {
    const seen = new Set(), out = [];
    papers.forEach(p => p.questions.forEach(q => {
      if (DROP.has(q.id) || seen.has(q.id) || q.incomplete) return;
      seen.add(q.id);
      out.push(Object.assign({}, q, { version, slot: q.n, header: p.header }));
    }));
    return out.sort((a, b) => a.slot - b.slot);
  };
  const OLD = [window.GW_OLD_B[1], window.GW_OLD_B[0], window.GW_OLD_A[1], window.GW_OLD_A[0]];
  window.GENETICS_WRITTEN = {
    version: 2,
    old: pool(OLD, 'old'),
    new: pool([P03, PB, PC], 'new'),
  };
})();
