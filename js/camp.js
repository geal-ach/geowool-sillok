// 본거지 살림의 규칙: 관계, 시설과 재료, 파견, 거래 관계, 계약과 단원 기록. engine.js 뒤에 읽는다.
(function (root) {
  const CK = root.CK;
  const D = CK.data;
  const { rnd, int, oneOf, chance, clamp, member, living, available, price, makeLead, josa } = CK.core;

  // 아래 수치는 모두 시험값이다.
  const BOND_MAX = 10;
  const BOND_BONUS = 0.8;
  const MEET_CHANCE = 0.003;
  const FACILITY_MAX = 3;
  const BUILDING_PER_LEVEL = 300;
  // 파견은 채집과 조사 둘이고, 하루에서 이레 사이가 걸린다. cost 는 한 사람 값.
  const TRIP = { 채집: { cost: 15 }, 조사: { cost: 20 } };
  const TRIP_DAYS = [1, 7];
  const GATHER_PER_DAY = 0.17;
  const SCRAP_PER_DAY = 0.07;
  const TRIP_STRAIN = { fatigue: 15, stress: 5 };
  const TRIP_HURT = 0.01; // 하루당
  // 약제실이 시설 단계마다 조제하는 붕대
  const BREW = ['붕대1', '붕대3', '붕대5'];
  const BREW_COUNT = 2;
  const GLUT_DROP = 0.05;
  const GLUT_FLOOR = 0.25;
  const GLUT_DECAY = 0.1;
  const VISITS = { 안면: 2, 단골: 4 };
  const LOYALTY = { 안면: 1.03, 단골: 1.07 };
  const GIFT_CHANCE = 0.35;
  const REPORT_KEEP = 20;
  const HISTORY_KEEP = 100;

  const materialNames = Object.keys(D.MATERIALS);
  const stock = () => Object.fromEntries(materialNames.map((k) => [k, 0]));

  // ── 관계 ──
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const bond = (s, a, b) => s.bonds[key(a, b)] || 0;
  const bondLabel = (v) => (v >= 6 ? '호흡 척척' : v >= 2 ? '손발 맞음' : v > 0 ? '낯익음' : v <= -6 ? '앙숙' : v <= -2 ? '삐걱' : '서먹');

  const clash = (a, b) => D.CLASHES.some(([x, y]) =>
    (a.traits.includes(x) && b.traits.includes(y)) || (a.traits.includes(y) && b.traits.includes(x)));
  const alike = (a, b) => a.traits.some((t) => b.traits.includes(t));

  function addBond(s, a, b, delta) {
    if (a === b) return;
    const was = bond(s, a, b);
    const next = Math.round(clamp(was + delta, -BOND_MAX, BOND_MAX) * 10) / 10;
    if (next) s.bonds[key(a, b)] = next;
    else delete s.bonds[key(a, b)];
    const line = was < 6 && next >= 6 ? '호흡이 맞기 시작했다' : was > -6 && next <= -6 ? '사이가 크게 틀어졌다' : '';
    if (!line) return;
    const [x, y] = [member(s, a), member(s, b)];
    if (!x || !y || !x.bio) return;
    note(s, x, `${josa(y.name, '과', '와')} ${line}.`);
    note(s, y, `${josa(x.name, '과', '와')} ${line}.`);
  }

  function bondsOf(s, id) {
    return living(s)
      .filter((m) => m.id !== id && bond(s, id, m.id))
      .map((m) => ({ id: m.id, name: m.name, value: bond(s, id, m.id), label: bondLabel(bond(s, id, m.id)) }))
      .sort((a, b) => b.value - a.value);
  }

  const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));

  // 파티 전체의 평균 호흡이 판정에 더해진다.
  function bondBonus(s, ids) {
    const all = pairs(ids);
    if (!all.length) return 0;
    const avg = all.reduce((sum, [a, b]) => sum + bond(s, a, b), 0) / all.length;
    return Math.round((avg / BOND_MAX) * BOND_BONUS * 100) / 100;
  }

  // 함께 겪은 일. 성격이 맞으면 쌓이고 안 맞으면 내려가며, 같이 고생하면 누구든 조금 가까워진다.
  function shareRun(s, party, hardship) {
    for (const [a, b] of pairs(party)) {
      let delta = clash(a, b) ? -0.5 : alike(a, b) ? 0.5 : 0.3;
      if (hardship) delta += 0.2;
      addBond(s, a.id, b.id, delta);
    }
  }

  // 본거지에 남은 사람들. 자주 마주치면 사이가 생기고, 휴게실이 있으면 더 가까워지며 틀어진 사이가 풀린다.
  function loungeDay(s, away) {
    const level = s.facilities['휴게실'];
    const here = living(s).filter((m) => !m.away && !away.includes(m.id));
    for (const [a, b] of pairs(here)) {
      if (chance(s, MEET_CHANCE)) addBond(s, a.id, b.id, clash(a, b) ? -0.5 : 0.5);
      if (!level) continue;
      const value = bond(s, a.id, b.id);
      if (value < 0) {
        if (chance(s, 0.02 * level)) addBond(s, a.id, b.id, 1);
      } else if (!clash(a, b) && chance(s, 0.008 * level)) addBond(s, a.id, b.id, 0.5);
    }
  }

  // ── 단원 기록 ──
  function note(s, m, text) {
    m.bio.push({ day: s.day, text });
  }

  // 단원 이야기(남이 적은 글)와 자기소개(본인 말). 후보일 때부터 있다.
  function describe(s, m) {
    const T = D.TALE;
    const ability = m.ability.name;
    const civil = m.civilian;
    const home = m.foreign
      ? `${m.origin}에서 ${josa(m.story, '으로', '로')} 건너와 이 땅에 자리를 잡았다.`
      : m.origin === '북쪽' ? '북쪽에서 내려와 말씨부터 새로 익혔다.' : `${m.origin}의 ${oneOf(s, T.place)}에서 나고 자랐다.`;
    const reason = m.motive === '돈' ? T.money : m.motive === '애국' ? T.patriot : oneOf(s, T.reason);
    const quote = josa(ability, '이라는', '라는').slice(ability.length);
    const power = civil
      ? [`${josa(ability, '으로', '로')} 일하며 몸에 밴 솜씨가 있다.`, `${m.ability.effect}.`]
      : [`어느 날 이능이 트여 협회 장부에 ‘${ability}’${quote} 이름이 올랐다.`, `${m.ability.effect}.`];
    const trait = (t, i) => (T.trait[t] ? T.trait[t][i] : '');
    const tale = [
      home,
      oneOf(s, T.child),
      reason,
      ...power,
      ...(m.career ? [`척사 판에 들어온 지 ${m.career}년이 되었다.`] : []),
      ...m.traits.map((t) => trait(t, 0)),
      oneOf(s, T.era).replace('[시대]', m.strongEra),
    ].filter(Boolean);
    const from = m.foreign ? `${m.origin}에서 왔습니다` : m.origin === '북쪽' ? '북쪽에서 내려왔습니다' : `${m.origin} 사람입니다`;
    const hello = [
      `안녕하세요, ${m.name}입니다. ${m.age}살이고 ${from}.`,
      civil ? `${ability} 일은 손에 익었습니다.` : `제 힘은 ‘${ability}’입니다.`,
      ...m.traits.map((t) => trait(t, 1)),
      m.motive === '돈' ? '받는 만큼은 꼭 하겠습니다.' : oneOf(s, ['잘 부탁드립니다.', '같이 들어갔으면 같이 나오겠습니다.', '맡겨 주시면 해 보겠습니다.']),
    ].filter(Boolean);
    return { tale, hello };
  }

  // 단에 들어올 때 계약이 붙는다. 계약은 해 단위로 한 해에서 세 해.
  function sign(s, m) {
    const { y } = CK.dateOf(s.day);
    m.contractUntil = y + int(s, 0, 2);
    m.bio = [];
    m.history = [];
  }

  // 해가 끝날 때: 나이를 먹고, 끝난 계약은 늘린다.
  function turnYear(s, year) {
    const renewed = [];
    for (const m of living(s)) {
      m.age++;
      if (m.contractUntil > year) continue;
      m.contractUntil = year + int(s, 1, 3);
      renewed.push({ name: m.name, until: m.contractUntil });
      note(s, m, `${m.contractUntil}년까지 계약을 다시 맺었다.`);
    }
    return renewed;
  }

  function logRun(s, m, entry) {
    m.history.push({ day: s.day, ...entry });
    if (m.history.length > HISTORY_KEEP) m.history.shift();
  }

  // ── 시설 ──
  // 화면에 적는 단계별 효과. 수치는 engine.js 와 여기의 계산과 같아야 한다.
  const EFFECTS = {
    훈련장: (n) => `성장 +${n * 15}%`,
    의무실: (n) => `부상 기간 -${n * 12}%`,
    기록실: (n) => `탐구 판정 +${(n * 4) / 10}`,
    휴게실: (n) => `하루 스트레스 -${4 + n} · 관계`,
    약제실: (n) => `${n}단계 붕대 ${BREW_COUNT}개 조제`,
    실험실: () => '마경 단서',
  };
  const facilityLevel = (s, name) => s.facilities[name] || 0;
  const upkeep = (s) => Object.values(s.facilities).reduce((a, b) => a + b, 0) * BUILDING_PER_LEVEL;

  function upgradeCost(s, name) {
    const f = D.FACILITIES[name];
    const next = facilityLevel(s, name) + 1;
    if (!f || next > FACILITY_MAX) return null;
    const materials = Object.fromEntries(Object.entries(f.materials).map(([k, n]) => [k, n * next]));
    return { money: price(s, f.money[next - 1]), materials };
  }

  const short = (s, materials) => Object.entries(materials).some(([k, n]) => s.materials[k] < n);
  const spend = (s, materials) => Object.entries(materials).forEach(([k, n]) => { s.materials[k] -= n; });

  // 모자란 약재와 제작 재료는 상점 값으로 채워 짓는다. 기록 조각은 팔지 않는다.
  function upgradePlan(s, name) {
    const cost = upgradeCost(s, name);
    if (!cost) return null;
    const buy = {};
    const missing = [];
    let extra = 0;
    for (const [k, n] of Object.entries(cost.materials)) {
      const lack = n - s.materials[k];
      if (lack <= 0) continue;
      if (!D.SHOP_MATERIALS[k]) missing.push(k);
      else {
        buy[k] = lack;
        extra += CK.shopPrice(s, k) * lack;
      }
    }
    const total = cost.money + extra;
    const why = missing.length ? `${missing[0]} 부족` : s.money < total ? '자금 부족' : '';
    return { ...cost, buy, extra, total, why };
  }

  function upgrade(s, name) {
    CK.core.need(s, 'map');
    const plan = upgradePlan(s, name);
    if (!plan) throw new Error('더 늘릴 수 없습니다');
    if (plan.why) throw new Error(plan.why);
    s.money -= plan.total;
    for (const [k, n] of Object.entries(plan.materials)) s.materials[k] = Math.max(0, s.materials[k] - n);
    s.facilities[name]++;
    s.tally.spend.build += plan.total;
  }

  const atBase = (s) => living(s).filter((m) => !m.away && m.injury === 0);
  // 약제실은 보조계와 치유 재능, 실험실은 생산계와 정보계(민간은 탐구 직업)가 맡는다.
  const WORKERS = {
    약제실: (m) => m.ability.cls === '보조계' || m.ability.extra === '치유',
    실험실: (m) => ['생산계', '정보계'].includes(m.ability.cls) || (m.civilian && m.ability.family === '탐구'),
  };

  // 쓸 수 없는 까닭. 쓸 수 있으면 빈 글.
  function blocked(s, name) {
    const action = D.FACILITIES[name].action;
    if (!action) return '없음';
    if (!facilityLevel(s, name)) return '미설치';
    if (s.used[name] === s.day) return '오늘 사용함';
    if (!atBase(s).some(WORKERS[name])) return name === '약제실' ? '보조·치유 단원 없음' : '생산·정보 단원 없음';
    if (short(s, action.cost)) return '재료 부족';
    return '';
  }

  function useFacility(s, name) {
    CK.core.need(s, 'map');
    const why = blocked(s, name);
    if (why) throw new Error(why);
    if (name === '약제실') {
      const made = BREW[facilityLevel(s, name) - 1];
      const id = CK.unlocked(s, CK.itemOf('bandage', made).stage) ? made : BREW[0];
      s.gear.bandage[id] = (s.gear.bandage[id] || 0) + BREW_COUNT;
    } else if (!makeLead(s)) throw new Error('찾을 마경이 없습니다');
    spend(s, D.FACILITIES[name].action.cost);
    s.used[name] = s.day;
  }

  // ── 재료 ──
  function materialPrice(s, name) {
    const rate = Math.max(GLUT_FLOOR, 1 - s.glut[name] * GLUT_DROP);
    return price(s, D.MATERIALS[name] * rate);
  }

  function sellMaterial(s, name, count) {
    CK.core.need(s, 'map');
    if (!Number.isInteger(count) || count < 1 || count > s.materials[name]) throw new Error('팔 재료가 모자랍니다');
    let sum = 0;
    for (let i = 0; i < count; i++) {
      sum += materialPrice(s, name);
      s.glut[name]++;
    }
    s.materials[name] -= count;
    s.money += sum;
    return sum;
  }

  function addMaterial(s, weights) {
    let r = rnd(s) * weights.reduce((a, b) => a + b, 0);
    let at = 0;
    while (at < weights.length - 1 && (r -= weights[at]) >= 0) at++;
    const name = materialNames[at];
    s.materials[name]++;
    return name;
  }

  const counted = (names) => {
    const n = {};
    for (const name of names) n[name] = (n[name] || 0) + 1;
    return Object.entries(n).map(([k, v]) => `${k} ${v}`);
  };

  // 마경에서 가져오는 재료. 시대마다 잘 나오는 것이 다르다.
  function loot(s, { completed, truthFound, era, risk, survivors }) {
    const found = [];
    if (survivors) {
      const count = completed ? 1 + Math.floor(risk / 2) : chance(s, 0.4) ? 1 : 0;
      for (let i = 0; i < count; i++) found.push(addMaterial(s, D.MATERIAL_ERAS[era]));
      if (truthFound) found.push(addMaterial(s, [0, 0, 1]));
    }
    return counted(found);
  }

  // ── 파견 ──
  // 같은 일을 다시 누르면 배치가 풀린다.
  function setChore(s, id, what) {
    CK.core.need(s, 'map');
    const m = member(s, id);
    if (!m || CK.restReason(m)) throw new Error('보낼 수 없는 단원');
    if (what && !TRIP[what]) throw new Error('없는 일');
    const off = !what || s.chores[id] === what;
    delete s.chores[id];
    if (off) return;
    s.plan.picked = s.plan.picked.filter((x) => x !== id);
    s.chores[id] = what;
  }

  const tripCost = (s) => Object.entries(s.chores).reduce((sum, [, what]) => sum + price(s, TRIP[what].cost), 0);

  // 배치한 사람을 일마다 한 무리씩 내보낸다. 며칠 걸릴지는 나갈 때 정해진다.
  function dispatch(s) {
    CK.core.need(s, 'map');
    const ready = new Set(available(s).map((m) => m.id));
    let sent = 0;
    for (const what of Object.keys(TRIP)) {
      const ids = Object.keys(s.chores).map(Number).filter((id) => s.chores[id] === what && ready.has(id));
      if (!ids.length) continue;
      const cost = price(s, TRIP[what].cost * ids.length);
      s.money -= cost;
      s.tally.spend.travel += cost;
      for (const id of ids) member(s, id).away = what;
      const days = int(s, ...TRIP_DAYS);
      s.trips.push({ kind: what, ids, from: s.day, days, until: s.day + days });
      sent += ids.length;
    }
    if (!sent) throw new Error('보낼 단원이 없습니다');
    s.chores = {};
  }

  const cardOf = (id) => D.CARDS.find((c) => c.id === id);

  // 조사: 마경 단서를 얻고, 공략법을 알아낸다. 실패한 채 남은 마경이 먼저다.
  function research(s, party, days, lines) {
    const lore = party.reduce((sum, m) => sum + m.stats['역사 지식'], 0);
    const gifted = party.some((m) => m.ability.cls === '정보계') ? 0.15 : 0;
    const odds = (base, step) => Math.min(0.9, base + days * step + lore / 120 + gifted);
    const lead = chance(s, odds(0.2, 0.06)) ? makeLead(s) : null;
    if (lead) {
      const card = cardOf(lead.cardId);
      lines.push(`마경 단서: ${card.title}, ${lead.region}. ${lead.type}, ${lead.trap ? '함정 있음' : '함정 없음'}.`);
    }
    const target = [...s.standing, ...(lead ? [lead] : []), ...s.leads].find((o) => !s.guides[o.cardId]);
    if (target && chance(s, odds(0.15, 0.08))) {
      s.guides[target.cardId] = true;
      lines.push(`공략법: ${cardOf(target.cardId).title}`);
    }
    if (!lines.length) lines.push('새로 알아낸 것이 없다.');
    const scraps = [];
    for (let i = 0; i < party.length * days; i++) if (chance(s, SCRAP_PER_DAY)) scraps.push(addMaterial(s, [0, 0, 1]));
    if (scraps.length) lines.push(counted(scraps).join(', '));
  }

  function finishTrip(s, trip) {
    const party = trip.ids.map((id) => member(s, id)).filter((m) => m && !m.dead && !m.left);
    const lines = [];
    if (!party.length) return;
    if (trip.kind === '채집') {
      const found = [];
      for (let i = 0; i < party.length * trip.days; i++) if (chance(s, GATHER_PER_DAY)) found.push(addMaterial(s, [50, 35, 15]));
      lines.push(found.length ? counted(found).join(', ') : '빈손');
    } else research(s, party, trip.days, lines);
    for (const m of party) {
      m.away = null;
      m.fatigue = Math.min(100, m.fatigue + TRIP_STRAIN.fatigue);
      m.stress = Math.min(100, m.stress + TRIP_STRAIN.stress);
      if (chance(s, TRIP_HURT * trip.days)) {
        m.injury = int(s, 2, 4);
        m.treated = false;
        m.wound = trip.kind === '채집' ? '채집길에서 발을 헛디디다' : '조사길에서 넘어지다';
        lines.push(`${josa(m.name, '이', '가')} 다쳤다.`);
      }
    }
    for (const [a, b] of pairs(party)) addBond(s, a.id, b.id, clash(a, b) ? -0.3 : 0.5);
    s.tripReports.unshift({ day: s.day, kind: trip.kind, days: trip.days, people: party.map((m) => m.name), lines });
    s.tripReports.length = Math.min(s.tripReports.length, REPORT_KEEP);
  }

  // 하루가 지날 때마다 부른다. away 는 본 공략에 나가 있는 단원.
  function passDay(s, away) {
    for (const k of materialNames) s.glut[k] = Math.max(0, Math.round((s.glut[k] - GLUT_DECAY) * 10) / 10);
    loungeDay(s, away);
    if (s.morale < CK.MORALE_MAX && s.day % 10 === 0) s.morale++; // 시간이 지나면 조금씩 잊는다.
    const back = s.trips.filter((t) => t.until <= s.day);
    s.trips = s.trips.filter((t) => t.until > s.day);
    back.forEach((t) => finishTrip(s, t));
  }

  // ── 거래 관계 ──
  const dealings = (s, id) => s.trade[id] || { visits: 0, lastDay: null };
  function tradeLevel(s, id) {
    const { visits } = dealings(s, id);
    return visits >= VISITS.단골 ? '단골' : visits >= VISITS.안면 ? '안면' : '';
  }
  const loyalty = (s, id) => LOYALTY[tradeLevel(s, id)] || 1;

  // 하루 한 번만 방문으로 센다. 단골이면 가끔 무언가를 껴 준다.
  function visit(s, id) {
    const d = dealings(s, id);
    if (d.lastDay === s.day) return '';
    const regular = tradeLevel(s, id) === '단골';
    s.trade[id] = { visits: d.visits + 1, lastDay: s.day };
    if (!regular || !chance(s, GIFT_CHANCE)) return '';
    const kind = oneOf(s, ['붕대', '식량', '재료', '정보']);
    if (kind === '붕대') { s.gear.bandage.붕대1 = (s.gear.bandage.붕대1 || 0) + 2; return '붕대 2'; }
    if (kind === '식량') { s.gear.rice.주먹밥1 = (s.gear.rice.주먹밥1 || 0) + 2; return '주먹밥 2'; }
    if (kind === '정보') {
      const lead = makeLead(s);
      if (lead) return `${D.CARDS.find((c) => c.id === lead.cardId).title} 소식`;
    }
    return `${addMaterial(s, [1, 1, 1])} 1`;
  }

  // ── 새 단의 살림 ──
  function setup(s, cs) {
    Object.assign(s, {
      bonds: {}, facilities: Object.fromEntries(Object.keys(D.FACILITIES).map((k) => [k, 0])),
      materials: stock(), glut: stock(), used: {}, chores: {}, trips: [], tripReports: [], leads: [], trade: {}, guides: {},
    });
    for (const name of (cs && cs.facilities) || []) s.facilities[name] = 1;
    for (const m of s.members) sign(s, m);
    // 인수한 단은 이미 함께 지낸 사이가 있다. 새로 만든 단은 모두 초면이다.
    if (s.mode === '인수') {
      for (const [a, b] of pairs(s.members)) {
        if (chance(s, 0.3)) addBond(s, a.id, b.id, clash(a, b) ? -int(s, 1, 4) : int(s, 1, 4));
      }
    }
  }

  CK.camp = { setup, describe, sign, turnYear, logRun, note, shareRun, passDay, upkeep, loot, loyalty, visit, facilityLevel };
  Object.assign(CK, {
    BOND_MAX, FACILITY_MAX, TRIP_DAYS, bond, addBond, bondsOf, bondBonus, bondLabel, upgradeCost, upgradePlan, upgrade, facilityBlocked: blocked,
    useFacility, facilityEffect: (name, level) => EFFECTS[name](level), materialPrice, sellMaterial, setChore, dispatch, tripCost, tradeLevel,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
