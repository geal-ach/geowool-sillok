const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/data.js');
require('../js/engine.js');
require('../js/camp.js');
require('../js/sheet.js');
require('../js/art.js');
require('../js/picker.js');
const CK = globalThis.CK;
const D = CK.data;

const ERAS = ['이천', '현재'];
const REGIONS = ['경기', '강원', '충청', '전라', '경상', '제주'];
const NO_ITEMS = { bandage: 0, bandageId: null, rice: null, lunch: null, drink: null, lantern: false, costume: false, relic: null };

function start({ seed = 1, era = '현재', org = '단장', mode = '창단' } = {}) {
  const s = CK.newGame(seed);
  CK.chooseStart(s, { era, mode, org, name: '새벽 척사단' });
  return s;
}

function begin(options = {}) {
  const s = start(options);
  CK.setEmblem(s, s.emblem);
  CK.chooseRegion(s, options.region || '경상');
  return s;
}

function draftAll(s, choose = () => 0) {
  while (s.screen === 'draft') CK.pickCandidate(s, choose(s));
}

function setup(options) {
  const s = begin(options);
  draftAll(s);
  return s;
}

const strongest = (s, cap) => CK.sortMembers(s, CK.available(s), '강한순').slice(0, cap).map((m) => m.id);

// 출전해서 끝까지 진행하고 보고서를 연다.
function sortie(s, { offer = 0, pick = (o) => o[0], ids, items = {} } = {}) {
  CK.chooseOffer(s, offer);
  CK.startRun(s, {
    picked: ids || strongest(s, s.offers[offer].cap),
    items: { ...NO_ITEMS, ...items },
  });
  let guard = 0;
  while (!s.run.done) {
    CK.advanceRun(s, s.run.pending ? pick(s.run.pending.options.map((o) => o.id)) : undefined);
    assert.ok(++guard < 40, '공략이 끝나지 않음');
  }
  CK.openReport(s);
}

function leave(s) {
  CK.closeReport(s);
  if (s.screen === 'settle' && !s.settlement.disbanded) settle(s);
}

function settle(s) {
  if (s.settlement.demand && s.settlement.demand.answer === null) CK.answerDemand(s, false);
  CK.closeSettle(s);
}

function step(s, pick) {
  if (s.screen !== 'map') return;
  if (!CK.available(s).length || !s.offers.length) return CK.rest(s);
  sortie(s, { offer: s.tally.runs % s.offers.length, pick });
  leave(s);
}

// 해가 한 번 넘어갈 때까지 진행한다.
function playYear(s, pick) {
  const year = CK.dateOf(s.day).y;
  let guard = 0;
  while (CK.dateOf(s.day).y === year) {
    if (s.screen === 'settle' && s.settlement.disbanded) return;
    if (s.screen === 'settle') settle(s);
    step(s, pick);
    assert.ok(++guard < 500, '해가 넘어가지 않음');
  }
  if (s.screen === 'settle' && !s.settlement.disbanded) settle(s);
}

const sum = (stats) => Object.values(stats).reduce((a, b) => a + b, 0);

function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') {
    // 내부 식별자와 출처 주소는 화면에 나오지 않는다.
    Object.entries(value).forEach(([k, v]) => !['id', 'cardId', 'theme', 'source', 'replica', 'hex', 'ground', 'ink'].includes(k) && strings(v, out));
  }
  return out;
}

// ── 자료 ──
test('척사 등급은 적급에서 자급까지', () => {
  assert.deepEqual(D.GRADES, ['적급', '주급', '황급', '녹급', '청급', '람급', '자급']);
});

test('소재 시대는 근대까지이고 접경 지역 6.25전쟁 소재는 남는다', () => {
  assert.deepEqual(D.ERAS, ['선사', '고조선과 삼국', '통일신라와 발해', '고려', '조선', '근대', '6.25전쟁', '설화']);
  for (const era of D.ERAS) assert.equal(D.CARDS.filter((c) => c.era === era).length, 3, era);
});

test('소재마다 목표, 단서, 함정, 부상 원인, 진실, 지킨 역사와 사라진 역사가 있다', () => {
  for (const c of D.CARDS) {
    assert.equal(c.rooms.length, 5, c.title);
    for (const key of ['goal', 'proof', 'truth', 'saved', 'lost']) assert.ok(c[key] && c[key].length > 10, `${c.title} ${key}`);
    assert.equal(c.harm.length, 5, c.title);
    for (const [cause, wound] of c.harm) assert.ok(cause.endsWith('다') && wound.length > 3, `${c.title} ${cause}`);
    for (const key of ['set', 'dodge', 'cause', 'wound']) assert.ok(c.trap[key], `${c.title} trap ${key}`);
    assert.ok(!c.rooms.includes(c.saved), c.title);
  }
  // 함정은 소재마다 다르다.
  assert.equal(new Set(D.CARDS.map((c) => c.trap.set)).size, D.CARDS.length);
});

test('표기: 운영 형태 이름, 상태칩 네 개, 정렬과 위험 이름', () => {
  assert.deepEqual(Object.values(D.ORGS).map((o) => o.label), ['개인 창단', '기업 운영', '협회 직속', '민간 모임', '정착민 창단']);
  for (const o of Object.values(D.ORGS)) assert.equal(o.tags.length, 4, o.label);
  assert.deepEqual(D.ORGS['민간'].tags, ['이능 없음', '직업 협업', '월급 적음', '시세 변동 큼']);
  assert.ok(D.ORGS['협회'].tags.includes('기업 후원 불가'));
  assert.deepEqual(D.ORGS['기업'].bad, ['월급 높음', '거울석 목표 압박', '본사 성과 평가']);
  for (const o of Object.values(D.ORGS)) {
    for (const t of [...(o.good || []), ...(o.bad || [])]) assert.ok(o.tags.includes(t), `${o.label} ${t}`);
    assert.ok(!(o.good || []).some((t) => (o.bad || []).includes(t)), o.label);
  }
  assert.deepEqual(CK.SORTS, ['강한순', '경험치순', '약한순', '시대 적합순']);
  assert.deepEqual(D.RISK_NAMES.slice(1), ['매우 쉬움', '쉬움', '보통', '어려움', '매우 어려움']);
  for (const text of strings(D)) assert.doesNotMatch(text, /대한외국인|전력(?!을)|단 유형|[\u4e00-\u9fff]/, text);
  const s = CK.newGame(1);
  assert.equal(CK.startPreview(s, { era: '현재', mode: '창단', org: '단장' }).tags[0], '단원 모두 이능력자');
  assert.ok(!CK.startPreview(s, { era: '이천', mode: '창단', org: '단장' }).tags.includes('단원 모두 이능력자'));
});

test('척사단 이름은 한국 역사와 우리말을 섞은 겹치지 않는 목록', () => {
  assert.ok(D.TEAM_NAMES.length >= 140);
  assert.equal(new Set(D.TEAM_NAMES).size, D.TEAM_NAMES.length);
  for (const name of ['미추홀의 아이들', '서라벌 척사단', '아사달 척사단', '한빛 척사단']) assert.ok(D.TEAM_NAMES.includes(name), name);
  for (const banned of ['청람', '백야', '무등']) assert.ok(!D.TEAM_NAMES.some((n) => n.includes(banned)), banned);
});

// ── 시작 ──
test('시작 자금은 인수 사정을 반영해도 삼억 이상이고 요약과 같다', () => {
  for (let seed = 1; seed <= 60; seed++) {
    for (const era of ERAS) {
      for (const mode of ['창단', '인수']) {
        for (const o of CK.orgOptions(era, mode).filter((x) => !x.blocked)) {
          const s = CK.newGame(seed);
          const preview = CK.startPreview(s, { era, mode, org: o.id });
          CK.chooseStart(s, { era, mode, org: o.id });
          assert.ok(s.money >= 30000, `${era} ${mode} ${o.id} ${s.money}`);
          assert.equal(preview.money, s.money);
          assert.equal(preview.case, s.case);
        }
      }
    }
  }
});

test('인수에서는 협회 직속 단을 못 고른다', () => {
  assert.equal(CK.orgOptions('현재', '인수').find((o) => o.id === '협회').blocked, true);
  assert.throws(() => CK.chooseStart(CK.newGame(1), { era: '현재', mode: '인수', org: '협회' }));
});

test('시작 다음은 문양, 본거지, 단원 뽑기 차례이고 인수 단은 이미 문양이 있다', () => {
  const s = start({ mode: '인수' });
  assert.equal(s.screen, 'emblem');
  assert.ok(s.emblem.frame >= 0 && s.emblem.motif >= 0 && s.emblem.edge >= 0);
  assert.notEqual(s.emblem.ground, s.emblem.ink);
  const emblem = { frame: 1, motif: 2, edge: 1, ground: '#121212', ink: '#e0c040', motifColor: '#e57373' };
  assert.throws(() => CK.setEmblem(s, { ...emblem, ink: '#121212' }));
  assert.throws(() => CK.setEmblem(s, { ...emblem, motifColor: '#121212' }));
  assert.throws(() => CK.setEmblem(s, { ...emblem, ground: 'red' }));
  assert.throws(() => CK.setEmblem(s, { ...emblem, frame: D.EMBLEM.frames.length }));
  CK.setEmblem(s, emblem);
  assert.equal(s.screen, 'region');
  assert.deepEqual(s.emblem, emblem);
  CK.chooseRegion(s, '제주');
  assert.equal(s.screen, 'draft');
  assert.throws(() => CK.setEmblem(s, s.emblem));
});

test('뒤로가기: 뽑기는 한 명씩 되돌리고 그때 후보가 그대로 돌아온다', () => {
  const s = begin({ seed: 3 });
  const first = JSON.stringify(s.draft.candidates);
  CK.pickCandidate(s, 1);
  CK.back(s);
  assert.equal(s.members.length, 0);
  assert.equal(JSON.stringify(s.draft.candidates), first);
  CK.back(s);
  assert.equal(s.screen, 'region');
  CK.chooseRegion(s, '경상');
  assert.equal(JSON.stringify(s.draft.candidates), first, '같은 본거지는 같은 후보');
  CK.back(s);
  CK.back(s);
  assert.equal(s.screen, 'emblem');
  CK.back(s);
  assert.equal(s.screen, 'start');
});

// ── 단원 ──
test('개인 창단은 현재 전원 이능력자, 2000년대는 민간과 섞인다. 민간 모임은 전원 민간', () => {
  let civil = 0;
  let gifted = 0;
  for (let seed = 1; seed <= 20; seed++) {
    assert.ok(setup({ seed }).members.every((m) => !m.civilian));
    for (const m of setup({ seed, era: '이천' }).members) m.civilian ? civil++ : gifted++;
    assert.ok(setup({ seed, era: '이천', org: '민간' }).members.every((m) => m.civilian && m.grade === null));
  }
  assert.ok(civil > 20 && gifted > civil);
});

test('후보 세 명 중 한 명은 공격 역할이다. 민간은 특성이나 본인 선택으로 정한다', () => {
  const attack = (list) => list.some(CK.isAttack);
  const by = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    for (const [era, org] of [['이천', '단장'], ['이천', '협회'], ['이천', '민간'], ['현재', '기업'], ['현재', '외국인']]) {
      const s = begin({ seed, era, org });
      while (s.screen === 'draft') {
        assert.ok(attack(s.draft.candidates), `${seed} ${org}`);
        if (s.draft.resets) CK.resetCandidates(s);
        assert.ok(attack(s.draft.candidates));
        for (const c of s.draft.candidates.filter((x) => x.civilian)) {
          assert.ok(D.ROLES.includes(c.role));
          if (c.roleBy === '특성') assert.ok(c.traits.some((t) => D.TRAIT_ROLE[t] === c.role));
          by.add(c.roleBy);
        }
        CK.pickCandidate(s, 0);
      }
      assert.ok(attack(s.market.applicants.slice(0, 3)));
    }
  }
  assert.deepEqual([...by].sort(), ['본인', '특성']);
});

test('리셋은 세 번', () => {
  const s = begin();
  for (let left = 2; left >= 0; left--) {
    CK.resetCandidates(s);
    assert.equal(s.draft.resets, left);
  }
  assert.throws(() => CK.resetCandidates(s));
});

test('북쪽에서 온 단원은 모든 단에 섞이고 정착민 과반에는 세지 않는다', () => {
  for (const [era, org] of [['이천', '단장'], ['이천', '민간'], ['현재', '기업'], ['현재', '협회'], ['현재', '외국인']]) {
    let north = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const m of setup({ seed, era, org }).members) {
        if (m.origin !== '북쪽') continue;
        north++;
        assert.equal(m.foreign, false);
      }
    }
    assert.ok(north > 0, `${era} ${org}`);
  }
});

test('정착민 척사단은 시작과 해가 바뀐 뒤에도 정착민이 과반', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const s = begin({ seed, org: '외국인', region: '경기' });
    draftAll(s, (st) => Math.max(0, st.draft.candidates.findIndex((c) => !c.foreign)));
    const foreign = () => CK.living(s).filter((m) => m.foreign).length;
    assert.ok(foreign() >= 5, 'seed ' + seed);
    s.members.filter((m) => m.foreign).slice(0, 4).forEach((m) => { m.dead = true; });
    s.day = CK.dayOf(2027, 12, 31);
    CK.rest(s);
    if (!s.settlement.disbanded) assert.ok(foreign() * 2 > CK.living(s).length, 'seed ' + seed);
  }
});

// ── 연력 ──
test('한 해는 365일이고 2월은 28일이다', () => {
  assert.equal(CK.DAYS_PER_YEAR, 365);
  assert.deepEqual(CK.dateOf(CK.dayOf(2000, 2, 28) + 1), { y: 2000, m: 3, d: 1 });
  assert.deepEqual(CK.dateOf(CK.dayOf(2000, 12, 31) + 1), { y: 2001, m: 1, d: 1 });
  assert.equal(CK.dayOf(2001, 1, 1) - CK.dayOf(2000, 1, 1), 365);
  assert.equal(CK.dateText({ y: 2001, m: 3, d: 5 }), '2001년 3월 5일');
});

test('마경은 하루에서 이레 걸리고 위험할수록 길다', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const s = setup({ seed });
    s.everRan = true;
    CK.rest(s);
    for (const o of s.offers) {
      assert.ok(o.days >= 1 && o.days <= 7, String(o.days));
      if (o.risk <= 2) assert.ok(o.days <= 2);
      if (o.risk === 5) assert.ok(o.days >= 5);
      seen.add(o.days);
    }
  }
  assert.equal(seen.size, 7);
});

test('진입하면 바로 첫 장면이 열린다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  CK.startRun(s, { picked: strongest(s, s.offers[0].cap) });
  assert.equal(s.screen, 'run');
  assert.ok(s.run.log.some((e) => e.room === '진입'));
});

test('귀환하면 걸린 날만큼 흐르고 지난 날짜마다 신문이 한 호씩 나온다', () => {
  const s = setup({ seed: 5 });
  const from = s.day;
  const days = s.offers[0].days;
  sortie(s);
  assert.equal(s.day, from + days);
  const issued = s.paper.map((p) => p.day);
  assert.equal(new Set(issued).size, issued.length);
  for (let d = from; d <= s.day; d++) assert.ok(issued.includes(d), `빠진 날 ${d - from}`);
  for (const p of s.paper) assert.ok(p.articles.length >= 1);
});

test('다섯 판이 지나도 끝나지 않고 날짜가 건너뛰지 않는다', () => {
  const s = setup({ seed: 2 });
  let gone = 0;
  const from = s.day;
  while (gone < 8) {
    if (!CK.available(s).length) {
      const before = s.day;
      CK.rest(s);
      assert.equal(s.day, before + 1);
      continue;
    }
    const before = s.day;
    const days = s.offers[0].days;
    sortie(s);
    assert.equal(s.day, before + days);
    CK.closeReport(s);
    assert.equal(s.screen, 'map');
    gone++;
  }
  assert.equal(CK.dateOf(s.day).y, CK.dateOf(from).y);
});

test('해가 넘어가면 결산과 급여가 한 번만 일어나고 넘긴 원정은 새해에 든다', () => {
  const s = setup({ seed: 8 });
  s.day = CK.dayOf(2027, 12, 31);
  s.tally.done = 3;
  const money = s.money;
  const pay = CK.payroll(s);
  sortie(s);
  assert.equal(CK.dateOf(s.day).y, 2028);
  assert.equal(s.settlement.year, 2027);
  assert.equal(s.settlement.payroll, pay);
  assert.equal(s.settlement.tally.done, 3);
  assert.equal(s.tally.runs, 1);
  const r = s.report;
  const t = s.settlement;
  const trip = r.treatment + r.repair + r.travel + r.comfort;
  assert.equal(t.costs.salary, pay);
  assert.equal(t.costs.total, t.costs.salary + t.costs.staff + t.costs.building + t.costs.dues);
  assert.equal(s.money, money - t.costs.total + t.sponsor + t.league.prize + t.bonus - trip);
  CK.closeReport(s);
  assert.equal(s.screen, 'settle');
  CK.closeSettle(s);
  assert.equal(s.screen, 'map');
  assert.throws(() => CK.closeSettle(s));
  const after = s.money;
  CK.rest(s);
  assert.equal(s.money, after, '급여를 두 번 내지 않는다');
  assert.equal(s.chronicle.filter((c) => c.kind === '결산').length, 1);
});

test('첫 두 해에는 파산하지 않고 셋째 해부터 파산한다', () => {
  const s = setup();
  for (const year of [2027, 2028]) {
    s.money = -10000000;
    s.day = CK.dayOf(year, 12, 31);
    CK.rest(s);
    assert.equal(s.settlement.disbanded, false, String(year));
    CK.closeSettle(s);
  }
  s.money = -10000000;
  s.day = CK.dayOf(2029, 12, 31);
  CK.rest(s);
  assert.equal(s.settlement.reason, '파산');
  assert.throws(() => CK.closeSettle(s));
});

test('민간 모임은 다섯 해를 마치면 활동을 끝낸다', () => {
  const s = setup({ era: '이천', org: '민간' });
  s.day = CK.dayOf(2004, 12, 31);
  CK.rest(s);
  assert.equal(s.settlement.reason, '제도 정착');
});

test('명성은 백, 사기는 열을 넘지 않는다', () => {
  const s = setup({ org: '기업' });
  CK.addFame(s, 1000);
  assert.equal(s.fame, 100);
  CK.addMorale(s, 99);
  assert.equal(s.morale, 10);
});

// ── 휴식과 부상 ──
test('부상은 날짜로 낫고 다 나을 때까지 들어갈 수 없다', () => {
  const s = setup();
  const m = s.members[0];
  m.injury = 3;
  m.traits = ['부상에도 무리함'];
  assert.ok(!CK.available(s).includes(m));
  CK.rest(s);
  CK.rest(s);
  assert.equal(CK.restReason(m), '부상');
  CK.rest(s);
  assert.equal(CK.restReason(m), null);
});

test('나간 단원은 쉬어야 하고 하루 쉬면 피로가 풀린다', () => {
  const s = setup({ seed: 4 });
  const goer = s.members[0];
  sortie(s, { ids: [goer.id] });
  CK.closeReport(s);
  if (goer.dead) return;
  assert.ok(goer.fatigue >= 60);
  assert.ok(s.report.resting.includes(goer.name));
  const tired = goer.fatigue;
  CK.rest(s);
  assert.ok(goer.fatigue < tired);
});

// ── 공고 ──
test('소재가 모자라도 공고가 멈추지 않고 사라진 역사는 곧장 돌아오지 않는다', () => {
  const s = setup({ seed: 6 });
  for (const c of D.CARDS) s.cards[c.id] = s.day + 3;
  CK.rest(s);
  assert.equal(s.offers.length, 0);
  CK.rest(s);
  CK.rest(s);
  assert.equal(s.offers.length, 3);
  // 둘만 남으면 둘만 낸다.
  for (const c of D.CARDS.slice(2)) s.cards[c.id] = s.day + 100;
  CK.rest(s);
  assert.equal(s.offers.length, 2);
});

test('실패한 마경은 게시판에 남고 성공한 소재는 예순 날 동안 빠진다', () => {
  let saved = false;
  let lost = false;
  for (let seed = 1; seed <= 80 && !(saved && lost); seed++) {
    const s = setup({ seed });
    const id = s.offers[0].cardId;
    sortie(s);
    const done = s.report.completed;
    if (!done) {
      lost = true;
      assert.ok(s.standing.some((o) => o.cardId === id));
    } else {
      saved = true;
      assert.equal(s.cards[id], s.day + 60);
    }
    CK.closeReport(s);
    if (s.screen !== 'map') continue;
    assert.equal(s.offers.some((o) => o.cardId === id), !done);
    CK.rest(s);
    if (s.screen === 'map') assert.equal(s.offers.some((o) => o.cardId === id), !done);
  }
  assert.ok(saved && lost);
});

test('첫 원정 전에는 매우 쉬움과 쉬움 마경만 올라온다', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const s = setup({ seed });
    for (let day = 0; day < 3; day++) {
      assert.ok(s.offers.every((o) => o.risk <= 2), 'seed ' + seed);
      CK.rest(s);
    }
  }
});

test('접경 지역은 6.25전쟁 소재가 더 자주 나온다', () => {
  const rate = (region) => {
    let war = 0;
    let all = 0;
    for (let seed = 1; seed <= 300; seed++) {
      for (const o of setup({ seed, region }).offers) {
        all++;
        if (o.era === '6.25전쟁') war++;
      }
    }
    return war / all;
  };
  assert.ok(rate('강원') > rate('전라') * 2);
  assert.ok(rate('경기') > rate('제주') * 2);
});

// ── 편성 ──
test('공고를 다시 골라도 편성, 정렬, 품목이 남는다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  CK.togglePick(s, s.members[0].id);
  CK.togglePick(s, s.members[1].id);
  CK.setPlan(s, { sort: '경험치순', items: { ...NO_ITEMS, bandage: 2 } });
  const before = JSON.stringify({ ...s.plan, offer: null });
  CK.chooseOffer(s, 1);
  assert.equal(s.plan.offer, 1);
  assert.equal(JSON.stringify({ ...s.plan, offer: null }), before);
});

test('정원을 넘거나 비었거나 쉬는 단원이 있으면 진입할 수 없다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  assert.throws(() => CK.startRun(s, { picked: [] }));
  assert.throws(() => CK.startRun(s, { picked: s.members.slice(0, s.offers[0].cap + 1).map((m) => m.id) }));
  s.members[0].injury = 5;
  assert.throws(() => CK.startRun(s, { picked: [s.members[0].id] }));
});

test('정렬 네 가지', () => {
  const s = setup({ seed: 11 });
  CK.chooseOffer(s, 0);
  const o = s.offers[0];
  const values = (key, of) => CK.sortMembers(s, s.members, key).map(of);
  const descending = (list) => list.every((v, i) => i === 0 || list[i - 1] >= v);
  assert.ok(descending(values('강한순', (m) => CK.power(m))));
  assert.ok(descending(values('약한순', (m) => -CK.power(m))));
  assert.ok(descending(values('경험치순', (m) => CK.xpGain(m, o.risk))));
  assert.ok(descending(values('시대 적합순', (m) => CK.fit(m, o.era))));
});

// ── 공략 결과 ──
test('부상에는 원인이 남고 로그, 보고서, 연대기가 같은 원인을 적는다', () => {
  let seen = 0;
  for (let seed = 1; seed <= 200 && seen < 8; seed++) {
    const s = setup({ seed });
    sortie(s, { pick: (o) => (o.includes('강행') ? '강행' : o[0]) });
    const log = s.run.log.flatMap((e) => e.lines).join('\n');
    for (const hurt of s.report.injured) {
      seen++;
      assert.ok(hurt.cause && hurt.days > 0, hurt.name);
      assert.ok(log.includes(hurt.cause), hurt.cause);
      assert.ok(s.chronicle.at(-1).lines.join('\n').includes(hurt.cause));
      assert.equal(s.members.find((m) => m.name === hurt.name).wound, hurt.cause);
    }
  }
  assert.ok(seen > 0);
});

test('실패하면 사라진 역사가, 성공하면 지킨 역사가 남고 네 조합이 모두 나온다', () => {
  const combos = new Set();
  for (let seed = 1; seed <= 400 && combos.size < 4; seed++) {
    const s = setup({ seed });
    const card = D.CARDS.find((c) => c.id === s.offers[0].cardId);
    sortie(s, { pick: (o) => (o.includes('강행') ? '강행' : o[0]) });
    const r = s.report;
    combos.add(`${r.completed}-${r.truthFound}`);
    assert.equal(r.history, r.completed ? card.saved : card.lost);
    const entry = s.chronicle.at(-1).lines.join('\n');
    assert.ok(entry.includes(r.history));
    const all = s.run.log.flatMap((e) => e.lines);
    if (!r.completed) assert.ok(!all.includes(card.saved) && !entry.includes(card.saved));
    assert.equal(all.includes(card.truth), r.truthFound);
    assert.equal(r.truth, r.truthFound ? card.truth : '밝히지 못했다.');
    assert.equal(r.proof, r.truthFound ? card.proof : '');
  }
  assert.equal(combos.size, 4);
});

test('후퇴하면 임무 실패로 같은 소실이 남는다', () => {
  let seen = false;
  for (let seed = 1; seed <= 200 && !seen; seed++) {
    const s = setup({ seed });
    const card = D.CARDS.find((c) => c.id === s.offers[0].cardId);
    sortie(s, { pick: (o) => (o.includes('후퇴') ? '후퇴' : o[0]) });
    if (!s.run.retreated) continue;
    seen = true;
    assert.equal(s.report.completed, false);
    assert.equal(s.report.history, card.lost);
  }
  assert.ok(seen);
});

test('연대기에는 출전한 단원 이름이 모두 남는다', () => {
  const s = setup();
  sortie(s);
  const entry = s.chronicle.at(-1);
  assert.deepEqual(entry.people, s.report.party);
  for (const name of s.report.party) assert.ok(entry.lines.join(' ').includes(name), name);
});

test('방 다섯 개가 순서대로 나오고 개입은 한두 번', () => {
  const counts = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const s = setup({ seed });
    let asked = 0;
    sortie(s, { pick: (o) => { asked++; return o.includes('강행') ? '강행' : o[0]; } });
    const rooms = s.run.log.filter((e) => e.kind === '방').map((e) => e.room);
    assert.deepEqual(rooms, D.ROOMS.slice(0, rooms.length));
    if (!s.run.wiped) {
      assert.equal(rooms.length, 5);
      counts.add(asked);
    }
  }
  assert.deepEqual([...counts].sort(), [1, 2]);
});

test('둘 이상 출전하면 같은 단원이 연달아 나서지 않는다', () => {
  let checked = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const s = setup({ seed });
    if (s.offers[0].cap < 3) continue;
    sortie(s, { pick: (o) => (o.includes('강행') ? '강행' : o[0]) });
    if (s.run.dead.length) continue;
    const actors = s.run.log.filter((e) => e.actor).map((e) => e.actor);
    for (let i = 1; i < actors.length; i++) assert.notEqual(actors[i], actors[i - 1], 'seed ' + seed);
    checked++;
  }
  assert.ok(checked > 10);
});

// ── 장비와 품목 ──
test('품목은 사서 가져가고 음료수는 피로를 덜고 쓰면 줄어든다', () => {
  const s = setup({ seed: 4 });
  const money = s.money;
  const had = s.gear.drink.음료1;
  CK.buyGear(s, 'drink', '음료1');
  assert.equal(s.gear.drink.음료1, had + 1);
  assert.equal(s.money, money - D.CONSUMABLES.drink.items[0].price);
  const t = JSON.parse(JSON.stringify(s));
  const id = s.members[0].id;
  sortie(s, { ids: [id] });
  sortie(t, { ids: [id], items: { drink: '음료1' } });
  assert.equal(t.gear.drink.음료1, had);
  if (!s.members[0].dead && !t.members[0].dead) assert.ok(t.members[0].fatigue < s.members[0].fatigue);
});

test('붕대는 다친 만큼만 쓰이고 회복 날짜를 줄인다', () => {
  let seen = false;
  for (let seed = 1; seed <= 300 && !seen; seed++) {
    const s = setup({ seed });
    const t = JSON.parse(JSON.stringify(s));
    const pick = (o) => (o.includes('강행') ? '강행' : o[0]);
    sortie(s, { pick });
    sortie(t, { pick, items: { bandage: 4, bandageId: '붕대1' } });
    if (!s.report.injured.length) continue;
    seen = true;
    const used = Math.min(4, t.report.injured.length);
    assert.equal(t.gear.bandage.붕대1, s.gear.bandage.붕대1 - used);
    assert.ok(t.report.injured[0].days < s.report.injured[0].days);
  }
  assert.ok(seen);
});

test('되살린 유물은 가져갔을 때만 쓸 수 있다', () => {
  let checked = 0;
  for (let seed = 1; seed <= 300 && checked < 2; seed++) {
    for (const bring of [false, true]) {
      const s = setup({ seed });
      s.relics = ['되살린 환도'];
      let options = null;
      sortie(s, {
        items: { relic: bring ? '되살린 환도' : null },
        pick: (o) => {
          if (o.includes('후퇴')) options = o;
          return o.includes('유물') ? '유물' : o[0];
        },
      });
      if (!options) continue;
      checked++;
      assert.equal(options.includes('유물'), bring);
      assert.equal(s.relics.length >= 1, !bring || s.report.gains.some((g) => g.startsWith('되살린')));
    }
  }
  assert.ok(checked >= 2);
});

// ── 거울석 ──
test('거울석은 한 건씩 팔고 재고가 없으면 팔 수 없다', () => {
  const s = setup();
  assert.throws(() => CK.sellStones(s, '협회', 1));
  s.stones = 3;
  const price = CK.buyers(s).find((b) => b.id === '남문 수집가').price;
  const before = s.money;
  CK.sellStones(s, '남문 수집가', 2);
  assert.equal(s.money, before + price * 2);
  assert.deepEqual(s.sale, { buyer: '남문 수집가', count: 2, price, total: price * 2, extra: '' });
  const civil = setup({ era: '이천', org: '민간' });
  assert.equal(CK.buyers(civil).length, 4);
  assert.equal(CK.buyers(civil)[0].price, 6000, '협회 우대는 없다');
});

// ── 신문 ──
test('2000년대 실제 사건은 그 날짜 지면에만 실리고 수치를 바꾸지 않는다', () => {
  assert.ok(D.EVENTS.length >= 8);
  for (const e of D.EVENTS) assert.ok(e.y >= 2000 && e.y <= 2009 && e.source.startsWith('https://'), e.title);
  const s = setup({ era: '이천' });
  const e = D.EVENTS[0];
  s.day = CK.dayOf(e.y, e.m, e.d) - 1;
  const snapshot = [s.money, s.morale, s.fame, JSON.stringify(s.prices)];
  CK.rest(s);
  assert.equal(s.paper.at(-1).real.title, e.title);
  assert.deepEqual([s.money, s.morale, s.fame], snapshot.slice(0, 3));
  const t = setup({ era: '현재' });
  for (let i = 0; i < 30; i++) CK.rest(t);
  assert.ok(t.paper.every((p) => !p.real));
});

test('평범한 날에 같은 머리기사가 연달아 실리지 않는다', () => {
  const s = setup();
  for (let i = 0; i < 40; i++) CK.rest(s);
  const heads = s.paper.slice(1).map((p) => p.articles[0].title);
  for (let i = 1; i < heads.length; i++) assert.notEqual(heads[i], heads[i - 1], heads[i]);
});

// ── 순위와 유형 ──
test('순위표는 백 단이고 협회 직속 단은 빠진다', () => {
  const s = setup();
  s.tally.done = CK.RANK_MIN;
  assert.equal(CK.ranking(s).length, 100);
  assert.equal(CK.ranking(s).filter((r) => r.player).length, 1);
  const a = setup({ org: '협회' });
  assert.equal(CK.ranking(a).length, 100);
  assert.equal(CK.playerRank(a), null);
});

test('협회 직속과 개인 창단은 원정에서 더 자라고 협회는 후원이 없다', () => {
  const growth = (org) => {
    let gained = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const s = setup({ seed, org });
      s.members.forEach((m) => { m.potential = 119; m.injury = 0; });
      const ids = s.members.slice(0, s.offers[0].cap).map((m) => m.id);
      const of = () => ids.reduce((n, id) => n + sum(s.members.find((m) => m.id === id).stats), 0);
      const before = of();
      sortie(s, { ids });
      gained += of() - before;
    }
    return gained;
  };
  assert.ok(growth('단장') > growth('기업'));
  assert.ok(growth('협회') > growth('기업'));
  const s = setup({ org: '협회' });
  s.day = CK.dayOf(2027, 12, 31);
  CK.rest(s);
  assert.equal(s.settlement.sponsor, 0);
});

test('결산의 성장은 원정마다 쌓인 증감을 모은 것이다', () => {
  const s = setup({ seed: 2 });
  s.members[0].delta = 2;
  s.members[1].delta = -1;
  const before = sum(s.members[0].stats);
  s.day = CK.dayOf(2027, 12, 31);
  CK.rest(s);
  assert.deepEqual(s.settlement.grown, [{ name: s.members[0].name, gain: 2 }, { name: s.members[1].name, gain: -1 }]);
  assert.equal(sum(s.members[0].stats), before, '결산 때 한꺼번에 오르지 않는다');
  assert.ok(s.members.every((m) => m.delta === 0));
});

test('영입은 물색 후보와 서류 지원으로 나뉘고 실패하면 돈이 들지 않는다', () => {
  const seen = { ok: false, no: false };
  for (let seed = 1; seed <= 60; seed++) {
    const s = setup({ seed, org: '기업' });
    assert.equal(s.market.scouted.length, 2);
    assert.equal(s.market.applicants.length, 4);
    for (const c of s.market.scouted) assert.ok(c.deadline >= s.day + 10 && c.deadline <= s.day + 25);
    s.money = 10000000;
    const c = s.market.scouted[0];
    const result = CK.recruit(s, c.key);
    assert.ok(!s.market.scouted.some((x) => x.key === c.key));
    if (result.ok) {
      seen.ok = true;
      assert.equal(s.members.length, 10);
      assert.deepEqual(s.chronicle.at(-1).people, [c.name]);
    } else {
      seen.no = true;
      assert.equal(s.money, 10000000);
      assert.equal(s.members.length, 9);
      assert.ok(result.text.includes('본사 결재'));
    }
  }
  assert.ok(seen.ok && seen.no);
});

test('물색 후보는 마감을 넘기면 다른 단으로 간다', () => {
  const s = setup();
  const keys = s.market.scouted.map((c) => c.key);
  for (let i = 0; i < 26; i++) CK.rest(s);
  assert.ok(!s.market.scouted.some((c) => keys.includes(c.key)));
  assert.ok(s.paper.some((p) => p.articles.some((a) => a.title.includes('다른 단으로'))));
});

test('혼자 들어가 못 돌아오면 사망, 여럿 중에서는 실종이 생긴다', () => {
  const fates = { solo: new Set(), wiped: new Set(), some: new Set() };
  for (let seed = 1; seed <= 6000 && !(fates.solo.size && fates.wiped.size && fates.some.size === 2); seed++) {
    const s = setup({ seed });
    const solo = seed % 2 === 0;
    Object.assign(s.offers[0], { risk: 5, days: 5, cap: 6 });
    const ids = s.members.slice(0, solo ? 1 : 2).map((m) => m.id); // 3인 전멸은 천 판에 한 번꼴이라 2인으로 본다
    sortie(s, { ids, pick: (o) => (o.includes('강행') ? '강행' : o[0]) });
    const gone = s.members.filter((m) => m.dead);
    for (const m of gone) (solo ? fates.solo : s.run.wiped ? fates.wiped : fates.some).add(m.fate);
    assert.equal(s.report.dead.length + s.report.missing.length, gone.length);
    assert.equal(s.tally.dead + s.tally.missing, gone.length);
  }
  assert.deepEqual([...fates.solo], ['사망']);
  assert.deepEqual([...fates.wiped], ['실종']);
  assert.deepEqual([...fates.some].sort(), ['사망', '실종']);
});

test('기업 운영은 목표를 못 채우면 방출을 요구하고, 답해야 넘어간다', () => {
  for (const accept of [true, false]) {
    const s = setup({ seed: 3, org: '기업' });
    s.day = CK.dayOf(2027, 12, 31);
    CK.rest(s);
    const d = s.settlement.demand;
    assert.ok(d && d.cut >= 5000);
    const weakest = Math.min(...CK.living(s).map(CK.power));
    assert.equal(CK.power(s.members.find((m) => m.id === d.id)), weakest);
    assert.throws(() => CK.closeSettle(s));
    const [money, morale] = [s.money, s.morale];
    CK.answerDemand(s, accept);
    assert.equal(CK.living(s).some((m) => m.id === d.id), !accept);
    assert.equal(s.money, accept ? money : money - d.cut);
    assert.equal(s.morale, accept ? morale - 1 : morale);
    CK.closeSettle(s);
  }
});

test('다섯째 해가 끝나면 개인 창단의 민간 단원은 떠나고 국가 대항전이 시작된다', () => {
  const s = setup({ seed: 4, era: '이천' });
  s.members[0].civilian = true;
  s.members[0].level = 2;
  s.day = CK.dayOf(2003, 12, 31);
  CK.rest(s);
  assert.equal(s.settlement.league, null);
  settle(s);
  s.money = 100000;
  s.day = CK.dayOf(2004, 12, 31);
  CK.rest(s);
  assert.ok(s.settlement.league);
  assert.ok(CK.living(s).every((m) => !m.civilian));
  assert.ok(s.members.find((m) => m.id === s.members[0].id).left);
  settle(s);
  for (let i = 0; i < 40; i++) CK.rest(s);
  assert.ok(s.market.applicants.every((c) => !c.civilian));
});

test('국내 대항전은 첫 해부터 해마다 10월 1일에 열린다', () => {
  const s = setup({ seed: 5, era: '이천' });
  s.day = CK.dayOf(2000, 9, 30);
  CK.rest(s);
  assert.equal(s.domestic.year, 2000);
  assert.equal(s.chronicle.filter((c) => c.kind === '대항전').length, 1);
  CK.rest(s);
  assert.equal(s.chronicle.filter((c) => c.kind === '대항전').length, 1);
});

test('이동비는 멀수록 비싸고 바다를 건너면 가장 비싸다', () => {
  const s = setup({ region: '경기' });
  const cost = (region) => CK.travelCost(s, { region }, 4);
  assert.ok(cost('경기') < cost('강원') && cost('강원') < cost('전라') && cost('전라') < cost('제주'));
});

test('공략 중에 체력과 정신력이 깎인다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  const ids = strongest(s, s.offers[0].cap);
  CK.startRun(s, { picked: ids });
  for (const id of ids) {
    assert.ok(s.run.vitals[id].hp < 100);
    assert.ok(s.run.vitals[id].mp < 100);
  }
});

test('직업 협업은 갈래가 다른 민간 단원이 있을 때만 생긴다', () => {
  let found = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = setup({ seed, era: '이천', org: '민간' });
    CK.chooseOffer(s, 0);
    CK.startRun(s, { picked: strongest(s, s.offers[0].cap) });
    found += s.run.collabs.length;
    const t = setup({ seed });
    CK.chooseOffer(t, 0);
    CK.startRun(t, { picked: strongest(t, t.offers[0].cap) });
    assert.equal(t.run.collabs.length, 0);
  }
  assert.ok(found > 10);
});

test('순위 점수는 진실이 임무 완료보다 무겁고 사상자는 감산', () => {
  for (let risk = 1; risk <= 5; risk++) {
    const none = CK.score({ completed: false, truthFound: false, risk, dead: 0, injured: 0 });
    const done = CK.score({ completed: true, truthFound: false, risk, dead: 0, injured: 0 });
    const truth = CK.score({ completed: false, truthFound: true, risk, dead: 0, injured: 0 });
    assert.ok(truth > done && done > none);
    assert.ok(CK.score({ completed: true, truthFound: false, risk, dead: 1, injured: 0 }) < done);
  }
});

// ── 전체 흐름 ──
test('모든 시대, 유형, 본거지, 방식으로 한 해를 넘긴다', () => {
  let seed = 100;
  for (const era of ERAS) {
    for (const region of REGIONS) {
      for (const mode of ['창단', '인수']) {
        for (const org of CK.orgOptions(era, mode).filter((o) => !o.blocked)) {
          const s = setup({ seed: seed++, era, org: org.id, region, mode });
          playYear(s, (o) => o[seed % o.length]);
          assert.ok(s.settlement.summary.length > 0);
          assert.equal(s.chronicle.filter((c) => c.kind === '결산').length, 1);
        }
      }
    }
  }
});

test('저장했다 불러와도 같은 결과가 이어진다', () => {
  const a = setup({ seed: 9 });
  const b = JSON.parse(JSON.stringify(a));
  playYear(a);
  playYear(b);
  assert.deepEqual(a, b);
});

test('자료와 생성 문장에 로마자, 천둥, 우레, 소설 인물이 없고 빈 자리가 없다', () => {
  const all = [];
  for (let seed = 1; seed <= 16; seed++) {
    const era = ERAS[seed % 2];
    const org = seed % 3 === 0 ? (era === '이천' ? '민간' : '외국인') : '단장';
    const s = setup({ seed, mode: seed % 2 ? '인수' : '창단', era, org });
    playYear(s);
    strings([s.members, s.chronicle, s.report, s.teams, s.settlement, s.run, s.paper]).forEach((t) => all.push(t));
  }
  for (const text of [...strings(D), ...all]) {
    assert.doesNotMatch(text, /[A-Za-z]/, text);
    assert.doesNotMatch(text, /천둥|우레|서날쇠|이레와|세로와/, text);
  }
  for (const text of all) assert.doesNotMatch(text, /undefined|NaN|null|\{/, text);
});

test('조사와 돈 표기', () => {
  assert.equal(CK.josa('박지수', '이', '가'), '박지수가');
  assert.equal(CK.josa('서울', '으로', '로'), '서울로');
  assert.equal(CK.money(36000), '3억 6,000만');
  assert.equal(CK.money(-16000), '빚 1억 6,000만');
  assert.equal(CK.money(0), '0원');
});

test('해를 넘기는 원정에서 전원이 쓰러져도 결산은 한 번이다', () => {
  let seen = 0;
  for (let seed = 1; seed <= 3000 && seen < 3; seed++) {
    const s = setup({ seed });
    s.members = s.members.slice(0, 1);
    s.day = CK.dayOf(CK.dateOf(s.day).y, 12, 31);
    Object.assign(s.offers[0], { risk: 5, days: 5, cap: 1 });
    CK.chooseOffer(s, 0);
    CK.startRun(s, { picked: [s.members[0].id] });
    while (!s.run.done) {
      const p = s.run.pending;
      CK.advanceRun(s, p ? (p.type === '위기' ? '강행' : '진실을 파헤친다') : undefined);
    }
    if (!s.run.wiped) continue;
    seen++;
    assert.equal(s.chronicle.filter((c) => c.kind === '결산').length, 1);
    assert.equal(s.settlement.disbanded, true);
    assert.equal(s.settlement.reason, '인원 부족');
  }
  assert.equal(seen, 3);
});

test('한 번도 출전하지 않은 해에는 사망자 없음 목표를 달성하지 않는다', () => {
  const s = setup({ seed: 5, era: '이천', org: '민간' });
  s.day = CK.dayOf(CK.dateOf(s.day).y, 12, 31);
  CK.rest(s);
  assert.equal(s.settlement.goals.find((g) => g.text === '사망자 없음').met, false);
  assert.equal(s.settlement.bonus, 0);
});

test('민간 모임의 사기는 진실을 예순 건 밝힐 때마다 하나 오른다', () => {
  const gained = (before) => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = setup({ seed, era: '이천', org: '민간' });
      s.truthCount = before;
      s.morale = 7;
      const morale = s.morale;
      CK.chooseOffer(s, 0);
      CK.startRun(s, { picked: [CK.available(s)[0].id] });
      while (!s.run.done) {
        const p = s.run.pending;
        CK.advanceRun(s, p ? (p.type === '위기' ? '강행' : '진실을 파헤친다') : undefined);
      }
      if (s.run.truthFound) return s.morale - morale;
    }
    throw new Error('진실을 밝힌 공략이 없다');
  };
  // 임무를 해낸 몫은 둘에 똑같이 붙는다.
  assert.equal(gained(59) - gained(0), 1);
});

// ── 그림 ──
test('문양은 시트 조각으로 그리고 조합마다 그림 자리가 틀 안에 있다', () => {
  assert.equal(CK.sheet.frames.length, D.EMBLEM.frames.length);
  assert.equal(CK.sheet.motifs.length, D.EMBLEM.motifs.length);
  for (let frame = 0; frame < D.EMBLEM.frames.length; frame++) {
    for (let motif = 0; motif < D.EMBLEM.motifs.length; motif++) {
      const box = CK.art.motifBox(frame, motif);
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.d <= 100 && box.y + box.d <= 100, `${frame}/${motif}`);
      // 로고가 너무 작아지지 않는다: 그림은 틀 조각의 4분의 1보다 크다
      assert.ok(box.d >= 25, `${frame}/${motif} ${box.d}`);
      const html = CK.art.emblem({ frame, motif, edge: 0, ground: '#121212', ink: '#e0c040' });
      assert.ok(html.includes(`e-line${frame}"`) && html.includes(`e-motif${motif}"`));
      assert.ok(!html.includes('e-ring'));
    }
    const double = CK.art.emblem({ frame, motif: 0, edge: 1, ground: '#121212', ink: '#e0c040' });
    assert.ok(double.includes(`e-ring${frame}"`) && double.includes(`e-wide${frame}"`));
  }
  const css = CK.art.maskCss();
  assert.equal(css.match(/data:image\/png/g).length, (10 * 4 + 18) * 2);
});

test('마경 탑뷰: 시대마다 배경, 방 다섯, 말, 틀이 있고 소재마다 물건이 하나 있다', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const has = (file) => fs.existsSync(path.join(__dirname, '..', file));
  for (const card of D.CARDS) {
    const map = CK.art.MAPS[card.era];
    assert.ok(map && has(map.file), card.era);
    assert.equal(map.rooms.length, D.ROOMS.length);
    assert.ok(has(`assets/items/${CK.art.ITEMS[card.id]}.png`), card.id);
    assert.ok(has(CK.art.TOKENS[card.era].file), `${card.era} 말`);
    assert.ok(has(CK.art.FRAMES[card.era].file), `${card.era} 틀`);
  }
  assert.equal(new Set(Object.values(CK.art.TOKENS).map((t) => t.file)).size, 7);
  assert.equal(new Set(Object.values(CK.art.FRAMES).map((f) => f.file)).size, 7);
  assert.ok(has('assets/items/chest.png'));
});

test('색 고르기: hex를 읽고 HSL로 옮겼다가 그대로 돌아온다', () => {
  const C = CK.color;
  assert.equal(C.parseHex('E0C040'), '#e0c040');
  assert.equal(C.parseHex('#abc'), '#aabbcc');
  assert.equal(C.parseHex('#e0c04'), null);
  for (const hex of [...D.PALETTE.map((c) => c.hex), '#000000', '#ffffff', '#808080']) {
    assert.equal(C.rgbToHex(C.hslToRgb(C.rgbToHsl(C.hexToRgb(hex)))), hex);
  }
});

test('색 고르기: 최근 색은 앞에 쌓이고 즐겨찾기는 여덟 칸이다', () => {
  const C = CK.color;
  let memory = C.readMemory(null);
  assert.deepEqual(memory.recent, []);
  assert.deepEqual(memory.favorites, Array(8).fill(null));
  for (let i = 0; i < 10; i += 1) memory = C.remember(memory, `#00000${i}`);
  assert.equal(memory.recent.length, 8);
  assert.equal(memory.recent[0], '#000009');
  // 직접 고르는 동안 바로 앞에 고른 색은 바꿔 넣는다
  memory = C.remember(memory, '#111111', '#000009');
  assert.ok(!memory.recent.includes('#000009'));
  memory = C.setFavorite(memory, 2, '#111111');
  assert.equal(memory.favorites[2], '#111111');
  assert.equal(C.readMemory(JSON.stringify(memory)).favorites[2], '#111111');
  assert.deepEqual(C.readMemory('{"recent":["red"],"favorites":["x"]}'), C.readMemory(null));
});
