import React, { useEffect, useState } from 'react';

interface NumericFieldProps {
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

/**
 * 모바일·데스크톱 겸용 숫자 입력 필드.
 * 타이핑 중 빈 문자열이나 중간 자리수 입력 시 값이 강제 초기화되지 않고,
 * 유효 범위 내 정수일 때 즉시 반영하며 포커스 아웃 시 범위를 보정합니다.
 */
export const NumericField: React.FC<NumericFieldProps> = ({
  value,
  min,
  max,
  onCommit,
  className = 'form-input',
  style,
  ariaLabel,
}) => {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      className={className}
      style={style}
      aria-label={ariaLabel}
      value={draft}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^0-9]/g, '');
        setDraft(cleaned);
        if (cleaned === '') return;
        const parsed = parseInt(cleaned, 10);
        if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
          onCommit(parsed);
        }
      }}
      onBlur={() => {
        const parsed = parseInt(draft, 10);
        if (Number.isNaN(parsed)) {
          setDraft(String(value));
          return;
        }
        const clamped = Math.min(max, Math.max(min, parsed));
        setDraft(String(clamped));
        if (clamped !== value) {
          onCommit(clamped);
        }
      }}
    />
  );
};
