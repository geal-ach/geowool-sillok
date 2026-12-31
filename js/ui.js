// 화면과 저장. 규칙은 engine.js 에 있다.
(function () {
  const CK = globalThis.CK;
  const D = CK.data;
  const KEY = 'cheoksa-chronicle-v6';
  const SLOT_KEY = 'cheoksa-slot-';
  const FONT_KEY = 'cheoksa-font';
  const SLOTS = [1, 2, 3];
  const FONTS = [['small', '작게'], ['medium', '중간'], ['large', '크게']];
  const THEME_KEY = 'cheoksa-theme';
  const FRAME_KEY = 'cheoksa-phone-frame';
  const art = CK.art;
  const app = document.getElementById('app');
  const bar = document.getElementById('bar');
  const sheet = document.getElementById('sheet');
  const manual = document.getElementById('manual');
  const speech = document.getElementById('speech');
  const tip = document.getElementById('tip');

  const SCREENS = ['start', 'emblem', 'region', 'draft', 'map', 'run', 'report', 'settle'];
  const TABS = ['현황판', '마경', '파견', '단원', '영입', '시설', '장비', '거울석', '순위', '신문', '연대기'];
  const SCOPES = ['전체', '전국', '도'];
  const CHORES = ['채집', '조사'];
  // 전투 식량: 이름과 쓰임
  const MEALS = [['rice', '주먹밥', '사기'], ['lunch', '도시락', '도핑'], ['drink', '음료수', '버프']];
  const PINS = ['01-red', '02-blue', '03-yellow', '04-green', '07-orange', '08-purple', '09-pink'];
  const THEMES = [['ink', '먹빛'], ['holo', '홀로그램'], ['parchment', '양피지']];
  const GRADE_COLOR = {
    적급: '#ff5a5a', 주급: '#ff9f1c', 황급: '#ffe600', 녹급: '#3ddc5f', 청급: '#3fa9ff', 람급: '#8f96ff', 자급: '#d884ff',
  };
  // 휴대폰 목업 틀의 색. 자동은 테마를 따른다. 고르는 색은 문양과 같은 팔레트다.
  const FRAME_DEFAULT = { ink: '#8d8d93', holo: '#4c86a8', parchment: '#6b4a2a' };
  const EMBLEM_DEFAULT = { ground: '#121212', ink: '#e0c040', motifColor: '#e0c040' };
  const PHONE_TABS = ['공고', '순위', '뉴스'];
  const INTRO = {
    common: '1999년 말, 세계 곳곳에 거울이 열리기 시작했다. 원형 거울처럼 생긴 입구 너머에서는 그 땅에 기억된 역사와 설화가 다시 반복된다. 한국에서는 이를 마경, 공략조를 척사단이라 부르며 다른 나라도 저마다의 고유 이름을 붙인다. 존재하면서 존재하지 않는 세계라 마경에 진입한 뒤 그 안에서 죽으면 현실로 돌아올 수 없고, 시신 수습은 임무가 얼마나 급박하냐에 따라 할 수도 있고 못 할 수도 있다. 마경을 다루는 국제 기구가 세워졌고, 한국은 척사 협회가 마경을 탐지해 진입 가능한 마경을 매일 공시한다. 척사단은 거울석과 기록, 부산물과 유물을 얻어 단을 유지한다.',
    이천: '마경이 나타난 지 얼마 되지 않아 세상은 혼잡하기만 하다. 협회와 척사단이 막 생겨나고 협회의 탐지기는 아직 도입되지 않았으며, 위험도와 입장 가능 인원수만 알 수 있을 뿐이다. 건국 이후 유례없는 신드롬으로 누군가는 돈을, 누군가는 명성을, 누군가는 나라를 위해 너도나도 척사가 된다. 이능이 없는 민간인도 척사가 될 수 있던 시대로 모두 목숨을 걸고 마경에 들어간다. 역사 지식이 있는 자가 더 우대받는다.',
    현재: '제도가 어느 정도 정착되어 있다. 협회는 마경 탐지기를 도입했고, 척사라면 모두가 거울실록 앱으로 공시된 마경을 보고 예약할 수 있다. 위험도와 진입 인원 공개는 물론 누적된 공략법도 많아 정보를 접하기 쉽고, 척사들끼리 의견을 나누기도 한다. 2000년대 초반보다는 나은 실정이지만 국가 간의 갈등이 심해지기도 한다. 민간인은 척사가 되지 못하고 이능을 가진 자만 척사로 등록할 수 있으며, 순위표가 있고 척사 등록에는 역사 시험이 따로 있다. 해외에서 망명하거나 이민 온 정착민들도 한국인으로서 창단이 가능하다.',
    end: '단원을 모으고, 마경에 보내고, 돌아온 기록을 쌓아라. 해가 바뀌고 세대가 교체되는 동안, 너의 연대기가 완성되어 간다.',
  };

  // 저장하지 않는 화면 상태
  const view = {
    era: '현재', mode: '창단', org: '단장', name: '', acquired: '',
    region: null, candidate: 0, roster: null, tab: '마경', trail: [], phone: '공고', gearTab: '소모품', notice: '',
    offersOpen: false, sheetOpen: false, menu: false, detail: null,
    buyer: '협회', count: 1, issue: null, year: '', who: '', entry: null,
    intro: true, speaking: false, scope: '전국', province: '',
    theme: 'ink', broken: false, frame: '',
    firing: null, font: 'medium', slot: 1, kind: '', saved: '',
  };

  const randomName = () => D.TEAM_NAMES[Math.floor(Math.random() * D.TEAM_NAMES.length)];

  try {
    const saved = { indigo: 'holo', paper: 'parchment' }[localStorage.getItem(THEME_KEY)] || localStorage.getItem(THEME_KEY);
    if (THEMES.some(([id]) => id === saved)) view.theme = saved;
    const frame = localStorage.getItem(FRAME_KEY);
    view.frame = CK.color.parseHex(frame || '') || '';
    const font = localStorage.getItem(FONT_KEY);
    if (FONTS.some(([id]) => id === font)) view.font = font;
  } catch (e) { /* 저장소를 못 쓰면 기본 테마 */ }

  let state = load();

  const frameColor = () => view.frame || FRAME_DEFAULT[view.theme];
  function keepFrame(hex) {
    view.frame = hex;
    try { localStorage.setItem(FRAME_KEY, hex); } catch (e) { /* 이번 화면에만 적용 */ }
  }
  // 휴대폰 틀과 문양이 같은 색 고르기 창을 쓴다.
  const picker = CK.picker.create({
    get: (target) => (target === 'frame' ? frameColor() : state.emblem[target].toLowerCase()),
    preview(target, hex) {
      if (target === 'frame') {
        view.frame = hex;
        tintFrame();
      } else {
        state.emblem = { ...state.emblem, [target]: hex };
        const shown = app.querySelector('.emblemgrid .preview');
        if (shown) shown.innerHTML = emblem(state.emblem, 'huge');
      }
    },
    commit(target, hex) {
      if (target === 'frame') keepFrame(hex);
      else state.emblem = { ...state.emblem, [target]: hex };
      save();
    },
    reset(target) {
      if (target === 'frame') keepFrame('');
      else state.emblem = { ...state.emblem, [target]: EMBLEM_DEFAULT[target] };
    },
    isDefault: (target) => (target === 'frame' ? !view.frame : state.emblem[target] === EMBLEM_DEFAULT[target]),
    render: () => render(),
  });

  function fresh() {
    const seed = crypto.getRandomValues(new Int32Array(1))[0];
    Object.assign(view, {
      name: randomName(), acquired: randomName(), region: null, candidate: 0, roster: null, phone: '공고', gearTab: '소모품', notice: '',
      tab: '마경', trail: [], offersOpen: false, sheetOpen: false, menu: false, detail: null,
      buyer: '협회', count: 1, issue: null, year: '', who: '', entry: null,
      intro: true, speaking: false, scope: '전국', province: '',
      firing: null, kind: '', saved: '',
    });
    return CK.newGame(seed);
  }

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      const saved = JSON.parse(raw);
      if (saved.v !== 6 || !SCREENS.includes(saved.screen)) throw new Error('형식');
      const next = fresh();
      return saved.screen === 'start' ? next : saved;
    } catch (e) {
      view.broken = true;
      return fresh();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      view.unsaved = false;
    } catch (e) {
      view.unsaved = true;
    }
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* 저장소를 못 쓰면 지울 것도 없다 */ }
    view.broken = false;
    state = fresh();
    render();
    window.scrollTo(0, 0);
  }

  // ── 저장 자리와 내보내기 ──
  function readSlot(n) {
    try {
      const data = JSON.parse(localStorage.getItem(SLOT_KEY + n));
      return data && data.v === 6 && SCREENS.includes(data.screen) ? data : null;
    } catch (e) {
      return null;
    }
  }
  const slotLabel = (data) => (data ? `${data.teamName} · ${data.day === undefined || data.draft ? D.START[data.era] : CK.textOf(data.day)}` : '빈 자리');

  function saveSlot() {
    const n = view.slot;
    if (readSlot(n) && !confirm(`${n}번 자리를 덮어쓸까요?`)) return;
    try {
      localStorage.setItem(SLOT_KEY + n, JSON.stringify(state));
      view.saved = `${n}번 자리에 저장했습니다`;
    } catch (e) {
      view.saved = '이 브라우저에는 저장할 수 없습니다';
    }
  }

  function loadSlot() {
    const data = readSlot(view.slot);
    if (!data) return;
    if (state.screen !== 'start' && !confirm(`지금 진행하던 것을 ${view.slot}번 자리의 내용으로 바꿀까요?`)) return;
    fresh();
    view.intro = false;
    state = data;
  }

  function exportFile() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    link.download = `거울실록-${state.teamName}-${state.day === undefined ? '시작' : CK.textOf(state.day)}.json`.replace(/[\\/:*?"<>|\s]+/g, '_');
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  // ── 조각 ──
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const won = (n) => CK.money(n);
  const chip = (text, cls = '') => `<span class="chip ${cls}">${esc(text)}</span>`;
  const button = (label, act, { arg = '', cls = '', disabled = false, pressed, aria } = {}) =>
    `<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}"${disabled ? ' disabled' : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}${aria ? ` aria-label="${esc(aria)}"` : ''}>${label}</button>`;
  const risk = (n) =>
    `<span class="risk r${n}" role="img" aria-label="${D.RISK_NAMES[n]}"><b>${D.RISK_NAMES[n]}</b>${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const facts = (pairs, cls = '') =>
    `<dl class="facts ${cls}">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const shortDate = (day) => { const d = CK.dateOf(day); return `${d.m}월 ${d.d}일`; };
  const themes = () =>
    `<div class="themes" role="group" aria-label="테마">${THEMES.map(([id, label]) =>
      button('', 'theme', { arg: id, cls: `swatch ${id}`, pressed: view.theme === id, aria: label })).join('')}</div>`;

  const emblem = art.emblem;

  const gradeTag = (m) =>
    m.civilian ? '<span class="grade civil">민간</span>' : `<span class="grade" style="--g:${GRADE_COLOR[m.grade]}">${m.grade}</span>`;
  // 민간인은 계열 대신 맡은 역할을 보여 준다.
  const classText = (m) => (m.civilian ? m.role : m.ability.cls);
  const classTag = (m) => chip(classText(m), 'cls');

  function stateChips(m) {
    const reason = CK.restReason(m);
    const hurt = m.injury > 0 && !m.dead ? chip(`부상 ${m.injury}일`, 'danger') : '';
    const other = reason && reason !== '부상' ? chip(reason, ['사망', '실종', '이탈', '해고'].includes(reason) ? 'danger' : 'warn') : '';
    return chip(CK.status(state, m), 'status') + hurt + other;
  }

  function meter(label, value, limit) {
    return `<span class="meter ${value >= limit ? 'over' : ''}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="${label}">
      <em>${label}</em><span><i style="width:${value}%"></i></span><b>${value}</b></span>`;
  }

  function hexagon(stats) {
    const point = (i, r) => {
      const a = ((-90 + 60 * i) * Math.PI) / 180;
      return [100 + r * Math.cos(a), 92 + r * Math.sin(a)];
    };
    const ring = (r) => D.STATS.map((_, i) => point(i, r).join(',')).join(' ');
    const shape = D.STATS.map((k, i) => point(i, (stats[k] / 20) * 62).join(',')).join(' ');
    const labels = D.STATS.map((k, i) => {
      const [x, y] = point(i, 76);
      const anchor = Math.abs(x - 100) < 5 ? 'middle' : x > 100 ? 'start' : 'end';
      const dx = anchor === 'start' ? -6 : anchor === 'end' ? 6 : 0;
      return `<text x="${x + dx}" y="${y + 4}" text-anchor="${anchor}">${k} <tspan>${stats[k]}</tspan></text>`;
    }).join('');
    const alt = D.STATS.map((k) => `${k} ${stats[k]}`).join(', ');
    return `<svg class="hex" viewBox="-22 2 244 182" role="img" aria-label="${alt}">
      <polygon class="grid" points="${ring(62)}"/><polygon class="grid" points="${ring(41)}"/><polygon class="grid" points="${ring(21)}"/>
      ${D.STATS.map((_, i) => `<line class="grid" x1="100" y1="92" x2="${point(i, 62)[0]}" y2="${point(i, 62)[1]}"/>`).join('')}
      <polygon class="val" points="${shape}"/>${labels}</svg>`;
  }

  const traitChip = (t) => `<span class="chip trait" tabindex="0" data-trait="${esc(t)}">${esc(t)}</span>`;
  const signed = (n) => `${n > 0 ? '+' : ''}${n}`;
  const joined = (m) => !!m.contractUntil;
  const paragraphs = (list) => list.map((t) => `<p>${esc(t)}</p>`).join('');
  // 긴 글은 앞부분만 펴 두고 접기 단추를 단다.
  const fold = (list, keep) => (list.length <= keep ? paragraphs(list)
    : `${paragraphs(list.slice(0, keep))}<details class="fold"><summary></summary>${paragraphs(list.slice(keep))}</details>`);

  // 길어지면 접는다. 첫 줄과 최근 것만 펴 둔다.
  function folded(items, keep, label) {
    if (items.length <= keep) return `<ul>${items.join('')}</ul>`;
    return `<ul>${items.slice(0, keep).join('')}</ul>
      <details><summary>${label} ${items.length - keep}건</summary><ul>${items.slice(keep).join('')}</ul></details>`;
  }

  function records(m) {
    const events = m.bio.slice().reverse().map((b) => `<li><time>${CK.textOf(b.day)}</time>${esc(b.text)}</li>`);
    const bonds = CK.bondsOf(state, m.id);
    const tally = ['성공', '후퇴', '실패'].map((k) => chip(`${k} ${m.history.filter((h) => h.result === k).length}`)).join('');
    const tone = { 성공: 'ok', 후퇴: 'warn', 실패: 'danger' };
    const runs = m.history.slice().reverse().map((h) => `<li><time>${CK.textOf(h.day)}</time><b>${esc(h.title)}</b>
      ${chip(h.result, tone[h.result])}${h.truth ? chip('진실') : ''}${h.top ? chip('최고 공헌', 'soul') : ''}
      ${chip(`능력치 ${h.change ? signed(h.change) : "±0"}`, h.change > 0 ? 'ok' : h.change < 0 ? 'danger' : '')}
      <span class="got">${h.gains.length ? esc(h.gains.join(', ')) : '얻은 것 없음'}</span></li>`);
    return `${events.length ? `<section><h3>지난 일</h3>${folded(events, 3, '더 보기')}</section>` : ''}
      <section><h3>관계</h3><div class="chips">${bonds.map((b) =>
        chip(`${b.name} · ${b.label} ${signed(b.value)}`, b.value >= 2 ? 'ok' : b.value <= -2 ? 'danger' : '')).join('') || '<span class="none">쌓인 관계가 없습니다</span>'}</div></section>
      <section><h3>원정 기록</h3><div class="chips">${tally}</div>${runs.length ? folded(runs, 3, '지난 원정') : '<p class="empty">다녀온 마경이 없습니다</p>'}</section>`;
  }

  // 부상은 병원이나 붕대로 한 번 치료한다.
  function treatment(m) {
    if (!m.injury || m.dead || m.left || m.away || !['map', 'report'].includes(state.screen)) return '';
    if (m.treated) return `<div class="chips">${chip('치료함', 'ok')}</div>`;
    const cost = CK.hospitalCost(state, m);
    const kits = D.CONSUMABLES.bandage.items.filter((i) => state.gear.bandage[i.id] > 0);
    return `<div class="treat">${button(`병원 치료 · ${won(cost)}`, 'treat', { arg: `${m.id}:hospital`, disabled: state.money < cost })}
      ${kits.map((i) => button(`${i.name} (${i.effect})`, 'treat', { arg: `${m.id}:${i.id}` })).join('')}</div>`;
  }

  function detail(m, { condition = false } = {}) {
    const tags = [chip(`${m.age}세`), gradeTag(m), classTag(m), stateChips(m)];
    if (m.role) tags.push(chip(`${m.role} 역할 · ${m.roleBy}`));
    if (m.motive) tags.push(chip(m.motive));
    if (m.story) tags.push(chip(m.story));
    return `<article class="detail panel">
      <header><h2>${esc(m.name)}</h2>${tags.join('')}</header>
      <div class="detailbody">
        ${hexagon(m.stats)}
        <div class="info">
          <div class="ability"><strong>${esc(m.ability.name)}</strong><p>${esc(m.ability.effect)}</p></div>
          <div class="chips">${m.traits.map(traitChip).join('')}</div>
          ${facts([...(joined(m) ? [['계약', `${m.contractUntil}년 말까지`]] : []), ['기량', CK.power(m)], ['출신', esc(m.origin)], ['강한 시대', m.strongEra], ['월급', won(CK.wage(state, m))], ...(m.wound ? [['부상 원인', esc(m.wound)]] : [])])}
          ${condition && !m.dead ? `<div class="meters">${meter('피로', m.fatigue, CK.TIRED)}${meter('스트레스', m.stress, CK.STRESSED)}</div>` : ''}
          ${condition ? treatment(m) : ''}
          ${m.souls.length ? `<div class="chips">${m.souls.map((s) => chip(`마경혼 ${s.name}`, 'soul')).join('')}</div>` : ''}
        </div>
      </div>
      <div class="records">
        <section><h3>단원 이야기</h3>${fold(m.tale, 5)}</section>
        <section><h3>자기소개</h3>${fold(m.hello, 3)}</section>
        ${joined(m) ? records(m) : ''}
      </div>
    </article>`;
  }

  // 후보와 단원 목록의 두 줄 행
  function pickRow(m, act, arg, pressed) {
    return button(
      `<span class="nm">${esc(m.name)}</span>${gradeTag(m)}<span class="pw">기량 <b>${CK.power(m)}</b></span>
       <span class="ab">${classTag(m)} ${esc(m.ability.name)}</span><span class="tags">${stateChips(m)}</span>`,
      act, { arg, cls: `pickrow ${m.dead || m.left ? 'gone' : ''}`, pressed });
  }

  // ── 상단 ──
  const canBack = () =>
    ['emblem', 'region', 'draft'].includes(state.screen) || (state.screen === 'map' && view.trail.length > 0);

  function goBack() {
    if (state.screen === 'map') view.tab = view.trail.pop() || '마경';
    else {
      CK.back(state);
      view.candidate = 0;
    }
    view.sheetOpen = false;
  }

  const rankText = () => {
    const rank = CK.playerRank(state);
    return rank !== null ? `${rank}위` : state.org === '협회' ? '제외' : '순위 밖';
  };

  function settingsMenu() {
    const playing = state.screen !== 'start';
    const slots = SLOTS.map((n) => button(`<b>${n}</b><span>${esc(slotLabel(readSlot(n)))}</span>`, 'slot', { arg: n, cls: 'slotrow', pressed: view.slot === n })).join('');
    return `<div class="menu">
      ${playing ? themes() : ''}
      <section><h3>글씨 크기</h3><div class="seg">${FONTS.map(([id, label]) => button(label, 'font', { arg: id, pressed: view.font === id })).join('')}</div></section>
      <section><h3>저장 자리</h3>${slots}
        <div class="seg">${button('저장', 'save-slot', { disabled: !playing })}${button('불러오기', 'load-slot', { disabled: !readSlot(view.slot) })}</div>
        ${view.saved ? `<p class="receipt" role="status">${esc(view.saved)}</p>` : ''}</section>
      ${playing ? `${button('내보내기', 'export')}${frameColors()}${button('설명서', 'manual')}${button('처음으로', 'reset', { cls: 'ghost' })}` : ''}</div>`;
  }

  const settings = () => `${button('설정', 'menu', { cls: 'cog', pressed: view.menu })}${view.menu ? settingsMenu() : ''}`;

  function renderBar() {
    if (state.screen === 'start') {
      bar.innerHTML = '';
      return;
    }
    const playing = state.day !== undefined && state.draft === null;
    const items = [];
    if (playing) items.push(['날짜', CK.textOf(state.day)]);
    items.push(['자금', `<span class="${state.money < 0 ? 'bad' : ''}">${won(state.money)}</span>`]);
    if (playing) items.push(['거울석', `${state.stones}`]);
    items.push(['명성', `${Math.round(state.fame)}/${CK.FAME_MAX}`]);
    items.push(['사기', `<span class="${state.morale <= CK.MORALE_MAX / 2 ? 'bad' : ''}">${state.morale}/${CK.MORALE_MAX}</span>`]);
    if (playing) items.push(['순위', rankText()]);
    bar.innerHTML = `<div class="barin">
      ${canBack() ? button('<span aria-hidden="true">‹</span>', 'back', { cls: 'back', aria: '뒤로' }) : ''}
      <div class="team">${state.emblem && state.screen !== 'emblem' ? emblem(state.emblem, 'small') : ''}
        <div><strong>${esc(state.teamName)}</strong><span>${D.ORGS[state.org].label}${state.region ? ` · ${state.region}` : ''}</span></div></div>
      ${facts(items, 'stats')}
      <div class="tools">${playing ? button('하루 넘기기', 'rest', { cls: 'dayskip', disabled: state.screen !== 'map' }) : ''}${settings()}</div>
    </div>`;
  }

  function frameColors() {
    const swatch = (hex, label, cls = '') =>
      button('', 'frame', { arg: hex, cls: `dotbtn ${cls}`, pressed: view.frame === hex, aria: label }).replace('<button ', `<button style="--c:${hex || 'transparent'}" `);
    return `<fieldset class="frames"><legend>휴대폰 틀</legend>${swatch('', '테마 따름', 'auto')}${D.PALETTE.map((c) => swatch(c.hex, c.name)).join('')}${picker.html('frame', '휴대폰 틀')}</fieldset>`;
  }

  // ── 화면 ──
  const orgTags = (p) => p.tags.map((t) => chip(t, p.good.includes(t) ? 'ok' : p.bad.includes(t) ? 'danger' : '')).join('');

  const screens = {
    start() {
      if (view.intro) {
        const part = (title, text) => `<section>${title ? `<h2>${title}</h2>` : ''}<p>${text}</p></section>`;
        return `<div class="opening"><h1>거울실록</h1>
          ${part('', INTRO.common)}${part(D.START.이천, INTRO.이천)}${part(D.START.현재, INTRO.현재)}${part('', INTRO.end)}
          <div class="dock">${button('들어가기', 'intro-done', { cls: 'primary wide' })}</div></div>`;
      }
      const { era, mode, org } = view;
      const preview = CK.startPreview(state, { era, mode, org });
      const name = mode === '창단' ? view.name.trim() || '무작위' : view.acquired;
      const toggle = (key, value, label) => button(label, `set-${key}`, { arg: value, pressed: view[key] === value });
      const types = CK.orgOptions(era, mode).map((o) => {
        const p = CK.startPreview(state, { era, mode, org: o.id });
        return button(
          `<span class="nm">${o.label}</span><span class="sum">${o.blocked ? '' : `${won(p.money)} · 월급 ${Math.round(o.salaryRate * 100)}%`}</span><span class="tags">${orgTags(p)}</span>`,
          'set-org', { arg: o.id, cls: 'typerow', disabled: o.blocked, pressed: org === o.id });
      }).join('');
      const rows = [
        ['단 이름', esc(name)],
        ['시대', D.START[era]],
        ['방식', mode],
        ...(preview.case ? [['인수 사정', chip(preview.case, 'warn')]] : []),
        ['척사단 유형', D.ORGS[org].label],
        ['자금', won(preview.money)],
        ['월급', `${Math.round(preview.salaryRate * 100)}%`],
        ['목표', preview.goals.map(CK.goalText).join(', ')],
      ];
      return `<header class="title"><h1>거울실록</h1><div class="chips">${themes()}${button('설명서', 'manual', { cls: 'small' })}<div class="tools">${settings()}</div></div></header>
        <div class="startgrid">
          <section class="zone panel era"><h2>시대</h2><div class="seg">${toggle('era', '이천', D.START.이천)}${toggle('era', '현재', D.START.현재)}</div></section>
          <section class="zone panel mode"><h2>창단과 인수</h2><div class="seg">${toggle('mode', '창단', '창단')}${toggle('mode', '인수', '인수')}</div>
            ${mode === '창단' ? `<div class="namerow"><input id="teamname" maxlength="14" aria-label="단 이름" value="${esc(view.name)}">${button('무작위', 'reroll-name')}</div>` : `<div class="namerow"><b>${esc(view.acquired)}</b></div>`}
          </section>
          <section class="zone panel types"><h2>척사단 유형</h2>${types}</section>
          <section class="zone panel summary"><h2>시작 요약</h2>${facts(rows, 'list')}<div class="chips">${orgTags(preview)}</div>
            <div class="dock">${button('시작', 'start', { cls: 'primary big' })}</div></section>
        </div>`;
    },

    emblem() {
      const e = state.emblem;
      const row = (title, key, list) => `<section class="panel choices"><h2>${title}</h2><div>${list.map((label, i) =>
        button(key === 'edge' ? label : key === 'motif' ? art.motif(i, e, 'mini') : emblem({ ...e, [key]: i }, 'mini'),
          'emblem', { arg: `${key}:${i}`, cls: key === 'edge' ? '' : 'icon', pressed: e[key] === i, aria: label })).join('')}</div></section>`;
      const colors = (title, key) => `<section class="panel choices"><h2>${title}</h2><div>${D.PALETTE.map((c) =>
        button('', 'emblem', { arg: `${key}:${c.hex}`, cls: 'dotbtn', pressed: e[key] === c.hex, aria: `${title} ${c.name}` })
          .replace('<button ', `<button style="--c:${c.hex}" `)).join('')}
        ${picker.html(key, title)}</div></section>`;
      const same = e.ground === e.ink ? '바탕색과 선색이 같습니다' : e.ground === e.motifColor ? '바탕색과 문양색이 같습니다' : '';
      return `<div class="column wide"><h1>문양</h1>
        <div class="emblemgrid"><div class="preview">${emblem(e, 'huge')}</div>
          <div>${row('틀', 'frame', D.EMBLEM.frames)}${row('그림', 'motif', D.EMBLEM.motifs)}${colors('바탕색', 'ground')}${colors('선색', 'ink')}${colors('문양색', 'motifColor')}${row('테두리', 'edge', D.EMBLEM.edges)}</div>
        </div>
        ${same ? `<p class="error" role="alert">${same}</p>` : ''}
        <div class="dock">${button('문양 확정', 'emblem-ok', { cls: 'primary wide', disabled: !!same })}</div></div>`;
    },

    region() {
      const map = CK.map;
      const chosen = view.region || state.region;
      const shapes = Object.entries(map.regions).map(([name, r]) => {
        const open = !!D.REGIONS[name];
        const attrs = open ? ` data-act="region-pick" data-arg="${name}" tabindex="0" role="button" aria-pressed="${chosen === name}" aria-label="${name}"` : ' aria-disabled="true"';
        // 이름표는 권역 가운데에 놓는다. 제주는 섬 옆, 북쪽은 위쪽 빈 자리.
        const [x, y] = name === '제주' ? [232, 632] : name === '북쪽' ? [206, 60] : D.REGIONS[name].xy;
        return `<g class="area ${open ? '' : 'north'} ${name === '제주' ? 'beside' : ''} ${chosen === name ? 'on' : ''}"${attrs}>
          ${name === '제주' ? `<circle class="hit" cx="${r.at[0]}" cy="${r.at[1]}" r="44"/>` : ''}<path d="${r.d}"/><text x="${x}" y="${y}">${name}</text></g>`;
      }).join('');
      let side = '';
      if (chosen) {
        const local = D.CARDS.filter((c) => !c.war && c.regions.includes(chosen));
        const eras = D.ERAS.filter((e) => local.some((c) => c.era === e));
        const war = chosen === '경기' || chosen === '강원';
        side = `<h2>${chosen}</h2><div class="chips">${eras.map((e) => chip(e)).join('')}${war ? chip('6.25전쟁', 'white') : ''}</div>`;
      }
      return `<h1>본거지</h1>
        <div class="mapgrid">
          <svg class="korea" viewBox="${map.view}" role="group" aria-label="한국 지도">${shapes}<circle class="isle" cx="${map.dokdo[0]}" cy="${map.dokdo[1]}" r="3"/></svg>
          <aside class="panel regioninfo">${side || '<p class="empty">권역을 고르세요</p>'}
            <div class="dock">${button(chosen ? `${chosen} 본거지 확정` : '본거지 확정', 'region-ok', { arg: chosen || '', cls: 'primary wide', disabled: !chosen })}</div>
          </aside>
        </div>`;
    },

    draft() {
      const count = state.members.length;
      const list = state.draft.candidates;
      const chosen = list[view.candidate] || list[0];
      const pips = `<span class="pips" role="img" aria-label="${count + 1}번째 / ${CK.DRAFT}">${Array.from({ length: CK.DRAFT }, (_, i) =>
        `<i class="${i < count ? 'on' : i === count ? 'now' : ''}"></i>`).join('')}</span><b class="bignum">${count + 1} / ${CK.DRAFT}</b>`;
      const roster = count ? `<div class="chips roster">${state.members.map((m) =>
        `<span class="chip" style="--g:${m.civilian ? 'var(--line)' : GRADE_COLOR[m.grade]}"><i class="dot"></i>${esc(m.name)} · ${classText(m)}</span>`).join('')}</div>` : '';
      return `<div class="subbar">
          <h1>단원</h1>${pips}${chip(`월급 합 ${won(CK.payroll(state))}`)}
          ${button(`리셋 ${state.draft.resets}/${CK.RESETS}`, 'reset-cand', { cls: 'end', disabled: !state.draft.resets })}
        </div>
        ${roster}
        <div class="split">
          <div class="rows">${list.map((c, i) => pickRow(c, 'candidate', i, i === view.candidate)).join('')}</div>
          ${detail(chosen)}
        </div>
        <div class="dock">${button(`${esc(chosen.name)} 영입`, 'pick', { arg: view.candidate, cls: 'primary wide' })}</div>`;
    },

    map() {
      const tabs = `<nav class="tabs ${view.menuTabs ? 'open' : ''}">
        ${button(`<span aria-hidden="true">☰</span> ${view.tab}`, 'tabs', { cls: 'hamburger', aria: '메뉴' })}
        <div>${TABS.map((t) => button(t, 'tab', { arg: t, pressed: view.tab === t })).join('')}</div></nav>`;
      const panel = {
        현황판: dashboard, 마경: maw, 파견: sorties, 단원: roster, 영입: recruit, 시설: facilities, 장비: gear, 거울석: market, 순위: board, 신문: paper, 연대기: chronicle,
      }[view.tab];
      return `${tabs}${panel()}`;
    },

    run() {
      const run = state.run;
      const m = state.mission;
      const card = D.CARDS.find((c) => c.id === m.cardId);
      const reached = run.log.filter((e) => e.kind === '방').length;
      // 말이 있는 곳이 지금 방이다. 진행표도 같은 방을 가리킨다.
      const at = Math.max(0, Math.min(D.ROOMS.length - 1, reached - 1));
      const steps = `<ol class="steps">${D.ROOMS.map((r, i) =>
        `<li class="${i === at && !run.done ? 'now' : i < reached ? 'on' : ''}">${r}</li>`).join('')}</ol>`;
      const meter = (label, name, now, was) => `<span class="meter ${label === '체력' ? 'hp' : 'mp'}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${now}" aria-label="${name} ${label}">
          <em>${label}</em><span><i class="was" style="width:${was}%"></i><i style="width:${now}%"></i></span><b>${now}</b></span>`;
      const kind = art.TOKENS[card.era];
      const party = run.ids.map((id, i) => {
        const x = state.members.find((y) => y.id === id);
        const dead = run.dead.includes(id);
        const severe = run.severe.includes(id);
        const hurt = run.hurt.includes(id) || (!run.done && x.injury > 0);
        const fate = !dead ? '' : run.done ? x.fate : '쓰러짐';
        const mark = dead ? fate : severe ? '중상' : hurt ? '부상' : '';
        return { x, n: i + 1, mark, state: dead ? 'down' : mark ? 'hurt' : '' };
      });
      const piece = (p, tag = 'span') => `<${tag} class="piece ${p.state} ink-${kind.ink}" style="--w:${kind.w};--at:${kind.at}%" role="img" aria-label="${p.n}번 ${esc(p.x.name)}">
          <img src="${kind.file}" alt=""><b>${p.n}</b></${tag}>`;
      const tokens = party.map((p) => piece(p, 'li')).join('');
      const panel = party.map((p) => {
        const v = run.vitals[p.x.id];
        const was = run.prevVitals[p.x.id];
        return `<li class="${p.state}">${piece(p)}<div class="who"><strong>${esc(p.x.name)}</strong>${p.mark ? `<em>${p.mark}</em>` : ''}</div>
          ${meter('체력', esc(p.x.name), v.hp, was.hp)}${meter('정신력', esc(p.x.name), v.mp, was.mp)}</li>`;
      }).join('');
      const border = art.FRAMES[card.era];
      const [bt, bx, bb] = border.slice;
      const field = art.MAPS[card.era];
      const [x, y] = field.rooms[at];
      const prize = run.done && run.completed && at === D.ROOMS.length - 1
        ? '<img class="prize" src="assets/items/chest.png" alt="보상">' : '';
      const dungeon = `<div class="dmap" style="--x:${x};--y:${y}"><div class="world" style="background-image:url('${field.file}')">
        <div class="squad" style="--px:${x}%;top:${y}%">
          <div class="prop"><img src="assets/items/${art.ITEMS[card.id]}.png" alt="${esc(card.title)} ${D.ROOMS[at]}">${prize}</div>
          <ul class="tokens n${run.ids.length}">${tokens}</ul>
        </div></div></div>`;
      const tone = { 대성공: 'ok', 성공: 'ok', 고전: 'warn', 실패: 'danger' };
      const log = run.log.map((e) => `<article class="entry ${e.kind === '방' ? '' : 'side'} ${e.kind === '결과' && !run.completed ? 'memorial' : ''}">
          <header><h3>${e.kind === '방' ? e.room : e.kind}</h3>${e.outcome ? chip(e.outcome, tone[e.outcome]) : ''}</header>
          ${e.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
        </article>`).join('');
      let actions;
      if (run.done) actions = button('보고서', 'report', { cls: 'primary wide' });
      else if (run.pending) {
        actions = run.pending.options.map((o) =>
          button(o.label ? esc(o.label) : o.id, 'advance', { arg: o.id, cls: o.id === '후퇴' ? 'danger' : 'primary' })).join('');
      } else actions = button('다음', 'advance', { cls: 'primary wide' });
      return `<div class="column run"><div class="subbar"><h1>${esc(card.title)}</h1>${chip(m.era)}${chip(m.type, 'cls')}${risk(m.risk)}</div>
        ${steps}<div class="stage"><div class="field">${dungeon}
          <section class="partyframe" aria-label="파티" style="--frame:url('${border.file}');--st:${bt};--sx:${bx};--sb:${bb};--repeat:${border.repeat}"><ul class="party">${panel}</ul></section></div>
          <div class="runside"><div class="log" aria-live="polite">${log}</div>
          <div class="dock ${run.pending ? 'ask' : ''}">${actions}</div></div></div></div>`;
    },

    report() {
      const r = state.report;
      const names = (list) => (list.length ? list.map((n) => chip(n)).join('') : '<span class="none">없음</span>');
      const lines = (list, text) => (list.length ? list.map((x) => `<span class="line2">${esc(text(x))}</span>`).join('') : '<span class="none">없음</span>');
      return `<div class="column"><article class="report">
          <header><h1>${esc(r.title)}</h1><div class="chips">${chip(r.place)}${chip(r.era)}${chip(`${r.from} ~ ${r.to}`)}${risk(r.risk)}</div></header>
          <div class="verdicts">
            <div class="verdict ${r.completed ? 'ok' : 'danger'}"><span>임무</span><b>${r.completed ? '성공' : state.run.retreated ? '후퇴' : '실패'}</b></div>
            <div class="verdict ${r.truthFound ? 'ok' : 'warn'}"><span>진실</span><b>${r.truthFound ? '밝힘' : '못 밝힘'}</b></div>
          </div>
          <section class="history ${r.completed ? '' : 'lost'}"><h2>${r.completed ? '지킨 역사' : '사라진 역사'}</h2><p>${esc(r.history)}</p>
            ${r.truthFound ? `<p>${esc(r.proof)}</p><p><b>${esc(r.truth)}</b></p>` : ''}</section>
          ${facts([
            ['임무 유형', esc(r.type)],
            ['내용', esc(r.content)],
            [state.run.retreated ? '후퇴' : '해결 방법', esc(r.method)],
            ['사망', lines(r.dead, (x) => `${x.name} · ${x.cause}`)],
            ['실종', lines(r.missing, (x) => `${x.name} · ${x.cause}`)],
            ['부상', lines(r.injured, (x) => `${x.name} · ${x.cause} · ${x.severe ? '중상 ' : ''}${x.days}일`)],
            ['능력치', names(r.changes.map((c) => `${c.name} ${signed(c.gain)}`))],
            ['얻은 것', names(r.gains)],
            ['최고 공헌자', chip(r.top, 'soul')],
            ['참여 단원', names(r.party)],
            ['휴식 필요', names(r.resting)],
            ['치료비', won(r.treatment)],
            ['수리비', won(r.repair)],
            ['이동비', won(r.travel)],
            ...(r.comfort ? [['유족 보상·보험', won(r.comfort)]] : []),
            ['순위 점수', signed(r.score)],
            ['명성', signed(r.fame)],
          ], 'sheet')}
          ${hurtList(CK.living(state).filter((m) => m.injury > 0 && !m.away), '')}
        </article>
        <div class="dock">${button('계속', 'next', { cls: 'primary wide' })}</div></div>`;
    },

    settle() {
      const s = state.settlement;
      const goals = s.goals.map((g) => (g.met === null ? chip(g.text) : chip(`${g.text} ${g.met ? '달성' : '실패'}`, g.met ? 'ok' : 'danger'))).join('');
      const c = s.costs;
      const results = [
        ['순위', s.rank !== null ? `${s.rank}위` : state.org === '협회' ? '제외' : '순위 밖'],
        ['명성', `${s.fame}`],
        ['국내 대항전', s.domestic ? `${s.domestic.place}위` : '-'],
        ['국가 대항전', s.league ? `${s.league.place}위` : '-'],
        ['임무', `${s.tally.done} / ${s.tally.runs}`],
        ['진실', `${s.tally.truths}`],
        ['사망', `${s.tally.dead}`],
        ['실종', `${s.tally.missing}`],
        ['목표', goals],
      ];
      const money = [
        ['국내 대항전 상금', s.domestic ? s.domestic.prize : 0],
        ['국가 대항전 상금', s.league ? s.league.prize : 0],
        ['후원', s.sponsor],
        ['목표 수당', s.bonus],
        ['월급 (달마다 지급)', -s.payroll],
        ['시설 증축', -(c.build || 0)],
        ['행정직원비용', -c.staff],
        ['건물관리비', -c.building],
        ['협회 회비·세금', -c.dues],
        ['빚 이자', -c.interest],
        ['원정 수리비', -c.repair],
        ['원정 이동비', -c.travel],
        ['유족 보상·보험', -c.comfort],
        ['치료비', -c.treatment],
        ['영입 계약금', -c.recruit],
        ['해고 지급', -(c.severance || 0)],
        ['상점 구매', -(c.shop || 0)],
      ];
      const signed = (n) => (n < 0 ? `−${won(-n)}` : won(n));
      const d = s.demand;
      const demand = !d ? '' : `<section class="panel demand"><h2>본사 방출 요구</h2>
          <p>${d.why}. ${esc(d.name)} 방출</p>
          <div class="chips">${d.answer === null
            ? `${button('방출', 'demand', { arg: 'yes', cls: 'danger' })}${button(`거부 · ${won(d.cut)} 삭감`, 'demand', { arg: 'no' })}`
            : chip(d.answer ? '방출함' : `거부 · ${won(d.cut)} 삭감`, 'warn')}</div></section>`;
      const waiting = d && d.answer === null;
      return `<div class="column"><h1>${s.year}년 결산</h1>
        ${s.disbanded ? `<p class="error" role="alert">${CK.josa(s.reason, '으로', '로')} 단이 해산했습니다.</p>` : ''}
        <p class="summaryline">${esc(s.summary)}</p>
        ${facts(results, 'cards')}
        ${demand}
        <h2>장부</h2>
        ${facts([...money.filter(([, n]) => n).map(([k, n]) => [k, signed(n)]), ['잔액', `<span class="${s.money < 0 ? 'bad' : ''}">${won(s.money)}</span>`]], 'list')}
        ${s.renewed && s.renewed.length ? `<h2>계약 연장</h2><div class="chips">${s.renewed.map((x) => chip(`${x.name} · ${x.until}년까지`)).join('')}</div>` : ''}
        ${s.grown.length ? `<h2>단원 능력치</h2><div class="chips">${s.grown.map((g) => chip(`${g.name} ${g.gain > 0 ? '+' : ''}${g.gain}`, g.gain > 0 ? 'ok' : 'danger')).join('')}</div>` : ''}
        <h2>순위</h2>${table(s.table)}
        <div class="dock still">
          ${button('새 게임', 'reset', { cls: s.disbanded ? 'primary wide' : 'ghost' })}
          ${s.disbanded ? '' : button(`${s.year + 1}년으로`, 'next-year', { cls: 'primary', disabled: waiting })}
        </div></div>`;
    },
  };

  // ── 마경: 공고, 명단, 편성 ──
  const readyIds = () => new Set(CK.available(state).map((m) => m.id));
  const picked = () => {
    const ok = readyIds();
    return state.plan.picked.filter((id) => ok.has(id));
  };
  const offerNow = () => state.offers[state.plan.offer] || null;

  // 현재 시대는 거울실록 앱 화면, 2000년대는 게시판. 틀과 게시판 바탕은 그림 파일이다.
  function offers() {
    const app2 = state.era === '현재';
    const cards = state.offers.map((o, i) => button(
      `${app2 ? '' : `<img class="pin" src="push-pins/individual/${PINS[i % PINS.length]}.png" alt="">`}<span class="era">${o.era}</span>${risk(o.risk)}<span class="meta">${o.region} · 정원 ${o.cap} · ${o.days}일</span>${o.again ? chip('재도전', 'warn') : ''}${state.guides[o.cardId] ? chip('공략법', 'ok') : ''}${
        o.lead ? `<span class="chips">${chip('정보', 'ok')}${chip(o.type, 'cls')}${chip(o.trap ? '함정 있음' : '함정 없음', o.trap ? 'danger' : '')}</span>` : ''}`,
      'offer', { arg: i, cls: app2 ? 'offer' : 'offer notice', pressed: state.plan.offer === i })).join('')
      || `<p class="empty">올라온 공고가 없습니다</p>`;
    const o = offerNow();
    const open = !o || view.offersOpen;
    const title = app2 ? '거울실록' : '공고 게시판';
    const summary = o
      ? button(`<span>${title} <b aria-hidden="true">›</b> ${app2 ? '협회 공고' : state.region}</span>
          <span>${o.era} <b aria-hidden="true">◆</b> ${D.RISK_NAMES[o.risk]} | 정원 ${o.cap}</span>`,
        'offers', { cls: 'offerbar', aria: '공고 펼치기' })
      : '';
    const body = app2 ? phone(cards) : `<div class="bulletin"><h2>공고 게시판</h2>${cards}</div>`;
    return `<section class="offerbox ${open ? 'open' : 'closed'}" aria-label="공고">${summary}${body}</section>`;
  }

  function phoneRank() {
    const rows = CK.ranking(state);
    const mine = rows.find((r) => r.player);
    const list = rows.slice(0, 10).concat(mine && mine.rank > 10 ? [mine] : []);
    return `<ol class="ranklist">${list.map((r) => `<li class="${r.player ? 'mine' : ''}"><b>${r.rank}</b><span>${esc(r.name)}</span><i>${r.score}</i></li>`).join('')}</ol>`;
  }

  // 오늘 호는 다 보여 주고, 지난 호는 앞의 셋만 남긴다.
  const phoneNews = () => state.paper.slice(-30).reverse().map((p, i) =>
    `<section class="news"><time>${shortDate(p.day)}</time>${(i ? p.articles.slice(0, 3) : p.articles).map((a) => `<span class="cat">${a.cat}</span><h4>${esc(a.title)}</h4><p>${esc(a.body)}</p>`).join('')}</section>`).join('');

  function phone(cards) {
    const d = CK.dateOf(state.day);
    const inner = view.phone === '순위' ? phoneRank() : view.phone === '뉴스' ? phoneNews() : cards;
    return `<div class="phone">
      <div class="screen">
        <div class="status"><time>${d.y}. ${d.m}. ${d.d}.</time></div>
        <h2 class="appname">거울실록</h2>
        <div class="feed">${inner}</div>
        <nav class="apptabs" aria-label="앱 메뉴">${PHONE_TABS.map((t) => button(t, 'phone', { arg: t, pressed: view.phone === t })).join('')}</nav>
      </div>
      <img class="shell" src="phone-mockup.png" alt="" aria-hidden="true">
    </div>`;
  }

  function memberRow(m, can, on) {
    const o = offerNow();
    const xp = state.plan.sort === '경험치순';
    const value = xp ? CK.xpGain(m, o ? o.risk : 1) : CK.power(m);
    const main = button(
      `<span class="mark" aria-hidden="true"></span><span class="nm">${esc(m.name)}</span>${gradeTag(m)}<span class="cl">${classTag(m)}</span>
       <span class="second"><span class="tags">${stateChips(m)}</span>
       <span class="era ${o && m.strongEra === o.era ? 'match' : ''}">${m.strongEra}</span>
       <span class="num ${m.fatigue >= CK.TIRED ? 'over' : ''}"><em>피로</em>${m.fatigue}</span>
       <span class="num ${m.stress >= CK.STRESSED ? 'over' : ''}"><em>스트레스</em>${m.stress}</span></span>
       <span class="pw"><em>${xp ? '경험치' : '기량'}</em>${value}</span>`,
      'toggle', { arg: m.id, cls: 'row', pressed: on, disabled: !can });
    return `<li class="${can ? '' : 'gone'}">${main}${button('<span aria-hidden="true">⋯</span>', 'detail', { arg: m.id, cls: 'more', aria: `${m.name} 상세` })}</li>`;
  }

  const sortSeg = () => `<select class="sorts" data-change="sort" aria-label="정렬">${CK.SORTS.map((k) =>
    `<option${state.plan.sort === k ? ' selected' : ''}>${k}</option>`).join('')}</select>`;

  // 정원까지 고른 상태인지. 공고를 고르기 전에는 나갈 수 있는 모두가 대상이다.
  function allPicked(ready) {
    const o = offerNow();
    const want = CK.sortMembers(state, ready, state.plan.sort).slice(0, o ? o.cap : ready.length);
    const now = picked();
    return want.length > 0 && now.length === want.length && want.every((m) => now.includes(m.id));
  }

  function rosterTable() {
    const ready = CK.available(state);
    const all = CK.living(state);
    const resting = all.filter((m) => !ready.includes(m));
    const chosen = picked();
    const key = state.plan.sort;
    const rows = CK.sortMembers(state, ready, key).map((m) => memberRow(m, true, chosen.includes(m.id))).join('') +
      CK.sortMembers(state, resting, key).map((m) => memberRow(m, false, false)).join('');
    return `<section class="rosterbox panel" aria-label="명단">
      <header class="counts"><span class="bignum">${all.length}<small>명</small></span><b>진입 가능 ${all.length}명 중 ${ready.length}명</b>
        ${button(allPicked(ready) ? '전체 해제' : '전체 선택', 'pick-all', { cls: 'end', disabled: !ready.length })}</header>
      <div class="thead" aria-hidden="true"><span></span><span>이름</span><span>등급</span><span>계열</span><span>상태</span><span>강한 시대</span><span>피로</span><span>스트레스</span><span>${key === '경험치순' ? '경험치' : '기량'}</span></div>
      <ul class="members">${rows || '<li class="empty">남은 단원이 없습니다</li>'}</ul>
    </section>`;
  }

  const itemCount = () => {
    const it = state.plan.items;
    return [it.bandage > 0, !!it.rice, !!it.lunch, !!it.drink, it.lantern, it.costume, !!it.relic].filter(Boolean).length;
  };

  const owned = (kind) => D.CONSUMABLES[kind].items.filter((i) => state.gear[kind][i.id] > 0);
  const bandageNow = () => owned('bandage').find((i) => i.id === state.plan.items.bandageId) || owned('bandage')[0] || null;

  function chooser(key, kind, label, chosen, blank) {
    const options = owned(kind).map((i) => `<option value="${i.id}"${chosen && chosen.id === i.id ? ' selected' : ''}>${esc(i.name)} ×${state.gear[kind][i.id]}</option>`).join('');
    return `<label class="supply"><span>${label}</span><select data-change="${key}">${blank || !options ? '<option value="">없음</option>' : ''}${options}</select>
      ${chosen ? `<small>${esc(chosen.name)} · ${chosen.effect}</small>` : ''}</label>`;
  }

  function items(o, party) {
    const it = state.plan.items;
    const g = state.gear;
    const kit = bandageNow();
    const max = kit ? Math.min(g.bandage[kit.id], party) : 0;
    const bandage = Math.min(it.bandage, max);
    const toggle = (key, label, has) =>
      button(label, 'item', { arg: key, pressed: has && !!it[key], disabled: !has });
    const suits = g.costume[o.era] || 0;
    const lack = Math.max(0, party - suits);
    const fill = lack ? button(`모자란 ${lack}벌 사기 · ${won(lack * D.GEAR.costume.price)}`, 'buy', { arg: `costume:${o.era}:${lack}`, disabled: state.money < lack * D.GEAR.costume.price }) : '';
    return `<h3>출전 품목</h3><div class="items">
      ${chooser('bandageId', 'bandage', '붕대', kit, false)}
      <div class="stepper"><span>붕대 수</span>
        ${button('−', 'bandage', { arg: -1, disabled: bandage <= 0, aria: '붕대 줄이기' })}<b>${bandage}</b>
        ${button('+', 'bandage', { arg: 1, disabled: bandage >= max, aria: '붕대 늘리기' })}</div>
      ${MEALS.map(([kind, label, role]) => chooser(kind, kind, `${label} · ${role}`, owned(kind).find((i) => i.id === it[kind]), true)).join('')}
      ${toggle('lantern', '등롱', g.lantern > 0)}
      ${toggle('costume', `${D.COSTUMES[o.era].name} ${suits}/${party}벌`, party > 0 && !lack)}
      ${fill}
      ${state.relics.length ? `<select data-change="relic" aria-label="되살린 유물"><option value="">유물 없음</option>${state.relics.map((r) => `<option${it.relic === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>` : ''}
    </div>`;
  }

  // 공고를 고르기 전에도 편성 자리의 모양은 그대로 보인다.
  function formation() {
    const ready = CK.available(state);
    const o = offerNow();
    const stuck = !ready.length || !state.offers.length;
    if (stuck) {
      return `<aside class="formation panel open" aria-label="편성"><div class="empty">
        <p>${!state.offers.length ? '올라온 공고가 없습니다' : '출전할 수 있는 단원이 없습니다'}</p>
        ${button('다음 일정', 'skip', { cls: 'primary wide' })}</div></aside>`;
    }
    const list = o ? picked() : [];
    const cap = o ? o.cap : 6;
    const over = list.length > cap;
    const slots = Array.from({ length: Math.max(cap, list.length) }, (_, i) => {
      const m = state.members.find((x) => x.id === list[i]);
      const n = `<i>${i + 1}</i>`;
      return m
        ? button(`${n}<span>${esc(m.name)}</span>${classTag(m)}<b aria-hidden="true">×</b>`, 'toggle', { arg: m.id, cls: `slot ${i >= cap ? 'extra' : ''}`, aria: `${m.name} 빼기` })
        : `<span class="slot vacant ${o ? '' : 'closed'}">${n}</span>`;
    }).join('');
    const enter = button('진입', 'enter', { cls: 'primary big enter', disabled: !list.length || over });
    const count = o ? `${list.length}/${cap}` : '';
    const emptyItems = () => `<h3>출전 품목</h3><div class="items">
        <div class="stepper"><span>붕대 수</span>${button('−', 'bandage', { disabled: true, aria: '붕대 줄이기' })}<b>0</b>${button('+', 'bandage', { disabled: true, aria: '붕대 늘리기' })}</div>
        ${button('전투 식량', 'item', { disabled: true })}${button('등롱', 'item', { disabled: true })}${button('맞춤복', 'item', { disabled: true })}
      </div>`;
    return `<aside class="formation panel ${view.sheetOpen ? 'open' : ''}" aria-label="편성">
        <header><h2>편성 ${count}</h2><span>${o ? `${o.days}일 · 귀환 ${shortDate(state.day + o.days)} · 이동비 ${won(CK.travelCost(state, o, list.length))}` : ''}</span></header>
        ${over ? '<p class="error" role="alert">정원을 넘었습니다</p>' : ''}
        ${sortSeg()}
        <div class="slots">${slots}</div>
        ${o ? items(o, list.length) : emptyItems()}
        ${enter}
      </aside>
      <div class="bottom">${button(`<span aria-hidden="true">${view.sheetOpen ? '⌄' : '⌃'}</span> 편성 ${count} | 품목 ${itemCount()}종 | ${state.plan.sort}`, 'sheet', { cls: `summarybtn ${over ? 'bad' : ''}` })}${enter}</div>`;
  }

  function maw() {
    return `<div class="cols">${offers()}${rosterTable()}${formation()}</div>`;
  }

  // ── 현황판: 내 척사단의 지금 ──
  const emptyLine = (text) => `<p class="empty">${text}</p>`;
  const rows2 = (rows, head) => `<table class="grid-table">${head ? `<thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map((r) =>
    `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  function hurtList(list, none) {
    if (!list.length) return none ? emptyLine(none) : '';
    return `<ul class="hurt">${list.map((m) => `<li><b>${esc(m.name)}</b>${chip(`부상 ${m.injury}일`, 'danger')}${treatment(m)}</li>`).join('')}</ul>`;
  }

  function eraTable() {
    const living = CK.living(state);
    const runs = state.chronicle.filter((c) => c.kind === '원정' && c.table);
    const list = D.ERAS.map((era) => {
      const mine = runs.filter((c) => c.table.some(([k, v]) => k === '시대' && v === era));
      return { era, strong: living.filter((m) => m.strongEra === era).length, runs: mine.length, won: mine.filter((c) => c.table.some(([k]) => k === '지킨 역사')).length };
    });
    const top = Math.max(...list.map((x) => x.strong));
    const low = Math.min(...list.map((x) => x.strong));
    const names = (test) => list.filter(test).map((x) => chip(x.era, x.strong === top ? 'ok' : 'danger')).join('') || '<span class="none">없음</span>';
    return `<dl class="facts list"><div><dt>주력 시대</dt><dd class="chips">${names((x) => top > 0 && x.strong === top)}</dd></div>
      <div><dt>취약 시대</dt><dd class="chips">${names((x) => x.strong === low && low < top)}</dd></div></dl>
      ${rows2(list.map((x) => [x.era, `${x.strong}명`, `${x.won}/${x.runs}`]), ['시대', '강한 단원', '성공/원정'])}`;
  }

  function recentReports() {
    const runs = state.chronicle.map((c, i) => ({ ...c, i })).filter((c) => c.kind === '원정').map((c) => ({
      day: c.day, title: c.title, done: c.table && c.table.some(([k]) => k === '지킨 역사'), entry: c.i,
    }));
    const trips = state.tripReports.map((r) => ({ day: r.day, title: `${r.kind} · ${r.people.join(', ')}`, lines: r.lines }));
    const list = [...runs, ...trips].sort((a, b) => b.day - a.day).slice(0, 6);
    if (!list.length) return emptyLine('보고서가 없습니다');
    return rows2(list.map((r) => [shortDate(r.day), r.entry === undefined
      ? `${esc(r.title)}<br><span class="none">${esc(r.lines.join(' / '))}</span>`
      : button(`${esc(r.title)} ${chip(r.done ? '성공' : '실패', r.done ? 'ok' : 'danger')}`, 'read-entry', { arg: r.entry, cls: 'link' })]));
  }

  function dashboard() {
    const all = CK.living(state);
    const hurt = all.filter((m) => m.injury > 0);
    const year = CK.dateOf(state.day).y;
    const ending = all.filter((m) => m.contractUntil <= year);
    const regulars = CK.buyers(state).filter((b) => b.level === '단골');
    const cards = facts([
      ['돈', won(state.money)], ['거울석', `${state.stones}개`], ['단원 수', `${all.length}명`], ['부상자', `${hurt.length}명`],
      ['순위', rankText()], ['명성', `${Math.round(state.fame)}/${CK.FAME_MAX}`], ['사기', `${state.morale}/${CK.MORALE_MAX}`], ['월급 합', won(CK.payroll(state))],
    ], 'cards totals');
    const panel = (title, body, cls = '') => `<section class="panel ${cls}"><h2>${title}</h2>${body}</section>`;
    const rooms = Object.keys(D.FACILITIES).map((name) => [name,
      `<span class="pips" role="img" aria-label="${state.facilities[name]}단계">${[1, 2, 3].map((i) => `<i class="${i <= state.facilities[name] ? 'on' : ''}"></i>`).join('')}</span>`,
      state.facilities[name] ? CK.facilityEffect(name, state.facilities[name]) : '<span class="none">미설치</span>']);
    return `<div class="column wide">${cards}
      <div class="board-grid">
        ${panel('부상자', hurtList(hurt, '부상자가 없습니다'))}
        ${panel('계약 만료 임박', ending.length ? rows2(ending.map((m) => [esc(m.name), `${m.contractUntil}년 말`, won(CK.wage(state, m))]), ['이름', '계약', '월급']) : emptyLine('올해 끝나는 계약이 없습니다'))}
        ${panel('시설 단계', rows2(rooms))}
        ${panel('단골 매입처', regulars.length ? rows2(regulars.map((b) => [`${b.id} ${chip('단골', 'regular')}`, won(b.price)])) : emptyLine('아직 단골이 없습니다'))}
        ${panel('시대', eraTable())}
        ${panel('최근 보고서', recentReports())}
      </div></div>`;
  }

  // ── 다른 탭 ──
  function roster() {
    const list = [...CK.living(state), ...state.members.filter((m) => m.dead || m.left)];
    const chosen = list.find((m) => m.id === view.roster) || list[0];
    if (!chosen) return '<p class="empty">남은 단원이 없습니다</p>';
    return `<div class="counts"><span class="bignum">${CK.living(state).length}<small>명</small></span><b>진입 가능 ${CK.living(state).length}명 중 ${CK.available(state).length}명</b>${chip(`월급 합 ${won(CK.payroll(state))}`)}</div>
      <div class="split">
        <div class="rows">${list.map((m) => pickRow(m, 'member', m.id, m === chosen)).join('')}</div>
        <div>${detail(chosen, { condition: true })}
          ${chosen.dead || chosen.left ? '' : `<div class="dock still">${button('해고', 'fire', { arg: chosen.id, cls: 'danger', disabled: !!chosen.away || CK.living(state).length < 2 })}</div>`}</div>
      </div>`;
  }

  // ── 파견: 채집과 조사 ──
  function sorties() {
    const rows = CK.living(state).map((m) => {
      const reason = CK.restReason(m);
      const trip = state.trips.find((t) => t.ids.includes(m.id));
      const choice = reason
        ? `<div class="chips">${chip(reason, 'warn')}${trip ? chip(`${shortDate(trip.until)} 귀환`) : ''}</div>`
        : `<div class="seg chores" role="group" aria-label="${esc(m.name)} 파견">${CHORES.map((c) =>
          button(c, 'chore', { arg: `${m.id}:${c}`, pressed: state.chores[m.id] === c })).join('')}</div>`;
      return `<li class="${reason ? 'gone' : ''}">
        <span class="nm">${esc(m.name)}</span>${classTag(m)}
        <span class="num ${m.fatigue >= CK.TIRED ? 'over' : ''}">피로 ${m.fatigue}</span>
        <span class="num ${m.stress >= CK.STRESSED ? 'over' : ''}">스트레스 ${m.stress}</span>
        ${button('<span aria-hidden="true">⋯</span>', 'detail', { arg: m.id, cls: 'more', aria: `${m.name} 상세` })}
        ${choice}</li>`;
    }).join('');
    const waiting = Object.keys(state.chores).length;
    const trips = state.trips.map((t) => `<li class="panel"><strong>${t.kind}</strong>
      <div class="chips">${t.ids.map((id) => chip(state.members.find((m) => m.id === id).name)).join('')}${chip(`${t.days}일 · ${shortDate(t.until)} 귀환`, 'warn')}</div></li>`).join('');
    const reports = state.tripReports.map((r) => `<li class="panel"><strong>${r.kind}</strong><time>${CK.textOf(r.day)} · ${r.days}일</time>
      <div class="chips">${r.people.map((n) => chip(n)).join('')}</div>${paragraphs(r.lines)}</li>`).join('');
    const [low, high] = CK.TRIP_DAYS;
    return `<div class="column wide">
      <div class="subbar">${button(waiting ? `파견 ${waiting}명 · ${won(CK.tripCost(state))} · ${low}~${high}일` : '파견', 'dispatch', { cls: 'primary end', disabled: !waiting })}</div>
      <ul class="schedule">${rows}</ul>
      ${trips ? `<h2>나가 있는 조</h2><ul class="trips">${trips}</ul>` : ''}
      <h2>파견 보고</h2><ul class="trips">${reports || '<li class="empty">보고가 없습니다</li>'}</ul></div>`;
  }

  // ── 시설과 재료 ──
  const costChips = (cost) => Object.entries(cost).map(([k, n]) => chip(`${k} ${n}`, state.materials[k] < n ? 'danger' : '')).join('');

  function facilities() {
    const stocks = Object.keys(D.MATERIALS).map((k) => {
      const n = state.materials[k];
      return `<li class="panel good"><strong>${k}</strong><span class="bignum sm">${n}</span><i>개당 ${won(CK.materialPrice(state, k))}</i>
        <div class="sellrow">${button('1개 팔기', 'sell-material', { arg: `${k}:1`, disabled: !n })}${button('모두 팔기', 'sell-material', { arg: `${k}:${n}`, disabled: !n })}</div></li>`;
    }).join('');
    const rooms = Object.entries(D.FACILITIES).map(([name, f]) => {
      const level = state.facilities[name];
      const cost = CK.upgradeCost(state, name);
      const pips = `<span class="pips" role="img" aria-label="${level}단계">${[1, 2, 3].map((i) => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>`;
      const effect = `${level ? CK.facilityEffect(name, level) : '미설치'}${cost ? ` → ${CK.facilityEffect(name, level + 1)}` : ''}`;
      const plan = CK.upgradePlan(state, name);
      const verb = level ? '증축' : '짓기';
      // 재료가 모자라면 상점 값으로 채워 짓는다. 못 짓는 까닭은 단추에 적는다.
      const label = plan && (plan.why ? `${verb} · ${plan.why}` : plan.extra ? `재료 사서 ${verb} · ${won(plan.total)}` : verb);
      const needs = plan && Object.entries(plan.materials).map(([k, n]) =>
        chip(`${k} ${state.materials[k]}/${n}`, state.materials[k] >= n ? 'ok' : D.SHOP_MATERIALS[k] ? 'warn' : 'danger')).join('');
      const build = plan
        ? `<div class="chips">${chip(won(plan.money), state.money < plan.total ? 'danger' : '')}${needs}</div>
           ${button(label, 'upgrade', { arg: name, cls: 'primary', disabled: !!plan.why, aria: `${name} ${label}` })}`
        : chip('완공', 'ok');
      const action = f.action && level
        ? `<div class="action"><div class="chips">${costChips(f.action.cost)}${CK.facilityBlocked(state, name) ? chip(CK.facilityBlocked(state, name), 'warn') : ''}</div>
           ${button(f.action.label, 'use-facility', { arg: name, disabled: !!CK.facilityBlocked(state, name) })}</div>` : '';
      return `<li class="panel facility"><header><h3>${name}</h3>${pips}</header><p class="effect">${effect}</p>${build}${action}</li>`;
    }).join('');
    return `<div class="column wide">
      <ul class="goods stocks">${stocks}</ul>
      <div class="subbar">${chip(`건물관리비 연 ${won(CK.buildingCost(state))}`)}</div>
      <ul class="goods">${rooms}</ul></div>`;
  }

  // 단장의 한마디. 진입을 누르면 뜨고, 고르면 바로 들어간다.
  function speechDialog() {
    const party = picked().map((id) => state.members.find((m) => m.id === id));
    return `<h2>단장의 한마디</h2>
      <ul class="party-list">${party.map((m) => `<li><span class="nm">${esc(m.name)}</span>${chip(CK.status(state, m), 'status')}</li>`).join('')}</ul>
      <div class="says">${D.SPEECHES.map((s) => button(s, 'speech', { arg: s, cls: s === '말없이 보낸다' ? '' : 'primary' })).join('')}
      ${button('취소', 'speech-cancel', { cls: 'ghost' })}</div>`;
  }

  // 해고 경고창: 대가를 보여 주고 다시 묻는다.
  function fireDialog() {
    const m = state.members.find((x) => x.id === view.firing);
    const cost = CK.wage(state, m) * CK.FIRE_MONTHS;
    return `<h2>${esc(m.name)} 해고</h2>
      ${facts([['월급 석 달치', won(cost)], ['지급 뒤 잔액', won(state.money - cost)], ['전체 사기', `${state.morale} → ${Math.max(0, state.morale - CK.FIRE_MORALE)}`]], 'list')}
      <p class="error" role="alert">해고한 단원은 돌아오지 않습니다.</p>
      <div class="says">${button('해고', 'fire-ok', { arg: m.id, cls: 'danger' })}${button('취소', 'fire-cancel', { cls: 'ghost' }).replace('<button ', '<button autofocus ')}</div>`;
  }

  // 운영 형태마다 영입할 때 보이는 정보가 다르다. 비교 화면 없이 목록에서 바로 고른다.
  function prospect(c) {
    const fee = CK.salary(state, c);
    const blocked = !c.foreign && CK.koreanBlocked(state);
    const trait = (n) => c.traits.slice(0, n).map(traitChip).join('');
    const stats = D.STATS.map((k) => `${k} ${c.stats[k]}`).join(' · ');
    const ranges = D.STATS.map((k) => {
      const low = Math.max(1, Math.floor((c.stats[k] - 1) / 4) * 4 + 1);
      return `${k} ${low}~${Math.min(20, low + 3)}`;
    }).join(' · ');
    const ability = `<strong>${esc(c.ability.name)}</strong>`;
    let rows;
    let tags;
    if (state.org === '기업') {
      rows = [['이능', ability], ['기량', CK.power(c)]];
      tags = trait(1);
    } else if (state.org === '협회') {
      rows = [['이능', ability], ['능력치', stats], ['출신', esc(c.origin)], ['경력', c.career ? `${c.career}년` : '신입']];
      tags = trait(1) + (c.story ? chip(c.story) : '');
    } else if (state.org === '민간') {
      rows = [['직업', ability], ['역할', `${c.role} · ${c.roleBy}`], ['능력치', ranges]];
      tags = trait(3) + (c.motive ? chip(c.motive) : '');
    } else if (state.org === '외국인') {
      rows = [['이능', ability], ['출신', esc(c.origin)], ['능력치', ranges]];
      tags = trait(1) + (c.story ? chip(c.story) : '');
    } else {
      rows = [['이능', ability], ['경력', c.career ? `${c.career}년` : '신입'], ['능력치', ranges]];
      tags = trait(3) + (c.motive ? chip(c.motive) : '');
    }
    if (c.civilian && state.org !== '민간') rows.splice(1, 0, ['역할', `${c.role} · ${c.roleBy}`]);
    const left = c.deadline === undefined ? '' : chip(`마감 ${c.deadline - state.day}일`, c.deadline - state.day <= 3 ? 'danger' : 'warn');
    const disabled = blocked || state.money < fee;
    return `<li class="prospect panel">
      <header><h3>${esc(c.name)}</h3>${chip(`${c.age}세`)}${gradeTag(c)}${classTag(c)}${chip(`월급 ${won(CK.wage(state, c))}`)}${left}</header>
      ${facts(rows, 'list')}
      <div class="chips">${tags}</div>
      <footer>${blocked ? chip('정착민 과반 필요', 'warn') : ''}${state.money < fee ? chip('자금 부족', 'warn') : ''}
        ${button(`영입 · 계약금 ${won(fee)}`, 'recruit', { arg: c.key, cls: 'primary', disabled, aria: `${c.name} 영입` })}</footer>
    </li>`;
  }

  function recruit() {
    const o = D.ORGS[state.org];
    const list = (title, people) => `<section><h2>${title}</h2><ul class="prospects">${people.map(prospect).join('') || '<li class="empty">후보가 없습니다</li>'}</ul></section>`;
    return `<div class="column wide">
      ${view.notice ? `<p class="receipt" role="status">${esc(view.notice)}</p>` : ''}
      <div class="recruitcols">${list(o.scout, state.market.scouted)}${list(o.apply, state.market.applicants)}</div></div>`;
  }

  const GEAR_TABS = ['소모품', '보유 장비', '시대 맞춤복', '되살린 유물', '마경혼'];

  function goods(name, info, owned, buttons, mark = '') {
    return `<li class="panel good"><strong>${name}</strong>${mark}<span>${info}</span><i>${owned}</i><div class="sellrow">${buttons}</div></li>`;
  }
  const buyButton = (label, arg, cost, name) =>
    button(label, 'buy', { arg, disabled: state.money < cost, aria: `${name} ${label} 구매` });

  function supplies() {
    const g = state.gear;
    const shelf = (kind, title) => `<h2>${title}</h2><ul class="goods">${D.CONSUMABLES[kind].items.map((i) => {
      const open = CK.unlocked(state, i.stage);
      const buttons = open
        ? buyButton(won(i.price), `${kind}:${i.id}:1`, i.price, i.name) + buyButton(`5개 · ${won(i.price * 5)}`, `${kind}:${i.id}:5`, i.price * 5, i.name)
        : button('둘째 해부터', 'buy', { disabled: true });
      return goods(i.name, i.effect, `보유 ${g[kind][i.id] || 0}`, buttons, chip(`${i.stage}단계`, i.stage === 3 ? 'soul' : ''));
    }).join('')}</ul>`;
    const materials = Object.keys(D.SHOP_MATERIALS).map((k) => {
      const cost = CK.shopPrice(state, k);
      return goods(k, '시설 재료', `보유 ${state.materials[k]}`, buyButton(won(cost), `material:${k}:1`, cost, k) + buyButton(`5개 · ${won(cost * 5)}`, `material:${k}:5`, cost * 5, k));
    }).join('');
    return `${shelf('bandage', '붕대')}${MEALS.map(([kind, label, role]) => shelf(kind, `전투 식량 · ${label} (${role})`)).join('')}
      <h2>약재와 제작 재료</h2><ul class="goods">${materials}</ul>`;
  }

  function gear() {
    const g = state.gear;
    const tab = view.gearTab;
    let body;
    if (tab === '소모품') body = supplies();
    else if (tab === '보유 장비') {
      const has = g.lantern > 0;
      const item = D.GEAR.lantern;
      body = goods(item.label, item.effect, has ? '보유 중' : '', button(has ? '보유 중' : won(item.price), 'buy', { arg: 'lantern::1', disabled: has || state.money < item.price }));
    } else if (tab === '시대 맞춤복') {
      const price = D.GEAR.costume.price;
      body = D.ERAS.map((era) => {
        const c = D.COSTUMES[era];
        return goods(`${era} ${c.name}`, c.parts.join(', '), `보유 ${g.costume[era] || 0}벌`,
          buyButton(`1벌 · ${won(price)}`, `costume:${era}:1`, price, c.name) + buyButton(`6벌 · ${won(price * 6)}`, `costume:${era}:6`, price * 6, c.name));
      }).join('');
    } else if (tab === '되살린 유물') {
      body = state.relics.map((r) => `<li class="panel good"><strong>${esc(r)}</strong></li>`).join('') || '<li class="empty">가진 유물이 없습니다</li>';
    } else {
      const souls = CK.living(state).flatMap((m) => m.souls.map((x) => `<li class="panel good"><strong>${esc(x.name)}</strong><span>${esc(x.kind)}</span><i>${esc(m.name)}</i></li>`));
      body = souls.join('') || '<li class="empty">깃든 마경혼이 없습니다</li>';
    }
    return `<div class="column wide">
      <div class="seg shelves" role="group" aria-label="장비 갈래">${GEAR_TABS.map((t) => button(t, 'shelf', { arg: t, pressed: tab === t })).join('')}</div>
      ${tab === '소모품' ? body : `<ul class="goods">${body}</ul>`}</div>`;
  }

  // 세로 세 칸 거래대. 수량은 판매 주문에서만 바꾸고 모든 매입처 합계가 함께 바뀐다.
  function market() {
    const stones = state.stones;
    const list = CK.buyers(state);
    const chosen = list.find((b) => b.id === view.buyer) || list[0];
    const base = list.find((b) => b.id === '협회').price;
    view.count = Math.min(Math.max(1, view.count), Math.max(1, stones));
    const count = stones ? view.count : 0;
    const diff = (n) => (n === 0 ? '-' : `${n > 0 ? '+' : '−'}${won(Math.abs(n))}`);
    const prices = list.map((b) => `<li class="quote"><header><strong>${b.id}</strong><span class="chips">${b.level ? chip(b.level, b.level === '단골' ? 'regular' : '') : ''}${b.kind === '협회' ? '' : chip(b.kind)}${chip(b.fixed ? '고정' : '변동')}</span></header>
        <b class="bignum sm">${won(b.price)}</b>${b.id === '협회' ? '' : `<span>협회 대비 ${diff(b.price - base)}</span>`}</li>`).join('');
    const orders = list.map((b) => button(
      `<span>${b.id}${b.level === '단골' ? ` ${chip('단골', 'regular')}` : ''}</span><b>${won(b.price * count)}</b>`, 'buyer', { arg: b.id, cls: 'buyerrow', pressed: b === chosen })).join('');
    const sum = chosen.price * count;
    const sale = state.sale
      ? `<p class="receipt" role="status">${state.sale.buyer} · ${state.sale.count}개 · 개당 ${won(state.sale.price)} · +${won(state.sale.total)}${state.sale.extra ? ` · 덤으로 ${esc(state.sale.extra)}` : ''}</p>` : '';
    return `<div class="trade">
      <section class="panel"><h2>보유 현황</h2>
        ${facts([
          ['거울석', `<span class="bignum">${stones}<small>개</small></span>`],
          ['잔액', won(state.money)],
          ['월급 합', won(CK.payroll(state))],
        ], 'list')}${sale}</section>
      <section class="panel"><h2>오늘 시세</h2><ul class="quotes">${prices}</ul></section>
      <section class="panel order"><h2>판매 주문</h2>
        <div class="stepper"><span>수량</span>
          ${button('−', 'count', { arg: -1, disabled: count <= 1, aria: '줄이기' })}<b>${count}</b>
          ${button('+', 'count', { arg: 1, disabled: count >= stones, aria: '늘리기' })}</div>
        ${orders}
        ${facts([
          ['판매 후 잔액', won(state.money + sum)],
          ['월급 차감 시', won(state.money + sum - CK.payroll(state))],
          ['남는 거울석', `${stones - count}개`],
        ], 'list')}
        ${button(stones ? `${chosen.id}에 ${count}개 판매` : '재고 없음', 'sell', { arg: chosen.id, cls: 'primary big', disabled: !stones })}
      </section></div>`;
  }

  function table(rows) {
    return `<div class="scroll"><table class="board"><thead><tr><th>순위</th><th>변동</th><th>척사단</th><th>점수</th><th>임무</th><th>진실</th><th>사망·실종</th></tr></thead><tbody>${rows.map((r) => {
      const move = r.delta > 0 ? `<span class="up">▲${r.delta}</span>` : r.delta < 0 ? `<span class="down">▼${-r.delta}</span>` : '<span class="none">-</span>';
      return `<tr class="${r.player ? 'mine' : ''}" data-rank="${r.rank}"><td>${r.rank}</td><td>${move}</td><td>${esc(r.name)}</td><td>${r.score}</td><td>${r.done}</td><td>${r.truths}</td><td>${r.dead}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  function board() {
    const home = CK.provinceOf(state.region);
    const province = view.province || home;
    const rows = CK.ranking(state, view.scope, province);
    const mine = rows.find((r) => r.player);
    const jumps = [...(mine ? [['내 척사단', mine.rank]] : []), ...[10, 30, 100].filter((n) => n <= rows.length).map((n) => [`${n}위`, n])];
    const scopes = `<div class="seg scopes" role="group" aria-label="순위 범위">${SCOPES.map((k) =>
      button(k === '도' ? '도 단위' : k === '전체' ? '전체 순위' : '전국 단위', 'scope', { arg: k, pressed: view.scope === k })).join('')}</div>`;
    const pick = view.scope === '도' ? `<select data-change="province" aria-label="도">${D.PROVINCES.map((p) =>
      `<option${p === province ? ' selected' : ''}>${p}</option>`).join('')}</select>` : '';
    return `<div class="column wide">${scopes}
      <div class="subbar jumps">${state.org === '협회' ? chip('순위 제외', 'home') : mine ? '' : chip(`순위 밖 · 올해 임무 ${state.tally.done}/${CK.RANK_MIN}`, 'warn')}${pick}${jumps.map(([label, n]) => button(label, 'jump', { arg: n })).join('')}</div>
      ${table(rows)}</div>`;
  }

  // 현재 시대의 소식은 거울실록 앱 안에서 본다. 2000년대는 종이 신문이다.
  function paper() {
    if (state.era === '현재') return `<div class="newsapp">${phone('')}</div>`;
    const issues = state.paper;
    let at = issues.findIndex((p) => p.day === view.issue);
    if (at < 0) at = issues.length - 1;
    const p = issues[at];
    const index = issues.map((x, i) => [x, i]).reverse().slice(0, 120).map(([x, i]) =>
      button(CK.textOf(x.day), 'issue', { arg: x.day, cls: 'small', pressed: i === at })).join('');
    const [head, ...rest] = p.articles;
    const cats = [...new Set(rest.map((a) => a.cat))];
    return `<div class="paperbox">
      <nav class="dates" aria-label="날짜">${index}</nav>
      <article class="page">
        <header>${button('<span aria-hidden="true">‹</span>', 'issue', { arg: issues[Math.max(0, at - 1)].day, disabled: at === 0, aria: '전날' })}
          <div><h2>척사 신문</h2><span>${CK.textOf(p.day)}</span></div>
          ${button('<span aria-hidden="true">›</span>', 'issue', { arg: issues[Math.min(issues.length - 1, at + 1)].day, disabled: at === issues.length - 1, aria: '다음 날' })}</header>
        <section class="lead"><span class="cat">${head.cat}</span><h3>${esc(head.title)}</h3><p>${esc(head.body)}</p></section>
        <div class="columns">${cats.map((cat) => `<section><h4 class="cat">${cat}</h4>${rest.filter((a) => a.cat === cat).map((a) => `<h5>${esc(a.title)}</h5><p>${esc(a.body)}</p>`).join('')}</section>`).join('')}</div>
        ${p.real ? `<aside class="real"><h4>${esc(p.real.title)}</h4><p>${esc(p.real.body)}</p></aside>` : ''}
      </article></div>`;
  }

  // 해마다 요약표를 두고 달마다 나눠 적는다.
  function chronicle() {
    const all = state.chronicle.map((c, i) => ({ ...c, i })).reverse();
    const years = [...new Set(all.map((c) => CK.dateOf(c.day).y))];
    const kinds = [...new Set(all.map((c) => c.kind))];
    const names = [...new Set(all.flatMap((c) => c.people))].sort((a, b) => a.localeCompare(b, 'ko'));
    const list = all.filter((c) => (!view.year || String(CK.dateOf(c.day).y) === view.year) &&
      (!view.kind || c.kind === view.kind) && (!view.who || c.people.includes(view.who)));
    const chosen = list.find((c) => c.i === view.entry) || list[0];
    const select = (key, label, options, format) =>
      `<select data-change="${key}" aria-label="${label}"><option value="">${label} 전체</option>${options.map((o) => `<option value="${esc(o)}"${String(view[key]) === String(o) ? ' selected' : ''}>${esc(format(o))}</option>`).join('')}</select>`;
    const people = (c) => c.people.slice(0, 3).join(', ') + (c.people.length > 3 ? ` 외 ${c.people.length - 3}` : '');
    const count = (items, test) => items.filter(test).length;
    const yearBlock = (y) => {
      const mine = list.filter((c) => CK.dateOf(c.day).y === y);
      const runs = mine.filter((c) => c.kind === '원정' && c.table);
      const won = count(runs, (c) => c.table.some(([k]) => k === '지킨 역사'));
      const months = [...new Set(mine.map((c) => CK.dateOf(c.day).m))];
      return `<section class="panel chronyear"><h2>${y}년</h2>
        ${rows2([[`${runs.length}번`, `${won}번`, `${runs.length - won}번`, `${count(mine, (c) => c.kind === '영입')}명`,
    `${count(mine, (c) => ['해고', '방출', '이탈'].includes(c.kind))}건`, `${count(mine, (c) => c.memorial)}번`]], ['원정', '성공', '실패·후퇴', '영입', '떠남', '추모'])}
        ${months.map((m) => `<h3>${m}월</h3><table class="grid-table chron"><tbody>${mine.filter((c) => CK.dateOf(c.day).m === m).map((c) =>
    `<tr class="${c.memorial ? 'memorial' : ''}"><td>${CK.dateOf(c.day).d}일</td><td>${chip(c.kind, c.memorial ? 'danger' : '')}</td>
      <th>${button(esc(c.title), 'entry', { arg: c.i, cls: 'link', pressed: c === chosen })}</th><td>${esc(people(c))}</td></tr>`).join('')}</tbody></table>`).join('')}
      </section>`;
    };
    const article = () => `<article class="panel selected"><h2>${esc(chosen.title)}</h2><div class="chips">${chip(CK.textOf(chosen.day))}${chip(chosen.kind)}</div>
      ${chosen.table ? `<table class="grid-table kv"><tbody>${chosen.table.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
        <details class="fold"><summary></summary>${paragraphs(chosen.lines)}</details>`
    : `${paragraphs(chosen.lines)}<div class="chips">${chosen.people.map((n) => chip(n)).join('')}</div>`}</article>`;
    return `<div class="subbar">${select('year', '해', years, (y) => `${y}년`)}${select('kind', '갈래', kinds, (k) => k)}${select('who', '단원', names, (n) => n)}</div>
      <div class="chronbox">
        <div class="chronlist">${[...new Set(list.map((c) => CK.dateOf(c.day).y))].map(yearBlock).join('') || '<p class="empty">해당하는 사건이 없습니다</p>'}</div>
        ${chosen ? article() : ''}
      </div>`;
  }

  // ── 설명서 ──
  manual.innerHTML = `<form method="dialog"><header><h2>설명서</h2><button type="submit">닫기</button></header></form>` + [
    ['진행', ['시대, 창단과 인수, 척사단 유형을 고른 뒤 문양과 본거지를 정합니다.', `후보 세 명 중 한 명씩 ${CK.DRAFT}명을 뽑습니다. 후보 다시 뽑기는 ${CK.RESETS}번입니다.`, '공고를 고르고 단원과 품목을 정해 진입합니다. 끝나면 보고서가 나옵니다.']],
    ['연력', ['한 해는 365일입니다. 마경 하나에 1일에서 7일이 걸립니다.', '위쪽의 하루 넘기기로 쉽니다. 신문은 날마다 한 호씩 나옵니다.', '거울석 시세는 협회만 고정이고 나머지는 날마다 바뀝니다. 다른 단의 실적도 날마다 쌓입니다.', '국내 대항전은 해마다 10월 1일, 국가 대항전은 한 해 끝에 열립니다. 2000년대의 국가 대항전은 다섯째 해부터입니다.']],
    ['단원', [`부상 중이거나 피로 ${CK.TIRED} 이상, 스트레스 ${CK.STRESSED} 이상이면 나가지 못합니다.`, '피로와 스트레스는 날이 지나며 풀리고, 하루를 쉬면 더 풀립니다.', '능력치는 마경을 하나 해결할 때마다 오르거나 내리거나 그대로이며, 결산에서 한 해 증감을 모아 보여 줍니다.', '강한 시대의 마경에서는 판정이 좋아집니다.', '민간인은 특성이나 본인 선택으로 역할을 맡고, 갈래가 다른 두 사람은 협업합니다.']],
    ['영입', ['영입 담당이 물색한 후보는 마감이 지나면 다른 단으로 갑니다.', '서류 지원은 신입이 조금 더 많고 다달이 바뀝니다.', '계약금은 그 단원의 열두 달치 월급입니다. 영입이 어긋나면 계약금은 나가지 않습니다.', '단원을 해고하면 월급 석 달치를 주고, 전체 사기가 3 떨어집니다.']],
    ['마경', [`방은 ${D.ROOMS.join(', ')} 순서입니다. 함정과 휴식은 일부 마경에만 있습니다.`, '진입하기 전에 단장의 한마디를 고릅니다. 파티 구성에 따라 반응이 다릅니다.', '둘째 방이 고전이나 실패면 강행, 후퇴, 되살린 유물 중에서 고릅니다.', '단서 앞에서 진실을 파헤칠지 임무만 끝낼지 고릅니다.', '실패한 마경은 사라지지 않고 게시판에 남아 다시 들어갈 수 있습니다. 지킨 소재는 60일 뒤에 다시 올라올 수 있습니다.', '혼자 들어가 돌아오지 못하면 사망입니다. 여럿이 들어가 못 온 사람은 시신을 거두면 사망, 못 거두면 실종입니다.']],
    ['거울석', ['협회는 고정가, 기업과 민간 매입처는 변동가입니다.', '협회 직속 단은 협회에만 팝니다.', '같은 곳에 자주 가면 안면을 트고 단골이 되어 값을 더 받습니다. 단골은 가끔 덤이나 소식을 줍니다.']],
    ['관계', ['같이 나가고 같이 고생하면 호흡이 쌓이고, 성격이 부딪치면 내려갑니다. 호흡은 판정에 더해지거나 빠집니다.']],
    ['파견과 시설', ['본 공략에 안 나가는 단원은 채집이나 조사에 보낼 수 있고, 하루에서 이레 뒤에 돌아와 보고서를 남깁니다.', '채집은 재료를 얻고, 조사는 마경 단서와 공략법을 알아냅니다. 공략법을 아는 마경은 판정이 좋아집니다.', '재료는 팔거나 시설을 짓는 데 씁니다. 많이 팔면 값이 내려갔다가 천천히 돌아옵니다.', '모자란 약재와 제작 재료는 상점 값으로 채워 지을 수 있습니다. 기록 조각은 팔지 않습니다.', '약제실은 보조계나 치유 단원, 실험실은 생산계나 정보계 단원이 있어야 씁니다.', '시설은 해마다 건물관리비가 늘어납니다.']],
    ['장비', ['붕대는 다친 단원의 부상 기간을 줄입니다. 단계가 높을수록 많이 줄입니다.', '전투 식량은 주먹밥(사기), 도시락(도핑), 음료수(버프)이며 한 번 나가면 고른 것을 하나씩 씁니다.', '2000년대의 첫해에는 1단계 소모품만 팝니다.', '맞춤복은 나가는 사람 수만큼 있어야 하며 같은 시대 마경의 판정을 올립니다.', '등롱은 함정을 알아챌 가능성을 높입니다.', '되살린 유물은 위기에서 한 번 쓰면 사라집니다.']],
    ['치료와 사기', ['부상은 병원이나 붕대로 한 번 치료해 남은 날을 줄입니다.', `사기는 ${CK.MORALE_MAX}에서 시작하며, 깎인 만큼 판정이 나빠집니다. 임무를 해내거나 시간이 지나면 돌아옵니다.`]],
    ['순위', [`한 해에 임무를 ${CK.RANK_MIN}번 해내야 순위표에 오릅니다. 협회 직속은 순위에서 빠집니다.`]],
    ['돈', ['원정마다 이동비와 치료비가 나가고, 품목을 들고 가면 수리비가 나갑니다. 사망, 실종, 중상에는 유족 보상·보험이 나갑니다.', '월급은 달마다 나갑니다. 해가 넘어갈 때 행정직원비용, 건물관리비, 협회 회비·세금이 나가고 남은 빚에는 이자가 붙습니다.', '후원, 대항전 상금, 목표 수당이 들어옵니다.', '기업은 거울석 목표를 넘긴 만큼 인센티브를 받고, 평가가 나쁘면 본사가 단원 방출을 요구합니다.']],
    ['해산', ['단원이 한 명도 남지 않으면 해산합니다.', '잇단 원정 다섯 번 안에 다섯 명 이상이 돌아오지 못하면 그해 결산에서 해산합니다.', '셋째 해부터는 결산 뒤 빚이 열두 달치 월급을 넘으면 파산합니다.', '2000년대의 민간인은 다섯째 해가 끝나면 척사로 남지 못합니다. 민간 모임은 그때 제도 정착으로 끝납니다.']],
  ].map(([title, lines]) => `<section><h3>${title}</h3><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul></section>`).join('');

  // ── 행동 ──
  const actions = {
    'set-era': (v) => {
      view.era = v;
      if (!CK.orgOptions(view.era, view.mode).some((o) => o.id === view.org)) view.org = '단장';
    },
    'set-mode': (v) => {
      view.mode = v;
      if (CK.orgOptions(view.era, view.mode).some((o) => o.id === view.org && o.blocked)) view.org = '단장';
    },
    'set-org': (v) => { view.org = v; },
    'intro-done': () => { view.intro = false; },
    'reroll-name': () => { view.name = randomName(); },
    start: () => {
      CK.chooseStart(state, { era: view.era, mode: view.mode, org: view.org, name: view.mode === '창단' ? view.name : view.acquired });
    },
    theme: (id) => {
      view.theme = id;
      try { localStorage.setItem(THEME_KEY, id); } catch (e) { /* 이번 화면에만 적용 */ }
    },
    menu: () => {
      view.menu = !view.menu;
      view.saved = '';
    },
    font: (id) => {
      view.font = id;
      try { localStorage.setItem(FONT_KEY, id); } catch (e) { /* 이번 화면에만 적용 */ }
    },
    slot: (n) => {
      view.slot = Number(n);
      view.saved = '';
    },
    'save-slot': () => saveSlot(),
    'load-slot': () => loadSlot(),
    export: () => exportFile(),
    manual: () => { view.menu = false; manual.showModal(); },
    back: () => goBack(),
    emblem: (arg) => {
      const [key, v] = arg.split(':');
      state.emblem = { ...state.emblem, [key]: v.startsWith('#') ? v : Number(v) };
    },
    'emblem-ok': () => CK.setEmblem(state, state.emblem),
    'region-pick': (r) => { view.region = r; },
    'region-ok': (r) => { CK.chooseRegion(state, r); view.candidate = 0; view.region = null; },
    candidate: (i) => { view.candidate = Number(i); },
    'reset-cand': () => { CK.resetCandidates(state); view.candidate = 0; },
    pick: (i) => {
      CK.pickCandidate(state, Number(i));
      view.candidate = 0;
      view.tab = '마경';
      view.trail = [];
      view.phone = '공고';
    },
    tabs: () => { view.menuTabs = !view.menuTabs; },
    tab: (t) => {
      if (t !== view.tab) view.trail.push(view.tab);
      view.tab = t;
      view.menuTabs = false;
      view.sheetOpen = false;
      view.notice = '';
      if (t === '신문') view.phone = '뉴스';
      if (t === '마경') view.phone = '공고';
    },
    'read-entry': (i) => {
      actions.tab('연대기');
      Object.assign(view, { entry: Number(i), year: '', kind: '', who: '' });
    },
    'pick-all': () => CK.pickAll(state),
    treat: (arg) => {
      const [id, how] = arg.split(':');
      CK.treat(state, Number(id), how);
    },
    fire: (id) => {
      view.firing = Number(id);
      view.detail = null;
    },
    'fire-cancel': () => { view.firing = null; },
    'fire-ok': (id) => {
      view.firing = null;
      view.roster = null;
      CK.fire(state, Number(id));
    },
    rest: () => { CK.rest(state); view.offersOpen = false; },
    skip: () => CK.restUntilReady(state),
    offer: (i) => { CK.chooseOffer(state, Number(i)); view.offersOpen = false; },
    offers: () => { view.offersOpen = true; },
    toggle: (id) => CK.togglePick(state, Number(id)),
    detail: (id) => { view.detail = Number(id); },
    sheet: () => { view.sheetOpen = !view.sheetOpen; },
    bandage: (d) => {
      const kit = bandageNow();
      const max = kit ? Math.min(state.gear.bandage[kit.id], picked().length) : 0;
      const now = Math.min(state.plan.items.bandage, max);
      CK.setPlan(state, { items: { ...state.plan.items, bandageId: kit && kit.id, bandage: Math.max(0, Math.min(max, now + Number(d))) } });
    },
    item: (key) => CK.setPlan(state, { items: { ...state.plan.items, [key]: !state.plan.items[key] } }),
    phone: (t) => {
      view.phone = t;
      view.offersOpen = true;
      if (t === '공고') view.tab = '마경';
    },
    frame: (hex) => {
      view.menu = true;
      keepFrame(hex);
    },
    ...picker.actions,
    shelf: (t) => { view.gearTab = t; },
    demand: (answer) => CK.answerDemand(state, answer === 'yes'),
    enter: () => {
      view.speaking = true;
      view.sheetOpen = false;
    },
    speech: (say) => {
      view.speaking = false;
      CK.startRun(state, { picked: picked(), speech: say });
    },
    'speech-cancel': () => { view.speaking = false; },
    chore: (arg) => {
      const [id, what] = arg.split(':');
      CK.setChore(state, Number(id), what);
    },
    dispatch: () => CK.dispatch(state),
    upgrade: (name) => CK.upgrade(state, name),
    'use-facility': (name) => CK.useFacility(state, name),
    'sell-material': (arg) => {
      const [name, n] = arg.split(':');
      CK.sellMaterial(state, name, Number(n));
    },
    scope: (k) => { view.scope = k; },
    advance: (choice) => CK.advanceRun(state, choice || undefined),
    report: () => CK.openReport(state),
    next: () => {
      CK.closeReport(state);
      Object.assign(view, { tab: '마경', trail: [], offersOpen: false, phone: '공고', notice: '' });
    },
    'next-year': () => {
      CK.closeSettle(state);
      Object.assign(view, { tab: '신문', trail: [], issue: null, phone: '뉴스' });
    },
    member: (id) => { view.roster = Number(id); },
    recruit: (key) => { view.notice = CK.recruit(state, Number(key)).text; },
    buy: (arg) => {
      const [key, what, count] = arg.split(':');
      CK.buyGear(state, key, what, Number(count || 1));
    },
    buyer: (id) => { view.buyer = id; },
    count: (d) => { view.count += Number(d); },
    sell: (id) => { CK.sellStones(state, id, view.count); view.count = 1; },
    jump: (n) => {
      view.jump = Number(n);
    },
    issue: (day) => { view.issue = Number(day); },
    entry: (i) => { view.entry = Number(i); },
  };

  function render() {
    const menuTop = bar.querySelector('.menu')?.scrollTop || 0;
    document.documentElement.dataset.theme = view.theme;
    document.documentElement.dataset.font = view.font;
    let body;
    try {
      renderBar();
      body = screens[state.screen]();
    } catch (e) {
      console.error(e);
      view.broken = true;
      state = fresh();
      renderBar();
      body = screens.start();
    }
    const errors = [
      view.broken ? '저장을 불러올 수 없어 새로 시작합니다.' : '',
      view.unsaved ? '이 브라우저에는 저장할 수 없습니다.' : '',
    ].filter(Boolean).map((t) => `<p class="error" role="alert">${t}</p>`).join('');
    app.innerHTML = errors + body;
    tintFrame();
    if (menuTop && bar.querySelector('.menu')) bar.querySelector('.menu').scrollTop = menuTop;
    document.body.dataset.screen = state.screen;
    document.body.dataset.tab = state.screen === 'map' ? view.tab : '';

    const m = view.detail !== null && state.members && state.members.find((x) => x.id === view.detail);
    if (m) {
      sheet.innerHTML = `<form method="dialog"><button type="submit">닫기</button></form>${detail(m, { condition: true })}`;
      if (!sheet.open) sheet.showModal();
    } else if (sheet.open) sheet.close();
    const popup = state.screen !== 'map' ? '' : view.speaking ? speechDialog() : view.firing !== null ? fireDialog() : '';
    if (popup) {
      speech.innerHTML = popup;
      if (!speech.open) speech.showModal();
    } else if (speech.open) speech.close();
    hideTip();
    syncHistory();
  }

  // 휴대폰 틀 그림은 어두운 회색 하나라, 고른 색으로 옮겨 칠한다. 흰색에 가까운 반사광은 남긴다.
  function tintFrame() {
    const hex = frameColor();
    const dark = 37 / 255;
    ['R', 'G', 'B'].forEach((channel, i) => {
      const target = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
      const slope = (1 - target) / (1 - dark);
      const node = document.querySelector(`#frametint feFunc${channel}`);
      node.setAttribute('slope', slope.toFixed(4));
      node.setAttribute('intercept', (1 - slope).toFixed(4));
    });
  }

  // ── 특성 말풍선 ──
  // 대화창 위에도 떠야 해서 popover 로 띄운다.
  function showTip(el) {
    const [good, bad] = D.TRAIT_EFFECTS[el.dataset.trait];
    tip.innerHTML = `<b>${esc(el.dataset.trait)}</b><p class="good">+ ${esc(good)}</p><p class="bad">− ${esc(bad)}</p>`;
    hideTip();
    tip.showPopover();
    const at = el.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    const left = Math.max(8, Math.min(at.left, document.documentElement.clientWidth - box.width - 8));
    const below = at.bottom + 6;
    tip.style.left = `${left}px`;
    tip.style.top = `${below + box.height > window.innerHeight ? Math.max(8, at.top - box.height - 6) : below}px`;
  }
  function hideTip() {
    if (tip.matches(':popover-open')) tip.hidePopover();
  }
  for (const [on, off] of [['mouseover', 'mouseout'], ['focusin', 'focusout']]) {
    document.addEventListener(on, (event) => {
      const el = event.target.closest && event.target.closest('[data-trait]');
      if (el) showTip(el);
    });
    document.addEventListener(off, (event) => {
      if (event.target.closest && event.target.closest('[data-trait]')) hideTip();
    });
  }
  window.addEventListener('scroll', hideTip, true);

  // 브라우저의 뒤로가기도 화면의 뒤로와 같게 움직인다.
  let pushed = false;
  function syncHistory() {
    if (canBack() && !pushed) {
      history.pushState({ ck: true }, '');
      pushed = true;
    }
  }
  window.addEventListener('popstate', () => {
    pushed = false;
    if (sheet.open || manual.open) {
      sheet.close();
      manual.close();
      view.detail = null;
    } else if (canBack()) {
      goBack();
      save();
    }
    render();
  });
  sheet.addEventListener('close', () => { view.detail = null; });
  speech.addEventListener('close', () => {
    view.speaking = false;
    view.firing = null;
  });

  function act(name, arg) {
    if (name === 'reset') {
      if (confirm('저장된 단이 지워집니다. 처음부터 시작할까요?')) reset();
      return;
    }
    const before = state.screen;
    const tab = view.tab;
    const logged = state.run ? state.run.log.length : 0;
    if (!['menu', 'theme', 'frame', 'font', 'slot', 'save-slot', 'export'].includes(name) && !name.startsWith('color-')) view.menu = false;
    const at = window.scrollY;
    if (!name.startsWith('color-')) picker.close();
    try {
      actions[name](arg);
    } catch (e) {
      console.error(e);
      alert(e.message);
      return;
    }
    view.broken = false;
    save();
    render();
    if (name === 'jump') {
      const row = app.querySelector(`.board tr[data-rank="${view.jump}"]`);
      if (row) row.scrollIntoView({ block: 'center' });
    } else if (before !== state.screen || name === 'pick' || tab !== view.tab) {
      window.scrollTo(0, 0);
    } else if (name === 'advance') {
      // 화면은 그대로 두고 기록 칸만 새 줄로 옮긴다.
      window.scrollTo(0, at);
      const log = app.querySelector('.log');
      if (log && state.run.log.length > logged) log.scrollTop = log.querySelectorAll('.entry')[logged].offsetTop;
    } else {
      const again = app.querySelector(`[data-act="${name}"][data-arg="${CSS.escape(arg)}"]:not(:disabled)`);
      if (again) again.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-act]');
    if (!el) {
      const closed = !event.target.closest('.picker') && picker.close();
      const menuClosed = view.menu && !event.target.closest('.menu');
      if (menuClosed) view.menu = false;
      if (closed || menuClosed) render();
      return;
    }
    if (el.disabled) return;
    act(el.dataset.act, el.dataset.arg);
  });

  // 지도 권역은 버튼이 아니므로 자판으로도 고를 수 있게 한다.
  document.addEventListener('keydown', (event) => {
    const el = event.target.closest && event.target.closest('g[data-act]');
    if (el && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      act(el.dataset.act, el.dataset.arg);
    }
  });

  picker.bind();

  document.addEventListener('change', (event) => {
    const key = event.target.dataset.change;
    if (!key) return;
    const { value } = event.target;
    if (['relic', 'bandageId', 'rice', 'lunch', 'drink'].includes(key)) CK.setPlan(state, { items: { ...state.plan.items, [key]: value || null } });
    else if (key === 'sort') CK.setPlan(state, { sort: value });
    else if (key === 'province') view.province = value;
    else {
      view[key] = value;
      view.entry = null;
    }
    save();
    render();
  });

  document.addEventListener('input', (event) => {
    if (event.target.id !== 'teamname') return;
    view.name = event.target.value;
    // 다시 그리면 입력 중인 자리가 튀므로 요약의 이름만 바꾼다.
    const out = app.querySelector('.summary .facts dd');
    if (out) out.textContent = view.name.trim() || '무작위';
  });

  render();
})();
