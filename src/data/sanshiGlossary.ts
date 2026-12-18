import jinjeonQimen from './qimen/jinjeon-qimen.json';
import { NINE_CLASSES_META, SIX_YAO, TWELVE_GENERALS } from '../engine/yukim-core/data/rules.js';

export interface SanshiGlossaryEntry {
  id: string;
  art: '태을수' | '기문명리' | '기문 백격' | '육임신과';
  termKr: string;
  termHanja: string;
  category: string;
  shortDesc: string;
  detailDesc: string;
  classicalRef: string;
  relatedIds: string[];
}

export const QIMEN_CORE_ENTRIES: SanshiGlossaryEntry[] = [
  {
    id: 'qimen_samgi_yukeui',
    art: '기문명리',
    termKr: '삼기육의',
    termHanja: '三奇六儀',
    category: '기문·체계',
    shortDesc: '기문둔갑 포국의 기본이 되는 3기(乙·丙·丁)와 6의(戊·己·庚·辛·壬·癸)',
    detailDesc: '갑(甲)은 대장군으로서 숨어 있고(둔갑), 여섯 갑자 순수(甲子·甲戌·甲申·甲午·甲辰·甲寅)가 戊·己·庚·辛·壬·癸 육의에 기탁하며, 乙(일기)·丙(월기)·丁(성기) 삼기가 길흉 조화의 핵심 역할을 합니다.',
    classicalRef: '명징투파 기문둔갑 · 금함옥경',
    relatedIds: ['qimen_jikbu_jiksa', 'qimen_iphyang_jwasan'],
  },
  {
    id: 'qimen_iphyang_jwasan',
    art: '기문명리',
    termKr: '입향반 · 좌산반',
    termHanja: '立向盤 · 坐山盤',
    category: '기문·체계',
    shortDesc: '이동·출행·공격용 입향반과 거주·수성·좌향용 좌산반의 구분',
    detailDesc: '입향반은 내가 나아가 향하는 방위(출행·사업 개척·계약 방문)를 판단할 때 쓰며, 좌산반은 등지고 앉은 자리나 머무는 공간(주거·사무실 좌향)의 길흉을 살필 때 적용합니다.',
    classicalRef: '명징투파 기문둔갑',
    relatedIds: ['qimen_samgi_yukeui'],
  },
  {
    id: 'qimen_jikbu_jiksa',
    art: '기문명리',
    termKr: '직부 · 직사문',
    termHanja: '直符 · 直使門',
    category: '기문·체계',
    shortDesc: '해당 시진 순수의 구성(직부)과 팔문(직사)이 주도하는 핵심 궁위',
    detailDesc: '직부는 천반 회전의 기준이 되는 으뜸 별이며, 직사문은 그 시진의 실행 문을 뜻합니다. 삼식 통합에서는 직부와 직사문의 궁위와 생극을 행동 전략의 중심으로 삼습니다.',
    classicalRef: '명징투파 기문둔갑',
    relatedIds: ['qimen_eight_gates', 'qimen_nine_stars'],
  },
  {
    id: 'qimen_eight_gates',
    art: '기문명리',
    termKr: '기문 팔문',
    termHanja: '休·生·傷·杜·景·死·驚·開',
    category: '기문·팔문/팔신/구성',
    shortDesc: '인사(人事)의 출입과 행동 성패를 주관하는 여덟 가지 문',
    detailDesc: '개문(開)·휴문(休)·생문(生)을 삼길문이라 하고, 사문(死)·경문(驚)·상문(傷)을 삼흉문, 두문(杜)·경문(景)을 중평문으로 구분하여 방위 선택의 핵심 지표로 삼습니다.',
    classicalRef: '기문둔갑 · 금함옥경',
    relatedIds: ['qimen_eight_spirits', 'qimen_nine_stars'],
  },
  {
    id: 'qimen_eight_spirits',
    art: '기문명리',
    termKr: '기문 팔신',
    termHanja: '直符·騰蛇·太陰·六合·勾陳·朱雀·九地·九天',
    category: '기문·팔문/팔신/구성',
    shortDesc: '천반 위에서 보이지 않는 기운과 심리·돌발 변수를 주관하는 여덟 신장',
    detailDesc: '직부·태음·육합·구지·구천은 조력과 확장을 돕고, 등사·구진·주작(백호/현무)은 변덕·지연·구설 등 주의 요인을 시사합니다.',
    classicalRef: '명징투파 기문둔갑',
    relatedIds: ['qimen_eight_gates'],
  },
  {
    id: 'qimen_nine_stars',
    art: '기문명리',
    termKr: '기문 구성',
    termHanja: '天蓬·天任·天沖·天輔·天英·天芮·天柱·天心·天禽',
    category: '기문·팔문/팔신/구성',
    shortDesc: '천시(天時)와 기세의 대소를 반영하는 아홉 별',
    detailDesc: '천보·천임·천심·천금은 길성으로 조력과 지혜·안정을 뜻하며, 천봉·천예·천주는 흉성으로 혼란·질병·압박을, 천충·천영은 상황에 따라 길흉이 교차합니다.',
    classicalRef: '명징투파 기문둔갑',
    relatedIds: ['qimen_eight_gates'],
  },
  {
    id: 'qimen_obulwusi_jeolro',
    art: '기문명리',
    termKr: '오불우시 · 절로공망',
    termHanja: '五不遇時 · 截路空亡',
    category: '기문·흉격/시진',
    shortDesc: '시진 자체가 극을 받거나 길이 막혀 거사를 피해야 하는 대표 흉시',
    detailDesc: '오불우시는 시간(時干)이 일간(日干)을 칠살로 극하는 시진이며, 절로공망은 오자둔법상 임·계수(壬·癸)가 떨어지는 시진으로 출행과 중요 결정을 피해야 합니다.',
    classicalRef: '금함옥경(金函玉鏡)',
    relatedIds: ['qimen_munbak_ipmyo'],
  },
  {
    id: 'qimen_munbak_ipmyo',
    art: '기문명리',
    termKr: '문박 · 입묘 · 공망',
    termHanja: '門迫 · 入墓 · 空亡',
    category: '기문·흉격/시진',
    shortDesc: '팔문·천간이 궁위에서 제 힘을 잃거나 갇히는 상태',
    detailDesc: '문박은 팔문의 오행이 궁의 오행을 극하는 상태, 입묘는 천반 천간이 묘지에 들어가 활동력이 묶이는 상태, 공망은 순공망 궁위에 해당해 실속이 비는 상태를 뜻합니다.',
    classicalRef: '금함옥경 · 명징투파 기문둔갑',
    relatedIds: ['qimen_obulwusi_jeolro'],
  },
];

interface StemPairRaw {
  heaven: string;
  earth: string;
  reading: string;
  grade: string;
  name: string;
  interpretation: string;
  refs?: string[];
}

export const QIMEN_100_PATTERN_ENTRIES: SanshiGlossaryEntry[] = Object.entries(
  jinjeonQimen.lookups.stemPairs as Record<string, StemPairRaw>
).map(([key, item]) => ({
  id: `qimen_100_${item.heaven}_${item.earth}`,
  art: '기문 백격',
  termKr: `${item.reading} (${item.grade})`,
  termHanja: `${key} · ${item.name}`,
  category: '기문·백격(100격)',
  shortDesc: `천반 ${item.heaven} + 지반 ${item.earth} · ${item.name} [${item.grade}]`,
  detailDesc: item.interpretation,
  classicalRef: `기문 백격(百格) · 참조 ${(item.refs ?? []).join(', ') || '진전·명징투파'}`,
  relatedIds: ['qimen_samgi_yukeui'],
}));

export const YUKIM_CORE_ENTRIES: SanshiGlossaryEntry[] = [
  {
    id: 'yukim_woljang_gasi',
    art: '육임신과',
    termKr: '월장가시',
    termHanja: '月將加時',
    category: '육임·체계',
    shortDesc: '태양 황경 기준 월장을 점시(占時) 위에 올려 천반을 회전시키는 육임 포국의 출발점',
    detailDesc: '중기(中氣)가 바뀔 때 전환되는 월장(月將)을 질문이 발생한 시지(점시)에 가산하여 12천반과 지반의 상대 배치를 확정합니다.',
    classicalRef: '대육임지남 · 명징투파 육임',
    relatedIds: ['yukim_sagua_samjeon'],
  },
  {
    id: 'yukim_sagua_samjeon',
    art: '육임신과',
    termKr: '사과 · 삼전',
    termHanja: '四課 · 三傳',
    category: '육임·체계',
    shortDesc: '일간·일지의 주객 관계를 보여주는 사과(1~4과)와 사건의 발단·과정·결말인 삼전(초·중·말전)',
    detailDesc: '1·2과는 주체(일간) 측 상황을, 3·4과는 상대·환경(일지) 측 상황을 나타내며, 여기서 구종십과 법칙으로 추출한 초전(발단)·중전(과정)·말전(결말)으로 사건의 성패를 판단합니다.',
    classicalRef: '대육임대전 · 명징투파 육임',
    relatedIds: ['yukim_woljang_gasi', 'yukim_jeongdan_palmun'],
  },
  {
    id: 'yukim_jeongdan_palmun',
    art: '육임신과',
    termKr: '정단팔문 · 귀계문',
    termHanja: '正斷八門 · 歸計門',
    category: '육임·체계',
    shortDesc: '선봉·직사·외사·내사·발단·이역·귀계·변체 8가지 관점으로 과전을 해단하는 법',
    detailDesc: '특히 귀계문(1과 상신 vs 말전)은 사건의 최종 결말이 질문자(나)에게 길한지 흉한지를 판정하는 핵심 기준이며, 변체문은 점자의 생년 지지(년명)로 길흉의 전변을 봅니다.',
    classicalRef: '명징투파 육임신과',
    relatedIds: ['yukim_sagua_samjeon'],
  },
  {
    id: 'yukim_sinsal',
    art: '육임신과',
    termKr: '육임 주요 신살',
    termHanja: '空亡·閉口·病符·破碎·月厭',
    category: '육임·신살',
    shortDesc: '순공망과 폐구·병부·파쇄·월염 등 사건의 막힘과 손상을 알리는 보조 지표',
    detailDesc: '삼전에 공망이 들면 기운이 비어 지연되거나 허사가 되기 쉽고(월장 임궁 시 해소), 폐구는 언로·소통 폐쇄, 병부는 쇠약, 파쇄는 손상, 월염은 장애를 시사합니다.',
    classicalRef: '대육임 · 명징투파 육임',
    relatedIds: ['yukim_sagua_samjeon'],
  },
  ...Object.entries(NINE_CLASSES_META).map(([key, val]) => ({
    id: `yukim_class_${val.id}`,
    art: '육임신과' as const,
    termKr: key,
    termHanja: val.name,
    category: '육임·구종십과',
    shortDesc: `육임 구종십과 제${val.id}격 — ${val.name}`,
    detailDesc: val.meaning,
    classicalRef: '대육임 구종십과(九宗十課)',
    relatedIds: ['yukim_sagua_samjeon'],
  })),
  ...TWELVE_GENERALS.map((g) => ({
    id: `yukim_gen_${g.order}`,
    art: '육임신과' as const,
    termKr: g.name,
    termHanja: g.hanja,
    category: '육임·십이천장',
    shortDesc: `${g.auspicious ? '길장(吉將)' : '흉장(凶將)'} · 오행 ${g.element} · ${g.keywords.join('·')}`,
    detailDesc: `${g.name}(${g.hanja})은(는) 육임 십이천장 중 ${g.auspicious ? '조력과 성사를 돕는 길장' : '주의와 변동·장애를 경계해야 하는 흉장'}으로, 핵심 키워드는 [${g.keywords.join(', ')}]입니다.`,
    classicalRef: '대육임 십이천장(十二天將)',
    relatedIds: ['yukim_sagua_samjeon'],
  })),
  ...SIX_YAO.map((y) => ({
    id: `yukim_yao_${y.order}`,
    art: '육임신과' as const,
    termKr: `소육임 ${y.name}`,
    termHanja: y.hanja,
    category: '육임·신살',
    shortDesc: `${y.auspicious ? '길(吉)' : '흉(凶)'} · ${y.desc}`,
    detailDesc: `점시 기준으로 순환하는 육요(六曜) 중 하나로, ${y.desc}을 의미합니다.`,
    classicalRef: '육임 육요(六曜)',
    relatedIds: ['yukim_sagua_samjeon'],
  })),
];
