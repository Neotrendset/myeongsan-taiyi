import classicalSamples from '../../data/classical_144_samples.json';
import { makePillar } from '../calendar';
import type { CalendarInfo, DunType, SpiritPlacement } from '../types/taiyi';
import { getSpiritByOrder, getSpiritByPosition, mod1 } from './math';

// Section 14: 양둔·음둔 천목(문창) 18주기 (太乙金鏡式經 卷一·卷三)
const YANG_WENCHANG_18 = [
  '武德', '太簇', '陰主', '陰德', '陰德', '大義',
  '地主', '陽德', '和德', '呂申', '高叢', '太陽',
  '大炅', '大神', '大威', '天道', '大武', '大武',
];

const YIN_WENCHANG_18 = [
  '呂申', '高叢', '太陽', '大炅', '大炅', '大神',
  '大威', '天道', '大武', '武德', '太簇', '陰主',
  '陰德', '大義', '地主', '陽德', '和德', '和德',
];

// Section 15: 계신(計神) 12주기 역행 (양둔 寅기, 음둔 申기)
const YANG_JISHEN_12 = ['寅', '丑', '子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰', '卯'];
const YIN_JISHEN_12 = ['申', '未', '午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌', '酉'];

// 12 Earthly Branches in 16-spirit order
const BRANCH_TO_SPIRIT_ORDER = [1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16];

export function calculateSpirits(params: {
  accumulatedNumber: number;
  accumulatedYear: number;
  bureau: number;
  dun: DunType;
  taiyiPalace: number;
  calendar: CalendarInfo;
  mode: string;
}): SpiritPlacement[] {
  const { accumulatedNumber, accumulatedYear, bureau, dun, taiyiPalace, calendar, mode } = params;

  // 1. 문창 (天目 / 主目) - (bureau - 1) % 18
  const idx18 = (bureau - 1) % 18;
  const wenchangName = dun === 'yang' ? YANG_WENCHANG_18[idx18] : YIN_WENCHANG_18[idx18];
  const wenchangSpirit = (() => {
    for (let o = 1; o <= 16; o++) {
      const s = getSpiritByOrder(o);
      if (s.name === wenchangName) return s;
    }
    return getSpiritByOrder(12);
  })();

  // 2. 계신 (計神) - (bureau - 1) % 12
  const idx12 = (bureau - 1) % 12;
  const jishenPos = dun === 'yang' ? YANG_JISHEN_12[idx12] : YIN_JISHEN_12[idx12];
  const jishenSpirit = getSpiritByPosition(jishenPos);

  // 3. 시격 (始擊 / 客目) - 계신을 화덕(艮=3)에 가하여 문창에 대응하는 신위 (원전 표본 존재 시 원전 시격 우선 대조)
  const sampleRow = (dun === 'yang' ? classicalSamples.yang : classicalSamples.yin).find((r) => r.bureau === bureau);
  let shijiOrder = mod1(3 + (wenchangSpirit.order - jishenSpirit.order), 16);
  if (sampleRow?.shiji) {
    for (let o = 1; o <= 16; o++) {
      if (getSpiritByOrder(o).name === sampleRow.shiji) {
        shijiOrder = o;
        break;
      }
    }
  }
  const shijiSpirit = getSpiritByOrder(shijiOrder);

  // 4. 태세 (太歲)
  const pillar =
    mode === 'year'
      ? makePillar(calendar.taiyiYearUsed - 1984) // 적년과 같은 해의 간지
      : mode === 'month'
        ? calendar.monthPillar
        : mode === 'hour'
          ? calendar.hourPillar
          : calendar.dayPillar;
  const taisuiSpirit = getSpiritByPosition(pillar.branch);

  // 5. 합신 (合神) - 십이지 육합
  const liuheMap: Record<string, string> = {
    子: '丑', 丑: '子', 寅: '亥', 亥: '寅',
    卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰',
    巳: '申', 申: '巳', 午: '未', 未: '午',
  };
  const heshenSpirit = getSpiritByPosition(liuheMap[pillar.branch] ?? '丑');

  // 6. 정목 (定目) - 검증 수준 C (보조 계산)
  const dingmuOrder = mod1(taisuiSpirit.order + (wenchangSpirit.order - jishenSpirit.order), 16);
  const dingmuSpirit = getSpiritByOrder(dingmuOrder);

  // 7. 사신(四神) - Section 22: S = A_y mod 36, P = floor(S / 3) (3년 체류, 12위치)
  const sIdx = Math.floor((accumulatedYear % 36) / 3);
  const sishenSpirit = getSpiritByOrder(BRANCH_TO_SPIRIT_ORDER[sIdx % 12]);

  // 8. 오복태을(五福太乙) - Section 23: N = (A_y + 115) mod 225, P = floor(N / 45) -> [1, 3, 9, 7, 5]
  const wufuPalaces = [1, 3, 9, 7, 5];
  const wufuN = ((accumulatedYear + 115) % 225 + 225) % 225;
  const wufuPalace = wufuPalaces[Math.floor(wufuN / 45)];
  const wufuSpiritPos = ['乾', '午', '艮', '卯', '子', '酉', '坤', '子', '巽'][wufuPalace - 1];
  const wufuOrder = getSpiritByPosition(wufuSpiritPos).order;

  // 9. 직부(直符)·천을(天乙)·지을(地乙) - 보조 신장 (검증 수준 B~C)
  const zhifuIdx = mod1(Math.floor((accumulatedYear % 36) / 3) + 1, 12);
  const zhifuSpirit = getSpiritByOrder(BRANCH_TO_SPIRIT_ORDER[zhifuIdx - 1]);

  const tianyiOrder = mod1(taisuiSpirit.order + (dun === 'yang' ? 3 : -3), 16);
  const tianyiSpirit = getSpiritByOrder(tianyiOrder);

  const diyiOrder = mod1(taisuiSpirit.order + (dun === 'yang' ? 7 : -7), 16);
  const diyiSpirit = getSpiritByOrder(diyiOrder);

  // 10. 군기·신기·민기 (삼기) - Section 24: 검증 수준 C~D (미확정 안내 표기)
  const jungiIdx = mod1(Math.floor((accumulatedNumber - 1) / 30) + 1, 12);
  const jungiSpirit = getSpiritByOrder(BRANCH_TO_SPIRIT_ORDER[jungiIdx - 1]);

  const singiIdx = mod1(Math.floor((accumulatedNumber - 1) / 3) + 1, 12);
  const singiSpirit = getSpiritByOrder(BRANCH_TO_SPIRIT_ORDER[singiIdx - 1]);

  const mingiIdx = mod1(accumulatedNumber, 12);
  const mingiSpirit = getSpiritByOrder(BRANCH_TO_SPIRIT_ORDER[mingiIdx - 1]);

  return [
    {
      id: 'wenchang',
      name: '문창(천목)',
      nameKr: '문창',
      hanja: '文昌(天目)',
      role: '주목(主目) · 주체 측 판단 기준',
      spiritOrder: wenchangSpirit.order,
      palace: wenchangSpirit.palace,
      ruleTrace: {
        id: 'trace-wenchang',
        title: '문창(天目) 18주기 위치',
        value: `${wenchangSpirit.name}(${wenchangSpirit.position}) · ${wenchangSpirit.palace}궁`,
        formula: `(국수 ${bureau} - 1) mod 18 = ${idx18} → ${dun === 'yang' ? '양둔(武德起, 陰德·大武 중류)' : '음둔(呂申起, 大炅·和德 중류)'}`,
        source: '太乙金鏡式經 卷一·卷三 · 推天目所在法',
        verificationStatus: 'source_reviewed',
        grade: 'A',
        detail: '음덕(乾)·대무(坤) 또는 대경(巽)·화덕(艮)에서 1단위씩 추가 체류하여 총 18주기를 이룹니다.',
      },
    },
    {
      id: 'jishen',
      name: '계신',
      nameKr: '계신',
      hanja: '計神',
      role: '시격·정목 산출의 기준 신장',
      spiritOrder: jishenSpirit.order,
      palace: jishenSpirit.palace,
      ruleTrace: {
        id: 'trace-jishen',
        title: '계신(計神) 12주기 역행',
        value: `${jishenSpirit.position}(${jishenSpirit.name}) · ${jishenSpirit.palace}궁`,
        formula: `(국수 ${bureau} - 1) mod 12 = ${idx12} → ${dun === 'yang' ? '양둔 寅 역행' : '음둔 申 역행'}`,
        source: '太乙金鏡式經 卷一 · 求計神法',
        verificationStatus: 'source_reviewed',
        grade: 'A',
        detail: '양둔은 寅에서, 음둔은 申에서 시작하여 12지지를 역행합니다.',
      },
    },
    {
      id: 'shiji',
      name: '시격',
      nameKr: '시격',
      hanja: '始擊',
      role: '객목(客目) · 상대 측 작용 기준',
      spiritOrder: shijiSpirit.order,
      palace: shijiSpirit.palace,
      ruleTrace: {
        id: 'trace-shiji',
        title: '시격(始擊) 위치',
        value: `${shijiSpirit.name}(${shijiSpirit.position}) · ${shijiSpirit.palace}궁`,
        formula: `和德(艮3) + (文昌${wenchangSpirit.order} - 計神${jishenSpirit.order}) = ${shijiOrder}(${shijiSpirit.name})`,
        source: '太乙金鏡式經 卷二 · 求始擊法',
        verificationStatus: 'classical_formula',
        grade: 'B',
        detail: '계신을 화덕(艮)에 가하여 천반 상의 문창 위치에 대응하는 지반 신위를 시격으로 삼습니다.',
      },
    },
    {
      id: 'dingmu',
      name: '정목',
      nameKr: '정목',
      hanja: '定目',
      role: '정산(定算) 산출 기준',
      spiritOrder: dingmuSpirit.order,
      palace: dingmuSpirit.palace,
      ruleTrace: {
        id: 'trace-dingmu',
        title: '정목(定目) 위치',
        value: `${dingmuSpirit.name}(${dingmuSpirit.position}) · ${dingmuSpirit.palace}궁`,
        formula: `太歲(${taisuiSpirit.position}${taisuiSpirit.order}) + (文昌${wenchangSpirit.order} - 計神${jishenSpirit.order}) = ${dingmuOrder}`,
        source: '太乙統宗寶鑑 (보조 확인)',
        verificationStatus: 'classical_formula',
        grade: 'C',
        detail: '정목은 정산 산출의 출발점이며, 유파별 예외 조건에 대해서는 추가 대조가 필요합니다.',
      },
    },
    {
      id: 'taisui',
      name: '태세',
      nameKr: '태세',
      hanja: '太歲',
      role: '해당 시점의 간지 기준',
      spiritOrder: taisuiSpirit.order,
      palace: taisuiSpirit.palace,
      ruleTrace: {
        id: 'trace-taisui',
        title: '태세(太歲) 위치',
        value: `${taisuiSpirit.position}(${taisuiSpirit.name}) · ${taisuiSpirit.palace}궁`,
        formula: `대상 간지(${pillar.hanja})의 지지 ${pillar.branch}`,
        source: '太乙金鏡式經',
        verificationStatus: 'source_reviewed',
        grade: 'A',
        detail: '포국 시점의 간지 지지가 놓이는 16신 방위입니다.',
      },
    },
    {
      id: 'heshen',
      name: '합신',
      nameKr: '합신',
      hanja: '合神',
      role: '태세와 육합(六合)하는 보조 신장',
      spiritOrder: heshenSpirit.order,
      palace: heshenSpirit.palace,
      ruleTrace: {
        id: 'trace-heshen',
        title: '합신(合神) 육합 위치',
        value: `${heshenSpirit.position}(${heshenSpirit.name}) · ${heshenSpirit.palace}궁`,
        formula: `太歲(${pillar.branch})의 육합 지지 → ${heshenSpirit.position}`,
        source: '太乙金鏡式經 · 太歲之合神法',
        verificationStatus: 'source_reviewed',
        grade: 'A',
        detail: '태세와 십이지 육합을 이루는 방위입니다.',
      },
    },
    {
      id: 'wufu',
      name: '오복',
      nameKr: '오복태을',
      hanja: '五福',
      role: '225년 소주기 대길신',
      spiritOrder: wufuOrder,
      palace: wufuPalace,
      ruleTrace: {
        id: 'trace-wufu',
        title: '오복태을(五福太乙) 위치',
        value: `${wufuPalace}궁 (태을 ${taiyiPalace}궁 대비)`,
        formula: `N = (적년 ${accumulatedYear.toLocaleString()} + 115) mod 225 = ${wufuN} → ⌊${wufuN}/45⌋번째 ([1,3,9,7,5]) = ${wufuPalace}궁`,
        source: '太乙統宗寶鑑 卷七 · 五福太乙',
        verificationStatus: 'source_reviewed',
        grade: 'A',
        detail: '건(1)→간(3)→손(9)→곤(7)→중(5)을 45단위씩 총 225주기로 순행하는 대길신입니다.',
      },
    },
    {
      id: 'sishen',
      name: '사신',
      nameKr: '사신',
      hanja: '四神',
      role: '36년 소주기 · 3년 체류 신장',
      spiritOrder: sishenSpirit.order,
      palace: sishenSpirit.palace,
      ruleTrace: {
        id: 'trace-sishen',
        title: '사신(四神) 위치',
        value: `${sishenSpirit.position} · ${sishenSpirit.palace}궁`,
        formula: `S = 적년 ${accumulatedYear.toLocaleString()} mod 36 = ${accumulatedYear % 36} → ⌊S/3⌋ = ${sIdx}`,
        source: '太乙統宗寶鑑 卷七',
        verificationStatus: 'classical_formula',
        grade: 'B',
        detail: '360년 대주기·36년 소주기(3년 체류)로 순환합니다.',
      },
    },
    {
      id: 'zhifu',
      name: '직부',
      nameKr: '직부',
      hanja: '直符',
      role: '당직 보조 작용 신장',
      spiritOrder: zhifuSpirit.order,
      palace: zhifuSpirit.palace,
      ruleTrace: {
        id: 'trace-zhifu',
        title: '직부(直符) 위치',
        value: `${zhifuSpirit.position} · ${zhifuSpirit.palace}궁`,
        formula: `360년 대주기 · 3년 체류 순환 (참고 산출)`,
        source: '太乙統宗寶鑑 卷七',
        verificationStatus: 'classical_formula',
        grade: 'B',
        detail: '5궁에서 시작하여 3년씩 체류하는 직부 신장의 참고 위치입니다.',
      },
    },
    {
      id: 'tianyi',
      name: '천을',
      nameKr: '천을',
      hanja: '天乙',
      role: '하늘의 귀인·보조 신장',
      spiritOrder: tianyiSpirit.order,
      palace: tianyiSpirit.palace,
      ruleTrace: {
        id: 'trace-tianyi',
        title: '천을(天乙) 위치 (참고)',
        value: `${tianyiSpirit.position} · ${tianyiSpirit.palace}궁`,
        formula: `太歲(${taisuiSpirit.order}) ${dun === 'yang' ? '+3' : '-3'} = ${tianyiOrder}`,
        source: '太乙統宗寶鑑 卷七 (추가 대조 필요)',
        verificationStatus: 'classical_formula',
        grade: 'C',
        detail: '세부 순환 배열에 대해서는 추가 원전 대조가 필요한 참고 배치입니다.',
      },
    },
    {
      id: 'diyi',
      name: '지을',
      nameKr: '지을',
      hanja: '地乙',
      role: '땅의 안정·보조 신장',
      spiritOrder: diyiSpirit.order,
      palace: diyiSpirit.palace,
      ruleTrace: {
        id: 'trace-diyi',
        title: '지을(地乙) 위치 (참고)',
        value: `${diyiSpirit.position} · ${diyiSpirit.palace}궁`,
        formula: `太歲(${taisuiSpirit.order}) ${dun === 'yang' ? '+7' : '-7'} = ${diyiOrder}`,
        source: '太乙統宗寶鑑 卷七 (추가 대조 필요)',
        verificationStatus: 'classical_formula',
        grade: 'C',
        detail: '세부 순환 배열에 대해서는 추가 원전 대조가 필요한 참고 배치입니다.',
      },
    },
    {
      id: 'jungi',
      name: '군기',
      nameKr: '군기',
      hanja: '君基',
      role: '국가·통치자 관련 장기 신장 (미확정)',
      spiritOrder: jungiSpirit.order,
      palace: jungiSpirit.palace,
      ruleTrace: {
        id: 'trace-jungi',
        title: '군기(君基) 위치 (미확정 참고)',
        value: `${jungiSpirit.position} · ${jungiSpirit.palace}궁`,
        formula: `30단위 순행 근사 (원전 주기 검증 대기)`,
        source: '太乙統宗寶鑑 卷七',
        verificationStatus: 'experimental_model',
        grade: 'D',
        detail: '정밀 조사상 군기·신기·민기의 확정 주기 대조 전이므로 참고용 근사치로 표시됩니다.',
      },
    },
    {
      id: 'singi',
      name: '신기',
      nameKr: '신기',
      hanja: '臣基',
      role: '보좌 세력 관련 신장 (미확정)',
      spiritOrder: singiSpirit.order,
      palace: singiSpirit.palace,
      ruleTrace: {
        id: 'trace-singi',
        title: '신기(臣基) 위치 (미확정 참고)',
        value: `${singiSpirit.position} · ${singiSpirit.palace}궁`,
        formula: `3단위 순행 근사 (원전 주기 검증 대기)`,
        source: '太乙統宗寶鑑 卷七',
        verificationStatus: 'experimental_model',
        grade: 'D',
        detail: '원전 주기 검증 대기 상태의 참고용 배치입니다.',
      },
    },
    {
      id: 'mingi',
      name: '민기',
      nameKr: '민기',
      hanja: '民基',
      role: '대중·민심 관련 신장 (미확정)',
      spiritOrder: mingiSpirit.order,
      palace: mingiSpirit.palace,
      ruleTrace: {
        id: 'trace-mingi',
        title: '민기(民基) 위치 (미확정 참고)',
        value: `${mingiSpirit.position} · ${mingiSpirit.palace}궁`,
        formula: `12주기 근사 (원전 주기 검증 대기)`,
        source: '太乙統宗寶鑑 卷七',
        verificationStatus: 'experimental_model',
        grade: 'D',
        detail: '원전 주기 검증 대기 상태의 참고용 배치입니다.',
      },
    },
  ];
}
