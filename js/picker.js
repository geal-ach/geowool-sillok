// 오르빗 라이터의 색 고르기 창을 옮긴 것. 색 상자를 누르면 팔레트(기본값·최근·즐겨찾기)가 열리고,
// 열린 채로 다시 누르면 직접 고르는 창(색 영역·hex·HSL/RGB)이 된다. 투명도는 쓸 곳이 없어 뺐다.
(function () {
  const CK = globalThis.CK || (globalThis.CK = {});
  const SLOTS = 8;
  const KEY = 'cheoksa-palette';

  // ── 색 계산 ──
  const clamp = (n, max) => Math.min(max, Math.max(0, n));
  const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v);
  const hexToRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const rgbToHex = (rgb) => `#${rgb.map((v) => clamp(Math.round(v), 255).toString(16).padStart(2, '0')).join('')}`;

  function parseHex(text) {
    let digits = String(text).trim().replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(digits)) digits = [...digits].map((d) => d + d).join('');
    return /^[0-9a-f]{6}$/.test(digits) ? `#${digits}` : null;
  }

  // h는 0–360, s와 l은 0–1
  function rgbToHsl(rgb) {
    const [r, g, b] = rgb.map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const range = max - min;
    const l = (max + min) / 2;
    let h = 0;
    if (range) {
      if (max === r) h = ((g - b) / range + 6) % 6;
      else if (max === g) h = (b - r) / range + 2;
      else h = (r - g) / range + 4;
    }
    return { h: h * 60, s: range ? range / (1 - Math.abs(2 * l - 1)) : 0, l };
  }

  function hslToRgb({ h, s, l }) {
    const chroma = s * Math.min(l, 1 - l);
    const channel = (offset) => {
      const k = (offset + h / 30) % 12;
      return Math.round((l - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
    };
    return [channel(0), channel(8), channel(4)];
  }

  // ── 최근과 즐겨찾기 ──
  function readMemory(raw) {
    let saved = {};
    try { saved = JSON.parse(raw) || {}; } catch (e) { /* 깨진 값은 빈 팔레트 */ }
    const list = (v) => (Array.isArray(v) ? v : []);
    return {
      recent: list(saved.recent).filter(isHex).slice(0, SLOTS),
      favorites: Array.from({ length: SLOTS }, (_, i) => (isHex(list(saved.favorites)[i]) ? saved.favorites[i] : null)),
    };
  }

  // replaced는 같은 창에서 바로 앞에 고른 색. 슬라이더를 만지는 동안 최근 목록이 도배되지 않게 바꿔 넣는다.
  function remember(memory, value, replaced) {
    const rest = memory.recent.filter((c) => c !== value && c !== replaced);
    return { ...memory, recent: [value, ...rest].slice(0, SLOTS) };
  }

  const setFavorite = (memory, slot, value) =>
    ({ ...memory, favorites: memory.favorites.map((c, i) => (i === slot ? value : c)) });

  CK.color = { hexToRgb, rgbToHex, parseHex, rgbToHsl, hslToRgb, readMemory, remember, setFavorite };

  // ── 창 ──
  // hooks: get(대상) 지금 색, preview(대상, 색) 끄는 동안, commit(대상, 색) 손 뗐을 때,
  //        reset(대상), isDefault(대상), render()
  function create(hooks) {
    let open = null;
    let direct = false;
    let mode = 'HSL';
    let kept = null; // 회색·검정·흰색에서는 색상과 채도가 사라지므로 고르던 값을 지킨다.
    let session; // 직접 고르는 창에서 이번에 최근 목록에 넣은 색
    let memory = readMemory(null);
    try { memory = readMemory(localStorage.getItem(KEY)); } catch (e) { /* 저장소를 못 쓰면 빈 팔레트 */ }

    function keep(next) {
      memory = next;
      try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* 이번 화면에만 남는다 */ }
    }

    const hslOf = (hex) => (kept && rgbToHex(hslToRgb(kept)) === hex ? kept : rgbToHsl(hexToRgb(hex)));
    const css = (hsl) => rgbToHex(hslToRgb(hsl));

    function channels(hex) {
      const hsl = hslOf(hex);
      if (mode === 'HSL') {
        return [
          ['h', '색상', 359, Math.round(hsl.h) % 360, [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`)],
          ['s', '채도', 100, Math.round(hsl.s * 100), [css({ ...hsl, s: 0 }), css({ ...hsl, s: 1 })]],
          ['l', '명도', 100, Math.round(hsl.l * 100), ['#000000', css({ ...hsl, l: 0.5 }), '#ffffff']],
        ];
      }
      const rgb = hexToRgb(hex);
      return ['빨강', '초록', '파랑'].map((label, at) => [String(at), label, 255, rgb[at],
        [0, 255].map((end) => rgbToHex(rgb.map((v, i) => (i === at ? end : v))))]);
    }

    const areaStyle = (hsl) =>
      `linear-gradient(to bottom, #fff, #fff0 50%, #0000 50%, #000), linear-gradient(to right, #808080, hsl(${hsl.h} 100% 50%))`;

    const attr = (name, value) => ` ${name}="${value}"`;
    const actButton = (act, arg, cls, body, extra = '') =>
      `<button type="button" class="${cls}"${attr('data-act', act)}${attr('data-arg', arg)}${extra}>${body}</button>`;

    const swatch = (target, color, label, slot) => actButton('color-swatch', `${target}:${color}`, 'sw', '',
      `${attr('style', `--c:${color}`)}${attr('aria-label', `${label} ${color}`)}${attr('title', color)}${attr('aria-pressed', hooks.get(target) === color)}${slot === undefined ? '' : attr('data-slot', slot)}`);

    function palettePane(target) {
      const recent = memory.recent.length
        ? `<div class="swrow" role="group" aria-label="최근 사용한 색">${memory.recent.map((c) => swatch(target, c, '최근')).join('')}</div>`
        : '<p class="empty">최근에 고른 색이 없습니다</p>';
      const favorites = memory.favorites.map((c, i) => (c
        ? swatch(target, c, '즐겨찾기', i)
        : actButton('color-slot', `${target}:${i}`, 'sw vacant', '+', attr('aria-label', `즐겨찾기 ${i + 1}번 칸에 저장`)))).join('');
      return `${actButton('color-default', target, 'small', '기본값', attr('aria-pressed', hooks.isDefault(target)))}
        <h3>최근</h3>${recent}
        <h3>즐겨찾기</h3><div class="swrow" role="group" aria-label="즐겨찾기">${favorites}</div>`;
    }

    function directPane(target) {
      const hex = hooks.get(target);
      const hsl = hslOf(hex);
      const sliders = channels(hex).map(([id, label, max, value, track]) => `<div class="channel"><span>${label}</span>
        <input type="range" min="0" max="${max}" value="${value}" aria-label="${label}" data-channel="${id}" data-target="${target}" style="--track:linear-gradient(to right, ${track.join()})">
        <input class="number" inputmode="numeric" value="${value}" aria-label="${label} 값" data-number="${id}" data-target="${target}"></div>`).join('');
      const saved = memory.favorites.map((c, i) => (c ? swatch(target, c, '팔레트', i) : '')).join('');
      const vacant = memory.favorites.includes(null)
        ? actButton('color-save', target, 'sw vacant', '+', attr('aria-label', '팔레트에 추가')) : '';
      return `<div class="cpreview" role="img" aria-label="색 미리보기"><span style="background:${hex}"></span></div>
        <div class="carea" data-area="${target}" role="img" aria-label="색 영역" style="background:${areaStyle(hsl)}">
          <i style="left:${hsl.s * 100}%;top:${(1 - hsl.l) * 100}%;background:${hex}"></i></div>
        <div class="centry"><input aria-label="색 코드" spellcheck="false" value="${hex}" data-hex="${target}">
          <div role="group" aria-label="색 값 방식">${[['HSL', '색상·명도'], ['RGB', '삼원색']].map(([id, label]) => actButton('color-mode', id, 'small', label, attr('aria-pressed', mode === id))).join('')}</div></div>
        ${sliders}
        <div class="swrow saved" role="group" aria-label="팔레트">${saved}${vacant}</div>`;
    }

    function html(target, label) {
      const shown = open === target;
      return `<div class="picker">${actButton('color-box', target, 'colorbox', `<span style="background:${hooks.get(target)}"></span>`,
        `${attr('aria-label', `${label} 직접 고르기`)}${attr('aria-expanded', shown)}`)}
        ${shown ? `<div class="pane">${direct ? directPane(target) : palettePane(target)}</div>` : ''}</div>`;
    }

    function close() {
      const was = open !== null;
      open = null;
      direct = false;
      return was;
    }

    function choose(target, color) {
      session = undefined;
      keep(remember(memory, color));
      hooks.commit(target, color);
    }

    const actions = {
      'color-box': (target) => {
        if (open === target) direct = !direct;
        else { open = target; direct = false; }
        session = undefined;
      },
      'color-default': (target) => { session = undefined; hooks.reset(target); },
      'color-swatch': (arg) => { const [target, color] = arg.split(':'); choose(target, color); },
      'color-slot': (arg) => { const [target, slot] = arg.split(':'); keep(setFavorite(memory, Number(slot), hooks.get(target))); },
      'color-save': (target) => {
        const slot = memory.favorites.indexOf(null);
        if (slot >= 0) keep(setFavorite(memory, slot, hooks.get(target)));
      },
      'color-mode': (id) => { mode = id; },
    };

    // 끄는 동안에는 다시 그리지 않고 창 안의 값만 고친다. 다시 그리면 붙잡고 있던 손잡이가 사라진다.
    function paint(pane, target) {
      const hex = hooks.get(target);
      const hsl = hslOf(hex);
      pane.querySelector('.cpreview span').style.background = hex;
      const area = pane.querySelector('.carea');
      area.style.background = areaStyle(hsl);
      Object.assign(area.firstElementChild.style, { left: `${hsl.s * 100}%`, top: `${(1 - hsl.l) * 100}%`, background: hex });
      const set = (node, value) => { if (node && node !== document.activeElement) node.value = value; };
      set(pane.querySelector('[data-hex]'), hex);
      channels(hex).forEach(([id, , , value, track]) => {
        const range = pane.querySelector(`[data-channel="${id}"]`);
        range.value = value;
        range.style.setProperty('--track', `linear-gradient(to right, ${track.join()})`);
        set(pane.querySelector(`[data-number="${id}"]`), value);
      });
      pane.parentElement.querySelector('.colorbox span').style.background = hex;
    }

    function preview(node, target, color) {
      hooks.preview(target, color);
      paint(node.closest('.pane'), target);
    }

    // 다시 그리기는 누름이 끝난 뒤에 한다. 누르는 중에 지우면 누른 것이 사라지거나 바깥을 누른 것으로 읽힌다.
    let pressing = false;
    function redraw() {
      const active = document.activeElement;
      const name = active?.closest('.picker') && ['data-channel', 'data-number', 'data-hex', 'data-arg'].find((n) => active.hasAttribute(n));
      const selector = name && `.picker [${name}="${active.getAttribute(name)}"]`;
      hooks.render();
      if (selector) document.querySelector(selector)?.focus({ preventScroll: true });
    }
    function later() {
      if (pressing) document.addEventListener('pointerup', () => setTimeout(redraw, 0), { once: true });
      else setTimeout(redraw, 0);
    }

    function commit(target) {
      const color = hooks.get(target);
      keep(remember(memory, color, session));
      session = color;
      hooks.commit(target, color);
      later();
    }

    function withChannel(target, id, value) {
      const hex = hooks.get(target);
      if (mode === 'HSL') {
        kept = { ...hslOf(hex), [id]: id === 'h' ? value : value / 100 };
        return css(kept);
      }
      return rgbToHex(hexToRgb(hex).map((v, i) => (i === Number(id) ? value : v)));
    }

    function point(area, event) {
      const box = area.getBoundingClientRect();
      const hex = hooks.get(area.dataset.area);
      kept = {
        h: hslOf(hex).h,
        s: clamp((event.clientX - box.left) / box.width, 1),
        l: 1 - clamp((event.clientY - box.top) / box.height, 1),
      };
      preview(area, area.dataset.area, css(kept));
    }

    const areaOf = (event) => event.target.closest && event.target.closest('[data-area]');

    function bind() {
      ['pointerdown', 'pointerup', 'pointercancel'].forEach((type) =>
        document.addEventListener(type, () => { pressing = type === 'pointerdown'; }, true));
      document.addEventListener('pointerdown', (event) => {
        const area = areaOf(event);
        if (!area) return;
        event.preventDefault();
        area.setPointerCapture(event.pointerId);
        point(area, event);
      });
      document.addEventListener('pointermove', (event) => {
        const area = areaOf(event);
        if (area && area.hasPointerCapture(event.pointerId)) point(area, event);
      });
      document.addEventListener('pointerup', (event) => {
        const area = areaOf(event);
        if (area && area.hasPointerCapture(event.pointerId)) commit(area.dataset.area);
      });
      document.addEventListener('input', (event) => {
        const node = event.target;
        const { channel, number, hex, target } = node.dataset;
        if (channel !== undefined) preview(node, target, withChannel(target, channel, Number(node.value)));
        if (number !== undefined && /^\d+$/.test(node.value.trim())) {
          const max = mode === 'RGB' ? 255 : number === 'h' ? 359 : 100;
          preview(node, target, withChannel(target, number, clamp(Number(node.value), max)));
        }
        if (hex !== undefined && node.value.trim().replace(/^#/, '').length >= 6 && parseHex(node.value)) {
          preview(node, hex, parseHex(node.value));
        }
      });
      document.addEventListener('change', (event) => {
        const node = event.target;
        const { channel, number, hex, target } = node.dataset;
        if (channel !== undefined || number !== undefined) commit(target);
        if (hex !== undefined) {
          const color = parseHex(node.value);
          if (color) hooks.preview(hex, color);
          commit(hex);
        }
      });
      // 저장한 색은 오른쪽 단추로 지운다.
      document.addEventListener('contextmenu', (event) => {
        const el = event.target.closest && event.target.closest('.picker [data-slot]');
        if (!el) return;
        event.preventDefault();
        keep(setFavorite(memory, Number(el.dataset.slot), null));
        hooks.render();
      });
    }

    return { html, actions, close, bind };
  }

  CK.picker = { create };
})();
