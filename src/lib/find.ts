/**
 * Exact 1:1 TypeScript port of kit4/find.py scoring algorithm (42/42 regression + Hangul NFC support).
 */
import type { BrandIndex, BrandSlug, IndexUnit, SearchResult } from './types';

const STOP = new Set(['hince', 'bbia', 'edition', 'collection', 'series', 'line', 'ban', 'phien', 'mau', 'son']);
const SPLIT_RE = /[\s,;/+'’()\-]+/;
const QSPLIT_RE = /[\s,;/+'’]+/;

export function norm(s: unknown): string {
  return String(s == null ? '' : s)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9\uAC00-\uD7A3]/g, '');
}

function isDigits(s: string): boolean {
  return s.length > 0 && /^[0-9]+$/.test(s);
}

export function findUnit(q: string, IDX: BrandIndex, brandSlug?: BrandSlug): SearchResult {
  const U: Record<string, IndexUnit> = {};
  for (const u of IDX.units) U[u.id] = u;

  const raw = String(q || '').split(QSPLIT_RE).map(norm).filter(Boolean);
  const words = raw.filter(w => !STOP.has(w));
  const qn = norm(q);
  const grams = new Set<string>(raw);
  for (let i = 0; i < raw.length - 1; i++) grams.add(raw[i] + raw[i + 1]);
  for (let i = 0; i < raw.length - 2; i++) grams.add(raw[i] + raw[i + 1] + raw[i + 2]);
  const qset = new Set<string>(raw);

  function score(keys: string[], skip: Set<string> = new Set(), drop = ''): number {
    const ks = new Set<string>();
    const kw = new Set<string>();
    for (const x of keys || []) {
      const nk = norm(x);
      if (nk && !(drop && drop.includes(nk))) ks.add(nk);
      for (const p of String(x).split(SPLIT_RE)) {
        const np = norm(p);
        if (np) kw.add(np);
      }
    }
    let phrase = 0;
    for (const k of ks) {
      if (!isDigits(k) && ((k.length >= 5 && qn.includes(k)) || grams.has(k))) {
        if (k.length > phrase) phrase = k.length;
      }
    }
    let loose = 0;
    for (const w of words) {
      if (skip.has(w) || isDigits(w) || w.length < 3) continue;
      if (kw.has(w)) {
        loose += 1;
      } else {
        for (const k of ks) {
          if (k.includes(w)) {
            loose += 0.3;
            break;
          }
        }
      }
    }
    return phrase + loose;
  }

  function ownLine(u: IndexUnit, sh: [string, string, string?]): string | null {
    if (sh.length > 2 && sh[2]) return sh[2];
    if (u.kind === 'line') return u.id;
    return (u.lines && u.lines[0]) || null;
  }

  const LS: Record<string, Set<string>> = {};
  for (const u of IDX.units) {
    if (u.kind === 'line') {
      const s = new Set<string>();
      for (const sh of u.shades || []) {
        if (!sh || !sh.length) continue;
        const v = norm(sh[0]) || norm(sh[1]);
        if (v) s.add(v);
      }
      LS[u.id] = s;
    }
  }

  function shadeHits(u: IndexUnit): [string | null, string][] {
    const out: [string | null, string][] = [];
    for (const sh of u.shades || []) {
      if (!sh || !sh.length) continue;
      const c = norm(sh[0]);
      const n = sh.length > 1 ? norm(sh[1]) : '';
      if ((c && qset.has(c)) || (n.length >= 5 && qn.includes(n))) {
        out.push([ownLine(u, sh), c || n]);
      }
    }
    return out;
  }

  const res: [number, IndexUnit][] = [];
  for (const u of IDX.units) {
    let s = 0;
    if (u.kind === 'line') {
      const own = score(u.keys || []);
      if (!own) continue;
      s = own + (shadeHits(u).length ? 3 : 0);
    } else {
      const uLines = u.lines || [];
      const lsc: Record<string, number> = {};
      let ls = 0;
      for (const l of uLines) {
        if (U[l]) {
          lsc[l] = score(U[l].keys || []);
          if (lsc[l] > ls) ls = lsc[l];
        }
      }

      const lk: string[] = [];
      for (const l of uLines) {
        if (!U[l]) continue;
        const shSet = new Set<string>();
        for (const sh of U[l].shades || []) {
          if (sh[0]) shSet.add(sh[0]);
          if (sh[1]) shSet.add(sh[1]);
        }
        for (const k of U[l].keys || []) {
          if (!shSet.has(k)) lk.push(k);
        }
      }

      const lkn = new Set<string>(lk.map(norm).filter(Boolean));
      const lkw = new Set<string>();
      for (const x of lk) {
        for (const p of String(x).split(SPLIT_RE)) {
          const np = norm(p);
          if (np) lkw.add(np);
        }
      }

      const nm = norm(u.name);
      const mine = new Set<string>();
      for (const sh of u.shades || []) {
        for (const x of sh.slice(0, 2)) {
          if (x && !nm.includes(norm(x))) mine.add(x);
        }
      }

      const lsh = new Set<string>();
      for (const l of uLines) {
        if (!U[l]) continue;
        for (const sh of U[l].shades || []) {
          for (const x of sh.slice(0, 2)) {
            if (x) lsh.add(norm(x));
          }
        }
      }

      const filteredKeys = (u.keys || []).filter(k => {
        const nk = norm(k);
        if (!nk || mine.has(k)) return false;
        for (const x of lkn) if (x.includes(nk)) return false;
        if (lsh.has(nk) && !nm.includes(nk)) return false;
        return true;
      });

      const skipSet = new Set<string>(lkw);
      for (const x of mine) {
        for (const p of String(x).split(SPLIT_RE)) {
          const np = norm(p);
          if (np && !nm.includes(np)) skipSet.add(np);
        }
      }

      let own = score(filteredKeys, skipSet);
      const first = norm(String(u.name || '').trim().split(SPLIT_RE)[0] || '');
      if (first.length >= 5 && qset.has(first) && !lkw.has(first)) {
        own += first.length + 1;
      }

      const hits = shadeHits(u).filter(h => uLines.length < 2 || (h[0] != null && (lsc[h[0]] || 0) > 0));
      const only = hits.filter(h => !(h[0] && LS[h[0]]?.has(h[1])));

      if (own || only.length) {
        s = own + ls + 0.1 + (hits.length ? 3 : 0);
      } else if (hits.length && ls) {
        s = ls - 0.5;
      } else {
        continue;
      }
    }
    res.push([s, u]);
  }

  if (!res.length) {
    return {
      query: q,
      match: null,
      lines: [],
      line_unclear: false,
      shades: [],
      read: [],
      also_close: [],
      line_collections: [],
      message: 'Không tìm thấy hồ sơ phù hợp.',
    };
  }

  res.sort((a, b) => b[0] - a[0]);
  const top = res[0][1];
  let lines = top.kind === 'collection' ? (top.lines || []).slice() : [];
  if (lines.length > 1) {
    const tn = norm(top.name);
    const colWords = new Set(String(top.name).split(SPLIT_RE).map(norm).filter(Boolean));
    const lsc: Record<string, number> = {};
    let best = 0;
    for (const l of lines) {
      if (U[l]) {
        lsc[l] = score(U[l].keys || [], colWords, tn);
        if (lsc[l] > best) best = lsc[l];
      }
    }
    const hitSet = new Set<string>();
    for (const [l, v] of Object.entries(lsc)) {
      if (v >= 1 && v >= best / 2) hitSet.add(l);
    }
    for (const sh of top.shades || []) {
      if (sh.length > 2 && sh[2]) {
        const sc = norm(sh[0]), sn = norm(sh[1]);
        if (words.some(w => w === sc || w === sn)) hitSet.add(sh[2]);
      }
    }
    if (hitSet.size) lines = lines.filter(l => hitSet.has(l));
  }

  const read = ['brand/BRAND.md'];
  const lineIds = lines.concat(top.kind === 'line' ? [top.id] : []);
  for (const l of lineIds) {
    if (U[l]?.extends && U[U[l].extends!]) read.push(U[U[l].extends!].md);
    if (U[l]) read.push(U[l].md);
  }
  read.push(top.md);
  const readUnique = Array.from(new Set(read));

  const tw = new Set<string>();
  const namePool = [top.name].concat((lines.length ? lines : (top.lines || [])).filter(l => U[l]).map(l => U[l].name));
  for (const n of namePool) {
    for (const p of String(n).split(SPLIT_RE)) {
      const np = norm(p);
      if (np) tw.add(np);
    }
  }

  let shades = (top.shades || []).filter(sh => {
    if (lines.length && sh.length >= 3 && sh[2] && !lines.includes(sh[2])) return false;
    const sc = norm(sh[0]), sn = norm(sh[1]);
    return qset.has(sc) || (sn.length >= 5 && qn.includes(sn))
      || words.some(w => !tw.has(w) && (w === sn || (w.length >= 3 && sn.includes(w))));
  });
  const strong = shades.filter(sh => qset.has(norm(sh[0])) || (norm(sh[1]).length >= 5 && qn.includes(norm(sh[1]))));
  if (strong.length) shades = strong;

  const others = res.slice(1, 5)
    .filter(([sc]) => sc >= res[0][0] - 3.5)
    .map(([, u]) => ({
      id: u.id,
      kind: u.kind,
      name: u.name,
      use_when: u.use_when,
      preview: u.preview || u.board,
      palette_top: u.palette_top || [],
      brandSlug,
    }));

  return {
    query: q,
    match: {
      id: top.id,
      kind: top.kind,
      name: top.name,
      use_when: top.use_when,
      product_type: top.product_type,
      md: top.md,
      data: top.data,
      board: top.board,
      preview: top.preview || top.board,
      palette_top: top.palette_top || [],
      counts: top.counts || {},
      templates: top.templates || [],
      brandSlug,
      brandName: IDX.brand,
    },
    lines,
    line_unclear: top.kind === 'collection' && lines.length > 1,
    shades,
    read: readUnique,
    also_close: others,
    line_collections: (top.collections || []).filter(c => U[c]).map(c => ({ id: c, name: U[c].name })),
    top_ranked: res.slice(0, 8).map(([sc, u]) => ({
      id: u.id,
      kind: u.kind,
      name: u.name,
      score: Math.round(sc * 10) / 10,
      product_type: u.product_type,
      use_when: u.use_when,
      preview: u.preview || u.board,
      brandSlug,
    })),
  };
}
