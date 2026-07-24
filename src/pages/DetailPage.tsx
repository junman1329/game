/**
 * 게임 한 개의 자세한 정보를 보여 주는 화면입니다.
 * 주소의 /game/:id 값으로 게임을 찾아오고, 추천 수를 함께 불러옵니다.
 * 화면 아래쪽의 추천 버튼으로 이 게임에 투표할 수 있습니다.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchGameById } from '../services/publicDataApi';
import { fetchVoteCountsDetailed } from '../services/voteApi';
import { VoteButton } from '../components/VoteButton';
import { RatingBadge } from '../components/RatingBadge';
import type { Game } from '../types/publicData';

/** 정보 한 줄(항목 이름 + 값)을 보여 주는 작은 컴포넌트 */
interface InfoRowProps {
  label: string;   // 항목 이름 (예: 제작사)
  value: string;   // 항목 값 (비어 있으면 '정보 없음'으로 보여 줍니다)
}

function InfoRow({ label, value }: InfoRowProps) {
  const text = value && value.trim() !== '' ? value : '정보 없음';
  return (
    <div
      style={{
        display: 'flex',
        gap: '12px',
        padding: '10px 0',
        borderTop: '1px solid var(--border)',
      }}
    >
      <span style={{ flex: '0 0 84px', color: 'var(--text-muted)', fontSize: '14px' }}>{label}</span>
      <span style={{ flex: '1 1 auto', color: 'var(--text)', fontSize: '15px', wordBreak: 'break-word' }}>
        {text}
      </span>
    </div>
  );
}

export function DetailPage() {
  // 주소에서 게임 id를 꺼냅니다. (예: /game/GC-CC-NP-230113-012)
  const { id } = useParams<{ id: string }>();

  const [game, setGame] = useState<Game | null>(null);
  const [voteCount, setVoteCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  // 추천 수를 못 불러왔을 때 보여 줄 안내 문구입니다. 빈 문자열이면 정상이라는 뜻이에요.
  const [voteWarning, setVoteWarning] = useState<string>('');

  useEffect(() => {
    // 화면을 벗어난 뒤에 결과가 도착해도 오류가 나지 않도록 표시해 둡니다.
    let alive = true;

    async function load(): Promise<void> {
      if (!id) {
        setGame(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage('');
      setNotice('');
      setVoteWarning('');

      try {
        // 게임 정보와 추천 수를 동시에 불러옵니다.
        const gameResult = await fetchGameById(id);
        if (!alive) return;

        setGame(gameResult.data);
        setNotice(gameResult.message ?? '');

        // 추천 수는 실패해도 화면이 멈추지 않도록 따로 감쌉니다.
        // 다만 못 불러온 것을 "0표"처럼 보여 주면 안 되니, 실패했으면 안내 문구를 남깁니다.
        try {
          const voteResult = await fetchVoteCountsDetailed();
          if (!alive) return;
          setVoteCount(voteResult.counts[id] ?? 0);
          setVoteWarning(
            voteResult.failed
              ? voteResult.message ?? '추천 수를 불러오지 못해 아래 숫자가 정확하지 않을 수 있어요.'
              : '',
          );
        } catch {
          if (!alive) return;
          setVoteCount(0);
          setVoteWarning('추천 수를 불러오지 못해 아래 숫자가 정확하지 않을 수 있어요.');
        }
      } catch {
        if (!alive) return;
        setGame(null);
        setErrorMessage('게임 정보를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.');
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, [id]);

  /** 추천이 성공하면 화면의 표 수도 1 올려 줍니다. */
  function handleVoted(): void {
    setVoteCount((prev) => prev + 1);
  }

  /*
    아래 화면들은 <main>이나 .container로 감싸지 않고 조각(fragment)만 돌려줍니다.
    App.tsx가 이미 <main className="app-main container">로 감싸 주기 때문에,
    여기서 또 쓰면 main 태그가 두 개가 되고(HTML 규칙 위반) 좌우 여백도 두 번 붙습니다.
  */

  // 1) 불러오는 중
  if (loading) {
    return (
      <>
        <Link to="/" className="btn" style={{ display: 'inline-block', marginBottom: '16px' }}>
          ← 순위로 돌아가기
        </Link>
        <div className="card" style={{ padding: '16px' }}>
          <div className="skeleton" style={{ height: '28px', marginBottom: '12px' }} />
          <div className="skeleton" style={{ height: '18px', marginBottom: '10px' }} />
          <div className="skeleton" style={{ height: '18px', marginBottom: '10px' }} />
          <div className="skeleton" style={{ height: '18px', width: '60%' }} />
        </div>
        <p role="status" style={{ color: 'var(--text-muted)', marginTop: '12px' }}>
          게임 정보를 불러오는 중이에요...
        </p>
      </>
    );
  }

  // 2) 오류가 난 경우
  if (errorMessage) {
    return (
      <>
        <Link to="/" className="btn" style={{ display: 'inline-block', marginBottom: '16px' }}>
          ← 순위로 돌아가기
        </Link>
        <div className="error-box" role="alert">
          {errorMessage}
        </div>
      </>
    );
  }

  // 3) 그런 게임이 없는 경우
  if (!game) {
    return (
      <>
        <div className="empty">
          <p style={{ fontSize: '18px', marginBottom: '8px' }}>게임을 찾을 수 없어요</p>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
            주소가 잘못되었거나, 목록에서 사라진 게임일 수 있어요.
          </p>
          <Link to="/" className="btn btn-primary" style={{ display: 'inline-block' }}>
            홈으로 가기
          </Link>
        </div>
      </>
    );
  }

  // 이미지가 없으므로 제목의 첫 글자로 동그란 아바타를 만듭니다.
  const firstLetter = game.title.trim().charAt(0) || '?';

  // 4) 정상 화면
  return (
    <>
      <Link to="/" className="btn" style={{ display: 'inline-block', marginBottom: '16px' }}>
        ← 순위로 돌아가기
      </Link>

      {/* 샘플 데이터 안내처럼 알려 줄 말이 있으면 보여 줍니다. */}
      {notice && (
        <p
          role="status"
          style={{
            margin: '0 0 12px',
            fontSize: '14px',
            color: 'var(--text-muted)',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 12px',
          }}
        >
          {notice}
        </p>
      )}

      <article className="card" style={{ padding: '16px' }}>
        {/* 제목 줄: 아바타 + 제목 + 등급 배지 */}
        <header style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
          <span
            aria-hidden="true"
            style={{
              flex: '0 0 auto',
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            {firstLetter}
          </span>

          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: '20px', lineHeight: 1.3, wordBreak: 'break-word' }}>
              {game.title}
            </h1>
            <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <RatingBadge rating={game.rating} />
              {game.platform && <span className="badge">{game.platform}</span>}
            </div>
          </div>
        </header>

        {/* 자세한 정보 목록 */}
        <section aria-label="게임 정보">
          <InfoRow label="제작사" value={game.publisher} />
          <InfoRow label="플랫폼" value={game.platform} />
          <InfoRow label="장르" value={game.genre} />
          <InfoRow label="이용등급" value={game.rating} />
          <InfoRow label="등급분류일" value={game.releaseDate} />
          <InfoRow label="게임 번호" value={game.id} />
        </section>

        {/* 한 줄 소개 */}
        <section style={{ marginTop: '16px' }}>
          <h2 style={{ fontSize: '16px', margin: '0 0 8px' }}>게임 소개</h2>
          <p
            style={{
              margin: 0,
              color: 'var(--text-muted)',
              lineHeight: 1.6,
              fontSize: '15px',
              whiteSpace: 'pre-wrap',
            }}
          >
            {game.summary && game.summary.trim() !== ''
              ? game.summary
              : '이 게임은 아직 소개 글이 없어요.'}
          </p>
        </section>
      </article>

      {/* 추천(투표) 영역 */}
      <section className="card" style={{ padding: '16px', marginTop: '16px' }} aria-label="게임 추천">
        <h2 style={{ fontSize: '16px', margin: '0 0 12px' }}>이 게임이 마음에 드나요?</h2>

        {/* 추천 수만 못 불러온 경우. 추천 버튼 자체는 그대로 쓸 수 있습니다. */}
        {voteWarning !== '' && (
          <p className="error-box" role="alert" style={{ margin: '0 0 12px' }}>
            {voteWarning}
          </p>
        )}

        <VoteButton
          gameId={game.id}
          gameTitle={game.title}
          voteCount={voteCount}
          onVoted={handleVoted}
        />
      </section>
    </>
  );
}
