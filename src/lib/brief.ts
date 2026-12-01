import { asArr, type BrandIndex, type BrandSlug, type FormatsSpec, type LangCode, type UnitDossier } from './types';

function absUrl(rel: string): string {
  try {
    return new URL(rel, typeof location !== 'undefined' ? location.href : 'https://marketingactsonevn-dot.github.io/').href;
  } catch {
    return rel;
  }
}

export function fmtVal(x: unknown, tx: (s: string) => string): string {
  if (x == null) return '';
  if (typeof x === 'string') return tx(x);
  if (typeof x === 'number' || typeof x === 'boolean') return String(x);
  if (Array.isArray(x)) return x.map(v => fmtVal(v, tx)).join('; ');
  if (typeof x === 'object') {
    const obj = x as Record<string, unknown>;
    if (typeof obj.rule === 'string') return tx(obj.rule) + (obj.why ? ' — ' + tx(String(obj.why)) : '');
    return Object.entries(obj)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${k}: ${fmtVal(v, tx)}`)
      .join(' · ');
  }
  return String(x);
}

export function buildAIDesignBrief(params: {
  brandName: string;
  brandSlug: BrandSlug;
  basePath: string;
  rec: { base: string; md: string; jsonPath: string; board?: string; data: UnitDossier };
  idx: BrandIndex;
  fmt: FormatsSpec;
  formatKey: string;
  lang: LangCode;
  tx: (s: string) => string;
}): string {
  const { brandName, brandSlug, basePath, rec, idx, fmt, formatKey, lang, tx } = params;
  const d = rec.data;
  const isHince = brandSlug === 'hince';
  const dataRoot = `${basePath}brands/${brandSlug}/`;
  const resolveData = (rel: string) => absUrl(`${dataRoot}${rel.replace(/^\//, '')}`);
  const resolveUnit = (rel: string) => resolveData(rec.base ? `${rec.base}/${rel}` : rel);

  const grid = fmt.design_grids?.[formatKey] || fmt.design_grids?.['4x5'] || null;
  const chain = ['brand/BRAND.md'];
  if (d.extends) {
    const parent = idx.units.find(u => u.id === d.extends);
    if (parent) chain.push(parent.md);
  }
  if (d.kind === 'collection') {
    for (const lid of asArr(d.applies_to_lines)) {
      const lu = idx.units.find(u => u.id === lid);
      if (lu) chain.push(lu.md);
    }
  }
  if (d.kind !== 'brand') chain.push(rec.md);

  const palLines = (d.palette || []).slice(0, 8).map(c => `- ${c.hex} (${tx(c.role || 'color')}): ${tx(c.use || '')}`).join('\n');
  const typoLines = (d.typography || []).slice(0, 6)
    .map(t => `- ${tx(t.role)}: ${t.font_kit || '—'} | size@1080=${Array.isArray(t.size_px_at_1080) ? t.size_px_at_1080.join('/') : (t.size_px_at_1080 || '—')} | tracking=${t.tracking ?? 0} | color=${t.color || '—'}`)
    .join('\n');
  const letLines = (d.lettering || []).map(L => `- ${L.text || L.id}: SVG=${L.svg ? resolveUnit(L.svg) : 'none'} | WebP=${L.asset ? resolveUnit(L.asset) : 'none'}`).join('\n');
  const tplLines = (d.templates || []).map(t => `- ${t.id} (${t.format || ''}): ${resolveUnit(t.html)}`).join('\n');
  const gs = d.graphic_system || {};

  const H = lang === 'en' ? {
    s1: '## 1. Canonical Sources (Read in Inheritance Order)',
    board: 'Visual BOARD (inspect before designing)',
    s2: '## 2. Format & 8 px Design Grid',
    dens: 'Recommended graphic density',
    s3: '## 3. Core Visual Signatures',
    s4: '## 4. Palette & Typography',
    ty: '### Primary Typography',
    noteH: '- hince rule: always lowercase `hince`; enable `font-variant-numeric: lining-nums` on Constantia.',
    noteB: '- BBIA rule: always uppercase `BBIA`; canonical logo black is `#231815`.',
    s5: '## 5. Lettering (Use real SVG/WebP assets — NEVER retype)',
    s6: '## 6. Graphic System & Elements',
    s7: '## 7. Closest HTML Starter Templates',
    s8: '## 8. Mandatory Rules (Do / Don\'t)',
    doLbl: 'DO', dontLbl: "DON'T",
    htmlRule: '- Rendered HTML MUST include `html{overflow:hidden;background:<bg>}` to prevent bottom-right white artifacts.',
  } : lang === 'ko' ? {
    s1: '## 1. 필수 참조 문서 (상속 순서대로 확인)',
    board: '비주얼 BOARD (디자인 전 필수 확인)',
    s2: '## 2. 규격 및 8px 디자인 그리드',
    dens: '권장 그래픽 밀도',
    s3: '## 3. 핵심 비주얼 시그니처',
    s4: '## 4. 컬러 팔레트 & 타이포그래피',
    ty: '### 주요 타이포그래피',
    noteH: '- hince 규정: 로고 `hince`는 항상 소문자 표기; Constantia 폰트는 `font-variant-numeric: lining-nums` 필수 적용.',
    noteB: '- BBIA 규정: 로고 `BBIA`는 항상 대문자 표기; 표준 블랙 로고는 `#231815`.',
    s5: '## 5. 레터링 (반드시 SVG/WebP 에셋 사용 — 폰트 타이핑 금지)',
    s6: '## 6. 그래픽 시스템 & 엘리먼트',
    s7: '## 7. 참고 HTML 스타터 템플릿',
    s8: '## 8. 필수 준수 규정 (Do / Don\'t)',
    doLbl: '권장', dontLbl: '금지',
    htmlRule: '- HTML 렌더링 시 우하단 흰 여백 방지를 위해 `html{overflow:hidden;background:<배경색>}` 필수 선언.',
  } : {
    s1: '## 1. Nguồn chuẩn cần đọc theo thứ tự kế thừa',
    board: 'Visual BOARD (bắt buộc xem trước khi dựng)',
    s2: '## 2. Khổ thiết kế & Design Grid 8 px',
    dens: 'Mật độ đồ họa khuyến nghị',
    s3: '## 3. Dấu ấn nhận diện (Signature)',
    s4: '## 4. Bảng màu & Typography',
    ty: '### Typography chính',
    noteH: '- Lưu ý hince: chữ `hince` luôn viết thường; Constantia bật `font-variant-numeric: lining-nums`.',
    noteB: '- Lưu ý BBIA: chữ `BBIA` luôn viết HOA; đen logo chuẩn `#231815`.',
    s5: '## 5. Lettering (dùng file SVG/WebP, KHÔNG gõ lại bằng font)',
    s6: '## 6. Hệ đồ họa & Element',
    s7: '## 7. Template HTML tham khảo gần nhất',
    s8: '## 8. Quy chuẩn bắt buộc (Do / Don\'t)',
    doLbl: 'NÊN', dontLbl: 'KHÔNG',
    htmlRule: '- HTML render bắt buộc có `html{overflow:hidden;background:<màu nền>}` để tránh ô trắng góc dưới phải.',
  };

  const gridTxt = grid
    ? `- Grid \`${formatKey}\`: ${grid.canvas.join('×')} px · ${grid.columns} cols × ${grid.col_width} px · gutter ${grid.gutter} px · margin T/R/B/L=${grid.margin.top}/${grid.margin.right}/${grid.margin.bottom}/${grid.margin.left} · baseline ${grid.baseline} px${grid.safe_zone ? ` · safe_zone=${JSON.stringify(grid.safe_zone)}` : ''}${grid.keep_clear ? ` · keep_clear=${JSON.stringify(grid.keep_clear)}` : ''}`
    : '';

  return [
    `# AI DESIGN BRIEF — ${brandName} · ${d.name} (${formatKey}) [${lang.toUpperCase()}]`,
    '',
    H.s1,
    ...Array.from(new Set(chain)).map(p => `- ${resolveData(p)}`),
    `- Machine JSON: ${resolveData(rec.jsonPath)}`,
    rec.board ? `- ${H.board}: ${resolveData(rec.board)}` : '',
    `- Brand AI Manifest: ${resolveData('agents.json')} · ${resolveData('llms.txt')}`,
    '',
    H.s2,
    gridTxt,
    formatKey === '9x16' && fmt.universal_short_cover ? `- Universal TikTok+IG Cover Safe Box: x 120–888, y 424–1248 (3:4 profile grid y 240–1680)` : '',
    gs.density?.[formatKey] ? `- ${H.dens}: ${tx(gs.density[formatKey])}` : '',
    '',
    H.s3,
    ...asArr(d.signature).slice(0, 5).map(s => `- ${fmtVal(s, tx)}`),
    '',
    H.s4,
    palLines || '- See brand/data.json',
    typoLines ? `\n${H.ty}\n${typoLines}` : '',
    isHince ? H.noteH : H.noteB,
    '',
    letLines ? `${H.s5}\n${letLines}\n` : '',
    gs.dna ? `${H.s6}\n- DNA: ${tx(gs.dna)}\n${asArr(gs.forbidden).map(x => `- ${tx(x)}`).join('\n')}\n` : '',
    tplLines ? `${H.s7}\n${tplLines}\n` : '',
    H.s8,
    ...asArr(d.do).slice(0, 4).map(x => `- ${H.doLbl}: ${fmtVal(x, tx)}`),
    ...asArr(d.dont).slice(0, 5).map(x => `- ${H.dontLbl}: ${fmtVal(x, tx)}`),
    H.htmlRule,
  ].filter(Boolean).join('\n');
}

export function buildCSSTokens(brandName: string, brandSlug: BrandSlug, d: UnitDossier, tx: (s: string) => string): string {
  const lines = [`/* ${brandName} — ${d.name} (${d.id}) Design Tokens v4 */`, ':root {'];
  const seen = new Set<string>();
  (d.palette || []).slice(0, 12).forEach((c, i) => {
    if (!c.hex) return;
    const slug = String(c.role || `color-${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `color-${i + 1}`;
    const key = seen.has(slug) ? `${slug}-${i + 1}` : slug;
    seen.add(key);
    lines.push(`  --kv-${key}: ${c.hex}; /* ${String(tx(c.use || '')).replace(/\*\//g, '')} */`);
  });
  (d.shades || []).slice(0, 10).forEach(s => {
    if (s.hex && /^#[0-9a-f]{6}$/i.test(s.hex)) {
      const slug = String(s.code || s.name || 'shade').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      lines.push(`  --shade-${slug}: ${s.hex}; /* ${s.code || ''} ${s.name || ''} */`);
    }
  });
  lines.push(brandSlug === 'hince'
    ? `  --font-display: 'Constantia', Georgia, serif;\n  --font-body: 'Noto Sans', sans-serif;`
    : `  --font-display: 'SVN-Univers Extended', 'Be Vietnam Pro', sans-serif;\n  --font-body: 'Be Vietnam Pro', sans-serif;`);
  lines.push('}');
  return lines.join('\n');
}
