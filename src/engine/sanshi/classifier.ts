import type { ConsultationCategory } from './types';

export interface QuestionClassification {
  recommendedCategory: ConsultationCategory;
  detectedKeywords: string[];
  secondaryElements: string[];
}

const CATEGORY_RULES: Array<{
  category: ConsultationCategory;
  label: string;
  keywords: string[];
}> = [
  { category: 'contract', label: '계약·문서', keywords: ['계약', '서명', '협상', '동업', '거래', '납품', '입찰'] },
  { category: 'business_start', label: '사업 개시', keywords: ['사업', '창업', '개업', '확장', '런칭', '매장', '점포'] },
  { category: 'investment', label: '투자·재물', keywords: ['투자', '주식', '코인', '부동산', '매매', '재물', '자금', '대출'] },
  { category: 'career', label: '취업·이직', keywords: ['취업', '이직', '승진', '시험', '합격', '면접', '직장', '진급'] },
  { category: 'relationship', label: '연애·결혼', keywords: ['연애', '결혼', '혼담', '궁합', '이별', '재회', '배우자'] },
  { category: 'litigation', label: '소송·분쟁', keywords: ['소송', '분쟁', '재판', '고소', '합의', '법적', '갈등'] },
  { category: 'moving', label: '이사·방위', keywords: ['이사', '이전', '방위', '출장', '여행', '이주', '사무실'] },
  { category: 'timing', label: '택일', keywords: ['택일', '날짜', '길일', '언제', '시기'] },
  { category: 'national', label: '국가·사회 흐름', keywords: ['국운', '국가', '경제', '시장', '대선', '정세', '사회'] },
  { category: 'annual', label: '연간 운세', keywords: ['올해', '내년', '신수', '연운', '1년'] },
  { category: 'lifetime', label: '평생 운세', keywords: ['평생', '인생', '사주', '원국', '타고난'] },
  { category: 'short_term', label: '단기 사건', keywords: ['오늘', '이번주', '당장', '긴급', '분실', '찾을'] },
];

export function classifyConsultationQuestion(question: string): QuestionClassification {
  const q = question.trim();
  if (!q) {
    return {
      recommendedCategory: 'business_start',
      detectedKeywords: [],
      secondaryElements: [],
    };
  }

  let bestCategory: ConsultationCategory = 'business_start';
  let bestHits = 0;
  const allDetected: string[] = [];
  const secondaryElements: string[] = [];

  for (const rule of CATEGORY_RULES) {
    const hits = rule.keywords.filter((kw) => q.includes(kw));
    if (hits.length > 0) {
      allDetected.push(...hits);
      if (hits.length > bestHits) {
        if (bestHits > 0) secondaryElements.push(rule.label);
        bestHits = hits.length;
        bestCategory = rule.category;
      } else {
        secondaryElements.push(rule.label);
      }
    }
  }

  return {
    recommendedCategory: bestCategory,
    detectedKeywords: Array.from(new Set(allDetected)),
    secondaryElements: Array.from(new Set(secondaryElements)),
  };
}
