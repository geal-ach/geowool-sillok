// 규칙만 담는다. 화면과 저장은 ui.js 가 맡는다. 모든 무작위는 state.rng 에서 나와 저장 뒤에도 이어진다.
(function (root) {
  const CK = (root.CK = root.CK || {});
  const D = CK.data;

  // 아래 수치 가운데 정본이 정하지 않은 것은 모두 시험값이다.
  const DAYS_PER_YEAR = 365;
  const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const DRAFT = 9;
  const RESETS = 3;
  const TREATMENT_RATE = 0.04;
  // 장면마다의 사망 확률(위험 등급을 곱한다). 낮게 두고 그 몫은 부상과 중상으로 간다.
  const DEATH = { 고전: 0.0006, 실패: 0.0035 };
  // 아래 지출은 모두 만원 단위 시험값이다.
  const REPAIR = { base: 30, perRisk: 25 }; // 원정 뒤 장비 수리비, 한 사람 몫
  const TRAVEL = [30, 60, 100, 220]; // 한 사람 이동비: 같은 권역, 가까운 권역, 먼 권역, 바다 건너
  const STAFF_PAY = 1000; // 행정 직원 한 사람의 한 해 급여
  const BUILDING = 1000; // 건물 관리비. 시설이 생기면 늘린다.
  const DUES = 1500; // 협회 회비와 세금, 해마다
  const ERA_COST = { 이천: 0.65, 현재: 1 }; // 2000년대는 급여처럼 물가도 낮다.
  const INTEREST = 0.12; // 지난 결산부터 남은 빚의 한 해 이자
  const COMFORT = { 잃음: 1, 중상: 0.05 }; // 유족 보상과 보험, 급여의 몇 배
  const CORP_LOSSES = 3; // 한 해에 이만큼 못 돌아오면 본사 평가가 나쁘다.
  const MORALE_MIN = 0;
  // 사기는 가득 찬 상태가 평상이다. 깎인 만큼만 판정과 대항전에서 손해를 본다.
  const MORALE_DRAG = 0.3;
  const FIRE_MONTHS = 3;
  const FIRE_MORALE = 3;
  const HOSPITAL_PER_DAY = 40; // 부상 하루치 병원비
  const RANK_MIN = 10; // 임무를 이만큼 해내야 순위표에 오른다.
  // 피로와 스트레스는 지난 날짜만큼 풀린다. 하루를 통째로 쉬면 더 풀린다.
  const DAILY_RECOVERY = { fatigue: 5, stress: 4 };
  const REST_RECOVERY = { fatigue: 10, stress: 5 };
  const MIXED_CIVIL = 0.4; // 2000년대 개인 창단 후보가 민간인일 확률
  const SCOUTS = 2;
  const SCOUT_CYCLE = 15;
  const APPLY_CYCLE = 30;
  const STANDING_MAX = 4; // 실패해 남은 마경
  const INCENTIVE = 3000;
  const GOAL_BONUS = 5000;
  const TIRED = 60;
  const STRESSED = 70;
  const XP_STEP = 50;
  const POOL = 40;
  const TABLE = 100;
  const MIN_FUNDS = 30000;
  const FAME_MAX = 100;
  const FAME_SCALE = 0.08;
  const RIVAL_PACE = 0.36; // 다른 단이 하루에 원정을 마칠 확률
  const MORALE_MAX = 10;
  const TRUTHS_PER_MORALE = 60; // 민간 모임의 사기
  const SAFE_YEARS = 2; // 이 해까지는 파산하지 않는다.
  const CIVIL_YEARS = 5;
  const ACCIDENT_WINDOW = 5; // 잇단 원정 다섯 번 안에
  const ACCIDENT_DEATHS = 5; // 이만큼 죽으면 큰 사고
  const PRESERVED_WAIT = 60; // 지킨 소재가 다시 뜨기까지
  const PAPER_KEEP = 120;
  const NORTH_CHANCE = 0.08;
  const LEAD_DAYS = 30;
  const DAYS_BY_RISK = [null, [1, 2], [1, 2], [2, 4], [3, 5], [5, 7]];
  const INJURY_DAYS = [null, [3, 6], [3, 6], [5, 9], [8, 14], [10, 18]];
  const HURT_TRAIT = '부상에도 무리함';
  const SORTS = ['강한순', '경험치순', '약한순', '시대 적합순'];

  // 후보가 오는 길(처음 뽑기, 영입 담당 물색, 서류 지원)마다 등급과 경력의 분포가 다르다.
  const GRADE_WEIGHTS = {
    이천: { draft: [30, 28, 20, 12, 7, 2, 1], scout: [12, 25, 28, 18, 12, 4, 1], apply: [40, 32, 17, 8, 3, 0, 0] },
    현재: { draft: [12, 20, 25, 20, 13, 7, 3], scout: [4, 12, 25, 25, 18, 11, 5], apply: [22, 28, 24, 14, 8, 3, 1] },
  };
  const LEVEL_WEIGHTS = { draft: [40, 32, 20, 8], scout: [15, 35, 32, 18], apply: [55, 30, 12, 3] };
  const CAREER_WEIGHTS = { draft: [40, 40, 20], scout: [20, 45, 35], apply: [65, 27, 8] };
  // 원정에서 얻는 경험치의 배수
  const GROWTH_RATE = { 단장: 1.3, 협회: 1.6 };

  // ── 무작위 ──
  function rnd(s) {
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (s, lo, hi) => lo + Math.floor(rnd(s) * (hi - lo + 1));
  const oneOf = (s, list) => list[Math.floor(rnd(s) * list.length)];
  const chance = (s, p) => rnd(s) < p;
  const take = (s, list) => list.splice(Math.floor(rnd(s) * list.length), 1)[0];
  function weighted(s, weights) {
    let r = rnd(s) * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r < 0) return i;
    }
    return weights.length - 1;
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const total = (stats) => D.STATS.reduce((sum, k) => sum + stats[k], 0);

  // ── 글 ──
  function josa(word, withFinal, without) {
    const code = word.charCodeAt(word.length - 1) - 0xac00;
    const final = code >= 0 && code < 11172 ? code % 28 : 0;
    const useWith = final !== 0 && !(withFinal === '으로' && final === 8);
    return word + (useWith ? withFinal : without);
  }
  const fill = (template, name) =>
    template.replace('{이}', josa(name, '이', '가')).replace('{은}', josa(name, '은', '는'));

  function money(n) {
    const a = Math.abs(Math.round(n));
    if (!a) return '0원';
    const eok = Math.floor(a / 10000);
    const man = a % 10000;
    const parts = [];
    if (eok) parts.push(`${eok}억`);
    if (man) parts.push(`${String(man).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}만`);
    return (n < 0 ? '빚 ' : '') + parts.join(' ');
  }

  // ── 연력 ──
  // 날은 정수 하나로 센다. 한 해는 늘 365일이다.
  function dayOf(y, m, d) {
    return y * DAYS_PER_YEAR + MONTHS.slice(0, m - 1).reduce((a, b) => a + b, 0) + d - 1;
  }
  function dateOf(day) {
    const y = Math.floor(day / DAYS_PER_YEAR);
    let rest = day - y * DAYS_PER_YEAR;
    let m = 0;
    while (rest >= MONTHS[m]) rest -= MONTHS[m++];
    return { y, m: m + 1, d: rest + 1 };
  }
  const dateText = ({ y, m, d }) => `${y}년 ${m}월 ${d}일`;
  const textOf = (day) => dateText(dateOf(day));
  const yearNo = (s) => dateOf(s.day).y - s.startYear + 1;

  // ── 시작 ──
  function newGame(seed) {
    return { v: 6, rng: seed | 0, screen: 'start' };
  }

  function need(s, screen) {
    if (s.screen !== screen) throw new Error('지금 할 수 없는 행동');
  }

  const orgOptions = (era, mode) =>
    Object.entries(D.ORGS)
      .filter(([, o]) => o.eras.includes(era))
      .map(([id, o]) => ({ ...o, id, blocked: mode === '인수' && id === '협회' }));

  // 인수 사정은 씨앗에서 정해진다. 시작 요약에서 미리 볼 수 있다.
  function caseFor(s, era) {
    const list = D.CASES[era];
    return list[((s.rng ^ (era === '이천' ? 0x5bd1e995 : 0x1b873593)) >>> 0) % list.length];
  }

  function startPreview(s, { era, mode, org }) {
    const o = D.ORGS[org];
    const cs = mode === '인수' ? caseFor(s, era) : null;
    const goals = [{ ...o.goal }];
    if (cs && cs.goal) goals.push({ ...cs.goal });
    return {
      case: cs ? cs.id : null,
      money: Math.max(MIN_FUNDS, o.money + (cs ? cs.money : 0)),
      morale: MORALE_MAX,
      injured: cs ? cs.injured : 0,
      goals,
      salaryRate: o.salaryRate,
      tags: era === '이천' && o.mixedTag ? [o.mixedTag, ...o.tags.slice(1)] : o.tags,
      good: o.good || [],
      bad: o.bad || [],
    };
  }

  function chooseStart(s, { era, mode, org, name }) {
    need(s, 'start');
    if (!D.START[era] || !['창단', '인수'].includes(mode)) throw new Error('잘못된 선택');
    const option = orgOptions(era, mode).find((o) => o.id === org);
    if (!option) throw new Error('이 시대에 없는 유형');
    if (option.blocked) throw new Error('인수할 수 없는 유형');
    const preview = startPreview(s, { era, mode, org });
    const cs = mode === '인수' ? caseFor(s, era) : null;
    Object.assign(s, {
      era,
      mode,
      org,
      teamName: String(name || '').trim().slice(0, 14) || oneOf(s, D.TEAM_NAMES),
      case: preview.case,
      money: preview.money,
      goals: preview.goals,
      morale: preview.morale,
      fame: (era === '이천' ? 5 : 10) + (cs ? cs.fame : 0),
      // 인수한 단은 이미 만들어 둔 문양이 있다.
      emblem: randomEmblem(s),
      draft: null,
      region: null,
      members: [],
      screen: 'emblem',
    });
  }

  function randomEmblem(s) {
    const [ground, ink] = oneOf(s, [[0, 2], [0, 1], [1, 0], [3, 0], [7, 0], [6, 0]]).map((i) => D.PALETTE[i].hex);
    return {
      frame: int(s, 0, D.EMBLEM.frames.length - 1),
      motif: int(s, 0, D.EMBLEM.motifs.length - 1),
      edge: int(s, 0, D.EMBLEM.edges.length - 1),
      ground,
      ink,
      motifColor: ink,
    };
  }

  function setEmblem(s, emblem) {
    need(s, 'emblem');
    const sizes = { frame: 'frames', motif: 'motifs', edge: 'edges' };
    const next = {};
    for (const [key, list] of Object.entries(sizes)) {
      const v = emblem[key];
      if (!Number.isInteger(v) || v < 0 || v >= D.EMBLEM[list].length) throw new Error('없는 문양');
      next[key] = v;
    }
    for (const key of ['ground', 'ink', 'motifColor']) {
      if (!/^#[0-9a-f]{6}$/i.test(emblem[key])) throw new Error('없는 색');
      next[key] = emblem[key].toLowerCase();
    }
    if (next.ground === next.ink) throw new Error('바탕색과 선색이 같습니다');
    if (next.ground === next.motifColor) throw new Error('바탕색과 문양색이 같습니다');
    s.emblem = next;
    s.screen = 'region';
  }

  function chooseRegion(s, region) {
    need(s, 'region');
    if (!D.REGIONS[region]) throw new Error('없는 지역');
    s.screen = 'draft';
    // 같은 본거지로 돌아오면 뽑던 자리를 잇는다. 뒤로 가서 후보를 다시 뽑는 일을 막는다.
    if (s.draft && s.region === region) return;
    s.region = region;
    s.members = [];
    s.nextId = 1;
    s.startYear = s.era === '이천' ? 2000 : 2027;
    s.draft = { resets: s.draft ? s.draft.resets : RESETS, candidates: [], history: [] };
    s.draft.candidates = candidates(s);
  }

  function back(s) {
    if (s.screen === 'emblem') s.screen = 'start';
    else if (s.screen === 'region') s.screen = 'emblem';
    else if (s.screen === 'draft') {
      if (!s.members.length) s.screen = 'region';
      else {
        s.members.pop();
        s.nextId--;
        s.draft.candidates = s.draft.history.pop();
      }
    } else throw new Error('되돌릴 수 없습니다');
  }

  // ── 단원 ──
  const caseOf = (s) => (s.case ? D.CASES[s.era].find((c) => c.id === s.case) : null);
  const living = (s) => s.members.filter((m) => !m.dead && !m.left);
  const has = (m, trait) => m.traits.includes(trait);
  const anyHas = (list, trait) => list.some((m) => has(m, trait));

  function makeAbility(s, only) {
    const cls = only || oneOf(s, D.CLASSES);
    const weird = chance(s, 0.5);
    const theme = oneOf(s, D.ABILITIES[cls].filter((t) => t.weird === weird));
    const a = oneOf(s, theme.a);
    const b = oneOf(s, theme.b);
    const effect = oneOf(s, theme.fx);
    return {
      cls,
      theme: theme.theme,
      name: weird ? `${a} ${b}` : `${a}의 ${b}`,
      effect: effect.text,
      family: effect.family,
      extra: effect.extra,
    };
  }

  function makeTraits(s) {
    const count = 1 + weighted(s, [30, 45, 25]);
    const picked = [];
    const all = Object.keys(D.TRAITS);
    while (picked.length < count) {
      const t = oneOf(s, all);
      const clash = D.OPPOSITES.some((pair) => pair.includes(t) && pair.some((p) => picked.includes(p)));
      if (!picked.includes(t) && !clash) picked.push(t);
    }
    return picked;
  }

  function makeName(s, taken, country) {
    for (let i = 0; i < 60; i++) {
      const name = country ? oneOf(s, D.FOREIGN[country]) : oneOf(s, D.SURNAMES) + oneOf(s, D.GIVEN);
      if (!taken.has(name)) return name;
    }
    return oneOf(s, D.SURNAMES) + oneOf(s, D.GIVEN) + oneOf(s, D.GIVEN);
  }

  function makeMember(s, taken, { foreign, civilian, cls, source = 'draft' }) {
    let level = null;
    let grade = null;
    let ability;
    const stats = {};
    if (civilian) {
      level = 1 + weighted(s, LEVEL_WEIGHTS[source]);
      const job = oneOf(s, D.JOBS);
      ability = { cls: '직업', theme: null, ...job };
      for (const key of D.STATS) stats[key] = clamp(Math.round(4 + level * 0.9 + int(s, -3, 4)), 1, 20);
    } else {
      const index = weighted(s, GRADE_WEIGHTS[s.era][source]);
      grade = D.GRADES[index];
      ability = makeAbility(s, cls);
      for (const key of D.STATS) stats[key] = clamp(Math.round(6 + index * 1.2 + int(s, -4, 5)), 1, 20);
    }
    const country = foreign ? oneOf(s, Object.keys(D.FOREIGN)) : null;
    let origin = country;
    if (!foreign) {
      // 북쪽에서 온 사람은 어느 단에나 섞인다. 정착민으로 세지 않는다. 다른 지역 출신은 도에서만 뽑는다.
      const others = D.PROVINCES.filter((r) => r !== s.region);
      if (chance(s, NORTH_CHANCE)) origin = '북쪽';
      else origin = chance(s, 0.6) ? s.region : oneOf(s, others);
    }
    const name = makeName(s, taken, country);
    taken.add(name);
    const joined = s.day === undefined ? 1 : yearNo(s);
    // 2000년대 초반에는 척사 역사가 짧아 노장이 없다.
    let career = 0;
    if (s.era === '현재' && !civilian) {
      career = [0, int(s, 1, 4), int(s, 5, 9)][weighted(s, CAREER_WEIGHTS[source])];
    }
    // 민간인은 이능자만큼 크게 자라지 못한다.
    let potential = total(stats) + (civilian ? int(s, 2, 10) : career >= 5 ? int(s, 0, 6) : int(s, 2, 20));
    // 세 해째부터는 2000년대에도 한계에 가까운 사람이 들어온다.
    if (s.era === '이천' && !civilian && joined >= 3 && chance(s, 0.3)) potential = total(stats) + int(s, 0, 2);
    const traits = makeTraits(s);
    const age = civilian ? int(s, 21, 46) : s.era === '이천' ? int(s, 19, 34) : 19 + career + int(s, 0, 7);
    const made = {
      age,
      contractUntil: null,
      bio: [],
      history: [],
      away: null,
      name,
      civilian: !!civilian,
      ...(civilian ? roleFor(s, traits) : { role: null, roleBy: null }),
      grade,
      level,
      motive: civilian && s.org === '민간' ? oneOf(s, ['돈', '애국']) : null,
      ability,
      stats,
      potential,
      career,
      joined,
      xp: 0,
      fatigue: 0,
      stress: 0,
      traits,
      origin,
      foreign: !!foreign,
      story: foreign ? (chance(s, 0.4) ? '망명' : '이민') : null,
      strongEra: oneOf(s, D.ERAS),
      injury: 0,
      wound: null,
      dead: false,
      fate: null,
      left: false,
      delta: 0,
      souls: [],
      sorties: 0,
    };
    return Object.assign(made, CK.camp.describe(s, made));
  }

  // 정착민 척사단은 한국인이 과반이 될 수 없다.
  function koreanBlocked(s) {
    if (s.org !== '외국인') return false;
    const team = living(s);
    const koreans = team.filter((m) => !m.foreign).length;
    if (s.screen === 'draft') return koreans >= 4;
    return koreans + 1 >= team.length - koreans;
  }

  const civilBanned = (s) => s.era === '이천' && s.day !== undefined && yearNo(s) > CIVIL_YEARS;
  const isAttack = (c) => (c.civilian ? c.role === '공격' : c.ability.cls === '공격계');

  function roleFor(s, traits) {
    const fromTraits = traits.map((t) => D.TRAIT_ROLE[t]).filter(Boolean);
    return fromTraits.length ? { role: oneOf(s, fromTraits), roleBy: '특성' } : { role: oneOf(s, D.ROLES), roleBy: '본인' };
  }

  // 셋 이상을 낼 때는 하나를 공격 역할로 보장한다. 민간인은 특성이나 본인 선택으로 채운다.
  function candidates(s, source = 'draft', count = 3) {
    const taken = new Set(s.members.map((m) => m.name));
    const list = [];
    for (let i = 0; i < count; i++) {
      const civilian = s.org === '민간' ||
        (s.era === '이천' && s.org === '단장' && !civilBanned(s) && chance(s, MIXED_CIVIL));
      const foreign = s.org === '외국인' && (koreanBlocked(s) || chance(s, 0.6));
      list.push(makeMember(s, taken, { foreign, civilian, source }));
    }
    if (count >= 3 && !list.some(isAttack)) {
      const byTrait = list.find((c) => c.civilian && c.traits.some((t) => D.TRAIT_ROLE[t] === '공격'));
      const gifted = list.findIndex((c) => !c.civilian);
      if (byTrait) Object.assign(byTrait, { role: '공격', roleBy: '특성' });
      else if (gifted >= 0) {
        list[gifted] = makeMember(s, taken, { foreign: list[gifted].foreign, civilian: false, cls: '공격계', source });
      } else Object.assign(oneOf(s, list), { role: '공격', roleBy: '본인' });
    }
    return list;
  }

  // 급여는 달마다 준다. salary 는 한 해치로, 계약금과 보상의 기준이다.
  function wage(s, m) {
    const base = m.civilian ? D.CIVIL_SALARY[m.level - 1] : D.SALARY[D.GRADES.indexOf(m.grade)];
    const asked = has(m, '돈에 밝음') ? 1.1 : 1;
    return Math.round((base * asked * D.ORGS[s.org].salaryRate * (s.era === '이천' ? 0.6 : 1)) / 12 / 10) * 10;
  }
  const salary = (s, m) => wage(s, m) * 12;
  const payroll = (s) => living(s).reduce((sum, m) => sum + wage(s, m), 0);

  function restReason(m) {
    if (m.dead) return m.fate || '사망';
    if (m.left) return m.fired ? '해고' : '이탈';
    if (m.away) return `${m.away} 중`;
    if (m.injury > 0) return '부상';
    if (m.fatigue >= TIRED) return '피로';
    if (m.stress >= STRESSED) return '스트레스';
    return null;
  }
  const available = (s) => living(s).filter((m) => !restReason(m));

  function status(s, m) {
    if (m.civilian) return D.LEVELS[m.level - 1];
    const room = m.potential - total(m.stats);
    if (s.era === '현재') {
      if (m.career === 0 && m.sorties < 3) return '신입';
      if (room <= 2) return '한계';
      return m.career >= 5 ? '베테랑' : '성장 중';
    }
    if (m.joined >= 3 && room <= 2) return '한계';
    if (room >= 14) return '유망주';
    if (total(m.stats) / D.STATS.length < 8.5) return '미숙련';
    return m.sorties === 0 ? '각성 직후' : '성장 중';
  }

  const veteran = (s, m) =>
    (m.civilian ? m.level >= 2 : m.career >= 5 || m.sorties >= 12 || status(s, m) === '한계');
  const rookie = (s, m) => !veteran(s, m) && m.sorties < 3 && (m.civilian ? m.level === 1 : m.career === 0);

  // 기량
  const power = (m) =>
    total(m.stats) + (m.civilian ? m.level * 3 : 9 + D.GRADES.indexOf(m.grade)) + m.souls.length * 6;

  // 낮은 단원일수록 많이 배우고, 한계에 닿으면 거의 늘지 않는다.
  function xpGain(m, risk) {
    if (m.potential - total(m.stats) <= 0) return 2;
    return 10 + risk * 8 + Math.round(Math.max(0, 12 - total(m.stats) / D.STATS.length) * 4);
  }

  // 임무 유형은 들어가야 알 수 있으므로 소재 시대와의 궁합만 본다.
  function fit(m, era) {
    let v = m.stats['역사 지식'];
    if (m.strongEra === era) return v + 100;
    if (has(m, '낯선 시대에 설렘')) v += 10;
    if (has(m, '낯선 시대에 불안함')) v -= 10;
    return v;
  }

  function sortMembers(s, list, key) {
    const offer = s.offers[s.plan.offer] || { risk: 1, era: null };
    const value = {
      강한순: (m) => power(m),
      약한순: (m) => -power(m),
      경험치순: (m) => xpGain(m, offer.risk),
      '시대 적합순': (m) => fit(m, offer.era),
    }[key];
    return [...list].sort((a, b) => value(b) - value(a));
  }

  function grow(s, m, points, beyond) {
    let grown = 0;
    for (let i = 0; i < points; i++) {
      if (!beyond && total(m.stats) >= m.potential) break;
      const open = D.STATS.filter((k) => m.stats[k] < 20);
      if (!open.length) break;
      m.stats[oneOf(s, open)]++;
      grown++;
    }
    m.potential = Math.max(m.potential, total(m.stats));
    return grown;
  }

  function pickCandidate(s, index) {
    need(s, 'draft');
    const c = s.draft.candidates[index];
    if (!c) throw new Error('없는 후보');
    s.draft.history.push(s.draft.candidates);
    s.members.push({ id: s.nextId++, ...c });
    if (s.members.length < DRAFT) s.draft.candidates = candidates(s);
    else startCareer(s);
  }

  function resetCandidates(s) {
    need(s, 'draft');
    if (s.draft.resets <= 0) throw new Error('남은 리셋이 없습니다');
    s.draft.resets--;
    s.draft.candidates = candidates(s);
  }

  // 영입은 공략 사이에 늘 열려 있다. 물색 후보는 마감이 있고, 서류 지원은 다달이 바뀐다. 계약금은 한 해 급여.
  function refreshMarket(s) {
    const market = s.market;
    market.scouted = market.scouted.filter((c) => {
      if (c.deadline >= s.day) return true;
      addNews(s, `${c.name}, 다른 단으로`, `${D.ORGS[s.org].scout}이 살피던 후보가 마감을 넘겨 다른 단에 들어갔다.`);
      return false;
    });
    const keyed = (c, extra) => ({ key: s.nextKey++, ...c, ...extra });
    if (s.day >= market.nextScout) {
      while (market.scouted.length < SCOUTS) {
        market.scouted.push(keyed(candidates(s, 'scout', 1)[0], { deadline: s.day + int(s, 10, 25) }));
      }
      market.nextScout = s.day + SCOUT_CYCLE;
    }
    if (s.day >= market.nextApply) {
      market.applicants = [...candidates(s, 'apply', 3), ...candidates(s, 'apply', 1)].map((c) => keyed(c));
      market.nextApply = s.day + APPLY_CYCLE;
    }
  }

  // 영입이 어긋날 확률. 운영 형태마다 막히는 곳이 다르다.
  function refusal(s, c, fee) {
    if (s.org === '단장') return clamp(0.3 - s.fame / 200, 0.05, 0.3);
    if (s.org === '기업') return 0.05 + (fee * 4 > s.money ? 0.35 : 0);
    if (s.org === '협회') return 0.15;
    if (s.org === '민간') return 0.2;
    return c.foreign ? 0.2 : 0.1;
  }

  function recruit(s, key) {
    need(s, 'map');
    const list = [s.market.scouted, s.market.applicants].find((l) => l.some((c) => c.key === key));
    if (!list) throw new Error('없는 후보');
    const at = list.findIndex((c) => c.key === key);
    const c = list[at];
    if (!c.foreign && koreanBlocked(s)) throw new Error('정착민이 과반이어야 합니다');
    const fee = salary(s, c);
    if (s.money < fee) throw new Error('자금이 모자랍니다');
    list.splice(at, 1);
    if (chance(s, refusal(s, c, fee))) return { ok: false, text: `${c.name}. ${D.ORGS[s.org].refuse}.` };
    s.money -= fee;
    s.tally.spend.recruit += fee;
    const { key: _, deadline, ...person } = c;
    const joined = { id: s.nextId++, ...person, joined: yearNo(s) };
    CK.camp.sign(s, joined);
    s.members.push(joined);
    record(s, '영입', `${c.name} 영입`, [`${c.ability.name}. 계약금 ${money(fee)}.`], [c.name]);
    return { ok: true, text: `${c.name} 영입. 계약금 ${money(fee)}.` };
  }

  // ── 순위표 ──
  // 이미 굴러가던 단은 해를 점수 몇 점을 안고 시작한다. 내 척사단은 영에서 시작한다.
  function headStart(s, strength) {
    const scale = s.era === '이천' ? 0.85 : 1;
    return Math.max(8, Math.round((strength * 100 - 8 + rnd(s) * 12) * scale));
  }
  // 지난 해들까지 쌓은 실적. 2000년대 초반은 척사단이 막 생겨 지난 실적이 없다.
  function pastRecord(s, strength) {
    const score = s.era === '이천' ? 0 : Math.round(strength * strength * 6000 * (0.8 + rnd(s) * 0.4));
    return { score, done: Math.floor(score / 25), truths: Math.floor(score / 50), dead: Math.floor(score / 600) };
  }
  const emptyRecord = () => ({ score: 0, done: 0, truths: 0, dead: 0 });

  function makeTeams(s) {
    const names = D.TEAM_NAMES.filter((n) => n !== s.teamName);
    const count = s.org === '협회' ? TABLE : TABLE - 1;
    const teams = [];
    while (teams.length < count) {
      const pool = teams.length < POOL;
      const strength = pool ? 0.6 + rnd(s) * 0.36 : 0.3 + rnd(s) * 0.4;
      const score = headStart(s, strength);
      teams.push({
        name: take(s, names),
        region: oneOf(s, D.PROVINCES),
        pool,
        strength,
        score, done: Math.floor(score / 25), truths: Math.floor(score / 50), dead: 0, prev: 0,
        total: pastRecord(s, strength),
      });
    }
    return teams;
  }

  const provinceOf = (region) => D.REGIONS[region].near || region;

  // 전국은 올해 점수, 전체는 지난 해들까지 더한 점수, 도는 한 도 안의 올해 점수.
  function ranking(s, scope = '전국', province) {
    const all = scope === '전체';
    const rows = s.teams.map((t) => ({
      name: t.name, player: false, region: t.region, prev: all ? 0 : t.prev,
      score: t.score + (all ? t.total.score : 0), done: t.done + (all ? t.total.done : 0),
      truths: t.truths + (all ? t.total.truths : 0), dead: t.dead + (all ? t.total.dead : 0),
    }));
    if (s.org !== '협회' && s.tally.done + (all ? s.total.done : 0) >= RANK_MIN) {
      const past = all ? s.total : emptyRecord();
      rows.push({
        name: s.teamName, player: true, region: provinceOf(s.region), prev: scope === '전국' ? s.prevRank : 0,
        score: s.score + past.score, done: s.tally.done + past.done,
        truths: s.tally.truths + past.truths, dead: s.tally.dead + past.dead,
      });
    }
    const wanted = scope === '도' ? province || provinceOf(s.region) : null;
    const list = wanted ? rows.filter((r) => r.region === wanted) : rows;
    if (scope === '도') list.forEach((r) => { r.prev = 0; });
    list.sort((a, b) => b.score - a.score || b.truths - a.truths || a.name.localeCompare(b.name, 'ko'));
    return list.map((r, i) => ({ ...r, rank: i + 1, delta: r.prev ? r.prev - (i + 1) : 0 }));
  }

  // 순위표에 없으면 null. 협회 직속은 늘, 나머지는 해낸 임무가 모자랄 때.
  const playerRank = (s) => { const mine = ranking(s).find((r) => r.player); return mine ? mine.rank : null; };

  function rememberRanks(s) {
    if (!s.tally.runs) return;
    const table = ranking(s);
    const byName = new Map(table.filter((r) => !r.player).map((r) => [r.name, r.rank]));
    for (const t of s.teams) t.prev = byName.get(t.name);
    s.prevRank = playerRank(s) || 0;
  }

  const score = ({ completed, truthFound, risk, dead, injured }) =>
    (completed ? 10 + 2 * risk : 0) + (truthFound ? 18 + 3 * risk : 0) - dead * 12 - injured * 3;

  function simulateRivals(s) {
    for (const r of s.teams) {
      if (!chance(s, RIVAL_PACE)) continue;
      const completed = chance(s, r.strength);
      const truthFound = chance(s, r.strength * 0.65);
      const dead = chance(s, 0.14 * (1 - r.strength)) ? 1 : 0;
      const injured = chance(s, 0.3) ? 1 : 0;
      r.score += score({ completed, truthFound, dead, injured, risk: 1 + weighted(s, [22, 28, 26, 16, 8]) });
      r.done += completed ? 1 : 0;
      r.truths += truthFound ? 1 : 0;
      r.dead += dead;
      // 눈에 띄는 일은 그날 지면에 오를 수 있다.
      if (truthFound && chance(s, 0.12)) {
        s.wire.push({ title: `${r.name}, 진실 발굴`, body: `${r.region}의 마경에서 묻힌 사연을 밝혔다.` });
      } else if (dead) s.wire.push({ title: `${r.name} 사망자`, body: `${r.region} 마경에서 한 사람이 돌아오지 못했다.` });
    }
  }

  // ── 연대기와 신문 ──
  // table 은 [항목, 내용] 목록. 연대기에서 표로 보여 준다.
  function record(s, kind, title, lines, people, memorial, table) {
    s.chronicle.push({ day: s.day, kind, title, lines, people, memorial: !!memorial, table: table || null });
  }

  const issueNow = (s) => s.paper[s.paper.length - 1];
  const addNews = (s, title, body, cat = '내 척사단') => issueNow(s).articles.push({ cat, title, body });
  const priceLine = (s) => buyers(s).map((b) => `${b.id} ${money(b.price)}`).join(', ') + '.';

  // 하루 한 호. 대표 기사에는 내 척사단 이야기를 싣지 않는다. 내 소식은 뒤에 붙는다.
  function openIssue(s) {
    const others = ranking(s).filter((t) => !t.player);
    const [first, second] = others;
    const mid = oneOf(s, others.slice(2, 10)); // 순위권 상단은 열 손가락 안
    const province = D.PROVINCES[s.day % D.PROVINCES.length];
    const local = ranking(s, '도', province).find((t) => !t.player);
    const pick = (list, step) => list[(s.day + step) % list.length];
    const item = (cat, story) => ({ cat, title: story.title, body: story.body });
    const top = [
      { title: `${first.name} 선두`, body: `${first.score}점으로 맨 앞이다. 올해 임무 ${first.done}건을 끝내고 진실 ${first.truths}건을 밝혔다. 2위 ${second.name}${second.score === first.score ? '와 같은 점수다' : `와는 ${first.score - second.score}점 차다`}.` },
      { title: `${mid.name} ${mid.rank}위`, body: `올해 임무 ${mid.done}건, 진실 ${mid.truths}건. 돌아오지 못한 사람은 ${mid.dead}명이다.` },
      { title: `${province} 으뜸 ${local.name}`, body: `${local.score}점으로 ${province}에서 가장 앞선다. 같은 도의 단들이 뒤를 쫓는다.` },
    ];
    const wire = [...s.wire];
    const field = wire.length ? take(s, wire) : null;
    const lead = item(...pick([['마경', pick(D.NEWS[s.era].마경, 0)], ['순위권', top[0]], ['협회', pick(D.NEWS[s.era].협회, 0)], ['세계', pick(D.NEWS.세계, 0)]], 0));
    const rest = [
      ['마경', pick(D.NEWS[s.era].마경, 2)],
      ['마경', pick(D.NEWS[s.era].마경, 4)],
      ['순위권', pick(top, 1)],
      ['순위권', pick(top, 2)],
      ['협회', pick(D.NEWS[s.era].협회, 3)],
      ['해외', pick(D.NEWS.해외, 0)],
      ['해외', pick(D.NEWS.해외, 3)],
      ['세계', pick(D.NEWS.세계, 4)],
    ].map(([cat, story]) => item(cat, story)).filter((a) => a.title !== lead.title);
    if (field) rest.push(item('척사단', field));
    rest.push(item('시세', { title: '거울석 시세', body: priceLine(s) }));
    const { y, m, d } = dateOf(s.day);
    const real = s.era === '이천' ? D.EVENTS.find((e) => e.y === y && e.m === m && e.d === d) : null;
    s.paper.push({ day: s.day, articles: [lead, ...rest], real: real ? { title: real.title, body: real.body } : null });
    if (s.paper.length > PAPER_KEEP) s.paper.shift();
  }

  // ── 해 ──
  function rollPrices(s) {
    s.prices = {};
    for (const b of D.BUYERS[s.era]) {
      if (b.fixed) continue;
      // 민간 모임은 흥정에 서툴러 민간 값이 더 크게 흔들린다.
      const wide = b.kind === '민간' ? D.ORGS[s.org].priceSwing || 1 : 1;
      const [lo, hi] = b.swing.map((v) => 1 + (v - 1) * wide);
      s.prices[b.id] = Math.round((b.price * (lo + rnd(s) * (hi - lo))) / 100) * 100;
    }
  }

  function startCareer(s) {
    s.draft = null;
    const cs = caseOf(s);
    for (let i = 0; i < (cs ? cs.injured : 0); i++) {
      const m = oneOf(s, s.members.filter((x) => x.injury === 0));
      m.injury = 10;
      m.wound = '지난 사고에서 다치다';
    }
    Object.assign(s, {
      day: dayOf(s.startYear, 3, int(s, 2, 9)),
      stones: 0,
      relics: [],
      gear: { bandage: { 붕대1: 4 }, rice: { 주먹밥1: 2 }, lunch: {}, drink: { 음료1: 2 }, lantern: 1, costume: {} },
      standing: [],
      wire: [],
      total: emptyRecord(),
      everRan: false,
      nextKey: 1,
      domestic: null,
      teams: makeTeams(s),
      score: 0,
      prevRank: 0,
      tally: emptyTally(),
      truthCount: 0,
      recentDeaths: [],
      bigAccident: false,
      cards: {},
      plan: { offer: null, picked: [], sort: SORTS[0], items: emptyItems() },
      mission: null,
      run: null,
      report: null,
      settlement: null,
      sale: null,
      chronicle: [],
      paper: [],
      screen: 'map',
    });
    CK.camp.setup(s, cs);
    rollPrices(s);
    rollOffers(s);
    s.market = { scouted: [], applicants: [], nextScout: s.day, nextApply: s.day };
    record(s, '창단', `${s.teamName} ${s.mode === '창단' ? '창단' : '인수'}`,
      [`본거지 ${s.region}. ${D.ORGS[s.org].label}.`, `${s.members.map((m) => m.name).join(', ')}.`],
      s.members.map((m) => m.name));
    openIssue(s);
    refreshMarket(s);
    const strong = [...s.teams].sort((a, b) => b.strength - a.strength).slice(0, 3).map((t) => t.name);
    issueNow(s).articles.unshift({
      cat: '순위권',
      title: `올해 눈여겨볼 단 ${strong[0]}`,
      body: `${josa(strong.join(', '), '이', '가')} 첫손에 꼽힌다. 새로 문을 연 단들도 첫 마경을 고르고 있다.`,
    });
    addNews(s, `${s.teamName} 첫발`, '새 척사단이 협회에 이름을 올렸다.');
  }

  // 실적이 가장 나쁜 단이 사라지고 아래 단이 올라온다.
  function reshuffle(s) {
    const worst = s.teams.filter((t) => t.pool).sort((a, b) => a.score - b.score)[0];
    const riser = s.teams.filter((t) => !t.pool).sort((a, b) => b.score - a.score)[0];
    const used = new Set(s.teams.map((t) => t.name).concat(s.teamName));
    const free = D.TEAM_NAMES.filter((n) => !used.has(n));
    if (!worst || !riser || !free.length) return null;
    const gone = worst.name;
    Object.assign(worst, {
      name: take(s, free), region: oneOf(s, D.PROVINCES), pool: false, strength: 0.3 + rnd(s) * 0.4, total: emptyRecord(),
    });
    riser.pool = true;
    riser.strength = Math.min(0.96, riser.strength + 0.2);
    return { gone, up: riser.name };
  }

  const goalText = (g) =>
    ({
      명성이익: '명성과 이익', 명성: '명성', 자금: '자금 확보', 생존: '사망자 없음',
      순위: `순위 ${g.n}위 이내`, 거울석: `거울석 ${g.n}개`, 진실: `진실 ${g.n}건`,
    })[g.type];

  // 대항전은 상위 열여섯 단이 겨룬다. 협회 직속 단도 나간다.
  function leagueStrength(s) {
    const best = living(s).map(power).sort((a, b) => b - a).slice(0, 6);
    if (!best.length) return 0;
    const avg = best.reduce((a, b) => a + b, 0) / best.length;
    return avg + (s.org === '외국인' ? 12 : 0) + (s.org === '협회' ? 6 : 0) + (s.morale - MORALE_MAX) * 2;
  }

  // scale 은 상금과 명성의 크기. 국내 대항전은 국가 대항전의 절반이다.
  function runContest(s, scale) {
    const mine = leagueStrength(s) + rnd(s) * 12 - 6;
    const others = [...s.teams].sort((a, b) => b.strength - a.strength).slice(0, 15)
      .map((t) => ({ name: t.name, value: (s.era === '이천' ? 54 : 66) + t.strength * 24 + rnd(s) * 12 - 6 }))
      .sort((a, b) => b.value - a.value);
    const place = living(s).length ? 1 + others.filter((o) => o.value > mine).length : 16;
    const boost = (s.org === '협회' ? 1.5 : 1) * scale;
    const prize = (place === 1 ? 6000 : place <= 4 ? 3000 : place <= 8 ? 1000 : 0) * boost;
    const fame = (place === 1 ? 12 : place <= 4 ? 6 : place <= 8 ? 3 : 0) * boost;
    addFame(s, fame);
    return { place, prize, winner: place === 1 ? s.teamName : others[0].name };
  }

  // 국내 대항전은 첫째 해부터 해마다 가을(10월 1일)에 연다.
  function holdDomestic(s) {
    if (!living(s).length || (s.settlement && s.settlement.disbanded)) return;
    const { y } = dateOf(s.day);
    const result = runContest(s, 0.5);
    s.money += result.prize;
    s.domestic = { year: y, ...result };
    record(s, '대항전', `${y}년 국내 대항전`,
      [`${result.place}위. 우승 ${result.winner}. 상금 ${money(result.prize)}.`], living(s).map((m) => m.name));
    addNews(s, `국내 대항전 우승 ${result.winner}`, `${s.teamName}의 성적은 ${result.place}위.`, '협회');
  }

  const emptySpend = () => ({ salary: 0, repair: 0, travel: 0, comfort: 0, treatment: 0, recruit: 0, build: 0, severance: 0, shop: 0 });
  const emptyTally = () => ({ done: 0, truths: 0, dead: 0, missing: 0, stones: 0, runs: 0, spend: emptySpend() });
  const staffCount = (s) => 2 + Math.floor(living(s).length / 4);

  // 12월 31일이 지나기 직전에 한 번만 부른다. 월급은 달마다 이미 나갔고 여기서는 적기만 한다.
  function closeYear(s) {
    const year = dateOf(s.day).y;
    const no = yearNo(s);
    const rank = playerRank(s);
    // 국가 대항전은 2000년대에는 다섯째 해부터 열린다.
    const league = s.era !== '이천' || no >= CIVIL_YEARS ? runContest(s, 1) : null;
    const domestic = s.domestic && s.domestic.year === year ? s.domestic : null;
    const lost = s.tally.dead + s.tally.missing;
    const goals = s.goals.map((g) => {
      const met = {
        거울석: () => s.tally.stones >= g.n,
        진실: () => s.tally.truths >= g.n,
        순위: () => rank !== null && rank <= g.n,
        생존: () => s.tally.runs > 0 && lost === 0,
      }[g.type];
      return { text: goalText(g), met: met ? met() : null };
    });
    const bonus = goals.filter((g) => g.met).length * GOAL_BONUS;
    // 기업 후원은 순위를 낸 단에만 붙는다. 협회 직속 단은 받지 않는다.
    const sponsor = rank === null || !s.tally.runs ? 0 : rank <= 10 ? 4000 : rank <= 30 ? 2000 : 0;
    const paid = s.tally.spend.salary;
    const yearly = payroll(s) * 12;
    const staff = price(s, staffCount(s) * STAFF_PAY);
    const building = price(s, BUILDING + CK.camp.upkeep(s));
    const dues = price(s, DUES);
    const interest = s.money < 0 ? Math.round((-s.money * INTEREST) / 10) * 10 : 0;
    const costs = { ...s.tally.spend, staff, building, dues, interest };
    costs.total = Object.values(costs).reduce((a, b) => a + b, 0);
    s.money += bonus + sponsor + (league ? league.prize : 0) - staff - building - dues - interest;

    const grown = [];
    for (const m of living(s)) {
      if (m.civilian && m.level < 4 && chance(s, 0.12)) m.level++;
      m.career++;
      if (m.delta) grown.push({ name: m.name, gain: m.delta });
    }
    for (const m of s.members) m.delta = 0;
    // 꺾인 사기는 해가 바뀌며 하나씩 돌아온다.
    if (s.morale < MORALE_MAX) s.morale++;

    const renewed = CK.camp.turnYear(s, year);

    // 국제 기구의 법안으로 다섯째 해가 끝나면 민간인은 척사로 남지 못한다.
    if (s.era === '이천' && s.org !== '민간' && no === CIVIL_YEARS) {
      const leaving = living(s).filter((m) => m.civilian);
      if (leaving.length) {
        leaving.forEach((m) => { m.left = true; });
        const names = leaving.map((m) => m.name);
        record(s, '이탈', '민간 단원 활동 종료',
          ['국제 기구의 법안으로 민간인은 척사로 활동할 수 없게 됐다.', `${names.join(', ')}.`], names);
        s.market.scouted = s.market.scouted.filter((c) => !c.civilian);
        s.market.applicants = s.market.applicants.filter((c) => !c.civilian);
      }
    }

    let reason = null;
    if (living(s).length === 0) reason = '인원 부족';
    else if (s.bigAccident) reason = '큰 사고';
    else if (no > SAFE_YEARS && s.money < -yearly) reason = '파산';
    else if (s.org === '민간' && no >= CIVIL_YEARS) reason = '제도 정착';

    // 기업 운영은 평가가 나쁘면 본사가 가장 약한 단원의 방출을 요구한다.
    let demand = null;
    const target = s.goals.find((g) => g.type === '거울석');
    const missed = target && s.tally.stones < target.n;
    if (!reason && s.org === '기업' && (missed || lost >= CORP_LOSSES) && living(s).length > 1) {
      const low = living(s).reduce((a, b) => (power(b) < power(a) ? b : a));
      demand = {
        id: low.id, name: low.name, why: missed ? '거울석 목표 미달' : '사상자 과다',
        cut: Math.max(5000, Math.round(yearly / 20) * 10), answer: null,
      };
    }

    const summary = `${s.teamName}의 ${year}년. 원정 ${s.tally.runs}번에서 임무 ${s.tally.done}건을 끝내고 진실 ${s.tally.truths}건을 밝혔다. ` +
      `사망 ${s.tally.dead}명, 실종 ${s.tally.missing}명, ${rank === null ? `명성 ${Math.round(s.fame)}` : `순위 ${rank}위`}` +
      `${league ? `, 국가 대항전 ${league.place}위` : ''}. ` +
      (reason ? `${josa(reason, '으로', '로')} 단은 문을 닫고 연대기는 여기서 맺는다.` : '단은 새해로 이어진다.');

    const table = ranking(s);
    s.settlement = {
      due: true, year, rank, league, domestic, goals, bonus, sponsor, payroll: paid, costs, money: s.money, grown, demand,
      disbanded: !!reason, reason, summary, fame: Math.round(s.fame), tally: { ...s.tally }, renewed,
      table: table.filter((r) => r.rank <= 10 || r.player),
    };
    record(s, '결산', reason ? `${year}년 결산과 해산` : `${year}년 결산`, [summary], living(s).map((m) => m.name), false, [
      ['원정', `${s.tally.runs}번`], ['임무 성공', `${s.tally.done}건`], ['진실', `${s.tally.truths}건`],
      ['사망', `${s.tally.dead}명`], ['실종', `${s.tally.missing}명`],
      ['순위', rank === null ? (s.org === '협회' ? '제외' : '순위 밖') : `${rank}위`],
      ...(league ? [['국가 대항전', `${league.place}위`]] : []), ['월급', money(paid)], ['잔액', money(s.money)],
    ]);
    addNews(s, `${table[0].name}, ${year}년 순위 일위`, `${table[0].score}점으로 한 해를 마쳤다.`, '순위권');
    if (league) addNews(s, `국가 대항전 우승 ${league.winner}`, `${s.teamName}의 성적은 ${league.place}위.`, '협회');
    if (reason) addNews(s, `${s.teamName} 해산`, summary);

    s.total.score += s.score;
    s.total.done += s.tally.done;
    s.total.truths += s.tally.truths;
    s.total.dead += s.tally.dead;
    s.score = 0;
    s.prevRank = 0;
    s.tally = emptyTally();
    if (reason) return;

    for (const t of s.teams) {
      for (const k of ['score', 'done', 'truths', 'dead']) t.total[k] += t[k];
    }
    const moved = reshuffle(s);
    for (const t of s.teams) {
      t.strength = clamp(t.strength + rnd(s) * 0.1 - 0.05, 0.25, 0.96);
      const score = headStart(s, t.strength);
      Object.assign(t, { score, done: Math.floor(score / 25), truths: Math.floor(score / 50), dead: 0, prev: 0 });
    }
    if (moved) addNews(s, `${moved.gone} 해산`, `빈자리에 ${josa(moved.up, '이', '가')} 올라섰다.`);
    refillForeigners(s);
  }

  function refillForeigners(s) {
    if (s.org !== '외국인') return;
    const foreigners = () => living(s).filter((m) => m.foreign).length;
    while (foreigners() * 2 <= living(s).length) {
      const taken = new Set(s.members.map((m) => m.name));
      const m = makeMember(s, taken, { foreign: true, civilian: false });
      const joined = { id: s.nextId++, ...m };
      CK.camp.sign(s, joined);
      s.members.push(joined);
      record(s, '영입', `${m.name} 합류`, ['정착민 과반을 채우려 합류했다.'], [m.name]);
    }
  }

  function answerDemand(s, accept) {
    need(s, 'settle');
    const t = s.settlement;
    if (!t.demand || t.demand.answer !== null) throw new Error('답할 요구가 없습니다');
    const m = member(s, t.demand.id);
    if (accept) {
      m.left = true;
      s.morale = Math.max(MORALE_MIN, s.morale - 1);
      record(s, '방출', `${m.name} 방출`, [`${t.demand.why}. 본사 요구로 단을 떠났다. 남은 단원의 사기가 떨어졌다.`], [m.name]);
      refillForeigners(s);
    } else {
      s.money -= t.demand.cut;
      record(s, '삭감', '본사 자금 삭감', [`${m.name} 방출 요구를 거절해 ${money(t.demand.cut)}이 깎였다.`], [m.name]);
    }
    t.demand.answer = accept;
    t.money = s.money;
  }

  function payWages(s) {
    const sum = payroll(s);
    s.money -= sum;
    s.tally.spend.salary += sum;
  }

  function passDays(s, days, away = []) {
    for (let i = 0; i < days; i++) {
      // 월급은 달이 바뀌기 전날 나간다. 섣달 월급은 그해 결산에 든다.
      if (dateOf(s.day + 1).d === 1 && !(s.settlement && s.settlement.disbanded)) payWages(s);
      if (dateOf(s.day + 1).y !== dateOf(s.day).y && !(s.settlement && s.settlement.disbanded)) closeYear(s);
      s.day++;
      s.wire = [];
      simulateRivals(s);
      const lounge = CK.camp.facilityLevel(s, '휴게실');
      for (const m of s.members) {
        if (m.injury > 0 && --m.injury === 0) m.wound = null;
        if (!m.dead && !m.away && !away.includes(m.id)) {
          relax(m, { fatigue: DAILY_RECOVERY.fatigue, stress: DAILY_RECOVERY.stress + lounge });
        }
      }
      CK.camp.passDay(s, away);
      rollPrices(s);
      openIssue(s);
      const today = dateOf(s.day);
      if (today.m === 10 && today.d === 1) holdDomestic(s);
      refreshMarket(s);
    }
  }

  // ── 공고 ──
  // 섬(제주)은 바다 소재가 가장 잘 뜬다.
  function cardWeight(c, region) {
    if (D.REGIONS[region].island && c.marine) return 10;
    if (c.war && (region === '경기' || region === '강원')) return 10;
    return c.regions.includes(region) ? 5 : 1;
  }

  // 실패한 마경은 사라지지 않고 게시판에 남는다. 성공한 소재는 한동안 빠진다.
  function drawOffer(s, pool) {
    const card = pool.splice(weighted(s, pool.map((c) => cardWeight(c, s.region))), 1)[0];
    const region = card.regions.includes(s.region) ? s.region : oneOf(s, card.regions);
    // 첫 원정 전에는 쉬운 마경만 올라온다.
    const risk = s.everRan ? 1 + weighted(s, [22, 28, 26, 16, 8]) : 1 + weighted(s, [1, 1]);
    return {
      cardId: card.id,
      era: card.era,
      risk,
      cap: 1 + weighted(s, [5, 10, 20, 30, 20, 15]),
      days: int(s, ...DAYS_BY_RISK[risk]),
      type: oneOf(s, card.types),
      region,
      trap: chance(s, 0.45),
      rest: chance(s, 0.45),
    };
  }

  const openCards = (s, listed) =>
    D.CARDS.filter((c) => (s.cards[c.id] || 0) <= s.day && !listed.some((o) => o.cardId === c.id));

  // 정보로 알아낸 마경. 내용을 알고 들어가며 서른 날 동안 게시판에 남는다.
  function makeLead(s) {
    const pool = openCards(s, [...s.standing, ...s.leads, ...s.offers]);
    if (!pool.length) return null;
    const lead = { ...drawOffer(s, pool), lead: true, until: s.day + LEAD_DAYS };
    s.leads.push(lead);
    s.offers.push(lead);
    return lead;
  }

  function rollOffers(s) {
    s.leads = s.leads.filter((o) => o.until >= s.day);
    s.offers = s.standing.map((o) => ({ ...o, again: true }));
    const want = Math.max(3, s.offers.length + 1) + s.leads.length;
    s.offers.push(...s.leads.filter((l) => !s.standing.some((o) => o.cardId === l.cardId)));
    const pool = openCards(s, s.offers);
    while (s.offers.length < want && pool.length) s.offers.push(drawOffer(s, pool));
  }

  const price = (s, n) => Math.round((n * ERA_COST[s.era]) / 10) * 10;

  function travelCost(s, offer, people) {
    const [a, b] = [D.REGIONS[s.region], D.REGIONS[offer.region]];
    const tier = s.region === offer.region ? 0
      : a.island || b.island ? 3
        : Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) < 160 ? 1 : 2;
    return price(s, TRAVEL[tier] * people);
  }

  const cardOf = (mission) => D.CARDS.find((c) => c.id === mission.cardId);

  // ── 편성 ──
  // bandage 는 붕대 개수, bandageId 는 어느 붕대인지. rice, lunch, drink 는 가져갈 전투 식량.
  const emptyItems = () => ({ bandage: 0, bandageId: null, rice: null, lunch: null, drink: null, lantern: false, costume: false, relic: null });
  const FOODS = ['rice', 'lunch', 'drink'];
  const itemOf = (kind, id) => D.CONSUMABLES[kind].items.find((i) => i.id === id) || null;
  // 2000년대 첫해에는 1단계만 판다.
  const unlocked = (s, stage) => stage === 1 || s.era !== '이천' || yearNo(s) > 1;

  function chooseOffer(s, index) {
    need(s, 'map');
    if (!s.offers[index]) throw new Error('없는 마경');
    s.plan.offer = index;
  }

  function togglePick(s, id) {
    need(s, 'map');
    const picked = s.plan.picked;
    const at = picked.indexOf(id);
    if (at >= 0) picked.splice(at, 1);
    else {
      picked.push(id);
      delete s.chores[id];
    }
  }

  // 정렬 순서대로 정원만큼 고른다. 이미 그렇게 골라 두었으면 모두 비운다.
  function pickAll(s) {
    need(s, 'map');
    const offer = s.offers[s.plan.offer];
    const ready = sortMembers(s, available(s), s.plan.sort);
    const want = ready.slice(0, offer ? offer.cap : ready.length).map((m) => m.id);
    const same = want.length === s.plan.picked.length && want.every((id) => s.plan.picked.includes(id));
    s.plan.picked = same ? [] : want;
    for (const id of s.plan.picked) delete s.chores[id];
  }

  function setPlan(s, patch) {
    need(s, 'map');
    Object.assign(s.plan, patch);
  }

  function packItems(s, want, party, era) {
    const owned = (kind, id) => (id && s.gear[kind][id] > 0 ? id : null);
    const cheapest = D.CONSUMABLES.bandage.items.find((i) => s.gear.bandage[i.id] > 0);
    const bandageId = owned('bandage', want.bandageId) || (cheapest ? cheapest.id : null);
    return {
      bandage: clamp(want.bandage || 0, 0, Math.min(bandageId ? s.gear.bandage[bandageId] : 0, party)),
      bandageId,
      rice: owned('rice', want.rice),
      lunch: owned('lunch', want.lunch),
      drink: owned('drink', want.drink),
      lantern: !!want.lantern && s.gear.lantern > 0,
      // 맞춤복은 나가는 사람 수만큼 있어야 입는다.
      costume: !!want.costume && (s.gear.costume[era] || 0) >= party,
      relic: s.relics.includes(want.relic) ? want.relic : null,
    };
  }

  // key 가 소모품이면 arg 는 품목, costume 이면 시대, material 이면 재료 이름.
  function buyGear(s, key, arg, count = 1) {
    need(s, 'map');
    if (!Number.isInteger(count) || count < 1) throw new Error('수량이 잘못됐습니다');
    let cost;
    let give;
    if (D.CONSUMABLES[key]) {
      const item = itemOf(key, arg);
      if (!item) throw new Error('없는 품목');
      if (!unlocked(s, item.stage)) throw new Error('아직 팔지 않습니다');
      cost = item.price * count;
      give = () => { s.gear[key][arg] = (s.gear[key][arg] || 0) + count; };
    } else if (key === 'material') {
      if (!D.SHOP_MATERIALS[arg]) throw new Error('팔지 않는 재료');
      cost = shopPrice(s, arg) * count;
      give = () => { s.materials[arg] += count; };
    } else if (key === 'costume') {
      if (!D.COSTUMES[arg]) throw new Error('없는 시대');
      cost = D.GEAR.costume.price * count;
      give = () => { s.gear.costume[arg] = (s.gear.costume[arg] || 0) + count; };
    } else if (key === 'lantern') {
      if (s.gear.lantern) throw new Error('이미 있습니다');
      cost = D.GEAR.lantern.price;
      give = () => { s.gear.lantern = 1; };
    } else throw new Error('없는 품목');
    if (s.money < cost) throw new Error('자금이 모자랍니다');
    s.money -= cost;
    s.tally.spend.shop += cost;
    give();
  }
  const shopPrice = (s, name) => price(s, D.SHOP_MATERIALS[name]);

  // ── 치료와 해고 ──
  const hospitalCost = (s, m) => price(s, HOSPITAL_PER_DAY * m.injury);

  // 부상 한 번에 한 번 치료할 수 있다. how 는 'hospital' 이거나 붕대 품목.
  function treat(s, id, how) {
    if (s.screen !== 'map' && s.screen !== 'report') throw new Error('지금 할 수 없는 행동');
    const m = member(s, id);
    if (!m || m.dead || m.left || m.away || !m.injury) throw new Error('치료할 부상이 없습니다');
    if (m.treated) throw new Error('이미 치료했습니다');
    if (how === 'hospital') {
      const cost = hospitalCost(s, m);
      if (s.money < cost) throw new Error('자금이 모자랍니다');
      s.money -= cost;
      s.tally.spend.treatment += cost;
      m.injury = Math.floor(m.injury / 2);
    } else {
      const item = itemOf('bandage', how);
      if (!item || !(s.gear.bandage[how] > 0)) throw new Error('붕대가 없습니다');
      s.gear.bandage[how]--;
      m.injury = Math.floor(m.injury * item.heal);
    }
    if (!m.injury) m.wound = null;
    m.treated = true;
  }

  // 월급 석 달치를 주고 내보낸다. 남은 단원의 사기가 떨어진다.
  function fire(s, id) {
    need(s, 'map');
    const m = member(s, id);
    if (!m || m.dead || m.left) throw new Error('없는 단원');
    if (m.away) throw new Error('나가 있는 단원은 해고할 수 없습니다');
    if (living(s).length < 2) throw new Error('마지막 단원은 해고할 수 없습니다');
    const cost = wage(s, m) * FIRE_MONTHS;
    s.money -= cost;
    s.tally.spend.severance += cost;
    m.left = true;
    m.fired = true;
    s.morale = Math.max(MORALE_MIN, s.morale - FIRE_MORALE);
    s.plan.picked = s.plan.picked.filter((x) => x !== id);
    delete s.chores[id];
    record(s, '해고', `${m.name} 해고`, [`월급 석 달치 ${money(cost)}을 주고 내보냈다. 남은 단원의 사기가 떨어졌다.`], [m.name]);
    refillForeigners(s);
  }

  // ── 단장의 한마디 ──
  // 파티에 노련한 사람이 있는지, 신입이 있는지에 따라 같은 말이 다르게 들린다.
  function speak(s, speech, party, lines) {
    const run = s.run;
    const old = party.filter((m) => veteran(s, m));
    const young = party.filter((m) => rookie(s, m));
    const sour = () => {
      s.morale = Math.max(MORALE_MIN, s.morale - 1);
      lines.push(`${josa(old[0].name, '이', '가')} 못마땅한 얼굴로 신발 끈을 고쳐 맨다. 사기가 떨어졌다.`);
    };
    if (speech === '북돋기') {
      if (old.length) return sour();
      run.spirit = young.length ? 1 : 0.5;
      lines.push(`${josa((young[0] || party[0]).name, '이', '가')} 주먹을 쥐고 앞장선다.`);
    } else if (speech === '안전하게 가기') {
      run.careful = true;
      if (old.length) return sour();
      lines.push('서로의 거리를 좁히고 천천히 들어선다.');
    } else if (speech === '맡긴다') {
      if (old.length && !young.length) {
        run.spirit = 1;
        lines.push(`${josa(old[0].name, '이', '가')} 말없이 고개를 끄덕이고 순서를 정한다.`);
      } else if (young.length) {
        for (const m of young) m.stress = Math.min(100, m.stress + 10);
        lines.push(`${josa(young[0].name, '은', '는')} 무엇을 해야 할지 몰라 뒤를 돌아본다.`);
      }
    }
  }

  // ── 공략 ──
  function startRun(s, override) {
    need(s, 'map');
    if (override) Object.assign(s.plan, override);
    const offer = s.offers[s.plan.offer];
    if (!offer) throw new Error('공고를 고르세요');
    const unique = [...new Set(s.plan.picked)];
    if (unique.length < 1 || unique.length > offer.cap) throw new Error('출전 인원이 맞지 않습니다');
    const ok = new Set(available(s).map((m) => m.id));
    if (!unique.every((id) => ok.has(id))) throw new Error('출전할 수 없는 단원');
    const items = packItems(s, s.plan.items || emptyItems(), unique.length, offer.era);
    const meals = FOODS.map((kind) => items[kind] && itemOf(kind, items[kind])).filter(Boolean);
    const brought = items.bandage > 0 || meals.length > 0 || items.lantern || items.costume || !!items.relic;
    for (const kind of FOODS) if (items[kind]) s.gear[kind][items[kind]]--;
    const sum = (key) => meals.reduce((n, i) => n + (i[key] || 0), 0);
    s.morale = Math.min(MORALE_MAX, s.morale + sum('cheer'));
    const speech = D.SPEECHES.includes(s.plan.speech) ? s.plan.speech : '말없이 보낸다';
    s.plan.speech = null;
    s.mission = { ...offer, from: s.day };
    s.sale = null;
    const vitals = {};
    for (const id of unique) {
      const m = member(s, id);
      vitals[id] = { hp: 100 - Math.round(m.fatigue * 0.3), mp: 100 - Math.round(m.stress * 0.5) };
    }
    s.run = {
      ids: unique, items, stage: 0, momentum: 0, log: [], pending: null,
      hurt: [], severe: [], dead: [], causes: {}, dig: null, forced: false, lastActor: null,
      brought, speech, spirit: 0, careful: false, credit: {},
      boost: sum('boost'), lore: sum('lore'), after: sum('after'), relief: { fatigue: sum('fatigue'), stress: sum('stress') },
      vitals, prevVitals: JSON.parse(JSON.stringify(vitals)), collabs: collabsFor(unique.map((id) => member(s, id))),
      done: false, wiped: false, retreated: false, completed: false, truthFound: false, finale: null,
    };
    s.screen = 'run';
    const party = unique.map((id) => member(s, id));
    const lines = [];
    if (speech !== '말없이 보낸다') speak(s, speech, party, lines);
    for (const meal of meals) lines.push(`${josa(meal.name, '을', '를')} 나눠 먹는다.`);
    const together = CK.bondBonus(s, unique);
    if (together >= 0.5) lines.push('눈짓만으로 자리가 정해진다.');
    else if (together <= -0.5) lines.push('누가 앞에 설지를 두고 말이 날카로워진다.');
    if (lines.length) s.run.log.push({ kind: speech === '말없이 보낸다' ? '관계' : speech, room: '출전', outcome: null, lines });
    resolveRoom(s); // 진입 한 번으로 첫 장면까지 연다.
  }

  const member = (s, id) => s.members.find((m) => m.id === id);
  const standing = (s) => s.run.ids.filter((id) => !s.run.dead.includes(id)).map((id) => member(s, id));

  function memberCheck(s, m, family, room) {
    const card = cardOf(s.mission);
    const run = s.run;
    const [a, b] = D.FAMILY_STATS[family];
    let v = (m.stats[a] + m.stats[b]) / 2;
    if (m.ability.family === family) v += m.civilian ? m.level * 0.25 : 3;
    else if (m.ability.family === '전체') v += 1;
    if (m.strongEra === card.era) v += family === '탐구' ? 3 : 2;
    if (family === '탐구' && card.regions.includes(m.origin)) v += 2;
    if (card.marine && D.REGIONS[m.origin] && D.REGIONS[m.origin].island) v += 2; // 섬에서 난 사람은 바다를 안다.
    v += m.souls.length * 2;
    const hurt = run.hurt.includes(m.id);
    if (hurt) v -= has(m, HURT_TRAIT) ? 1 : 3;

    const late = room >= 3;
    const strange = m.strongEra !== card.era;
    if (m.motive === '애국' && room === 3) v += 1;
    if (has(m, '물러서지 않음') && hurt) v += 3;
    if (has(m, '겁이 많음') && room === 1) v -= 2;
    if (has(m, '진실에 집착함') && room === 3) v += 3;
    if (has(m, '쉽게 지침') && late) v -= 2;
    if (has(m, '침착함')) v += 1;
    if (has(m, '성급함')) v += late ? -1 : 2;
    if (has(m, '기록을 꼼꼼히 남김') && room === 3) v += 2;
    if (has(m, '명예를 중시함') && room === 4) v += 2;
    if (has(m, '협회를 믿음')) v += s.org === '협회' ? 2 : 0.5;
    if (has(m, '협회를 의심함') && room === 3) v += 2;
    if (has(m, '낯선 시대에 설렘') && strange) v += 1.5;
    if (has(m, '낯선 시대에 불안함') && strange) v -= 2;
    // 특성의 나쁜 점
    if (has(m, '침착함') && room === 4) v -= 1.5;
    if (has(m, '협회를 믿음') && room === 3) v -= 1;
    if (has(m, '협회를 의심함') && room === 0) v -= 1;
    if (has(m, '함정을 의심함') && room === 2) v -= 1;
    if (has(m, '휴식 때 잘 쉼') && room === 0) v -= 1;
    if (has(m, '낯선 시대에 불안함') && !strange) v += 2;
    if (has(m, '후퇴를 부끄러워함') && run && run.forced) v += 2;
    if (has(m, '후퇴 판단을 잘함') && run && run.forced) v -= 1.5;
    return v;
  }

  function teamCheck(s, family, room, extra) {
    const team = standing(s);
    const avg = team.reduce((sum, m) => sum + memberCheck(s, m, family, room), 0) / team.length;
    const spirit = (s.morale - MORALE_MAX) * MORALE_DRAG;
    let v = avg + (team.length / s.mission.cap) * 3 + spirit + s.run.momentum * 0.7 + extra;
    v += s.run.spirit + CK.bondBonus(s, team.map((m) => m.id));
    if (s.mission.lead) v += 1;
    if (family === '탐구') v += CK.camp.facilityLevel(s, '기록실') * 0.4;
    if (s.org === '외국인') v += 1;
    if (s.run.items.costume) v += 1;
    v += s.run.boost;
    if (family === '탐구') v += s.run.lore;
    if (s.guides[s.mission.cardId]) v += 1; // 공략법을 알아 두었다.
    if (team.length > 1 && anyHas(team, '신인을 챙김') && team.some((m) => m.sorties === 0)) v += 1;
    v += rnd(s) * 8 - 4;
    // 제도가 자리 잡은 현재 시대의 마경은 그만큼 거칠다.
    const margin = v - (10.6 + (s.era === '현재' ? 1 : 0) + s.mission.risk * 1.45);
    if (margin >= 4) return '대성공';
    if (margin >= 0) return '성공';
    if (margin >= -4) return '고전';
    return '실패';
  }

  // 직업 조합 협업. 민간 단원 둘이 갈래를 나눠 가질 때만 생기고, 한 원정에 한 번씩 쓴다.
  function collabsFor(party) {
    const civil = party.filter((m) => m.civilian);
    const does = (m, kind) => (kind === '치유' ? m.ability.extra === '치유' : m.ability.family === kind);
    const found = [];
    for (const c of D.COLLABS) {
      for (const a of civil) {
        const b = does(a, c.need[0]) && civil.find((x) => x !== a && does(x, c.need[1]));
        if (!b) continue;
        found.push({ id: c.id, a: `${a.name}(${a.ability.name})`, b: `${b.name}(${b.ability.name})`, used: false });
        break;
      }
    }
    return found;
  }

  function useCollab(s, id) {
    const c = s.run.collabs.find((x) => x.id === id && !x.used);
    if (!c) return null;
    c.used = true;
    const pair = `${josa(c.a.replace(/\(.*\)$/, ''), '과', '와')} ${josa(c.b.replace(/\(.*\)$/, ''), '이', '가')}`;
    return `협업. ${D.COLLABS.find((x) => x.id === id).text.replace('{둘}', pair)}`;
  }

  // 한 명이 다치거나 돌아오지 못한다. 이미 다친 사람이 또 다치면 중상이 된다.
  function strike(s, m, deathChance, lines, [cause, wound], actor) {
    const run = s.run;
    const already = run.hurt.includes(m.id);
    const beside = actor && actor.id !== m.id ? `${actor.name}의 곁에서 ` : '';
    if (chance(s, deathChance + (already && deathChance ? 0.008 : 0))) {
      run.dead.push(m.id);
      run.hurt = run.hurt.filter((id) => id !== m.id);
      run.severe = run.severe.filter((id) => id !== m.id);
      run.causes[m.id] = cause;
      lines.push(`${josa(m.name, '이', '가')} ${beside}${cause} 쓰러져 일어나지 못했다.`);
    } else if (!already) {
      run.hurt.push(m.id);
      run.causes[m.id] = cause;
      lines.push(`${josa(m.name, '이', '가')} ${beside}${cause} 다쳤다. ${wound}.`);
    } else if (!run.severe.includes(m.id)) {
      run.severe.push(m.id);
      lines.push(`${m.name}의 상처가 ${cause} 깊어졌다.`);
    }
  }

  function casualties(s, outcome, room, actor, lines) {
    const run = s.run;
    const danger = [0.5, 1.2, 0.7, 1, 1.1][room];
    const base = { 대성공: 0, 성공: 0.02, 고전: 0.12, 실패: 0.28 }[outcome];
    const death = (DEATH[outcome] || 0) * s.mission.risk;
    const team = standing(s);
    const guardian = team.find((m) => has(m, '동료를 먼저 챙김'));
    const harm = cardOf(s.mission).harm[room];
    let hits = 0;
    for (const m of team) {
      let p = base * danger * (0.5 + s.mission.risk * 0.2) * (run.forced ? 1.3 : 1) * (run.careful ? 0.8 : 1);
      if (has(m, '낯선 시대에 설렘') && m.strongEra !== cardOf(s.mission).era) p *= 1.15;
      if (has(m, '겁이 많음')) p *= 0.6;
      if (has(m, '물러서지 않음')) p *= 1.2;
      if (guardian) p *= guardian === m ? 1.2 : 0.8;
      if (hits < 2 && chance(s, p)) {
        hits++;
        const covered = useCollab(s, 'guard');
        if (covered) lines.push(covered);
        else strike(s, m, death, lines, harm, actor);
      }
    }
  }

  // 방을 지날 때마다 체력과 정신력이 깎인다. 화면에 보여 주는 값이며 판정에는 쓰지 않는다.
  function drain(s, before, outcome) {
    const run = s.run;
    const { risk } = s.mission;
    const lost = run.dead.length - before.dead.length;
    for (const id of run.ids) {
      const v = run.vitals[id];
      if (run.dead.includes(id)) {
        v.hp = 0;
        v.mp = 0;
        continue;
      }
      let hp = risk * 2 + ({ 고전: 4, 실패: 8 }[outcome] || 0);
      let mp = risk + ({ 고전: 3, 실패: 7 }[outcome] || 0) + lost * 20;
      if (run.hurt.includes(id) && !before.hurt.includes(id)) { hp += 25; mp += 10; }
      if (run.severe.includes(id) && !before.severe.includes(id)) { hp += 20; mp += 8; }
      v.hp = clamp(v.hp - hp, 5, 100);
      v.mp = clamp(v.mp - mp, 5, 100);
    }
  }

  const snapshot = (run) => ({ hurt: [...run.hurt], severe: [...run.severe], dead: [...run.dead] });

  const talentLine = (m) => `${m.civilian ? '직업 재능' : '이능 발현'}, ${m.ability.name}. ${m.ability.effect}.`;

  const credit = (s, m, points) => { s.run.credit[m.id] = (s.run.credit[m.id] || 0) + points; };

  function springTrap(s, room) {
    const team = standing(s);
    const { trap } = cardOf(s.mission);
    const lines = [trap.set];
    const together = useCollab(s, 'trap');
    if (together) {
      s.run.log.push({ kind: '함정', room, outcome: '성공', lines: [trap.set, together] });
      return;
    }
    const scout = team.find((m) => has(m, '함정을 의심함') || m.ability.extra === '함정') ||
      team.find((m) => has(m, '침착함'));
    const luck = Math.max(...team.map((m) => m.stats['운']));
    let p = scout ? 0.8 : luck / 40;
    if (s.run.items.lantern) p += 0.2;
    if (anyHas(team, '성급함')) p -= 0.25;
    if (chance(s, p)) {
      const who = scout || team.find((m) => m.stats['운'] === luck);
      lines.push(fill(trap.dodge, who.name));
      credit(s, who, 2);
      s.run.log.push({ kind: '함정', room, outcome: '성공', lines });
    } else {
      strike(s, oneOf(s, team), 0.001 * s.mission.risk, lines, [trap.cause, trap.wound]);
      s.run.momentum -= 0.5;
      s.run.log.push({ kind: '함정', room, outcome: '실패', lines });
    }
  }

  function takeRest(s, room) {
    const run = s.run;
    const team = standing(s);
    const lines = [oneOf(s, D.RESTS)];
    const healer = team.find((m) => m.ability.extra === '치유');
    for (const m of team) {
      if (has(m, '휴식 때 잘 쉼')) lines.push(fill(D.TRAITS['휴식 때 잘 쉼'], m.name));
      if (!run.hurt.includes(m.id)) continue;
      const p = (has(m, '휴식 때 잘 쉼') ? 0.9 : 0.35) + (healer ? 0.4 : 0);
      if (chance(s, p)) {
        run.hurt = run.hurt.filter((id) => id !== m.id);
        run.severe = run.severe.filter((id) => id !== m.id);
        lines.push(`${m.name}의 상처가 아물었다.`);
      }
    }
    if (healer) {
      lines.push(talentLine(healer));
      credit(s, healer, 1);
    }
    for (const m of team) {
      const v = run.vitals[m.id];
      v.hp = Math.min(100, v.hp + 12);
      v.mp = Math.min(100, v.mp + 15);
    }
    run.momentum += 0.5;
    run.log.push({ kind: '휴식', room, outcome: null, lines });
  }

  function chooseActor(s, family) {
    // 직전에 나선 단원은 쉬고, 남은 사람 가운데 잘하는 쪽이 더 자주 나선다.
    const team = standing(s);
    const rest = team.filter((m) => m.id !== s.run.lastActor);
    const pool = rest.length ? rest : team;
    const best = pool[weighted(s, pool.map((m) => Math.max(1, memberCheck(s, m, family, 1)) ** 2))];
    s.run.lastActor = best.id;
    return best;
  }

  function traitLine(s) {
    const silent = ['휴식 때 잘 쉼', '후퇴를 부끄러워함', '후퇴 판단을 잘함', '함정을 의심함', HURT_TRAIT];
    const pool = [];
    for (const m of standing(s)) {
      for (const t of m.traits) {
        if (!silent.includes(t)) pool.push([m, t]);
      }
    }
    if (!pool.length) return null;
    const [m, t] = oneOf(s, pool);
    return fill(D.TRAITS[t], m.name);
  }

  function resolveRoom(s) {
    const run = s.run;
    const room = run.stage;
    const name = D.ROOMS[room];
    const card = cardOf(s.mission);
    const main = D.TYPE_FAMILY[s.mission.type];

    const before = snapshot(run);
    run.prevVitals = JSON.parse(JSON.stringify(run.vitals));
    // 함정과 휴식은 정해진 마경에만 나온다.
    if (s.mission.trap && room === 1) springTrap(s, name);
    if (s.mission.rest && room === 3 && standing(s).length) takeRest(s, name);
    if (!standing(s).length) {
      drain(s, before, null);
      return wipe(s);
    }

    const family = ['탐구', main, '인내', '탐구', main][room];
    const lines = room === 0 ? [card.goal, card.rooms[room]] : [card.rooms[room]];
    const skipTruth = room === 3 && run.dig === false;
    let outcome = null;
    let actor = null;

    // 협업으로 진실의 방 앞에서 한 사람의 상처를 싸맨다.
    if (room === 3 && run.hurt.length) {
      const healed = useCollab(s, 'heal');
      if (healed) {
        const id = run.hurt.shift();
        run.severe = run.severe.filter((x) => x !== id);
        lines.push(healed);
      }
    }

    if (skipTruth) {
      lines.push('단서를 뒤로하고 곧장 나아간다.');
    } else {
      const extra = room === 4 && run.dig === false ? 1.5 : 0;
      outcome = teamCheck(s, family, room, extra);
      if (room === 3 && run.dig && (outcome === '고전' || outcome === '실패')) {
        const again = useCollab(s, 'clue');
        if (again) {
          lines.push(again);
          const retry = teamCheck(s, family, room, extra);
          const order = ['실패', '고전', '성공', '대성공'];
          if (order.indexOf(retry) > order.indexOf(outcome)) outcome = retry;
        }
      }
      actor = chooseActor(s, family);
      lines.push(fill(oneOf(s, D.ACTIONS[family]), actor.name));
      credit(s, actor, { 대성공: 3, 성공: 2, 고전: 1, 실패: 0 }[outcome]);
      if (actor.ability.family === family && (outcome === '성공' || outcome === '대성공')) {
        lines.push(talentLine(actor));
        credit(s, actor, 1);
      }
      const quiet = room === 2 ? traitLine(s) : chance(s, 0.35) ? traitLine(s) : null;
      if (quiet) lines.push(quiet);
      casualties(s, outcome, room, actor, lines);
      run.momentum += { 대성공: 1, 성공: 0.5, 고전: -0.5, 실패: -1 }[outcome];
    }

    if (room === 3 && run.dig) {
      if (outcome === '성공' || outcome === '대성공') {
        run.truthFound = true;
        lines.push(card.proof, card.truth);
      } else {
        lines.push('단서가 흩어져 앞뒤를 잇지 못했다.');
      }
    }
    if (room === 4) run.finale = outcome;

    run.log.push({ kind: '방', room: name, outcome, lines, actor: actor ? actor.id : null });
    run.stage++;
    drain(s, before, outcome);

    if (!standing(s).length) return wipe(s);
    if (run.stage === 2 && (outcome === '고전' || outcome === '실패')) {
      const options = [{ id: '강행' }, { id: '후퇴' }];
      if (run.items.relic) options.push({ id: '유물', label: run.items.relic });
      run.pending = { type: '위기', options };
    } else if (run.stage === 3) {
      run.pending = { type: '진실', options: [{ id: '진실을 파헤친다' }, { id: '임무만 끝낸다' }] };
    } else if (run.stage === D.ROOMS.length) {
      run.completed = run.finale === '대성공' || run.finale === '성공' || (run.finale === '고전' && run.momentum >= 0);
      finishRun(s);
    }
  }

  function wipe(s) {
    s.run.wiped = true;
    finishRun(s);
  }

  function retreat(s) {
    const run = s.run;
    const before = snapshot(run);
    run.prevVitals = JSON.parse(JSON.stringify(run.vitals));
    const team = standing(s);
    const lines = ['단은 물러서기로 한다.'];
    const guide = team.find((m) => has(m, '후퇴 판단을 잘함'));
    if (guide) {
      lines.push(fill(D.TRAITS['후퇴 판단을 잘함'], guide.name));
    } else {
      for (const m of team) {
        const proud = has(m, '후퇴를 부끄러워함');
        if (proud) lines.push(fill(D.TRAITS['후퇴를 부끄러워함'], m.name));
        if (chance(s, (proud ? 0.25 : 0.05) * (0.5 + s.mission.risk * 0.2) * (run.careful ? 0.8 : 1))) {
          strike(s, m, 0.0007 * s.mission.risk, lines, ['물러서는 길에서 뒤를 막다', '팔에 깊은 상처가 났다']);
        }
      }
    }
    drain(s, before, '고전');
    run.retreated = true;
    run.log.push({ kind: '선택', room: D.ROOMS[run.stage - 1], outcome: null, lines });
    finishRun(s);
  }

  function advanceRun(s, choice) {
    need(s, 'run');
    const run = s.run;
    if (run.done) throw new Error('이미 끝난 공략');
    if (run.pending) {
      const { type, options } = run.pending;
      if (!options.some((o) => o.id === choice)) throw new Error('선택이 필요합니다');
      run.pending = null;
      if (type === '위기') {
        if (choice === '후퇴') return retreat(s);
        if (choice === '강행') {
          run.forced = true;
          run.momentum += 0.5;
        } else {
          const relic = run.items.relic;
          s.relics.splice(s.relics.indexOf(relic), 1);
          run.items.relic = null;
          run.momentum += 2.5;
          run.log.push({ kind: '선택', room: '위기', outcome: null, lines: [`${josa(relic, '을', '를')} 꺼내 든다.`] });
        }
      } else {
        run.dig = choice === '진실을 파헤친다';
      }
    }
    resolveRoom(s);
  }

  function addFame(s, n) {
    const gain = n > 0 && s.org === '외국인' ? n / 2 : n;
    s.fame = clamp(s.fame + gain, 0, FAME_MAX);
  }

  function addMorale(s, n) {
    s.morale = Math.min(MORALE_MAX, s.morale + n);
  }

  // 거울석은 귀하다. 임무를 끝내도 빈손일 수 있다.
  function findStones(s, survivors) {
    const run = s.run;
    const { risk } = s.mission;
    if (!run.completed) return run.truthFound && chance(s, 0.04) ? 1 : 0;
    let stones = chance(s, [0, 0.05, 0.09, 0.14, 0.22, 0.34][risk]) ? 1 : 0;
    if (run.truthFound && chance(s, 0.04)) stones++;
    if (run.finale === '대성공' && chance(s, 0.03)) stones++;
    const greedy = anyHas(survivors, '돈에 밝음') || survivors.some((m) => m.motive === '돈');
    if (greedy && chance(s, 0.03)) stones++;
    return stones;
  }

  function relax(m, { fatigue, stress }) {
    m.fatigue = Math.max(0, m.fatigue - fatigue);
    m.stress = Math.max(0, m.stress - stress);
  }

  function wearOut(s, party, injured, deaths) {
    const run = s.run;
    const { risk } = s.mission;
    for (const m of living(s)) {
      if (party.includes(m)) {
        const tired = 55 + risk * 5 + (has(m, '쉽게 지침') ? 10 : 0) + (has(m, '기록을 꼼꼼히 남김') ? 5 : 0) -
          run.relief.fatigue + run.after;
        let strain = 8 + risk * 5 + (injured.includes(m) ? 20 : 0) + deaths * 15 + (run.retreated ? 10 : 0);
        if (run.retreated && has(m, '명예를 중시함')) strain += 15;
        if (has(m, '신인을 챙김') && injured.some((x) => x !== m && rookie(s, x))) strain += 15;
        if (has(m, '침착함')) strain *= 0.6;
        m.fatigue = Math.min(100, m.fatigue + tired);
        m.stress = Math.min(100, m.stress + Math.max(0, Math.round(strain) - run.relief.stress));
      }
    }
  }

  function finishRun(s) {
    const run = s.run;
    const card = cardOf(s.mission);
    const { risk, type, days, from } = s.mission;
    run.done = true;
    run.pending = null;
    const history = run.completed ? card.saved : card.lost;
    run.log.push({ kind: '결과', room: '결과', outcome: run.completed ? '성공' : '실패', lines: [history] });

    const party = run.ids.map((id) => member(s, id));
    const survivors = party.filter((m) => !run.dead.includes(m.id));
    const gone = party.filter((m) => run.dead.includes(m.id));
    const injured = survivors.filter((m) => run.hurt.includes(m.id));
    const severe = injured.filter((m) => run.severe.includes(m.id));
    // 혼자 들어가 못 돌아오면 사망. 여럿이 들어갔으면 시신을 거둔 사람만 사망이고 나머지는 실종이다.
    const found = (run.retreated ? 0.35 : run.completed ? 0.85 : 0.6) - (risk >= 4 ? 0.15 : 0);
    for (const m of gone) {
      m.fate = party.length === 1 || (survivors.length && chance(s, found)) ? '사망' : '실종';
    }
    const dead = gone.filter((m) => m.fate === '사망');
    const missing = gone.filter((m) => m.fate === '실종');

    const stones = findStones(s, survivors);
    const relic = run.completed && risk >= 3 && chance(s, 0.22) ? `되살린 ${D.RELICS[card.era]}` : null;
    const soulOwner = run.truthFound && survivors.length && chance(s, 0.05 + risk * 0.03) ? oneOf(s, survivors) : null;
    s.standing = s.standing.filter((o) => o.cardId !== card.id);
    s.leads = s.leads.filter((o) => o.cardId !== card.id);
    if (run.completed) {
      s.cards[card.id] = s.day + days + PRESERVED_WAIT;
      delete s.guides[card.id];
    }
    else {
      const { from: _, again, lead: known, until, ...offer } = s.mission;
      s.standing = [...s.standing, offer].slice(-STANDING_MAX);
    }
    s.everRan = true;

    rememberRanks(s);
    // 돌아오는 날까지 흘려보낸다. 해가 넘어가면 이 원정은 새해에 든다.
    passDays(s, days, run.ids);

    const gains = [];
    if (stones) gains.push(`거울석 ${stones}개`);
    const target = s.goals.find((g) => g.type === '거울석');
    if (s.org === '기업' && target) {
      const extra = Math.max(0, s.tally.stones + stones - target.n) - Math.max(0, s.tally.stones - target.n);
      if (extra) {
        s.money += extra * INCENTIVE;
        gains.push(`인센티브 ${money(extra * INCENTIVE)}`);
      }
    }
    if (relic) {
      s.relics.push(relic);
      gains.push(relic);
    }
    gains.push(...CK.camp.loot(s, { completed: run.completed, truthFound: run.truthFound, era: card.era, risk, survivors: survivors.length }));
    if (soulOwner) {
      soulOwner.souls.push({ name: card.soul.name, kind: card.soul.kind });
      gains.push(`마경혼 ${card.soul.name} · ${soulOwner.name}`);
    }

    const points = score({ completed: run.completed, truthFound: run.truthFound, risk, dead: gone.length, injured: injured.length });
    s.score += points;
    s.stones += stones;
    s.tally.stones += stones;
    s.tally.done += run.completed ? 1 : 0;
    s.tally.truths += run.truthFound ? 1 : 0;
    s.tally.dead += dead.length;
    s.tally.missing += missing.length;
    s.tally.runs++;
    s.recentDeaths = [...s.recentDeaths, gone.length].slice(-ACCIDENT_WINDOW);
    if (s.recentDeaths.reduce((a, b) => a + b, 0) >= ACCIDENT_DEATHS) s.bigAccident = true;

    const fameBefore = s.fame;
    const watched = s.org === '외국인' && (gone.length > 0 || run.retreated);
    addFame(s, ((run.completed ? risk : 0) + (run.truthFound ? 2 * risk : 0)) * FAME_SCALE);
    addFame(s, -(3 * gone.length + (run.retreated ? 1 : 0) + (watched ? 2 : 0)) * FAME_SCALE);
    if (run.truthFound && ++s.truthCount % TRUTHS_PER_MORALE === 0 && s.org === '민간') addMorale(s, 1);

    for (const m of gone) {
      m.dead = true;
      m.wound = run.causes[m.id];
    }
    // 꺾인 사기는 임무를 해내면 돌아온다. 진실에 집착하는 사람은 진실 없이 돌아오면 마음이 꺾이되, 이 일로는 8 밑까지 내려가지 않는다.
    if (run.completed && s.morale < MORALE_MAX) s.morale++;
    if (!run.truthFound && s.morale > MORALE_MAX - 2 && survivors.some((m) => has(m, '진실에 집착함'))) s.morale--;
    wearOut(s, party, injured, gone.length);
    // 붕대는 다친 사람 수만큼만 쓰인다.
    const kit = run.items.bandageId && itemOf('bandage', run.items.bandageId);
    const bandaged = kit ? Math.min(run.items.bandage, injured.length) : 0;
    if (bandaged) s.gear.bandage[kit.id] -= bandaged;
    injured.forEach((m, i) => {
      let length = int(s, ...INJURY_DAYS[risk]);
      if (severe.includes(m)) length = Math.ceil(length * 1.6);
      if (has(m, HURT_TRAIT)) length = Math.ceil(length * 1.3);
      length = Math.ceil(length * (1 - 0.12 * CK.camp.facilityLevel(s, '의무실')));
      m.injury = i < bandaged ? Math.max(1, Math.ceil(length * kit.heal)) : length;
      m.treated = false;
      m.wound = run.causes[m.id];
    });
    // 능력치는 원정마다 오르거나 내리거나 그대로다. 결산에서는 한 해 증감을 모아 보여 준다.
    const changes = [];
    for (const m of survivors) {
      const was = total(m.stats);
      m.sorties++;
      m.xp += Math.round(xpGain(m, risk) * (GROWTH_RATE[s.org] || 1) * (1 + 0.15 * CK.camp.facilityLevel(s, '훈련장')));
      while (m.xp >= XP_STEP && total(m.stats) < m.potential) {
        m.xp -= XP_STEP;
        grow(s, m, 1, false);
      }
      m.xp = Math.min(m.xp, XP_STEP);
      if (s.org === '협회' && chance(s, 0.04)) grow(s, m, 1, true);
      if (severe.includes(m) && chance(s, 0.3)) {
        const open = D.STATS.filter((k) => m.stats[k] > 1);
        m.stats[oneOf(s, open)]--;
      }
      const change = total(m.stats) - was;
      if (change) {
        m.delta += change;
        changes.push({ name: m.name, gain: change });
      }
    }
    const rounded = (n) => Math.round(n / 10) * 10;
    // 치료비는 다친 단원의 급여에 맞춘다.
    const spend = {
      treatment: injured.reduce((sum, m) => sum + rounded(salary(s, m) * TREATMENT_RATE), 0),
      // 들고 간 것이 없으면 고칠 것도 없다.
      repair: run.brought ? price(s, party.length * (REPAIR.base + REPAIR.perRisk * risk)) : 0,
      travel: travelCost(s, s.mission, party.length),
      comfort: gone.reduce((sum, m) => sum + rounded(salary(s, m) * COMFORT.잃음), 0) +
        severe.reduce((sum, m) => sum + rounded(salary(s, m) * COMFORT.중상), 0),
    };
    for (const [key, value] of Object.entries(spend)) {
      s.money -= value;
      s.tally.spend[key] += value;
    }

    // 가장 많이 해낸 사람. 같으면 기량이 높은 쪽.
    const share = (m) => (run.credit[m.id] || 0) * 1000 + power(m);
    const top = party.reduce((a, b) => (share(b) > share(a) ? b : a));
    CK.camp.shareRun(s, survivors, injured.length > 0 || gone.length > 0 || run.retreated);
    for (const m of party) {
      const change = changes.find((c) => c.name === m.name);
      chronicleMember(s, m, { card, run, severe, gone, top, gains, change: change ? change.gain : 0, soulOwner });
    }

    let method;
    if (run.wiped) method = `${type} 실패. 출전한 전원이 돌아오지 못했다.`;
    else if (run.retreated) method = `후퇴. ${D.ROOMS[run.stage - 1]}에서 물러났다.`;
    else if (run.completed) method = `${type} 성공. 매듭지은 단원 ${top.name} · ${top.ability.name}.`;
    else method = `${type} 실패. 마지막을 넘지 못했다.`;

    s.report = {
      title: card.title,
      place: s.mission.region,
      from: textOf(from),
      to: textOf(s.day),
      days,
      era: card.era,
      type,
      risk,
      content: card.goal,
      method,
      completed: run.completed,
      truthFound: run.truthFound,
      truth: run.truthFound ? card.truth : '밝히지 못했다.',
      proof: run.truthFound ? card.proof : '',
      history,
      dead: dead.map((m) => ({ name: m.name, cause: run.causes[m.id] })),
      missing: missing.map((m) => ({ name: m.name, cause: run.causes[m.id] })),
      injured: injured.map((m) => ({ name: m.name, cause: run.causes[m.id], days: m.injury, severe: severe.includes(m) })),
      changes,
      resting: survivors.filter(restReason).map((m) => m.name),
      gains,
      top: top.name,
      party: party.map((m) => m.name),
      score: points,
      fame: Math.round((s.fame - fameBefore) * 10) / 10,
      ...spend,
    };

    const lines = [
      `${s.report.place}. ${card.era}, ${D.RISK_NAMES[risk]}, ${days}일.`,
      `${party.map((m) => m.name).join(', ')} 출전.`,
      method,
    ];
    for (const m of injured) lines.push(`${josa(m.name, '이', '가')} ${run.causes[m.id]} 다쳤다.`);
    for (const m of gone) {
      const rank = m.civilian ? `${D.LEVELS[m.level - 1]} ${m.ability.name}` : `${m.grade} ${m.ability.name}`;
      lines.push(m.fate === '사망'
        ? `추모. ${m.name}, ${rank}. ${run.causes[m.id]} 숨졌다.`
        : `실종. ${m.name}, ${rank}. ${run.causes[m.id]} 쓰러졌고 시신을 거두지 못했다.`);
      for (const held of m.souls) lines.push(`${josa(held.name, '이', '가')} 함께 잠들었다.`);
    }
    if (run.truthFound) lines.push(card.proof, card.truth);
    else lines.push('진실은 밝히지 못했다.');
    lines.push(history);
    lines.push(`얻은 것 ${gains.length ? gains.join(', ') : '없음'}.`, `최고 공헌자 ${top.name}.`);
    const who = (list) => (list.length ? list.map((m) => m.name).join(', ') : '없음');
    record(s, '원정', card.title, lines, party.map((m) => m.name), gone.length > 0, [
      ['장소', s.report.place], ['시대', card.era], ['위험', D.RISK_NAMES[risk]], ['기간', `${days}일`], ['유형', type],
      ['출전', who(party)], ['결과', method], ['부상', who(injured)], ['사망', who(dead)], ['실종', who(missing)],
      ['진실', run.truthFound ? card.truth : '밝히지 못했다.'], [run.completed ? '지킨 역사' : '사라진 역사', history],
      ['얻은 것', gains.length ? gains.join(', ') : '없음'], ['최고 공헌자', top.name],
    ]);
    const outcome = run.retreated ? '후퇴' : run.completed ? '공략 성공' : '공략 실패';
    const news = [`${s.report.place}의 ${D.RISK_NAMES[risk]} 마경에서 ${days}일.`, history];
    if (run.truthFound) news.push(card.truth);
    if (dead.length) news.push(`${josa(dead.map((m) => m.name).join(', '), '이', '가')} 숨졌다.`);
    if (missing.length) news.push(`${josa(missing.map((m) => m.name).join(', '), '이', '가')} 마경에서 실종됐다.`);
    if (watched) news.push('협회가 감시의 수위를 높였다.');
    // 내 소식은 대표 기사 바로 뒤에 둔다.
    issueNow(s).articles.splice(1, 0, { cat: '내 척사단', title: `${s.teamName}, ${card.title} ${outcome}`, body: news.join(' ') });

    if (!living(s).length) closeEmpty(s);
  }

  // 단원 한 사람의 원정 기록과, 큰 사건이면 자기소개 한 줄.
  function chronicleMember(s, m, { card, run, severe, gone, top, gains, change, soulOwner }) {
    const title = card.title;
    const result = run.completed ? '성공' : run.retreated ? '후퇴' : '실패';
    const lines = [];
    if (m.dead) lines.push(`${title}에서 돌아오지 못했다.`);
    else {
      if (!m.history.length) lines.push(`첫 원정은 ${title}였다.`);
      if (run.truthFound && !m.history.some((h) => h.truth)) lines.push(`${title}에서 처음으로 진실을 밝혔다.`);
      if (run.retreated && !m.history.some((h) => h.result === '후퇴')) lines.push(`${title}에서 처음으로 물러섰다.`);
      if (severe.includes(m)) lines.push(`${title}에서 크게 다쳤다.`);
      const lost = gone.filter((x) => x !== m).map((x) => x.name);
      if (lost.length) lines.push(`${title}에서 ${josa(lost.join(', '), '을', '를')} 잃었다.`);
      if (top === m && !m.history.some((h) => h.top)) lines.push(`${title}에서 처음으로 가장 큰 몫을 했다.`);
      if (soulOwner === m) lines.push(`${josa(card.soul.name, '이', '가')} 깃들었다.`);
      if (m.sorties === 10 || m.sorties === 30) lines.push(`${m.sorties}번째 원정을 마쳤다.`);
    }
    lines.forEach((text) => CK.camp.note(s, m, text));
    CK.camp.logRun(s, m, { title, result, truth: run.truthFound, top: top === m, change, gains: [...gains] });
  }

  // 남은 단원이 없으면 해를 기다리지 않고 닫는다. 이번 원정 중에 이미 결산했다면 그 결산에 해산을 적는다.
  function closeEmpty(s) {
    const t = s.settlement;
    if (!t || !t.due) return t && t.disbanded ? undefined : closeYear(s);
    if (t.disbanded) return;
    const note = ' 돌아온 단원이 없어 단은 문을 닫고 연대기는 여기서 맺는다.';
    Object.assign(t, { disbanded: true, demand: null, reason: '인원 부족', summary: t.summary.replace(' 단은 새해로 이어진다.', note) });
    const entry = [...s.chronicle].reverse().find((c) => c.kind === '결산');
    Object.assign(entry, { title: `${t.year}년 결산과 해산`, lines: [t.summary] });
    addNews(s, `${s.teamName} 해산`, note.trim());
  }

  function openReport(s) {
    need(s, 'run');
    if (!s.run.done) throw new Error('공략이 끝나지 않았습니다');
    s.screen = 'report';
  }

  // 다음 공고를 열고, 결산할 해가 있으면 결산 화면으로 간다.
  function nextDesk(s) {
    s.mission = null;
    s.plan.offer = null;
    s.sale = null;
    rollOffers(s);
    s.screen = s.settlement && s.settlement.due ? 'settle' : 'map';
  }

  function closeReport(s) {
    need(s, 'report');
    s.plan.picked = [];
    s.plan.items = emptyItems();
    nextDesk(s);
  }

  function closeSettle(s) {
    need(s, 'settle');
    if (s.settlement.disbanded) throw new Error('해산한 단입니다');
    if (s.settlement.demand && s.settlement.demand.answer === null) throw new Error('본사 요구에 답해야 합니다');
    s.settlement.due = false;
    s.screen = 'map';
  }

  // 하루를 넘긴다.
  function rest(s) {
    need(s, 'map');
    passDays(s, 1);
    for (const m of living(s)) {
      if (!m.away) relax(m, { fatigue: REST_RECOVERY.fatigue + (has(m, '쉽게 지침') ? 6 : 0), stress: REST_RECOVERY.stress });
    }
    nextDesk(s);
  }

  // 나설 사람과 공고가 모두 생길 때까지 넘긴다. 결산이 걸리면 거기서 멈춘다.
  function restUntilReady(s) {
    let guard = 0;
    do rest(s);
    while (s.screen === 'map' && (!available(s).length || !s.offers.length) && ++guard < DAYS_PER_YEAR);
  }

  // ── 판매 ──
  function buyers(s) {
    const cs = caseOf(s);
    return D.BUYERS[s.era]
      .filter((b) => s.org !== '협회' || b.id === '협회')
      .map((b) => {
        let price = b.fixed ? b.price : s.prices[b.id];
        if (b.id === '협회') {
          if (s.org === '외국인') price *= 0.9;
          if (cs && cs.priceRate) price *= cs.priceRate;
        }
        const own = b.kind !== '협회';
        const level = own ? CK.tradeLevel(s, b.id) : '';
        return {
          id: b.id, kind: b.kind, fixed: b.fixed, level, visits: own && s.trade[b.id] ? s.trade[b.id].visits : 0,
          base: Math.round(price), price: Math.round(own ? price * CK.camp.loyalty(s, b.id) : price),
        };
      });
  }

  function sellStones(s, buyerId, count) {
    need(s, 'map');
    const offer = buyers(s).find((b) => b.id === buyerId);
    if (!offer) throw new Error('팔 수 없는 곳');
    if (!Number.isInteger(count) || count < 1 || count > s.stones) throw new Error('팔 거울석이 모자랍니다');
    const sum = count * offer.price;
    s.money += sum;
    s.stones -= count;
    const extra = offer.kind === '협회' ? '' : CK.camp.visit(s, buyerId);
    s.sale = { buyer: buyerId, count, price: offer.price, total: sum, extra };
  }

  // camp.js 가 쓰는 조각
  CK.core = {
    rnd, int, oneOf, chance, clamp, member, living, available, price, makeLead, josa, need, textOf, yearNo,
  };

  Object.assign(CK, {
    buildingCost: (s) => price(s, BUILDING + CK.camp.upkeep(s)),
    veteran, rookie, provinceOf,
    DAYS_PER_YEAR, DRAFT, RESETS, SORTS, TIRED, STRESSED, FAME_MAX, MORALE_MAX, RANK_MIN,
    wage, treat, hospitalCost, fire, FIRE_MONTHS, FIRE_MORALE, pickAll, itemOf, unlocked, shopPrice,
    josa, money, dayOf, dateOf, dateText, textOf, yearNo, newGame, orgOptions, startPreview, chooseStart,
    setEmblem, chooseRegion, back, pickCandidate, resetCandidates, recruit, chooseOffer, togglePick, setPlan,
    buyGear, startRun, advanceRun, openReport, closeReport, closeSettle, rest, restUntilReady, buyers,
    sellStones, ranking, playerRank, score, salary, payroll, living, available, restReason, status, power,
    xpGain, fit, sortMembers, koreanBlocked, addFame, addMorale, leagueStrength, goalText, travelCost, answerDemand,
    staffCount, isAttack,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
