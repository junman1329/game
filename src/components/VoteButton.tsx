/**
 * 게임 추천(투표) 버튼 컴포넌트입니다.
 * 버튼을 누르면 투표를 저장하고, 성공하면 표 수를 1 올린 뒤 버튼을 잠급니다.
 * 결과 안내 문구는 버튼 아래에 한국어로 보여 줍니다.
 */
import { useEffect, useState } from 'react';
import { addVote, hasVoted, markVoted } from '../services/voteApi';

/** VoteButton 컴포넌트가 받는 값들 */
export interface VoteButtonProps {
  /** 투표할 게임의 고유 id */
  gameId: string;
  /** 게임 이름 (투표 기록에 함께 저장됩니다) */
  gameTitle: string;
  /** 지금까지 모인 추천 수 */
  voteCount: number;
  /** 투표에 성공했을 때 부모에게 알려 주는 함수 (없어도 됩니다) */
  onVoted?: (gameId: string) => void;
}

export function VoteButton({ gameId, gameTitle, voteCount, onVoted }: VoteButtonProps) {
  // 화면에 보여 줄 추천 수 (투표에 성공하면 바로 1 올립니다)
  const [count, setCount] = useState<number>(voteCount);
  // 이미 투표한 게임인지 여부 (localStorage로 확인)
  const [voted, setVoted] = useState<boolean>(() => hasVoted(gameId));
  // 투표를 저장하는 중인지 여부
  const [saving, setSaving] = useState<boolean>(false);
  // 버튼 아래에 보여 줄 안내 문구
  const [message, setMessage] = useState<string>('');
  // 안내 문구가 실패 메시지인지 여부 (색을 다르게 하려고 사용)
  const [isError, setIsError] = useState<boolean>(false);

  // 부모가 새로 계산한 표 수를 내려 주면 화면 숫자도 맞춰 줍니다.
  useEffect(() => {
    setCount(voteCount);
  }, [voteCount]);

  // 다른 게임으로 바뀌면 투표 여부와 안내 문구를 다시 준비합니다.
  useEffect(() => {
    setVoted(hasVoted(gameId));
    setMessage('');
    setIsError(false);
  }, [gameId]);

  /** 추천 버튼을 눌렀을 때 실행되는 함수 */
  async function handleClick(): Promise<void> {
    // 저장 중이거나 이미 투표했으면 아무 일도 하지 않습니다.
    if (saving || voted) return;

    setSaving(true);
    setMessage('');
    setIsError(false);

    try {
      const result = await addVote(gameId, gameTitle);

      if (result.ok) {
        markVoted(gameId);          // 같은 게임에 또 투표하지 못하도록 기록
        setVoted(true);
        setCount((prev) => prev + 1);
        setIsError(false);
        setMessage(result.message || '추천이 저장되었어요. 고마워요!');
        if (onVoted) onVoted(gameId);
      } else {
        setIsError(true);
        setMessage(result.message || '추천을 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.');
      }
    } catch {
      // 어떤 이유로든 실패해도 흰 화면이 되지 않도록 안내 문구만 보여 줍니다.
      setIsError(true);
      setMessage('추천을 저장하는 중에 문제가 생겼어요. 잠시 뒤에 다시 눌러 주세요.');
    } finally {
      setSaving(false);
    }
  }

  // 상황에 따라 버튼에 쓸 글자를 정합니다.
  let label = '👍 이 게임 추천하기';
  if (saving) label = '추천하는 중...';
  else if (voted) label = '추천 완료 ✓';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <button
        type="button"
        className="btn btn-primary"
        onClick={handleClick}
        disabled={saving || voted}
        aria-disabled={saving || voted}
        style={{ width: '100%', fontSize: '16px', padding: '14px 16px' }}
      >
        {label}
      </button>

      {/* 지금까지 모인 추천 수 */}
      <p style={{ margin: 0, textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
        지금까지 <strong style={{ color: 'var(--text)' }}>{count}</strong>명이 추천했어요
      </p>

      {/* 투표 결과 안내 (스크린리더도 읽을 수 있도록 role="status") */}
      <p
        role="status"
        aria-live="polite"
        style={{
          margin: 0,
          minHeight: '20px',
          textAlign: 'center',
          fontSize: '14px',
          color: isError ? 'var(--danger)' : 'var(--success)',
        }}
      >
        {message}
      </p>

      {/* 이미 투표한 게임이면 그 이유를 알려 줍니다. */}
      {voted && !message && (
        <p style={{ margin: 0, textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          이 게임에는 이미 추천을 했어요. (한 게임에 한 번만 추천할 수 있어요)
        </p>
      )}
    </div>
  );
}
