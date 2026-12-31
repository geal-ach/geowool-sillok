// 관계, 단장의 한마디, 파견, 시설과 재료, 매입처, 순위, 섬, 특성, 단원 기록.
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['data', 'engine', 'camp', 'sheet', 'art']) require(`../js/${f}.js`);
const CK = globalThis.CK;
const D = CK.data;

const NO_ITEMS = { bandage: 0, bandageId: null, rice: null, lunch: null, drink: null, lantern: false, costume: false, relic: null };

function setup({ seed = 1, era = '현재', org = '단장', mode = '창단', region = '경상' } = {}) {
  const s = CK.newGame(seed);
  CK.chooseStart(s, { era, mode, org, name: '새벽 척사단' });
  CK.setEmblem(s, s.emblem);
  CK.chooseRegion(s, region);
  while (s.screen === 'draft') CK.pickCandidate(s, 0);
  return s;
}

function run(s, { ids, speech, items = {}, pick = (o) => (o.includes('강행') ? '강행' : o[0]) } = {}) {
  CK.chooseOffer(s, 0);
  CK.startRun(s, {
    picked: ids || CK.available(s).slice(0, s.offers[0].cap).map((m) => m.id),
    items: { ...NO_ITEMS, ...items },
    speech,
  });
  while (!s.run.done) CK.advanceRun(s, s.run.pending ? pick(s.run.pending.options.map((o) => o.id)) : undefined);
  CK.openReport(s);
}

const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));

// ── 관계 ──
test('첫 창단은 관계 없이 시작하고 인수한 단은 이미 관계가 있다', () => {
  assert.deepEqual(setup().bonds, {});
  assert.ok(Object.keys(setup({ mode: '인수' }).bonds).length > 0);
});

test('같이 공략하면 호흡이 쌓이고, 성격이 안 맞으면 내려간다', () => {
  const calm = setup({ seed: 2 });
  const rash = setup({ seed: 2 });
  for (const [s, traits] of [[calm, [['침착함'], ['침착함']]], [rash, [['침착함'], ['성급함']]]]) {
    s.members[0].traits = traits[0];
    s.members[1].traits = traits[1];
    s.offers[0].cap = 2;
    s.offers[0].risk = 1;
  }
  const ids = calm.members.slice(0, 2).map((m) => m.id);
  run(calm, { ids });
  run(rash, { ids });
  const alive = (s) => ids.every((id) => !s.members.find((m) => m.id === id).dead);
  assert.ok(alive(calm) && alive(rash));
  assert.ok(CK.bond(calm, ...ids) > 0);
  assert.ok(CK.bond(rash, ...ids) < CK.bond(calm, ...ids));
  assert.equal(CK.bondsOf(calm, ids[0])[0].id, ids[1]);
});

test('호흡은 판정 보정이 되고 0.8 을 넘지 않는다', () => {
  const s = setup();
  const ids = s.members.slice(0, 4).map((m) => m.id);
  assert.equal(CK.bondBonus(s, ids), 0);
  for (const [a, b] of pairs(ids)) CK.addBond(s, a, b, 100);
  assert.equal(CK.bondBonus(s, ids), 0.8);
  for (const [a, b] of pairs(ids)) CK.addBond(s, a, b, -100);
  assert.equal(CK.bondBonus(s, ids), -0.8);
  assert.equal(CK.bondBonus(s, ids.slice(0, 1)), 0);
});

test('휴게실이 없어도 본거지에서 자주 마주치면 사이가 생긴다', () => {
  const s = setup({ seed: 12 });
  for (let i = 0; i < 100 && s.screen === 'map'; i++) CK.rest(s);
  assert.equal(s.facilities['휴게실'], 0);
  assert.ok(Object.keys(s.bonds).length > 0);
});

test('휴게실은 본거지의 갈등을 푼다', () => {
  const s = setup();
  const [a, b] = [s.members[0].id, s.members[1].id];
  CK.addBond(s, a, b, -8);
  s.facilities['휴게실'] = 3;
  for (let i = 0; i < 200; i++) CK.rest(s);
  assert.ok(CK.bond(s, a, b) > -8);
});

// ── 단장의 한마디 ──
test('노련한 단원이 있으면 북돋기와 안전하게 가기는 사기를 깎는다', () => {
  for (const speech of ['북돋기', '안전하게 가기']) {
    const s = setup({ seed: 3 });
    s.members[0].career = 7;
    const morale = s.morale;
    CK.chooseOffer(s, 0);
    CK.startRun(s, { picked: [s.members[0].id], speech });
    assert.equal(s.morale, morale - 1, speech);
  }
});

test('신입만 있는 파티는 북돋기에 기운이 나고 맡기면 부담을 느낀다', () => {
  const rookie = (s) => { Object.assign(s.members[0], { career: 0, sorties: 0, stress: 0, traits: [] }); return [s.members[0].id]; };
  const a = setup({ seed: 3 });
  let ids = rookie(a);
  const morale = a.morale;
  CK.chooseOffer(a, 0);
  CK.startRun(a, { picked: ids, speech: '북돋기' });
  assert.equal(a.morale, morale);
  assert.equal(a.run.spirit, 1);
  const b = setup({ seed: 3 });
  ids = rookie(b);
  CK.chooseOffer(b, 0);
  CK.startRun(b, { picked: ids, speech: '맡긴다' });
  assert.equal(b.members[0].stress, 10);
});

// ── 특성 ──
test('특성마다 좋은 점과 나쁜 점이 있다', () => {
  for (const trait of Object.keys(D.TRAITS)) {
    const [good, bad] = D.TRAIT_EFFECTS[trait];
    assert.ok(good && bad, trait);
  }
});

test('진실에 집착하는 단원은 진실 없이 돌아오면 사기가 떨어진다', () => {
  const s = setup({ seed: 5 });
  s.members[0].traits = ['진실에 집착함'];
  s.offers[0].risk = 1;
  const morale = s.morale;
  run(s, { ids: [s.members[0].id], pick: (o) => (o.includes('임무만 끝낸다') ? '임무만 끝낸다' : o.includes('강행') ? '강행' : o[0]) });
  if (!s.members[0].dead) assert.equal(s.morale, morale - 1);
});

test('돈에 밝으면 급여를 더 받는다', () => {
  const s = setup();
  const m = s.members[0];
  m.traits = [];
  const plain = CK.salary(s, m);
  m.traits = ['돈에 밝음'];
  assert.ok(CK.salary(s, m) > plain);
});

// ── 파견 ──
test('파견한 단원은 돌아올 때까지 나갈 수 없고 보고서를 남긴다', () => {
  const s = setup({ seed: 6 });
  const [a, b, c] = s.members;
  CK.setChore(s, a.id, '채집');
  CK.setChore(s, b.id, '조사');
  CK.togglePick(s, c.id);
  assert.deepEqual(s.plan.picked, [c.id]);
  for (const gone of ['공략', '탐색', '휴식']) assert.throws(() => CK.setChore(s, c.id, gone), gone);
  CK.dispatch(s);
  assert.equal(s.trips.length, 2);
  assert.equal(CK.restReason(a), '채집 중');
  assert.ok(!CK.available(s).includes(b));
  assert.throws(() => CK.setChore(s, a.id, '채집'));
  assert.ok(s.trips.every((t) => t.days >= 1 && t.days <= 7 && t.until === t.from + t.days));
  for (let i = 0; i < 7; i++) CK.rest(s);
  assert.equal(s.trips.length, 0);
  assert.equal(s.tripReports.length, 2);
  assert.ok(!a.away && !b.away);
});

test('파견 수에 한계가 없고 본 공략과 함께 흘러간다', () => {
  const s = setup({ seed: 7 });
  for (let i = 0; i < 5; i++) {
    CK.setChore(s, s.members[i].id, i % 2 ? '조사' : '채집');
    CK.dispatch(s);
  }
  assert.equal(s.trips.length, 5);
  s.offers[0].days = 7;
  run(s, { ids: [s.members[8].id] });
  assert.equal(s.trips.length, 0);
});

test('배치한 일을 다시 누르면 풀린다', () => {
  const s = setup();
  const id = s.members[0].id;
  CK.setChore(s, id, '채집');
  CK.setChore(s, id, '채집');
  assert.deepEqual(s.chores, {});
});

test('채집은 재료를, 조사는 마경 단서와 공략법을 가져온다', () => {
  let materials = 0;
  let leads = 0;
  let guides = 0;
  const lengths = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = setup({ seed });
    CK.setChore(s, s.members[0].id, '채집');
    CK.setChore(s, s.members[1].id, '채집');
    CK.setChore(s, s.members[2].id, '조사');
    CK.setChore(s, s.members[3].id, '조사');
    CK.dispatch(s);
    s.trips.forEach((t) => lengths.add(t.days));
    for (let i = 0; i < 7; i++) CK.rest(s);
    materials += s.materials['약재'] + s.materials['제작 재료'];
    if (s.offers.some((o) => o.lead)) leads++;
    if (Object.keys(s.guides).length) guides++;
  }
  assert.ok(materials > 20);
  assert.ok(leads > 10);
  assert.ok(guides > 10);
  assert.deepEqual([...lengths].sort(), [1, 2, 3, 4, 5, 6, 7]);
});

test('공략법을 아는 마경은 판정이 좋아지고, 지켜 내면 지워진다', () => {
  let seen = false;
  for (let seed = 1; seed <= 60 && !seen; seed++) {
    const s = setup({ seed });
    s.guides[s.offers[0].cardId] = true;
    const card = s.offers[0].cardId;
    run(s, {});
    if (!s.run.completed) continue;
    seen = true;
    assert.equal(s.guides[card], undefined);
  }
  assert.ok(seen);
});

// ── 시설과 재료 ──
test('증축은 돈과 재료를 쓰고, 모자란 약재와 제작 재료는 상점 값으로 채운다', () => {
  const s = setup();
  s.money = 100000;
  const cost = CK.upgradeCost(s, '훈련장');
  s.materials['제작 재료'] = 1;
  const plan = CK.upgradePlan(s, '훈련장');
  const lack = cost.materials['제작 재료'] - 1;
  assert.deepEqual(plan.buy, { '제작 재료': lack });
  assert.equal(plan.total, cost.money + CK.shopPrice(s, '제작 재료') * lack);
  CK.upgrade(s, '훈련장');
  assert.equal(s.facilities['훈련장'], 1);
  assert.equal(s.materials['제작 재료'], 0);
  assert.equal(s.money, 100000 - plan.total);
  assert.throws(() => CK.upgrade(s, '기록실'), /기록 조각 부족/);
  s.money = cost.money;
  assert.equal(CK.upgradePlan(s, '휴게실').why, '자금 부족');
  assert.throws(() => CK.upgrade(s, '휴게실'));
  s.facilities['훈련장'] = 3;
  assert.equal(CK.upgradeCost(s, '훈련장'), null);
});

test('첫 공략을 끝낸 뒤에도 자금이 있으면 짓기가 열려 있다', () => {
  let checked = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = setup({ seed });
    run(s, {});
    CK.closeReport(s);
    if (s.screen !== 'map' || !s.report.completed) continue;
    checked++;
    for (const name of ['훈련장', '의무실', '휴게실', '약제실']) assert.equal(CK.upgradePlan(s, name).why, '', `${seed} ${name}`);
  }
  assert.ok(checked > 10);
});

test('상점의 약재와 제작 재료는 파는 값보다 훨씬 비싸다', () => {
  const s = setup();
  for (const name of ['약재', '제작 재료']) {
    assert.ok(CK.shopPrice(s, name) >= CK.materialPrice(s, name) * 5, name);
    const [money, had] = [s.money, s.materials[name]];
    CK.buyGear(s, 'material', name, 3);
    assert.equal(s.materials[name], had + 3);
    assert.equal(s.money, money - CK.shopPrice(s, name) * 3);
  }
  assert.throws(() => CK.buyGear(s, 'material', '기록 조각'));
});

test('재료는 팔 수도 있고, 많이 팔면 값이 내려갔다가 날이 지나며 돌아온다', () => {
  const s = setup();
  s.materials['약재'] = 10;
  const before = CK.materialPrice(s, '약재');
  const money = s.money;
  CK.sellMaterial(s, '약재', 10);
  assert.ok(s.money > money && s.money <= money + before * 10);
  assert.ok(CK.materialPrice(s, '약재') < before);
  for (let i = 0; i < 120; i++) CK.rest(s);
  assert.equal(CK.materialPrice(s, '약재'), before);
  assert.throws(() => CK.sellMaterial(s, '약재', 1));
});

test('약제실과 실험실은 맞는 단원이 있어야 쓰고 하루에 한 번이다', () => {
  const s = setup();
  s.facilities['약제실'] = 1;
  s.materials['약재'] = 10;
  s.members.forEach((m) => { m.ability.cls = '공격계'; m.ability.extra = null; });
  assert.throws(() => CK.useFacility(s, '약제실'));
  s.members[0].ability.cls = '보조계';
  const before = s.gear.bandage.붕대1;
  CK.useFacility(s, '약제실');
  assert.equal(s.gear.bandage.붕대1, before + 2);
  assert.throws(() => CK.useFacility(s, '약제실'));
  s.facilities['실험실'] = 1;
  s.members[1].ability.cls = '정보계';
  s.materials['기록 조각'] = 3;
  CK.useFacility(s, '실험실');
  assert.ok(s.offers.some((o) => o.lead));
  assert.equal(s.materials['기록 조각'], 0);
});

// ── 수리비 ──
test('들고 간 품목이 없으면 수리비가 없다', () => {
  const a = setup({ seed: 8 });
  run(a, {});
  assert.equal(a.report.repair, 0);
  const b = setup({ seed: 8 });
  run(b, { items: { rice: '주먹밥1' } });
  assert.ok(b.report.repair > 0);
});

// ── 매입처 ──
test('협회 직속만 협회에만 팔고 나머지는 민간과 기업 매입처 여러 곳에 판다', () => {
  for (const era of ['이천', '현재']) {
    for (const org of ['단장', '기업']) {
      const list = CK.buyers(setup({ era, org }));
      assert.ok(list.filter((b) => b.kind === '민간').length >= 2, `${era} ${org}`);
      assert.ok(list.some((b) => b.kind === '기업'));
    }
    assert.deepEqual(CK.buyers(setup({ era, org: '협회' })).map((b) => b.id), ['협회']);
  }
});

test('자주 가면 단골이 되어 값을 더 쳐 주고 가끔 무언가를 껴 준다', () => {
  const s = setup();
  const id = CK.buyers(s).find((b) => b.kind === '민간').id;
  s.stones = 60;
  const extras = [];
  for (let i = 0; i < 40; i++) {
    CK.sellStones(s, id, 1);
    if (s.sale.extra) extras.push(s.sale.extra);
    CK.rest(s);
    if (s.screen !== 'map') CK.closeSettle(s);
  }
  const b = CK.buyers(s).find((x) => x.id === id);
  assert.equal(b.level, '단골');
  assert.ok(b.price > b.base);
  assert.ok(extras.length > 0);
});

test('같은 날 여러 번 팔아도 방문은 한 번이다', () => {
  const s = setup();
  s.stones = 10;
  const id = CK.buyers(s).find((b) => b.kind === '민간').id;
  for (let i = 0; i < 6; i++) CK.sellStones(s, id, 1);
  assert.equal(s.trade[id].visits, 1);
});

// ── 순위 ──
test('임무를 열 번 해내기 전에는 순위표에 오르지 않는다', () => {
  for (const era of ['이천', '현재']) {
    for (let seed = 1; seed <= 30; seed++) {
      const s = setup({ seed, era });
      run(s, {});
      assert.equal(CK.playerRank(s), null, `${era} ${seed}`);
    }
  }
  const s = setup();
  s.tally.done = CK.RANK_MIN - 1;
  assert.equal(CK.playerRank(s), null);
  s.tally.done = CK.RANK_MIN;
  assert.ok(CK.playerRank(s) >= 1);
});

test('실패한 첫 마경이 백 위로 찍히지 않는다', () => {
  let seen = false;
  for (let seed = 1; seed <= 200 && !seen; seed++) {
    const s = setup({ seed });
    Object.assign(s.offers[0], { risk: 5 });
    run(s, {});
    if (s.run.completed) continue;
    seen = true;
    assert.equal(CK.playerRank(s), null);
  }
  assert.ok(seen);
});

test('순위는 전체, 전국, 도 단위로 나뉜다', () => {
  const s = setup();
  s.tally.done = CK.RANK_MIN;
  assert.equal(CK.ranking(s).length, 100);
  assert.equal(CK.ranking(s, '전체').length, 100);
  const local = CK.ranking(s, '도', '경상');
  assert.ok(local.length > 1 && local.length < 100);
  assert.ok(local.every((r) => r.region === '경상'));
  assert.ok(local.some((r) => r.player));
});

// ── 섬 ──
test('섬 본거지 세 곳은 없고 제주는 바다 소재가 잘 뜬다', () => {
  for (const gone of ['강화도', '울릉도', '진도']) {
    assert.equal(D.REGIONS[gone], undefined, gone);
    assert.throws(() => setup({ region: gone }), gone);
  }
  const marine = (region) => {
    let hit = 0;
    let all = 0;
    for (let seed = 1; seed <= 150; seed++) {
      for (const o of setup({ seed, region }).offers) {
        all++;
        if (D.CARDS.find((x) => x.id === o.cardId).marine) hit++;
      }
    }
    return hit / all;
  };
  assert.ok(marine('제주') > marine('충청') * 2);
});

// ── 단원 기록 ──
test('단원은 나이, 계약 기간, 이야기와 자기소개를 갖고 시작해 사건마다 기록이 쌓인다', () => {
  const s = setup({ seed: 9 });
  for (const m of s.members) {
    assert.ok(m.age >= 19 && m.age <= 60);
    assert.ok(m.contractUntil >= s.startYear && m.contractUntil <= s.startYear + 2);
    assert.equal(m.bio.length, 0);
    assert.ok(m.tale.length >= 5, m.name);
    assert.ok(m.hello.length >= 3, m.name);
  }
  const m = s.members[0];
  run(s, { ids: [m.id] });
  assert.equal(m.history.length, 1);
  assert.equal(m.history[0].title, s.report.title);
});

test('해가 바뀌면 나이를 먹고 끝난 계약은 연장되어 결산에 남는다', () => {
  const s = setup();
  const m = s.members[0];
  m.contractUntil = 2027;
  const age = m.age;
  s.day = CK.dayOf(2027, 12, 31);
  CK.rest(s);
  assert.equal(m.age, age + 1);
  assert.ok(m.contractUntil > 2027);
  assert.ok(s.settlement.renewed.some((r) => r.name === m.name));
});

test('보고서와 연대기에 최고 공헌자와 얻은 것이 남는다', () => {
  const s = setup({ seed: 10 });
  run(s, {});
  assert.ok(s.report.party.includes(s.report.top));
  const text = s.chronicle.filter((c) => c.kind === '원정').at(-1).lines.join(' ');
  assert.ok(text.includes(`최고 공헌자 ${s.report.top}`));
  assert.ok(text.includes('얻은 것'));
});

test('대표 기사에는 내 척사단 이름이 없고 다섯 갈래 소식이 실린다', () => {
  for (const era of ['이천', '현재']) {
    const s = setup({ seed: 11, era });
    const lead = () => s.paper.forEach((p) => {
      assert.ok(!`${p.articles[0].title} ${p.articles[0].body}`.includes(s.teamName), p.articles[0].title);
    });
    lead();
    for (let i = 0; i < 40; i++) {
      if (i % 8 === 0) {
        run(s, { ids: [CK.available(s)[0]?.id].filter(Boolean) });
        CK.closeReport(s);
        if (s.screen === 'settle') CK.closeSettle(s);
        if (!CK.available(s).length) break;
      }
      CK.rest(s);
      if (s.screen === 'settle') CK.closeSettle(s);
    }
    lead();
    for (const p of s.paper.slice(1)) {
      const cats = new Set(p.articles.map((a) => a.cat));
      for (const cat of ['해외', '순위권', '마경', '협회', '세계']) assert.ok(cats.has(cat), `${era} ${cat}`);
      assert.ok(p.articles.length >= 8);
    }
  }
});

test('임무 유형 표기는 힘보태기이고 노가다는 없다', () => {
  assert.ok(D.TYPE_FAMILY['힘보태기']);
  assert.doesNotMatch(JSON.stringify(D), /노가다|레플리카/);
});

// ── 사기와 급여 ──
test('어떤 유형, 방식으로 시작해도 사기는 열에 열이다', () => {
  for (const era of ['이천', '현재']) {
    for (const mode of ['창단', '인수']) {
      for (const o of CK.orgOptions(era, mode).filter((x) => !x.blocked)) {
        for (let seed = 1; seed <= 10; seed++) {
          const s = setup({ seed, era, mode, org: o.id });
          assert.equal(s.morale, CK.MORALE_MAX, `${era} ${mode} ${o.id}`);
        }
      }
    }
  }
});

test('월급은 달마다 한 번 나간다', () => {
  const s = setup();
  const pay = CK.payroll(s);
  assert.equal(pay, s.members.reduce((n, m) => n + CK.wage(s, m), 0));
  const money = s.money;
  while (CK.dateOf(s.day + 1).d !== 1) CK.rest(s);
  assert.equal(s.money, money);
  CK.rest(s);
  assert.equal(s.money, money - pay);
  assert.equal(s.tally.spend.salary, pay);
  CK.rest(s);
  assert.equal(s.money, money - pay);
});

// ── 해고 ──
test('해고하면 월급 석 달치를 주고 사기가 3 떨어진다', () => {
  const s = setup();
  const m = s.members[0];
  CK.togglePick(s, m.id);
  const [money, cost] = [s.money, CK.wage(s, m) * 3];
  CK.fire(s, m.id);
  assert.equal(s.money, money - cost);
  assert.equal(s.morale, 7);
  assert.ok(!CK.living(s).includes(m));
  assert.equal(CK.restReason(m), '해고');
  assert.ok(!s.plan.picked.includes(m.id));
  assert.equal(s.chronicle.at(-1).kind, '해고');
  assert.throws(() => CK.fire(s, m.id));
  const other = CK.living(s)[0];
  CK.setChore(s, other.id, '채집');
  CK.dispatch(s);
  assert.throws(() => CK.fire(s, other.id), /나가 있는/);
});

// ── 치료 ──
test('부상은 병원이나 붕대로 한 번 치료해 남은 날을 줄인다', () => {
  const s = setup();
  const [a, b] = s.members;
  Object.assign(a, { injury: 10, wound: '다치다' });
  Object.assign(b, { injury: 10, wound: '다치다' });
  const money = s.money;
  const cost = CK.hospitalCost(s, a);
  assert.ok(cost > 0);
  CK.treat(s, a.id, 'hospital');
  assert.equal(a.injury, 5);
  assert.equal(s.money, money - cost);
  assert.throws(() => CK.treat(s, a.id, 'hospital'), /이미/);
  const had = s.gear.bandage.붕대1;
  CK.treat(s, b.id, '붕대1');
  assert.equal(b.injury, 6);
  assert.equal(s.gear.bandage.붕대1, had - 1);
  assert.throws(() => CK.treat(s, s.members[2].id, 'hospital'));
});

// ── 소모품 ──
test('2000년대 첫해에는 1단계 소모품만 팔고 이듬해부터 2, 3단계가 풀린다', () => {
  const s = setup({ era: '이천' });
  s.money = 100000;
  for (const [kind, group] of Object.entries(D.CONSUMABLES)) {
    for (const i of group.items) {
      if (i.stage === 1) CK.buyGear(s, kind, i.id);
      else assert.throws(() => CK.buyGear(s, kind, i.id), /아직/, i.name);
    }
  }
  s.day = CK.dayOf(CK.dateOf(s.day).y + 1, 1, 2);
  for (const [kind, group] of Object.entries(D.CONSUMABLES)) for (const i of group.items) CK.buyGear(s, kind, i.id);
  const now = setup();
  now.money = 100000;
  CK.buyGear(now, 'bandage', '붕대5');
});

test('소모품은 단계마다 이름과 효과가 다르고 높을수록 강하다', () => {
  const all = Object.values(D.CONSUMABLES).flatMap((g) => g.items);
  assert.equal(new Set(all.map((i) => i.name)).size, all.length);
  assert.equal(new Set(all.map((i) => i.effect)).size, all.length);
  assert.deepEqual(Object.keys(D.CONSUMABLES), ['bandage', 'rice', 'lunch', 'drink']);
  const by = (kind, key) => D.CONSUMABLES[kind].items.map((i) => i[key]);
  const down = by('bandage', 'heal').map((v, i) => [v, D.CONSUMABLES.bandage.items[i].price]).sort((x, y) => x[1] - y[1]);
  for (let i = 1; i < down.length; i++) assert.ok(down[i][0] < down[i - 1][0]);
  for (const [kind, key] of [['rice', 'cheer'], ['lunch', 'boost'], ['drink', 'fatigue']]) {
    const values = by(kind, key);
    for (let i = 1; i < values.length; i++) assert.ok(values[i] > values[i - 1], `${kind} ${key}`);
  }
});

test('주먹밥은 사기, 도시락은 판정, 음료수는 피로를 돕는다', () => {
  const s = setup();
  s.morale = 5;
  s.gear.rice.주먹밥3 = 1;
  s.gear.lunch.도시락2 = 1;
  s.gear.drink.음료3 = 1;
  CK.chooseOffer(s, 0);
  CK.startRun(s, { picked: [s.members[0].id], items: { ...NO_ITEMS, rice: '주먹밥3', lunch: '도시락2', drink: '음료3' } });
  assert.equal(s.morale, 8);
  assert.equal(s.run.boost, 0.5 + 1);
  assert.equal(s.run.lore, 0.8);
  assert.deepEqual(s.run.relief, { fatigue: 20, stress: 12 });
  assert.equal(s.gear.rice.주먹밥3, 0);
});

test('맞춤복은 나가는 사람 수만큼 있어야 입는다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  s.offers[0].cap = 6;
  const era = s.offers[0].era;
  const picked = s.members.slice(0, 6).map((m) => m.id);
  s.money = 100000;
  CK.buyGear(s, 'costume', era, 5);
  const t = JSON.parse(JSON.stringify(s));
  CK.startRun(s, { picked, items: { ...NO_ITEMS, costume: true } });
  assert.equal(s.run.items.costume, false);
  CK.buyGear(t, 'costume', era, 1);
  CK.startRun(t, { picked, items: { ...NO_ITEMS, costume: true } });
  assert.equal(t.run.items.costume, true);
});

// ── 전체 선택, 시세 ──
test('전체 선택은 정원까지 고르고 다시 누르면 비운다', () => {
  const s = setup();
  CK.chooseOffer(s, 0);
  CK.pickAll(s);
  assert.equal(s.plan.picked.length, Math.min(s.offers[0].cap, CK.available(s).length));
  CK.pickAll(s);
  assert.deepEqual(s.plan.picked, []);
});

test('협회 시세는 고정이고 나머지는 날마다 바뀐다', () => {
  const s = setup();
  const prices = () => Object.fromEntries(CK.buyers(s).map((b) => [b.id, b.price]));
  const seen = {};
  for (let i = 0; i < 20; i++) {
    for (const [id, price] of Object.entries(prices())) (seen[id] ||= new Set()).add(price);
    CK.rest(s);
  }
  for (const [id, set] of Object.entries(seen)) {
    if (id === '협회') assert.equal(set.size, 1);
    else assert.ok(set.size > 8, `${id} ${set.size}`);
  }
});
