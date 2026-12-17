import destinyData from '../../data/taiyi_destiny_720.json';
import type { CalendarInfo, DestinyAnalysis, DunType, TaiyiInput } from '../types/taiyi';
import { getPalaceInfo, mod1, TAIYI_PALACE_ORDER } from './math';

const FIVE_ORIGINS = destinyData.fiveYuan.map((y) => `${y.name}(${y.hanja})`);
const TWELVE_PALACES = destinyData.twelvePalaces;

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

export function calculateDestinyAnalysis(params: {
  input: TaiyiInput;
  calendar: CalendarInfo;
  bureau: number;
  dun: DunType;
  taiyiPalace: number;
}): DestinyAnalysis {
  const { input, calendar, bureau, dun, taiyiPalace } = params;

  // 고금도서집성 제698권: N = Z(조수) + Y(세실수) + Q(절기 성수) + 10000*d(절후일수)
  const Z = destinyData.ancestorNumber ?? 10155219;
  const Y = input.year + (calendar.monthPillar.index60 + 1) * 12;
  const termMap = destinyData.solarTermNumbers as Record<string, number>;
  const Q = termMap[calendar.solarTerm] ?? 1;
  const dayInTerm = (calendar.solarDate.day - 1) % 15;
  const totalNumber = Z + Y + Q + dayInTerm * 10000 + (calendar.hourPillar.index60 + 1);
  const heaven720 = mod1(totalNumber, 720);
  const earth72 = mod1(heaven720, 72);
  const human12 = mod1(earth72, 12);

  // 오자원: floor((heaven720 - 1) % 360 / 72)
  const originIdx = Math.floor(((heaven720 - 1) % 360) / 72);
  const elementOrigin = FIVE_ORIGINS[originIdx] ?? FIVE_ORIGINS[0];

  // 명궁·신궁 (12궁 배치)
  const monthBranchIdx = calendar.monthPillar.index60 % 12;
  const hourBranchIdx = calendar.hourPillar.index60 % 12;
  const lifeIdx = ((monthBranchIdx - hourBranchIdx) % 12 + 12) % 12;
  const bodyIdx = (monthBranchIdx + hourBranchIdx) % 12;
  const lifePalace = TWELVE_PALACES[lifeIdx];
  const bodyPalace = TWELVE_PALACES[bodyIdx];

  const theme = PALACE_DESTINY_THEMES[taiyiPalace] ?? PALACE_DESTINY_THEMES[1];
  const ring = TAIYI_PALACE_ORDER[dun];
  const startIdx = ring.indexOf(taiyiPalace);

  const currentYear = new Date().getFullYear();
  const baseAge = Math.max(1, currentYear - input.year + 1);

  const limits = [
    {
      name: '대유한(大游限)',
      currentSpan: `${Math.floor((baseAge - 1) / 36) * 36 + 1}~${Math.floor((baseAge - 1) / 36 + 1) * 36}세`,
      note: '36년 단위 거시 한운 (제698권 체계)',
    },
    {
      name: '양구한(陽九限)',
      currentSpan: `${Math.floor((baseAge - 1) / 9) * 9 + 1}~${Math.floor((baseAge - 1) / 9 + 1) * 9}세`,
      note: '9년 주기 변곡점 한운',
    },
    {
      name: '백륙한(百六限)',
      currentSpan: `1~106세 주기 중 ${baseAge}세`,
      note: '생애 장기 주기 한운',
    },
  ];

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
    bureauNumber: bureau,
    threeNumbers: {
      totalNumber,
      heaven720,
      earth72,
      human12,
    },
    lifePalace,
    bodyPalace,
    limits,
    innateTemperament: `[${elementOrigin} · 천수 ${heaven720} / 지수 ${earth72} / 인수 ${human12}] ${theme.temperament}`,
    career: theme.career,
    wealth: theme.wealth,
    relationships: `${theme.rel} (${input.gender === 'male' ? '남명' : '여명'} · 명궁 ${lifePalace} / 신궁 ${bodyPalace})`,
    yearlyFlow,
  };
}
