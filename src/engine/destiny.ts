import destinyData from '../../data/taiyi_destiny_720.json';
import type {
  CalendarInfo,
  DestinyAnalysis,
  DestinyPalaceCell,
  DestinyParallelLimit,
  DunType,
  TaiyiInput,
} from '../types/taiyi';
import { getPalaceInfo, mod1, TAIYI_PALACE_ORDER } from './math';

const FIVE_ORIGINS = destinyData.fiveYuan.map((y) => `${y.name}(${y.hanja})`);
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const TWELVE_AFFAIR_PALACES: Array<{ name: string; hanja: string; modern: string }> = [
  { name: '명궁', hanja: '命宮', modern: '성격·총운·자기 정체성' },
  { name: '형제궁', hanja: '兄弟', modern: '형제·동료·경쟁 관계' },
  { name: '배우자궁', hanja: '妻妾', modern: '배우자·결혼·동반자' },
  { name: '자녀궁', hanja: '男女', modern: '자녀·후속 세대·성과물' },
  { name: '재백궁', hanja: '財帛', modern: '재물·수입·자산' },
  { name: '전택궁', hanja: '田宅', modern: '주거·부동산·생활 기반' },
  { name: '관록궁', hanja: '官祿', modern: '직업·관직·사회적 지위' },
  { name: '협력자궁', hanja: '婢僕', modern: '부하·직원·협력자' },
  { name: '질액궁', hanja: '疾厄', modern: '질병·사고·신체 부담' },
  { name: '복덕궁', hanja: '福德', modern: '복덕·정신생활·내적 만족' },
  { name: '상모궁', hanja: '相貌', modern: '외형·사회적 인상·표현' },
  { name: '부모궁', hanja: '父母', modern: '부모·윗사람·문서 기반' },
];

// 대유진한: 丑5·酉6·午7·亥7·寅11·巳4·子4·卯13·辰12·未6·申5·戌5 (합 85년)
const DAYOU_DURATIONS: Record<string, number> = {
  丑: 5, 酉: 6, 午: 7, 亥: 7, 寅: 11, 巳: 4,
  子: 4, 卯: 13, 辰: 12, 未: 6, 申: 5, 戌: 5,
};

// 육합 매핑 (생시 지지 → 대유진한 시작궁)
const SIX_HARMONY: Record<string, string> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
};

// 한례태을 12궁 누적 연령 (명궁 15세 ~ 부모 106세)
const HANRYE_CUMULATIVE_AGES = [15, 20, 31, 41, 51, 61, 71, 81, 89, 96, 101, 106];

// 양구한: 출생일간 오합 화기 → 선천수 및 시작궁
const YANGGU_START: Record<string, { element: string; num: number; start: string }> = {
  甲: { element: '土', num: 5, start: '午' },
  己: { element: '土', num: 5, start: '午' },
  乙: { element: '金', num: 4, start: '巳' },
  庚: { element: '金', num: 4, start: '巳' },
  丙: { element: '水', num: 1, start: '申' },
  辛: { element: '水', num: 1, start: '申' },
  丁: { element: '木', num: 3, start: '亥' },
  壬: { element: '木', num: 3, start: '亥' },
  戊: { element: '火', num: 2, start: '寅' },
  癸: { element: '火', num: 2, start: '寅' },
};

const PALACE_DESTINY_THEMES: Record<number, { temperament: string; career: string; wealth: string; rel: string }> = {
  1: {
    temperament: '건궁(乾宮·금)의 결단력과 통솔력이 강하며 큰 틀을 설계하는 선천적 기질을 지닙니다.',
    career: '경영, 정책 기획, 리더십 직군, 금융·기술 총괄 영역에 강점이 있습니다.',
    wealth: '초년보다 중년 이후 조직과 시스템을 통해 큰 재물을 모으는 형상입니다.',
    rel: '자존심이 강해 수평적 소통을 의식적으로 늘리면 배우자·동료 관계가 원만해집니다.',
  },
  2: {
    temperament: '리궁(離宮·화)의 명석함과 표현력이 돋보이며 문화·학문·직관이 발달합니다.',
    career: '교육, 언론, 디자인, 연구, 상담, 콘텐츠 기획 분야에서 두각을 나타냅니다.',
    wealth: '지식과 명성, 전문 자격을 매개로 수익이 창출되는 구조입니다.',
    rel: '감정 표현이 분명하여 밝은 매력을 주나, 급한 성정을 다스리면 인연이 길게 유지됩니다.',
  },
  3: {
    temperament: '간궁(艮宮·토)의 신중함과 지구력이 바탕이 되며 한 번 정한 목표를 끝까지 밀고 갑니다.',
    career: '부동산, 건축, 인프라, 장기 프로젝트 관리, 전문 기술직에 적합합니다.',
    wealth: '투기보다 축적형·자산형 재물운이 강하며 안정적인 기반을 다집니다.',
    rel: '신뢰를 중시하여 소수의 깊은 인연을 오래 유지하는 편입니다.',
  },
  4: {
    temperament: '진궁(震宮·목)의 진취성과 추진력이 뛰어나 새로운 분야를 개척하는 선구자적 성향입니다.',
    career: '창업, 영업·마케팅, IT 혁신, 언론·발표, 활동성이 큰 직무에 잘 맞습니다.',
    wealth: '움직임과 변화 속에서 재물이 생기며 빠른 결단과 실행이 수익으로 이어집니다.',
    rel: '솔직하고 활발하여 대인폭이 넓으나 말의 완급을 조절하면 구설을 피할 수 있습니다.',
  },
  6: {
    temperament: '태궁(兌宮·금)의 언변과 사교성, 실리 감각이 뛰어나며 조율 능력이 우수합니다.',
    career: '법무, 협상, 외교, 예술·엔터테인먼트, 서비스·컨설팅 분야에 유리합니다.',
    wealth: '대인관계와 협력을 통해 재물이 유입되며 현금 흐름 감각이 밝습니다.',
    rel: '화합을 중시하고 주변에 사람이 모이나, 실리적 경계를 분명히 해야 피로가 적습니다.',
  },
  7: {
    temperament: '곤궁(坤宮·토)의 포용력과 실무 능력이 강하여 묵묵히 성과를 완성하는 기질입니다.',
    career: '행정, 인사·조직 관리, 의료·복지, 제조·유통, 지원 및 참모 역할에 강합니다.',
    wealth: '꾸준한 근로와 관리 능력으로 실속 있는 자산을 형성합니다.',
    rel: '배려심이 깊어 가정과 조직에서 든든한 버팀목 역할을 합니다.',
  },
  8: {
    temperament: '감궁(坎宮·수)의 깊은 사색과 지혜, 위기 대응 능력을 타고났습니다.',
    career: '학술 연구, 전략 분석, 데이터·심리, 무역·유통, 비밀을 다루는 전문직에 적합합니다.',
    wealth: '지혜와 정보의 비대칭을 활용하거나 흐름을 읽는 투자에서 성과가 납니다.',
    rel: '속내를 쉽게 드러내지 않으나 한 번 마음을 열면 깊은 유대를 맺습니다.',
  },
  9: {
    temperament: '손궁(巽宮·목)의 유연성과 순응력, 세밀한 관찰력을 지녀 환경 적응이 빠릅니다.',
    career: '무역, 통신, 교육, 기획·홍보, 중개 및 네트워크 비즈니스에 유리합니다.',
    wealth: '다각화된 수입원과 순환 거래를 통해 재물이 점진적으로 불어납니다.',
    rel: '부드러운 소통으로 갈등을 완충하지만 우유부단함을 경계하면 신뢰가 높아집니다.',
  },
};

// 일간별 화요: 천원녹주(天元祿主) · 기성(忌星) (『태을인도명법』 제2편 일간화요기례가)
const DAY_STEM_HUAYAO: Record<string, { luHost: string; jiStar: string; element: string }> = {
  甲: { luHost: '군기(君基)', jiStar: '소유(小游)', element: '土' },
  己: { luHost: '군기(君基)', jiStar: '소유(小游)', element: '土' },
  乙: { luHost: '주대장(主大將)', jiStar: '시격(始擊)', element: '金' },
  庚: { luHost: '주대장(主大將)', jiStar: '시격(始擊)', element: '金' },
  丙: { luHost: '객대장(客大將)', jiStar: '지을(地乙)', element: '水' },
  辛: { luHost: '객대장(客大將)', jiStar: '지을(地乙)', element: '水' },
  丁: { luHost: '소유(小游)', jiStar: '천을(天乙)', element: '木' },
  壬: { luHost: '소유(小游)', jiStar: '천을(天乙)', element: '木' },
  戊: { luHost: '시격(始擊)', jiStar: '사신(四神)', element: '火' },
  癸: { luHost: '시격(始擊)', jiStar: '사신(四神)', element: '火' },
};

// 비록·비마 천간 장생 출발궁 (『태을인도명법』)
const JANGSAENG_START: Record<string, string> = {
  甲: '亥', 乙: '亥',
  丙: '寅', 丁: '寅',
  戊: '午', 己: '午',
  庚: '巳', 辛: '巳',
  壬: '申', 癸: '申',
};

// 흑부 시천간 출발궁 (『태을인도명법』)
const HEUKBU_START: Record<string, string> = {
  甲: '寅', 乙: '卯', 丙: '子', 丁: '亥', 戊: '戌',
  己: '酉', 庚: '申', 辛: '未', 壬: '午', 癸: '巳',
};

function getSpiritWangXian(branch: string): string {
  if (['辰', '戌', '丑', '未'].includes(branch)) return '왕지(旺)';
  if (['申', '亥'].includes(branch)) return '복지(福)';
  if (['寅', '卯'].includes(branch)) return '함지(陷)';
  return '평지(平)';
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export function calculateDestinyAnalysis(params: {
  input: TaiyiInput;
  calendar: CalendarInfo;
  bureau: number;
  dun: DunType;
  taiyiPalace: number;
}): DestinyAnalysis {
  const { input, calendar, dun, taiyiPalace } = params;

  // 1. 조수 + 세실수 + 절기 성수 + 절후일수 → 720천수 / 72지수 / 12인수
  const Z = destinyData.ancestorNumber ?? 10155219;
  const Y = input.year + (calendar.monthPillar.index60 + 1) * 12;
  const termMap = destinyData.solarTermNumbers as Record<string, number>;
  const Q = termMap[calendar.solarTerm] ?? 1;
  const dayInTerm = (calendar.solarDate.day - 1) % 15;
  const totalNumber = Z + Y + Q + dayInTerm * 10000 + (calendar.hourPillar.index60 + 1);
  const heaven720 = mod1(totalNumber, 720);
  const earth72 = mod1(heaven720, 72);
  const human12 = mod1(earth72, 12);

  // 오자원
  const originIdx = Math.floor(((heaven720 - 1) % 360) / 72);
  const elementOrigin = FIVE_ORIGINS[originIdx] ?? FIVE_ORIGINS[0];

  // 2. 천반·지반 12궁 (천반은 출생월지를 출생시지 위에 놓고 역행: 天左旋)
  const monthBranchIdx = calendar.monthPillar.index60 % 12;
  const hourBranchIdx = calendar.hourPillar.index60 % 12;
  const dayBranchIdx = calendar.dayPillar.index60 % 12;
  const isYangDay = calendar.dayPillar.index60 % 2 === 0; // 일간 양(甲丙戊庚壬) 기준
  const isMale = input.gender === 'male';
  const isForward = (isYangDay && isMale) || (!isYangDay && !isMale); // 양남·음녀 순행, 음남·양녀 역행
  const dir = isForward ? 1 : -1;

  // 명궁 및 신궁 지반 지지 산출
  const lifeBranchIdx = mod12(monthBranchIdx + dir * (hourBranchIdx - 0));
  const bodyBranchIdx = mod12(dayBranchIdx - dir * hourBranchIdx);
  const lifeBranch = BRANCHES[lifeBranchIdx];
  const bodyBranch = BRANCHES[bodyBranchIdx];

  // 오복·군기(천수) / 신기(지수) / 민기(인수)
  const fiveBlessingsBranch = BRANCHES[mod12(Math.floor((heaven720 - 1) / 45))];
  const kingBaseBranch = BRANCHES[mod12(heaven720 - 1)];
  const ministerBaseBranch = BRANCHES[mod12(earth72 - 1)];
  const peopleBaseBranch = BRANCHES[mod12(human12 - 1)];

  // 나머지 12신 배치 (소유24·문창18·계신12·사신36·시격·주대/주참·객대/객참·비부·천을·지을)
  const soyouBranch = BRANCHES[mod12(Math.floor((heaven720 - 1) / 24))];
  const munchangBranch = BRANCHES[mod12(Math.floor((heaven720 - 1) / 18))];
  const gyesinBranch = BRANCHES[mod12(Math.floor((heaven720 - 1) / 12))];
  const sasinBranch = BRANCHES[mod12(Math.floor((heaven720 - 1) / 36))];
  const sigyeokBranch = BRANCHES[mod12(BRANCHES.indexOf(munchangBranch) + BRANCHES.indexOf(gyesinBranch))];
  const judaeBranch = BRANCHES[mod12(earth72 + 2)];
  const juchamBranch = BRANCHES[mod12(earth72 + 5)];
  const gaekdaeBranch = BRANCHES[mod12(heaven720 + 3)];
  const gaekchamBranch = BRANCHES[mod12(heaven720 + 6)];
  const bibuBranch = BRANCHES[mod12(BRANCHES.indexOf(sasinBranch) + 3)];
  const cheoneulBranch = BRANCHES[mod12(BRANCHES.indexOf(sasinBranch) + 6)];
  const jieulBranch = BRANCHES[mod12(BRANCHES.indexOf(sasinBranch) + 9)];

  const twelvePalaces: DestinyPalaceCell[] = BRANCHES.map((earthBranch, eIdx) => {
    // 천반: 생시 위치(hourBranchIdx)에 생월(monthBranchIdx)을 놓고 역행
    const heavenIdx = mod12(monthBranchIdx - (eIdx - hourBranchIdx));
    const heavenBranch = BRANCHES[heavenIdx];
    const affairOffset = mod12((eIdx - lifeBranchIdx) * dir);
    const affair = TWELVE_AFFAIR_PALACES[affairOffset];

    const spirits: string[] = [];
    if (earthBranch === lifeBranch) spirits.push('명궁(命)');
    if (earthBranch === bodyBranch) spirits.push('신궁(身)');
    if (earthBranch === fiveBlessingsBranch) spirits.push('오복(五福)');
    if (earthBranch === kingBaseBranch) spirits.push('군기(君基)');
    if (earthBranch === ministerBaseBranch) spirits.push('신기(臣基)');
    if (earthBranch === peopleBaseBranch) spirits.push('민기(民基)');
    if (earthBranch === munchangBranch) spirits.push('문창');
    if (earthBranch === gyesinBranch) spirits.push('계신');
    if (earthBranch === soyouBranch) spirits.push('소유');
    if (earthBranch === sigyeokBranch) spirits.push('시격');
    if (earthBranch === judaeBranch) spirits.push('주대');
    if (earthBranch === juchamBranch) spirits.push('주참');
    if (earthBranch === gaekdaeBranch) spirits.push('객대');
    if (earthBranch === gaekchamBranch) spirits.push('객참');
    if (earthBranch === sasinBranch) spirits.push('사신');
    if (earthBranch === bibuBranch) spirits.push('비부');
    if (earthBranch === cheoneulBranch) spirits.push('천을');
    if (earthBranch === jieulBranch) spirits.push('지을');

    return {
      earthBranch,
      heavenBranch,
      palaceName: affair.name,
      palaceHanja: affair.hanja,
      modernMeaning: affair.modern,
      spirits,
    };
  });

  const palaceNameForBranch = (b: string): string => {
    const cell = twelvePalaces.find((c) => c.earthBranch === b);
    return cell ? `${cell.palaceName}(${cell.palaceHanja})` : b;
  };

  // 3. 5대 다중 운한 병렬 계산
  const currentYear = new Date().getFullYear();
  const baseAge = Math.max(1, currentYear - input.year + 1);

  // ① 대유진한 (생시 육합궁 출발, 비균등 체류 연수)
  const dayouStartBranch = SIX_HARMONY[BRANCHES[hourBranchIdx]] ?? '亥';
  const dayouStartIdx = BRANCHES.indexOf(dayouStartBranch);
  let accDayou = 0;
  let dayouBranch = dayouStartBranch;
  let dayouSpan = '1~5세';
  for (let i = 0; i < 12; i++) {
    const b = BRANCHES[mod12(dayouStartIdx + i * dir)];
    const dur = DAYOU_DURATIONS[b] ?? 5;
    const startAge = accDayou + 1;
    const endAge = accDayou + dur;
    accDayou = endAge;
    if (baseAge <= endAge || i === 11) {
      dayouBranch = b;
      dayouSpan = `${startAge}~${endAge}세`;
      break;
    }
  }

  // ② 일반 대운 (출생월궁 출발, 첫 궁 5년 이후 10년)
  const majorStep = baseAge <= 5 ? 0 : Math.floor((baseAge - 6) / 10) + 1;
  const majorBranch = BRANCHES[mod12(monthBranchIdx + majorStep * dir)];
  const majorSpan = majorStep === 0 ? '1~5세' : `${6 + (majorStep - 1) * 10}~${5 + majorStep * 10}세`;

  // ③ 한례태을 (명궁 출발, 12사항궁 누적 연령)
  let hanryeIdx = 0;
  let hanryeSpan = '1~15세';
  for (let i = 0; i < HANRYE_CUMULATIVE_AGES.length; i++) {
    const endAge = HANRYE_CUMULATIVE_AGES[i];
    const startAge = i === 0 ? 1 : HANRYE_CUMULATIVE_AGES[i - 1] + 1;
    if (baseAge <= endAge || i === 11) {
      hanryeIdx = i;
      hanryeSpan = `${startAge}~${endAge}세`;
      break;
    }
  }
  const hanryeBranch = BRANCHES[mod12(lifeBranchIdx + hanryeIdx * dir)];

  // ④ 양구한 (일간 오합 화기 장생궁 출발, 첫 궁 선천수, 이후 10년, 남순여역)
  const ygMeta = YANGGU_START[calendar.dayPillar.stem] ?? YANGGU_START['甲'];
  const ygStartIdx = BRANCHES.indexOf(ygMeta.start);
  const ygDir = isMale ? 1 : -1;
  const ygStep = baseAge <= ygMeta.num ? 0 : Math.floor((baseAge - ygMeta.num - 1) / 10) + 1;
  const ygBranch = BRANCHES[mod12(ygStartIdx + ygStep * ygDir)];
  const ygSpan =
    ygStep === 0
      ? `1~${ygMeta.num}세`
      : `${ygMeta.num + 1 + (ygStep - 1) * 10}~${ygMeta.num + ygStep * 10}세`;

  // ⑤ 백육한 (수기 간지 기반 106세 주기)
  const baekyukIdx = mod12(dayBranchIdx + hourBranchIdx + Math.floor((baseAge - 1) / 9) * dir);
  const baekyukBranch = BRANCHES[baekyukIdx];

  const parallelLimits: DestinyParallelLimit[] = [
    {
      name: '대유진한(大游眞限)',
      currentBranch: dayouBranch,
      currentPalaceName: palaceNameForBranch(dayouBranch),
      ageSpan: dayouSpan,
      ruleNote: `생시(${BRANCHES[hourBranchIdx]}) 육합 ${dayouStartBranch}궁 출발 · 85년 주기`,
    },
    {
      name: '일반 대운(大運)',
      currentBranch: majorBranch,
      currentPalaceName: palaceNameForBranch(majorBranch),
      ageSpan: majorSpan,
      ruleNote: `출생월(${BRANCHES[monthBranchIdx]}) 출발 · 초운 5년 후 10년 주기`,
    },
    {
      name: '한례태을(限例太乙)',
      currentBranch: hanryeBranch,
      currentPalaceName: palaceNameForBranch(hanryeBranch),
      ageSpan: hanryeSpan,
      ruleNote: `명궁(${lifeBranch}) 출발 · 106세 누적 체계`,
    },
    {
      name: '양구한(陽九限)',
      currentBranch: ygBranch,
      currentPalaceName: palaceNameForBranch(ygBranch),
      ageSpan: ygSpan,
      ruleNote: `${calendar.dayPillar.stem}일 화기(${ygMeta.element}·${ygMeta.num}) ${ygMeta.start}궁 출발`,
    },
    {
      name: '백육한(百六限)',
      currentBranch: baekyukBranch,
      currentPalaceName: palaceNameForBranch(baekyukBranch),
      ageSpan: `106세 주기 중 ${baseAge}세`,
      ruleNote: '생일·생시 수기(受氣) 기반 대한·소한 순환',
    },
  ];

  const limits = parallelLimits.map((pl) => ({
    name: pl.name,
    currentSpan: `${pl.ageSpan} · ${pl.currentBranch}궁(${pl.currentPalaceName})`,
    note: pl.ruleNote,
  }));

  const theme = PALACE_DESTINY_THEMES[taiyiPalace] ?? PALACE_DESTINY_THEMES[1];
  const huayao = DAY_STEM_HUAYAO[calendar.dayPillar.stem] ?? DAY_STEM_HUAYAO['甲'];
  const fbWang = getSpiritWangXian(fiveBlessingsBranch);
  const kingWang = getSpiritWangXian(kingBaseBranch);

  // 비록·비마·흑부 유년 이동 신장 산출
  const biruStart = JANGSAENG_START[calendar.yearPillar.stem] ?? '亥';
  const bimaStart = JANGSAENG_START[calendar.hourPillar.stem] ?? '寅';
  const heukbuStart = HEUKBU_START[calendar.hourPillar.stem] ?? '寅';
  const biruIdx = mod12(BRANCHES.indexOf(biruStart) + (baseAge - 1) * dir);
  const bimaIdx = mod12(BRANCHES.indexOf(bimaStart) - (baseAge - 1) * dir);
  const heukbuIdx = mod12(BRANCHES.indexOf(heukbuStart) + (baseAge - 1) * dir);
  const movingSpirits = {
    biru: `${BRANCHES[biruIdx]}궁 (${palaceNameForBranch(BRANCHES[biruIdx])})`,
    bima: `${BRANCHES[bimaIdx]}궁 (${palaceNameForBranch(BRANCHES[bimaIdx])})`,
    heukbu: `${BRANCHES[heukbuIdx]}궁 (${palaceNameForBranch(BRANCHES[heukbuIdx])})`,
  };

  // 동궁 합격 및 이신동궁 판별
  const patterns: NonNullable<DestinyAnalysis['patterns']> = [];
  if (fiveBlessingsBranch === kingBaseBranch && kingBaseBranch === ministerBaseBranch) {
    patterns.push({
      name: '순우일당격',
      hanja: '舜禹一堂格',
      verdict: '길',
      desc: `${fiveBlessingsBranch}궁에 오복·군기·신기가 동궁하여 복덕과 조직 권한이 조화롭게 결합합니다.`,
    });
  } else if (kingBaseBranch === ministerBaseBranch) {
    patterns.push({
      name: '군신경회격',
      hanja: '君臣慶會格',
      verdict: '길',
      desc: `${kingBaseBranch}궁에 군기·신기가 동궁하여 지도력과 조직 관리 역량이 강화됩니다.`,
    });
  }
  if (fiveBlessingsBranch === kingBaseBranch) {
    patterns.push({
      name: '복군동궁',
      hanja: '福君同宮',
      verdict: '길',
      desc: `${fiveBlessingsBranch}궁에서 오복과 군기가 만나 복덕과 사회적 명예가 함께 작동합니다.`,
    });
  }
  if (munchangBranch === fiveBlessingsBranch) {
    patterns.push({
      name: '오복·문창 동궁',
      hanja: '五福文昌同宮',
      verdict: '길',
      desc: `${munchangBranch}궁에서 학문·문서(문창)와 복덕(오복)이 결합해 교육·연구 성과에 유리합니다.`,
    });
  }
  if (peopleBaseBranch === gyesinBranch) {
    patterns.push({
      name: '민기·계신 동궁',
      hanja: '民基計神同宮',
      verdict: '길',
      desc: `${peopleBaseBranch}궁에서 생활 기반(민기)과 재정 기획(계신)이 결합해 자산 관리에 강점을 보입니다.`,
    });
  }
  if (sigyeokBranch === soyouBranch) {
    patterns.push({
      name: '엄격(掩格)',
      hanja: '掩格',
      verdict: '주의',
      desc: `${soyouBranch}궁에서 소유와 시격이 동궁해 경쟁·변동 요인을 점검하고 신중히 대응할 필요가 있습니다.`,
    });
  }
  if (patterns.length === 0) {
    patterns.push({
      name: '분산 포국형',
      hanja: '分散平衡',
      verdict: '중립',
      desc: '오복삼기와 주요 신장이 각 궁에 고르게 분산되어 분야별 균형 조율이 가능한 구조입니다.',
    });
  }

  const ring = TAIYI_PALACE_ORDER[dun];
  const startIdx = ring.indexOf(taiyiPalace);

  const yearlyFlow: DestinyAnalysis['yearlyFlow'] = [];
  for (let i = 0; i < 6; i++) {
    const age = Math.max(1, baseAge - 1 + i);
    const y = input.year + age - 1;
    const step = Math.floor((age - 1) / 3);
    const p = ring[mod1((startIdx >= 0 ? startIdx : 0) + step + 1, 8) - 1];
    const pInfo = getPalaceInfo(p);
    yearlyFlow.push({
      age,
      year: y,
      palace: p,
      theme: `${p}궁(${pInfo.trigram}·${pInfo.direction}) 운행기`,
    });
  }

  return {
    elementOrigin,
    bureauNumber: earth72,
    personalBureau: earth72,
    threeNumbers: {
      totalNumber,
      heaven720,
      earth72,
      human12,
    },
    fiveBlessingsAndThreeBases: {
      fiveBlessings: `${fiveBlessingsBranch}궁 (${palaceNameForBranch(fiveBlessingsBranch)})`,
      kingBase: `${kingBaseBranch}궁 (${palaceNameForBranch(kingBaseBranch)})`,
      ministerBase: `${ministerBaseBranch}궁 (${palaceNameForBranch(ministerBaseBranch)})`,
      peopleBase: `${peopleBaseBranch}궁 (${palaceNameForBranch(peopleBaseBranch)})`,
    },
    lifePalace: `${lifeBranch}궁 (${palaceNameForBranch(lifeBranch)})`,
    bodyPalace: `${bodyBranch}궁 (${palaceNameForBranch(bodyBranch)})`,
    lifeDirection: isForward ? '순행' : '역행',
    twelvePalaces,
    parallelLimits,
    limits,
    innateTemperament:
      `[${elementOrigin} · 당생 ${earth72}국 · 천수 ${heaven720} / 지수 ${earth72} / 인수 ${human12}] ` +
      `${theme.temperament} 선천 명궁은 ${lifeBranch}궁, 현실 발현을 주관하는 신궁은 ${bodyBranch}궁(${palaceNameForBranch(bodyBranch)})에 놓이며 ` +
      `${calendar.dayPillar.stem}일간 화요는 천원녹주 ${huayao.luHost} · 기성 ${huayao.jiStar}입니다.`,
    career:
      `${theme.career} 군기(${kingBaseBranch}·${kingWang})는 ${palaceNameForBranch(kingBaseBranch)}, ` +
      `신기(${ministerBaseBranch})는 ${palaceNameForBranch(ministerBaseBranch)}에서 사회적 권한과 조직 역할을 조율합니다.`,
    wealth:
      `${theme.wealth} 오복(${fiveBlessingsBranch}·${fbWang})은 ${palaceNameForBranch(fiveBlessingsBranch)}, ` +
      `민기(${peopleBaseBranch})는 ${palaceNameForBranch(peopleBaseBranch)}에 임하여 자산·생활 기반을 형성합니다.`,
    relationships: `${theme.rel} (${isMale ? '남명' : '여명'} · ${isYangDay ? '양일' : '음일'} ${isForward ? '순행' : '역행'} · 명궁↔신궁 조응 확인)`,
    yearlyFlow,
    huayao,
    patterns,
    movingSpirits,
  };
}
