import type { CalendarInfo, DunType, RuleTrace, SchoolId, TaiyiMode } from '../types/taiyi';
import { getSchoolProfile } from './accumulation';
import { mod1 } from './math';

export function calculateBureauAndDun(params: {
  accumulatedNumber: number;
  mode: TaiyiMode;
  calendar: CalendarInfo;
  school: SchoolId;
  dunOverride: 'auto' | DunType;
}): {
  cycle360: number;
  cycle60: number;
  bureau: number;
  dun: DunType;
  governingOrder: '치천(治天)' | '치지(治地)' | '치인(治人)';
  bureauTrace: RuleTrace;
  dunTrace: RuleTrace;
} {
  const { accumulatedNumber, mode, calendar, school, dunOverride } = params;
  const profile = getSchoolProfile(school);

  const cycle360 = mod1(accumulatedNumber, 360);
  const cycle60 = mod1(accumulatedNumber, 60);
  const bureau = mod1(accumulatedNumber, 72);

  // 치천·치지·치인 (국수 % 3: 1=治天, 2=治地, 0=治人)
  const rem3 = bureau % 3;
  const governingOrder: '치천(治天)' | '치지(治地)' | '치인(治人)' =
    rem3 === 1 ? '치천(治天)' : rem3 === 2 ? '치지(治地)' : '치인(治人)';

  let autoDun: DunType = 'yang';
  let dunReason = '금경식경 기준 세계(歲計)는 양둔(陽遁) 순행을 적용합니다.';

  if (mode === 'month') {
    autoDun = profile.dayDunRule === 'yang_only' ? 'yang' : calendar.isYangSolarHalf ? 'yang' : 'yin';
    dunReason =
      profile.dayDunRule === 'yang_only'
        ? `${profile.name} 원전 규칙에 따라 월계는 양둔(陽遁) 순행을 기본으로 합니다.`
        : calendar.isYangSolarHalf
          ? `동지~하지 기간(${calendar.solarTerm})이므로 양둔(陽遁)을 적용합니다.`
          : `하지~동지 기간(${calendar.solarTerm})이므로 음둔(陰遁)을 적용합니다.`;
  } else if (mode === 'hour') {
    autoDun = calendar.isYangSolarHalf ? 'yang' : 'yin';
    dunReason = calendar.isYangSolarHalf
      ? `동지~하지 기간(${calendar.solarTerm})이므로 시계 양둔(陽遁)을 적용합니다.`
      : `하지~동지 기간(${calendar.solarTerm})이므로 시계 음둔(陰遁)을 적용합니다.`;
  } else if (mode === 'day' || mode === 'destiny') {
    if (profile.dayDunRule === 'yang_only') {
      autoDun = 'yang';
      dunReason = `${profile.name} 원전 조문(1궁 기점 순행)에 따라 일계는 양둔(陽遁)을 기본 적용합니다.`;
    } else {
      autoDun = calendar.isYangSolarHalf ? 'yang' : 'yin';
      dunReason = calendar.isYangSolarHalf
        ? `동지~하지 기간(${calendar.solarTerm})이므로 양둔(陽遁)을 적용합니다.`
        : `하지~동지 기간(${calendar.solarTerm})이므로 음둔(陰遁)을 적용합니다.`;
    }
  }

  const dun: DunType = dunOverride === 'auto' ? autoDun : dunOverride;

  return {
    cycle360,
    cycle60,
    bureau,
    dun,
    governingOrder,
    bureauTrace: {
      id: 'trace-bureau',
      title: '72국 국수(局數) 및 치천·치지·치인',
      value: `${dun === 'yang' ? '양둔' : '음둔'} ${bureau}국 · ${governingOrder} (360주기 ${cycle360})`,
      formula: `J = ((${accumulatedNumber.toLocaleString()} - 1) mod 72) + 1 = ${bureau}`,
      source: `${profile.hanja} · 제1권/제3권`,
      verificationStatus: 'source_reviewed',
      grade: 'A',
      detail: `72원법·국법에 따라 적수를 72로 나눈 1-기반 나머지로 국수를 정하며, 3단위 체류 중 ${governingOrder}에 해당합니다.`,
    },
    dunTrace: {
      id: 'trace-dun',
      title: '음양둔(陰陽遁) 판정',
      value: dun === 'yang' ? '양둔(陽遁)' : '음둔(陰遁)',
      formula: dunOverride === 'auto' ? `절기(${calendar.solarTerm}) 및 포국모드(${mode}) 판정` : `사용자 수동 지정 (${dunOverride})`,
      source: `${profile.hanja}`,
      verificationStatus: 'source_reviewed',
      grade: 'A',
      detail: dunOverride === 'auto' ? dunReason : `비교 분석을 위해 수동으로 ${dun === 'yang' ? '양둔' : '음둔'}을 지정하였습니다.`,
    },
  };
}
