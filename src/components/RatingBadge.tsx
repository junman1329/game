/**
 * RatingBadge.tsx
 * 이용등급(전체이용가 / 12세 / 15세 / 청소년이용불가)을 색이 있는 배지로 보여 줍니다.
 * 순위 카드, 검색 결과 카드, 상세 화면 세 곳에서 똑같이 씁니다.
 * 색은 index.css의 .badge-rating-* 클래스가 담당하므로 여기서 색을 직접 적지 않습니다.
 */

/** 화면에는 안 보이지만 스크린리더는 읽어 주는 글자에 쓰는 스타일 */
const srOnlyStyle: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

/**
 * 이용등급 글자를 index.css의 색상 클래스 이름으로 바꿔 줍니다.
 * 공공데이터에는 '등급거부', '등급정보없음' 처럼 예상 밖의 값도 오기 때문에
 * 어디에도 해당하지 않으면 색 없는 기본 배지로 둡니다.
 */
export function ratingBadgeClass(rating: string): string {
  const text = rating.replace(/\s/g, '');
  if (text.includes('전체이용가')) return 'badge-rating-all';
  if (text.includes('12')) return 'badge-rating-12';
  if (text.includes('15')) return 'badge-rating-15';
  if (text.includes('청소년이용불가') || text.includes('18')) return 'badge-rating-18';
  return '';
}

interface RatingBadgeProps {
  /** 표시할 이용등급 글자 (예: '12세이용가') */
  rating: string;
}

export function RatingBadge({ rating }: RatingBadgeProps) {
  const text = rating.trim();
  if (text === '') return null;

  const colorClass = ratingBadgeClass(text);

  return (
    <span className={colorClass !== '' ? `badge ${colorClass}` : 'badge'}>
      <span style={srOnlyStyle}>이용등급 </span>
      {text}
    </span>
  );
}
