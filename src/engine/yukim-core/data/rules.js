export const EARTHLY_BRANCHES = [
  { index: 0, hanja: "子", hangul: "자", polarity: "양", element: "수", type: "사중", clash: "午", combine: "丑", direction: "북 (0°)", animal: "쥐" },
  { index: 1, hanja: "丑", hangul: "축", polarity: "음", element: "토", type: "사고", clash: "未", combine: "子", direction: "북북동 (30°)", animal: "소" },
  { index: 2, hanja: "寅", hangul: "인", polarity: "양", element: "목", type: "사맹", clash: "申", combine: "亥", direction: "동북동 (60°)", animal: "호랑이" },
  { index: 3, hanja: "卯", hangul: "묘", polarity: "음", element: "목", type: "사중", clash: "酉", combine: "戌", direction: "동 (90°)", animal: "토끼" },
  { index: 4, hanja: "辰", hangul: "진", polarity: "양", element: "토", type: "사고", clash: "戌", combine: "酉", direction: "동남동 (120°)", animal: "용" },
  { index: 5, hanja: "巳", hangul: "사", polarity: "음", element: "화", type: "사맹", clash: "亥", combine: "申", direction: "남남동 (150°)", animal: "뱀" },
  { index: 6, hanja: "午", hangul: "오", polarity: "양", element: "화", type: "사중", clash: "子", combine: "未", direction: "남 (180°)", animal: "말" },
  { index: 7, hanja: "未", hangul: "미", polarity: "음", element: "토", type: "사고", clash: "丑", combine: "午", direction: "남남서 (210°)", animal: "양" },
  { index: 8, hanja: "申", hangul: "신", polarity: "양", element: "금", type: "사맹", clash: "寅", combine: "巳", direction: "서남서 (240°)", animal: "원숭이" },
  { index: 9, hanja: "酉", hangul: "유", polarity: "음", element: "금", type: "사중", clash: "卯", combine: "辰", direction: "서 (270°)", animal: "닭" },
  { index: 10, hanja: "戌", hangul: "술", polarity: "양", element: "토", type: "사고", clash: "辰", combine: "卯", direction: "서북서 (300°)", animal: "개" },
  { index: 11, hanja: "亥", hangul: "해", polarity: "음", element: "수", type: "사맹", clash: "巳", combine: "寅", direction: "북북서 (330°)", animal: "돼지" },
];

export const BRANCH_MAP = Object.fromEntries(EARTHLY_BRANCHES.map((b) => [b.hanja, b]));

export const HEAVENLY_STEMS = [
  { index: 0, hanja: "甲", hangul: "갑", polarity: "양", element: "목", parasiticPalace: "寅", combineStem: "己" },
  { index: 1, hanja: "乙", hangul: "을", polarity: "음", element: "목", parasiticPalace: "辰", combineStem: "庚" },
  { index: 2, hanja: "丙", hangul: "병", polarity: "양", element: "화", parasiticPalace: "巳", combineStem: "辛" },
  { index: 3, hanja: "丁", hangul: "정", polarity: "음", element: "화", parasiticPalace: "未", combineStem: "壬" },
  { index: 4, hanja: "戊", hangul: "무", polarity: "양", element: "토", parasiticPalace: "巳", combineStem: "癸" },
  { index: 5, hanja: "己", hangul: "기", polarity: "음", element: "토", parasiticPalace: "未", combineStem: "甲" },
  { index: 6, hanja: "庚", hangul: "경", polarity: "양", element: "금", parasiticPalace: "申", combineStem: "乙" },
  { index: 7, hanja: "辛", hangul: "신", polarity: "음", element: "금", parasiticPalace: "戌", combineStem: "丙" },
  { index: 8, hanja: "壬", hangul: "임", polarity: "양", element: "수", parasiticPalace: "亥", combineStem: "丁" },
  { index: 9, hanja: "癸", hangul: "계", polarity: "음", element: "수", parasiticPalace: "丑", combineStem: "戊" },
];

export const STEM_MAP = Object.fromEntries(HEAVENLY_STEMS.map((s) => [s.hanja, s]));

export const FIVE_ELEMENTS_RELATIONS = {
  목: { generates: "화", controls: "토", generated_by: "수", controlled_by: "금" },
  화: { generates: "토", controls: "금", generated_by: "목", controlled_by: "수" },
  토: { generates: "금", controls: "수", generated_by: "화", controlled_by: "목" },
  금: { generates: "수", controls: "목", generated_by: "토", controlled_by: "화" },
  수: { generates: "목", controls: "화", generated_by: "금", controlled_by: "토" },
};

export const THREE_HARMONIES = [
  { name: "신자진(申子辰)", branches: ["申", "子", "辰"], element: "수", yeokma: "寅" },
  { name: "해묘미(亥卯未)", branches: ["亥", "卯", "未"], element: "목", yeokma: "巳" },
  { name: "인오술(寅午戌)", branches: ["寅", "午", "戌"], element: "화", yeokma: "申" },
  { name: "사유축(巳酉丑)", branches: ["巳", "酉", "丑"], element: "금", yeokma: "亥" },
];

export const THREE_PUNISHMENTS_DIRECTED = {
  무은지형: { cycle: ["寅", "巳", "申"], next: { 寅: "巳", 巳: "申", 申: "寅" } },
  지세지형: { cycle: ["丑", "戌", "未"], next: { 丑: "戌", 戌: "未", 未: "丑" } },
  무례지형: { cycle: ["子", "卯"], next: { 子: "卯", 卯: "子" } },
  자형: ["辰", "午", "酉", "亥"],
};

// 중기(中氣) 기준 월장(月將) 테이블
// 태양 황경 270°(동지)~300°(대한): 丑 ...
export const WOLJANG_TABLE = [
  { woljang: "丑", name: "대길(大吉)", solarTermRange: "동지~대한", wolgeon: "子", minLon: 270, maxLon: 300 },
  { woljang: "子", name: "신후(神后)", solarTermRange: "대한~우수", wolgeon: "丑", minLon: 300, maxLon: 330 },
  { woljang: "亥", name: "등명(登明)", solarTermRange: "우수~춘분", wolgeon: "寅", minLon: 330, maxLon: 360 },
  { woljang: "戌", name: "하괴(河魁)", solarTermRange: "춘분~곡우", wolgeon: "卯", minLon: 0, maxLon: 30 },
  { woljang: "酉", name: "종괴(從魁)", solarTermRange: "곡우~소만", wolgeon: "辰", minLon: 30, maxLon: 60 },
  { woljang: "申", name: "전송(傳送)", solarTermRange: "소만~하지", wolgeon: "巳", minLon: 60, maxLon: 90 },
  { woljang: "未", name: "소길(小吉)", solarTermRange: "하지~대서", wolgeon: "午", minLon: 90, maxLon: 120 },
  { woljang: "午", name: "승광(勝光)", solarTermRange: "대서~처서", wolgeon: "未", minLon: 120, maxLon: 150 },
  { woljang: "巳", name: "태을(太乙)", solarTermRange: "처서~추분", wolgeon: "申", minLon: 150, maxLon: 180 },
  { woljang: "辰", name: "천강(天罡)", solarTermRange: "추분~상강", wolgeon: "酉", minLon: 180, maxLon: 210 },
  { woljang: "卯", name: "태충(太衝)", solarTermRange: "상강~소설", wolgeon: "戌", minLon: 210, maxLon: 240 },
  { woljang: "寅", name: "공조(功曹)", solarTermRange: "소설~동지", wolgeon: "亥", minLon: 240, maxLon: 270 },
];

export const TWELVE_GENERALS = [
  { order: 0, name: "천을귀인", hanja: "天乙貴人", element: "토", auspicious: true, keywords: ["길장", "고귀함", "관공서", "도움"] },
  { order: 1, name: "등사", hanja: "騰蛇", element: "화", auspicious: false, keywords: ["흉장", "놀람", "괴이한 일", "변덕"] },
  { order: 2, name: "주작", hanja: "朱雀", element: "화", auspicious: false, keywords: ["흉장", "문서", "구설", "소송"] },
  { order: 3, name: "육합", hanja: "六合", element: "목", auspicious: true, keywords: ["길장", "화합", "결혼", "계약", "경사"] },
  { order: 4, name: "구진", hanja: "勾陳", element: "토", auspicious: false, keywords: ["흉장", "막힘", "구속", "지연", "험난함"] },
  { order: 5, name: "청룡", hanja: "靑龍", element: "목", auspicious: true, keywords: ["길장", "재물", "복덕", "문학", "교육"] },
  { order: 6, name: "천공", hanja: "天空", element: "토", auspicious: false, keywords: ["흉장", "공허", "소모", "사기"] },
  { order: 7, name: "백호", hanja: "白虎", element: "금", auspicious: false, keywords: ["흉장", "상처", "투쟁", "질병", "교통"] },
  { order: 8, name: "태상", hanja: "太常", element: "토", auspicious: true, keywords: ["길장", "공적인 일", "하사", "상(賞)", "연회"] },
  { order: 9, name: "현무", hanja: "玄武", element: "수", auspicious: false, keywords: ["흉장", "음험", "비밀", "도적", "분실"] },
  { order: 10, name: "태음", hanja: "太陰", element: "금", auspicious: true, keywords: ["길장", "사사로운 일", "은밀한 도움", "외도"] },
  { order: 11, name: "천후", hanja: "天后", element: "수", auspicious: true, keywords: ["길장", "도화", "여성", "결혼", "임명"] },
];

export const GUIIN_START = {
  dayBranches: ["卯", "辰", "巳", "午", "未", "申"],
  nightBranches: ["酉", "戌", "亥", "子", "丑", "寅"],
  day: { 甲: "未", 乙: "申", 丙: "酉", 丁: "亥", 戊: "丑", 己: "子", 庚: "丑", 辛: "寅", 壬: "卯", 癸: "巳" },
  night: { 甲: "丑", 乙: "子", 丙: "亥", 丁: "酉", 戊: "未", 己: "申", 庚: "未", 辛: "午", 壬: "巳", 癸: "卯" },
};

export const FORWARD_EARTH_PALACES = ["亥", "子", "丑", "寅", "卯", "辰"];
export const BACKWARD_EARTH_PALACES = ["巳", "午", "未", "申", "酉", "戌"];

export const SIX_YAO = [
  { order: 0, name: "대안", hanja: "大安", auspicious: true, desc: "평안하고 안정적임" },
  { order: 1, name: "유련", hanja: "留連", auspicious: false, desc: "머무르고 지체됨" },
  { order: 2, name: "속희", hanja: "速喜", auspicious: true, desc: "빠른 기쁨과 소식" },
  { order: 3, name: "적구", hanja: "赤口", auspicious: false, desc: "구설과 다툼 주의" },
  { order: 4, name: "장길", hanja: "將吉", auspicious: true, desc: "장차 길하고 순조로움" },
  { order: 5, name: "공망", hanja: "空亡", auspicious: false, desc: "비어 있고 허무함" },
];

export const TWELVE_UNSEONG_NAMES = [
  "장생(長生)", "목욕(沐浴)", "관대(冠帶)", "임관(臨官)", "제왕(帝旺)", "쇠(衰)",
  "병(病)", "사(死)", "묘(墓)", "절(絕)", "태(胎)", "양(養)",
];

// 일간별 장생지(시작 지지) 및 순/역 방향
export const UNSEONG_START = {
  甲: { start: "亥", dir: 1 },
  乙: { start: "午", dir: -1 },
  丙: { start: "寅", dir: 1 },
  丁: { start: "酉", dir: -1 },
  戊: { start: "寅", dir: 1 },
  己: { start: "酉", dir: -1 },
  庚: { start: "巳", dir: 1 },
  辛: { start: "子", dir: -1 },
  壬: { start: "申", dir: 1 },
  癸: { start: "卯", dir: -1 },
};

export const PASWAE_MAP = {
  子: "巳", 丑: "丑", 寅: "酉", 卯: "巳", 辰: "丑", 巳: "酉",
  午: "巳", 未: "丑", 申: "酉", 酉: "巳", 戌: "丑", 亥: "酉",
};

export const NINE_CLASSES_META = {
  중심과: { id: 1, name: "중심과 (重審課)", meaning: "하극상, 아래에서 위로 혁명이나 변화가 일어나는 상황. 신중히 거듭 살피면 성취가 있습니다." },
  원수과: { id: 2, name: "원수과 (元首課)", meaning: "상극하, 윗사람이나 대의명분에 따라 자신 있게 추진해 나가는 순리적 국면입니다." },
  지일과: { id: 3, name: "지일과 / 비용과 (知一課 / 比用課)", meaning: "두 가지 이상의 선택 기로에 서 있거나 관련 당사자가 여럿인 상황입니다. 나와 성향(음양)이 같은 쪽을 택해야 합니다." },
  섭해과: { id: 4, name: "섭해과 (涉害課)", meaning: "물을 건너듯 험난하고 복잡한 과정을 거쳐야 성취되는 국면입니다. 인내와 단계적 해결이 필요합니다." },
  요극과: { id: 5, name: "요극과 (遙剋課)", meaning: "멀리서 겨누는 형국으로, 소리만 요란할 뿐 당장 실제 현상이 크게 일어나지 않는 상황입니다." },
  묘성과: { id: 6, name: "묘성과 (昴星課)", meaning: "하늘의 심판이나 억압이 오는 때로, 성급히 움직이지 말고 복지부동하며 때를 기다려야 합니다." },
  별책과: { id: 7, name: "별책과 / 불비과 (別責課 / 不備課)", meaning: "조건이 온전히 갖춰지지 않아 성취가 어렵거나, 이루어지더라도 다소 부족하게 성취되는 국면입니다." },
  팔전과: { id: 8, name: "팔전과 (八專課)", meaning: "안팎이 겹쳐 일에 집중되거나, 반대로 서로 도와 같이 행하다가 화합이 깨질 수 있는 양면성을 지닙니다." },
  복음과: { id: 9, name: "복음과 (伏吟課)", meaning: "움직임이 멈추고 제자리에 엎드린 형국입니다. 자신의 힘을 과신하지 말고 자존심을 꺾어야 성취됩니다." },
  반음과: { id: 10, name: "반음과 (反吟課)", meaning: "천지가 정반대로 부딪혀 변동과 반복이 심한 국면입니다. 고집을 꺾고 한 발 물러서야 화를 면합니다." },
};
