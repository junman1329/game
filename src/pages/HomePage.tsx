/**
 * HomePage.tsx
 * 서비스의 첫 화면입니다. 공공데이터(게임물관리위원회)에서 받아온 게임 목록에
 * 방문자들이 누른 추천(투표) 수를 붙여서 인기 순위 TOP 20을 보여 줍니다.
 * 로딩 / 에러 / 결과 없음 / 정상 네 가지 상태를 모두 화면으로 안내합니다.
 */
import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { RankCard } from '../components/RankCard';
import { fetchGames } from '../services/publicDataApi';
import { fetchVoteCountsDetailed } from '../services/voteApi';
import type { VoteCountsResult } from '../services/voteApi';
import { isSupabaseReady } from '../services/supabase';
import type { Game, RankedGame } from '../types/publicData';

/** 화면에 보여 줄 순위 개수 */
const TOP_COUNT = 20;
/** 순위를 매길 때 공공데이터에서 받아올 게임 수 */
const FETCH_SIZE = 100;

/** 화면이 지금 어떤 상태인지 나타냅니다. */
type LoadState = 'loading' | 'error' | 'ready';

/**
 * 게임 목록과 투표 수 맵을 합쳐서 순위를 매깁니다.
 * 추천 수가 많은 순서로 정렬하고, 추천 수가 같으면 제목 가나다순으로 정렬합니다.
 */
function makeRanking(games: Game[], voteCounts: Record<string, number>): RankedGame[] {
  const withVotes = games.map((game) => ({
    ...game,
    voteCount: voteCounts[game.id] ?? 0,
    rank: 0, // 정렬한 뒤에 아래에서 다시 채웁니다.
  }));

  withVotes.sort((a, b) => {
    if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
    return a.title.localeCompare(b.title, 'ko');
  });

  // 정렬이 끝난 순서대로 1위부터 번호를 붙입니다.
  return withVotes.map((game, index) => ({ ...game, rank: index + 1 }));
}

// 아래 style 값들은 index.css의 디자인 토큰(var)만 사용합니다. 색상 하드코딩 없음.
const noticeStyle: CSSProperties = {
  // color-mix로 --gold 색을 옅게 만들어 노란 톤 배너를 만듭니다.
  background: 'color-mix(in srgb, var(--gold) 14%, transparent)',
  border: '1px solid var(--gold)',
  color: 'var(--gold)',
  borderRadius: 'var(--radius-sm)',
  padding: '10px 12px',
  fontSize: '13px',
  lineHeight: 1.5,
  margin: '0 0 16px',
};

const listStyle: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
};

const summaryStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px 16px',
  alignItems: 'center',
  fontSize: '13px',
  color: 'var(--text-muted)',
  margin: '0 0 16px',
};

/** 인기 순위 메인 화면 */
export function HomePage() {
  const [state, setState] = useState<LoadState>('loading');
  const [rankedGames, setRankedGames] = useState<RankedGame[]>([]);
  const [totalVotes, setTotalVotes] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isMock, setIsMock] = useState<boolean>(false);
  const [apiMessage, setApiMessage] = useState<string>('');
  // 추천 수를 못 불러왔을 때 보여 줄 안내 문구입니다. 빈 문자열이면 정상이라는 뜻이에요.
  const [voteWarning, setVoteWarning] = useState<string>('');

  /** 게임 목록과 투표 수를 함께 불러옵니다. */
  const loadData = useCallback(async () => {
    setState('loading');
    setErrorMessage('');
    setVoteWarning('');

    try {
      // 두 가지를 동시에 불러와서 기다립니다(따로 부르면 더 느려요).
      const [gameResult, voteResult] = await Promise.all([
        fetchGames({ size: FETCH_SIZE }),
        // 투표 수를 못 가져와도 게임 목록은 보여 주려고 실패 표시가 붙은 빈 값으로 대신합니다.
        fetchVoteCountsDetailed().catch(
          (): VoteCountsResult => ({
            counts: {},
            failed: true,
            message: '추천 수를 불러오지 못해 순위가 정확하지 않을 수 있어요.',
          }),
        ),
      ]);

      const ranking = makeRanking(gameResult.data ?? [], voteResult.counts ?? {});
      const sum = ranking.reduce((acc, game) => acc + game.voteCount, 0);

      setRankedGames(ranking.slice(0, TOP_COUNT));
      setTotalVotes(sum);
      setIsMock(gameResult.isMock);
      setApiMessage(gameResult.message ?? '');
      // 추천 수 조회가 실패했으면 "지금 순위를 믿으면 안 된다"고 반드시 알려 줍니다.
      // (실패했는데 0표를 진짜 0표처럼 보여 주면 순위가 그냥 가나다순이 되어 버립니다)
      setVoteWarning(
        voteResult.failed
          ? voteResult.message ?? '추천 수를 불러오지 못해 순위가 정확하지 않을 수 있어요.'
          : '',
      );
      setState('ready');
    } catch {
      // 예상하지 못한 문제까지 여기서 잡아서 흰 화면이 되지 않게 합니다.
      setErrorMessage('게임 정보를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
      setState('error');
    }
  }, []);

  useEffect(() => {
    // 개발 모드(StrictMode)에서는 이 함수가 두 번 실행될 수 있는데, 정상 동작입니다.
    void loadData();
  }, [loadData]);

  // 공공데이터가 샘플이거나 Supabase가 연결 안 됐으면 안내 배너를 띄웁니다.
  const showSampleNotice = state === 'ready' && (isMock || !isSupabaseReady);

  return (
    // App.tsx가 이미 <main className="app-main container">로 감싸 주기 때문에
    // 여기서는 <main>이나 .container를 다시 쓰지 않고 조각(fragment)만 반환합니다.
    <>
      <header style={{ margin: '8px 0 16px' }}>
        <h1 style={{ fontSize: '22px', margin: '0 0 6px' }}>인기 게임 순위</h1>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          공공데이터로 불러온 게임에 방문자들이 직접 추천을 눌러 만드는 우리만의 순위예요.
        </p>
      </header>

      {showSampleNotice && (
        <p style={noticeStyle} role="status">
          {/*
            예전에는 "샘플 데이터로 보고 있어요."를 항상 먼저 보여 줬는데,
            진짜 공공데이터가 떠 있는데도 그 문장이 나와서 사실과 달랐습니다.
            그래서 지금은 해당되는 안내만 골라서 보여 줍니다.
          */}
          {isMock && '공공데이터를 불러오지 못해 미리 준비한 예시 게임을 보여 주고 있어요. '}
          {!isSupabaseReady && '추천 표는 이 브라우저에만 저장돼요. 다른 사람에게는 보이지 않아요. '}
          {apiMessage !== '' && `(${apiMessage})`}
        </p>
      )}

      {/* 추천 수 조회가 실패했을 때: 순위를 그대로 믿으면 안 된다고 알려 주고 다시 시도 버튼을 줍니다. */}
      {state === 'ready' && voteWarning !== '' && (
        <div className="error-box" role="alert" style={{ margin: '0 0 16px' }}>
          <p style={{ margin: '0 0 10px' }}>{voteWarning}</p>
          <button type="button" className="btn" onClick={() => void loadData()}>
            다시 시도
          </button>
        </div>
      )}

      {state === 'ready' && rankedGames.length > 0 && (
        <p style={summaryStyle}>
          <span>
            지금까지 모인 추천: <strong style={{ color: 'var(--primary)' }}>{totalVotes}표</strong>
          </span>
          <span>상위 {rankedGames.length}개 게임</span>
          <Link to="/search" style={{ color: 'var(--primary)' }}>
            다른 게임 찾아보기 →
          </Link>
        </p>
      )}

      {/* 1) 로딩 중: 뼈대(스켈레톤) 카드 5개 */}
      {state === 'loading' && (
        <div aria-live="polite" aria-busy="true">
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 10px' }}>
            순위를 불러오는 중이에요...
          </p>
          <div style={listStyle}>
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="card skeleton" style={{ height: '72px' }} />
            ))}
          </div>
        </div>
      )}

      {/* 2) 에러: 안내 문구 + 다시 시도 버튼 */}
      {state === 'error' && (
        <div className="error-box" role="alert">
          <p style={{ margin: '0 0 10px' }}>{errorMessage}</p>
          <button type="button" className="btn btn-primary" onClick={() => void loadData()}>
            다시 시도
          </button>
        </div>
      )}

      {/* 3) 결과가 하나도 없을 때 */}
      {state === 'ready' && rankedGames.length === 0 && (
        <div className="empty">
          <p style={{ margin: '0 0 10px' }}>아직 보여 줄 게임이 없어요.</p>
          <Link to="/search" className="btn">
            게임 검색하러 가기
          </Link>
        </div>
      )}

      {/* 4) 정상: 순위 목록 */}
      {state === 'ready' && rankedGames.length > 0 && (
        <ol style={listStyle}>
          {rankedGames.map((game) => (
            <RankCard key={game.id} game={game} />
          ))}
        </ol>
      )}
    </>
  );
}
