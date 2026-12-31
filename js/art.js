// 그림. 문양은 moonyang.png 에서 자른 조각(js/sheet.js)을 겹치고, 마경 공략은 탑뷰 배경 위에 물건과 말을 얹는다.
// 화면에 의존하지 않아 시험에서도 읽는다.
(function (root) {
  const CK = (root.CK = root.CK || {});

  // ── 문양 ──
  // 조각은 흰 모양이고 색은 CSS 마스크로 입힌다. 모양 주소는 한 번만 CSS 에 적는다.
  function maskCss() {
    const rule = (cls, uri) => `.${cls}{-webkit-mask-image:url(${uri});mask-image:url(${uri})}`;
    return CK.sheet.frames.map((f, i) => ['ground', 'wide', 'line', 'ring'].map((k) => rule(`e-${k}${i}`, f[k])).join('')).join('') +
      CK.sheet.motifs.map((uri, i) => rule(`e-motif${i}`, uri)).join('');
  }
  if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = maskCss();
    document.head.appendChild(style);
  }

  // 그림이 들어가는 자리(조각 안의 %). 조합마다 선에 닿지 않는 크기가 다르다.
  function motifBox(frame, motif) {
    const f = CK.sheet.frames[frame];
    const d = f.size[motif];
    return { x: f.cx - d / 2, y: f.cy - d / 2, d };
  }

  // 선색(ink)과 문양색(mark)은 따로 고른다.
  const colors = (e) => `--ground:${e.ground};--ink:${e.ink};--mark:${e.motifColor || e.ink}`;

  function emblem(e, size = '') {
    const names = CK.data.EMBLEM;
    const frame = CK.sheet.frames[e.frame] ? e.frame : 0;
    const motif = CK.sheet.motifs[e.motif] ? e.motif : 0;
    const double = e.edge === 1;
    const box = motifBox(frame, motif);
    const at = `left:${box.x.toFixed(2)}%;top:${box.y.toFixed(2)}%;width:${box.d}%;height:${box.d}%`;
    return `<span class="emblem ${size}" role="img" aria-label="${names.frames[frame]} ${names.motifs[motif]} 문양" style="${colors(e)}">` +
      `<i class="ground e-${double ? 'wide' : 'ground'}${frame}"></i><i class="ink e-line${frame}"></i>` +
      (double ? `<i class="ink e-ring${frame}"></i>` : '') +
      `<i class="tint motif e-motif${motif}" style="${at}"></i></span>`;
  }

  // 그림을 고를 때는 틀 없이 크게 보여 준다.
  function motif(i, e, size = '') {
    return `<span class="emblem solo ${size}" role="img" aria-label="${CK.data.EMBLEM.motifs[i]}" style="${colors(e)}">` +
      `<i class="tint motif e-motif${i}"></i></span>`;
  }

  // ── 마경 탑뷰 ──
  // 배경마다 방 다섯(진입, 위기, 갈림길, 진실, 마무리)의 가운데 [가로 %, 세로 %].
  const map = (name, rooms) => ({ file: `magyeong-topview-${name}.png`, rooms });
  const MAPS = {
    선사: map('prehistoric', [[8.6, 53.8], [25.7, 38.7], [49.3, 50], [73.2, 38.7], [90.6, 53.8]]),
    '고조선과 삼국': map('three-kingdoms', [[9.1, 52.1], [24.9, 36.6], [49.3, 49.4], [74, 36.2], [91.1, 52.1]]),
    '통일신라와 발해': map('silla-balhae', [[8.1, 51.1], [24.8, 35.3], [49.6, 48.9], [74.5, 35.3], [91.6, 51.3]]),
    고려: map('goryeo', [[8.7, 51.5], [25.1, 40.9], [50.1, 48.3], [73.7, 40.9], [91.3, 51.7]]),
    조선: map('joseon', [[8.7, 51.5], [25.3, 41.4], [49.8, 48.9], [74.5, 41.4], [90.6, 51.5]]),
    근대: map('early-modern', [[8.9, 51.1], [25.4, 47.2], [49.9, 49.1], [74.3, 47.2], [91, 51.1]]),
    설화: map('folktale', [[8.4, 48.9], [25.5, 36.2], [49.6, 48.9], [73.8, 36.2], [91.3, 50]]),
  };
  MAPS['6.25전쟁'] = MAPS.근대; // 전쟁 전용 배경은 없어 근대 배경을 함께 쓴다.

  // 소재마다 사건의 물건 하나(assets/items). 몇 소재는 같은 물건을 함께 쓴다.
  const ITEMS = {
    s1: 's1', s2: 's2', s3: 's3', g1: 'g1', g2: 'g2', g3: 'g3', t1: 't1', t2: 't2', t3: 't3', k1: 'k1', k2: 'g2', k3: 't1',
    j1: 'j1', j2: 'j2', j3: 'j3', m1: 'm1', m2: 'm2', m3: 'm3', w1: 'm1', w2: 'm3', w3: 'w3', f1: 'f1', f2: 'f2', f3: 'f3',
  };

  // 시대별 말과 아래 틀(tools/slice_sheets.py 가 자른 조각). w 는 말 너비 배율, at 은 숫자의 세로 자리(%).
  const token = (name, w, at, ink) => ({ file: `assets/tokens/${name}.png`, w, at, ink });
  // slice 는 조각에서 모서리 장식이 차지하는 [위, 좌우, 아래] px 를 잰 값. 모서리는 그대로 두고 가운데 줄만 늘인다.
  // 선사 돌틀은 곧은 구간이 없어 늘이지 않고 이어 붙인다.
  const frame = (name, top, side, bottom, repeat = 'stretch') => ({ file: `assets/frames/${name}.png`, slice: [top, side, bottom], repeat });
  const TOKENS = {
    선사: token('prehistoric', 1, 52, 'dark'),
    '고조선과 삼국': token('three-kingdoms', 1, 54, 'light'),
    '통일신라와 발해': token('silla-balhae', 1.35, 45, 'light'),
    고려: token('goryeo', 1, 50, 'light'),
    조선: token('joseon', 1.2, 30, 'light'),
    근대: token('early-modern', 0.95, 50, 'light'),
    설화: token('folktale', 1.15, 55, 'dark'),
  };
  const FRAMES = {
    선사: frame('prehistoric', 58, 72, 62, 'round'),
    '고조선과 삼국': frame('three-kingdoms', 46, 58, 45),
    '통일신라와 발해': frame('silla-balhae', 51, 70, 51),
    고려: frame('goryeo', 66, 108, 62),
    조선: frame('joseon', 86, 120, 60),
    근대: frame('early-modern', 54, 68, 53),
    설화: frame('folktale', 66, 154, 68),
  };
  TOKENS['6.25전쟁'] = TOKENS.근대;
  FRAMES['6.25전쟁'] = FRAMES.근대;

  CK.art = { MAPS, ITEMS, TOKENS, FRAMES, motifBox, maskCss, emblem, motif };
})(typeof globalThis !== 'undefined' ? globalThis : this);
