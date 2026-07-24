/**
 * ResultCard.tsx
 * 검색 결과 목록에 쓰이는 게임 카드입니다. (순위 표시는 없습니다)
 * 게임의 기본 정보와 지금까지 모인 추천 수를 보여주고, 상세 페이지로 이동하는 링크를 담고 있어요.
 */

import { Link } from 'react-router-dom';
import type { Game } from '../types/publicData';

export interface ResultCardProps {
  /** 화면에 보여줄 게임 한 개의 정보 */
  game: Game;
  /** 이 게임이 지금까지 받은 추천 수 */
  voteCount: number;
}

/** 이미지가 없어도 되도록 제목의 첫 글자로 아바타를 만듭니다. */
function firstLetterOf(title: string): string {
  const trimmed = title.trim();
  return trimmed.length > 0 ? trimmed[0] : '?';
}

/** 소개 글이 너무 길면 잘라서 보여줍니다. */
function shorten(text: string, maxLength: number): string {
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength) + '...';
}

/** 청소년이용불가 등급만 눈에 띄는 색으로 표시합니다. */
function ratingColor(rating: string): string {
  return rating === '청소년이용불가' ? 'var(--danger)' : 'var(--text-muted)';
}

export function ResultCard({ game, voteCount }: ResultCardProps) {
  // 등급거부 자료처럼 id가 비어 있는 경우가 있어서, 그때는 상세 링크를 막습니다.
  const hasId = game.id.trim() !== '';
  const summaryText = shorten(game.summary, 70);

  return (
    <article
      className="card"
      style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}
    >
      {/* 제목 첫 글자로 만든 간단한 아바타 (외부 이미지를 쓰지 않아 로딩 실패가 없습니다) */}
      <div
        aria-hidden="true"
        style={{
          flex: '0 0 auto',
          width: '44px',
          height: '44px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          color: 'var(--primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '20px',
          fontWeight: 700,
        }}
      >
        {firstLetterOf(game.title)}
      </div>

      {/* 게임 정보 (minWidth:0 이 있어야 긴 제목이 카드를 밀어내지 않습니다) */}
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <h3
          style={{
            margin: 0,
            fontSize: '16px',
            lineHeight: 1.35,
            color: 'var(--text)',
            wordBreak: 'break-word',
          }}
        >
          {game.title}
        </h3>

        <p
          style={{
            margin: '4px 0 0',
            fontSize: '13px',
            color: 'var(--text-muted)',
            wordBreak: 'break-word',
          }}
        >
          {game.publisher !== '' ? game.publisher : '제작사 정보 없음'}
        </p>

        {/* 플랫폼 / 장르 / 이용등급 배지 */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            marginTop: '8px',
          }}
        >
          {game.platform !== '' && <span className="badge">{game.platform}</span>}
          {game.genre !== '' && <span className="badge">{game.genre}</span>}
          {game.rating !== '' && (
            <span className="badge" style={{ color: ratingColor(game.rating) }}>
              {game.rating}
            </span>
          )}
        </div>

        {summaryText !== '' && (
          <p
            style={{
              margin: '8px 0 0',
              fontSize: '13px',
              lineHeight: 1.5,
              color: 'var(--text-muted)',
              wordBreak: 'break-word',
            }}
          >
            {summaryText}
          </p>
        )}

        {/* 아래쪽 줄: 추천 수 / 등급분류일 / 상세 보기 */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px',
            marginTop: '10px',
          }}
        >
          <span style={{ fontSize: '13px', color: 'var(--success)', fontWeight: 700 }}>
            추천 {voteCount}표
          </span>

          {game.releaseDate !== '' && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {game.releaseDate}
            </span>
          )}

          <span style={{ marginLeft: 'auto' }}>
            {hasId ? (
              <Link
                to={`/game/${encodeURIComponent(game.id)}`}
                style={{
                  // 손가락으로 누르기 쉽도록 최소 44px 높이와 좌우 여백을 줍니다.
                  display: 'inline-flex',
                  alignItems: 'center',
                  minHeight: '44px',
                  padding: '0 8px',
                  // 여백 때문에 글자가 안쪽으로 밀리지 않도록 오른쪽만 되돌립니다.
                  marginRight: '-8px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--primary)',
                  textDecoration: 'none',
                }}
              >
                상세 보기 →
              </Link>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                상세 정보 없음
              </span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
