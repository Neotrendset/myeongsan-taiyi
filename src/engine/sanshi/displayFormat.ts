import type { HanjaDisplay } from '../../types/taiyi';

const STEM_KR: Record<string, string> = {
  甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무',
  己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계',
};

const BRANCH_KR: Record<string, string> = {
  子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사',
  午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해',
};

const GENERAL_SHORT: Record<string, { kr: string; hanja: string }> = {
  천을귀인: { kr: '귀', hanja: '貴' },
  등사: { kr: '사', hanja: '蛇' },
  주작: { kr: '작', hanja: '雀' },
  육합: { kr: '합', hanja: '合' },
  구진: { kr: '구', hanja: '勾' },
  청룡: { kr: '청', hanja: '靑' },
  천공: { kr: '공', hanja: '空' },
  백호: { kr: '호', hanja: '虎' },
  태상: { kr: '상', hanja: '常' },
  현무: { kr: '현', hanja: '玄' },
  태음: { kr: '음', hanja: '陰' },
  천후: { kr: '후', hanja: '后' },
};

const TRIGRAM_KR: Record<string, string> = {
  坎: '감', 艮: '간', 震: '진', 巽: '손', 離: '리', 坤: '곤', 兌: '태', 乾: '건', 中: '중',
};

const QIMEN_TERM_KR: Record<string, string> = {
  直符: '직부', 騰蛇: '등사', 太陰: '태음', 六合: '육합', 勾陳: '구진', 朱雀: '주작', 九地: '구지', 九天: '구천',
  天蓬: '천봉', 天任: '천임', 天沖: '천충', 天輔: '천보', 天英: '천영', 天芮: '천예', 天柱: '천주', 天心: '천심', 天禽: '천금',
  休門: '휴문', 生門: '생문', 傷門: '상문', 杜門: '두문', 景門: '경문', 死門: '사문', 驚門: '경문', 開門: '개문',
};

export function formatPair(kr: string, hanja: string, mode: HanjaDisplay, compact = false): string {
  if (mode === 'hanja') return hanja;
  if (mode === 'kr') return kr;
  return compact ? `${kr}(${hanja})` : `${kr}(${hanja})`;
}

export function formatChar(ch: string, mode: HanjaDisplay): string {
  if (!ch) return '';
  const kr = STEM_KR[ch] ?? BRANCH_KR[ch] ?? TRIGRAM_KR[ch];
  if (!kr) return ch;
  return formatPair(kr, ch, mode, true);
}

export function formatGanzhi(gz: string, mode: HanjaDisplay): string {
  if (!gz || gz.length < 2) return gz;
  const sKr = STEM_KR[gz[0]] ?? gz[0];
  const bKr = BRANCH_KR[gz[1]] ?? gz[1];
  const kr = `${sKr}${bKr}`;
  return formatPair(kr, gz, mode, true);
}

export function formatGeneralShort(name: string, mode: HanjaDisplay): string {
  const g = GENERAL_SHORT[name];
  if (!g) return name;
  return formatPair(g.kr, g.hanja, mode, true);
}

export function formatQimenToken(token: string | null, mode: HanjaDisplay): string {
  if (!token) return '-';
  const kr = QIMEN_TERM_KR[token];
  if (kr) return formatPair(kr, token, mode, true);
  // 천간 표기 예: "戊(甲)" 또는 "乙"
  if (token.length === 1 && STEM_KR[token]) {
    return formatPair(STEM_KR[token], token, mode, true);
  }
  if (token.includes('(甲)')) {
    const base = token[0];
    const baseKr = STEM_KR[base] ?? base;
    return formatPair(`${baseKr}(갑)`, token, mode, true);
  }
  return token;
}
