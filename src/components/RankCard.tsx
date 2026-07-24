/**
 * RankCard.tsx
 * 인기 순위 목록에서 게임 한 개를 보여 주는 카드 컴포넌트입니다.
 * 순위 숫자(1~3위는 메달), 제목 첫 글자 아바타, 제목, 제작사, 배지, 추천 수를 보여 주고
 * 카드 전체가 상세 페이지(/game/:id)로 가는 링크라서 키보드 Tab으로도 이동할 수 있어요.
 */
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { RankedGame } from '../types/publicData';

/** RankCard가 받는 값 */
export interface RankCardProps {
  /** 순위와 추천 수가 붙어 있는 게임 한 개 */
  game: RankedGame;
}

/** 1~3위에만 메달 이모지를 붙입니다. 그 아래 순위는 빈 문자열입니다. */
function getMedal(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return '';
}

/** 1~3위에는 rank-1 / rank-2 / rank-3 클래스를 붙여 색을 다르게 합니다. */
function getRankClass(rank: number): string {
  if (rank === 1) return 'rank-1';
  if (rank === 2) return 'rank-2';
  if (rank === 3) return 'rank-3';
  return '';
}

/** 순위별 글자색(디자인 토큰만 사용). 4위부터는 기본 글자색입니다. */
function getRankColor(rank: number): string {
  if (rank === 1) return 'var(--gold)';
  if (rank === 2) return 'var(--silver)';
  if (rank === 3) return 'var(--bronze)';
  return 'var(--text-muted)';
}

/**
 * 제목의 첫 글자를 아바타 글자로 씁니다.
 * (이미지를 불러오다 실패하면 화면이 깨질 수 있어서 글자 아바타를 씁니다.)
 */
function getInitial(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length === 0) return '?';
  // 이모지처럼 두 글자로 이루어진 문자도 안전하게 자르기 위해 Array.from을 씁니다.
  return Array.from(trimmed)[0];
}

// 아래 style 값들은 index.css의 디자인 토큰(var)만 사용합니다. 색상 하드코딩 없음.
const linkStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '12px',
  textDecoration: 'none',
  color: 'var(--text)',
};

const rankBoxStyle: CSSProperties = {
  flex: '0 0 36px',
  width: '36px',
  textAlign: 'center',
  lineHeight: 1.15,
};

const avatarStyle: CSSProperties = {
  flex: '0 0 40px',
  width: '40px',
  height: '40px',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '18px',
  fontWeight: 700,
  background: 'var(--surface-2)',
  color: 'var(--primary)',
  border: '1px solid var(--border)',
};

const infoStyle: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0, // 이 값이 없으면 긴 제목 때문에 모바일에서 카드가 밀려 나갑니다.
};

const oneLineStyle: CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const badgeRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '4px',
  marginTop: '6px',
};

const voteBoxStyle: CSSProperties = {
  flex: '0 0 auto',
  minWidth: '46px',
  textAlign: 'center',
  color: 'var(--primary)',
};

/**
 * 눈에는 안 보이지만 스크린 리더(화면을 소리로 읽어 주는 프로그램)는 읽어 주는 글자 스타일입니다.
 * index.css에 공용 .sr-only 클래스가 없어서 이 파일 안에서만 쓰도록 만들었습니다.
 * (display:none이나 visibility:hidden을 쓰면 스크린 리더도 못 읽으니 이렇게 숨겨야 해요.)
 */
const srOnlyStyle: CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** 게임 한 개를 카드로 그립니다. */
export function RankCard({ game }: RankCardProps) {
  const medal = getMedal(game.rank);
  const rankClass = getRankClass(game.rank);

  return (
    <li style={{ listStyle: 'none' }}>
      <Link
        to={`/game/${encodeURIComponent(game.id)}`}
        className={`card rank-card ${rankClass}`.trim()}
        style={linkStyle}
      >
        {/*
          예전에는 여기에 aria-label을 붙였는데, aria-label은 카드 안의 글자를 전부 '대신'해 버려서
          제작사·플랫폼·장르·이용등급을 스크린 리더 사용자가 들을 수 없었습니다.
          그래서 aria-label을 없애고, 아래처럼 숨김 글자(srOnlyStyle)를 곳곳에 넣어
          "3위 게임이름 제작사 ... 이용등급 ... 추천 12표 자세히 보기" 순서로 읽히게 했습니다.
        */}

        {/* 왼쪽: 순위 (숫자는 눈으로 보고, 스크린 리더는 바로 아래 숨김 글자를 읽습니다) */}
        <span style={srOnlyStyle}>{game.rank}위</span>
        <span className="rank-number" style={rankBoxStyle} aria-hidden="true">
          {medal !== '' && (
            <span style={{ display: 'block', fontSize: '18px' }}>{medal}</span>
          )}
          <span
            style={{
              display: 'block',
              fontSize: medal !== '' ? '12px' : '18px',
              fontWeight: 800,
              color: getRankColor(game.rank),
            }}
          >
            {game.rank}
          </span>
        </span>

        {/* 가운데 왼쪽: 제목 첫 글자 아바타 */}
        <span style={avatarStyle} aria-hidden="true">
          {getInitial(game.title)}
        </span>

        {/* 가운데: 제목 / 제작사 / 배지들 */}
        <span style={infoStyle}>
          <span
            style={{ ...oneLineStyle, display: 'block', fontSize: '15px', fontWeight: 700 }}
            title={game.title}
          >
            {game.title}
          </span>
          <span
            style={{
              ...oneLineStyle,
              display: 'block',
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginTop: '2px',
            }}
            title={game.publisher}
          >
            {game.publisher !== '' && <span style={srOnlyStyle}>제작사 </span>}
            {game.publisher !== '' ? game.publisher : '제작사 정보 없음'}
          </span>

          {/* 배지는 눈으로 보면 무슨 뜻인지 알지만, 소리로 들으면 알 수 없어서 숨김 라벨을 붙였습니다. */}
          <span style={badgeRowStyle}>
            {game.platform !== '' && (
              <span className="badge">
                <span style={srOnlyStyle}>플랫폼 </span>
                {game.platform}
              </span>
            )}
            {game.genre !== '' && (
              <span className="badge">
                <span style={srOnlyStyle}>장르 </span>
                {game.genre}
              </span>
            )}
            {game.rating !== '' && (
              <span className="badge">
                <span style={srOnlyStyle}>이용등급 </span>
                {game.rating}
              </span>
            )}
          </span>
        </span>

        {/* 오른쪽: 추천 수 (눈으로는 "12 / 추천", 소리로는 "추천 12표"로 자연스럽게 읽히게 나눴습니다) */}
        <span style={voteBoxStyle}>
          <span
            style={{ display: 'block', fontSize: '16px', fontWeight: 800 }}
            aria-hidden="true"
          >
            {game.voteCount}
          </span>
          <span
            style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}
            aria-hidden="true"
          >
            추천
          </span>
          <span style={srOnlyStyle}>추천 {game.voteCount}표. 자세히 보기</span>
        </span>
      </Link>
    </li>
  );
}
