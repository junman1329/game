/**
 * SearchPage.tsx
 * 게임을 검색하는 화면입니다. 검색어와 필터를 주소(URL)에 담아 두기 때문에
 * 주소를 복사해서 친구에게 보내면 똑같은 검색 결과를 볼 수 있어요.
 * 로딩 / 에러 / 결과 없음 / 정상 네 가지 상태를 모두 화면에 보여 줍니다.
 */

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchForm } from '../components/SearchForm';
import type { SearchFormField } from '../components/SearchForm';
import { ResultCard } from '../components/ResultCard';
import { fetchGames } from '../services/publicDataApi';
import { fetchVoteCountsDetailed } from '../services/voteApi';
import type { Game } from '../types/publicData';

/** 필터를 고르지 않았을 때의 기본값 */
const ALL = '전체';

/** 한 번에 보여 줄 게임 개수. '더 보기'를 누를 때마다 이만큼씩 더 보여 줍니다. */
const PAGE_SIZE = 20;

/** 이 화면에서만 쓰는 스타일. 색상은 index.css의 디자인 토큰(var)만 사용합니다. */
const PAGE_STYLE = `
.search-page__header {
  margin: 20px 0 14px;
}
.search-page__title {
  margin: 0;
  font-size: 22px;
  color: var(--text);
}
.search-page__desc {
  margin: 6px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-muted);
}
.search-page__panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 16px;
}
.search-page__notice {
  margin: 14px 0 0;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-muted);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.search-page__count {
  margin: 18px 0 10px;
  font-size: 14px;
  color: var(--text-muted);
}
.search-page__count strong {
  color: var(--primary);
}
.search-page__list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  padding-bottom: 32px;
}
.search-page__skeleton {
  height: 110px;
}
.search-page__more {
  display: flex;
  justify-content: center;
  padding-bottom: 32px;
}

/* 화면이 넓어지면 카드를 두 줄로 배치합니다. */
@media (min-width: 768px) {
  .search-page__list {
    grid-template-columns: 1fr 1fr;
  }
}
`;

export function SearchPage() {
  // 주소창의 검색 조건(?q=...&platform=...&rating=...)이 진짜 기준값입니다.
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKeyword = searchParams.get('q') ?? '';
  const queryPlatform = searchParams.get('platform') ?? ALL;
  const queryRating = searchParams.get('rating') ?? ALL;

  // 입력칸에 타이핑 중인 값(아직 검색 버튼을 누르기 전 상태)
  const [keyword, setKeyword] = useState(queryKeyword);
  const [platform, setPlatform] = useState(queryPlatform);
  const [rating, setRating] = useState(queryRating);

  // 화면 상태들
  const [games, setGames] = useState<Game[]>([]);
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  // 추천 수를 못 불러왔을 때 보여 줄 안내 문구입니다. 빈 문자열이면 정상이라는 뜻이에요.
  const [voteWarning, setVoteWarning] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  // '다시 시도' 버튼을 눌렀을 때 같은 조건이라도 한 번 더 불러오게 하는 숫자입니다.
  const [reloadKey, setReloadKey] = useState(0);

  // 지금 검색 조건을 한 줄 글자로 만든 것입니다. 조건이 바뀌었는지 쉽게 비교하려고 씁니다.
  const querySignature = `${queryKeyword}|${queryPlatform}|${queryRating}`;
  // 몇 페이지까지 보여 줄지 기억합니다. 검색 조건이 바뀌면 다시 1페이지부터 보여 줘야 해서,
  // '어떤 조건에서 누른 페이지인지'도 함께 저장해 둡니다.
  const [pageState, setPageState] = useState<{ signature: string; page: number }>({
    signature: querySignature,
    page: 1,
  });
  // 저장해 둔 조건과 지금 조건이 다르면 (= 방금 새로 검색했으면) 1페이지로 봅니다.
  const currentPage = pageState.signature === querySignature ? pageState.page : 1;
  // 뒤에 더 남은 게임이 있을 수 있는지 (있으면 '더 보기' 버튼을 보여 줍니다)
  const [hasMore, setHasMore] = useState(false);
  // '더 보기'로 추가로 불러오는 중인지 (이때는 목록을 그대로 두고 버튼만 바꿔 줍니다)
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // 뒤로가기 등으로 주소가 바뀌면 입력칸도 주소에 맞춰 줍니다.
  useEffect(() => {
    setKeyword(queryKeyword);
    setPlatform(queryPlatform);
    setRating(queryRating);
  }, [queryKeyword, queryPlatform, queryRating]);

  // 주소의 검색 조건이 바뀔 때마다 게임 목록과 추천 수를 새로 불러옵니다.
  useEffect(() => {
    // 개발 모드에서는 이 함수가 두 번 실행될 수 있어서,
    // 늦게 도착한 옛날 응답이 화면을 덮어쓰지 않도록 표시를 해 둡니다.
    let ignore = false;

    async function load() {
      // 첫 페이지일 때만 뼈대(스켈레톤) 화면을 보여 주고,
      // '더 보기'로 불러올 때는 이미 보고 있던 목록을 그대로 둡니다.
      const isFirstPage = currentPage === 1;
      if (isFirstPage) setIsLoading(true);
      else setIsLoadingMore(true);
      setErrorMessage('');
      setNoticeMessage('');
      setVoteWarning('');

      // 1페이지부터 지금 페이지까지를 한 번에 받아옵니다.
      // (목록을 이어 붙이지 않아도 되니 코드가 단순하고, 결과는 캐시나 샘플이라 부담도 거의 없어요)
      const wantedCount = PAGE_SIZE * currentPage;

      try {
        const result = await fetchGames({
          keyword: queryKeyword,
          platform: queryPlatform,
          rating: queryRating,
          page: 1,
          size: wantedCount,
        });
        if (ignore) return;

        setGames(result.data);
        setNoticeMessage(result.message ?? '');
        // 달라고 한 개수만큼 꽉 채워서 왔다면, 뒤에 더 남아 있을 수 있다는 뜻입니다.
        setHasMore(result.data.length >= wantedCount);
      } catch {
        if (ignore) return;
        // '더 보기'가 실패한 경우에는 지금까지 보던 목록을 지우지 않습니다.
        if (isFirstPage) setGames([]);
        setHasMore(false);
        setErrorMessage('게임 정보를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
      }

      // 추천 수를 못 불러와도 검색 결과 자체는 계속 볼 수 있게 합니다.
      // 다만 0표를 진짜 0표처럼 보여 주면 안 되니, 실패했으면 안내 문구를 남깁니다.
      try {
        const voteResult = await fetchVoteCountsDetailed();
        if (!ignore) {
          setVoteCounts(voteResult.counts);
          setVoteWarning(
            voteResult.failed
              ? voteResult.message ?? '추천 수를 불러오지 못해 추천 표시가 정확하지 않을 수 있어요.'
              : '',
          );
        }
      } catch {
        if (!ignore) {
          setVoteCounts({});
          setVoteWarning('추천 수를 불러오지 못해 추천 표시가 정확하지 않을 수 있어요.');
        }
      }

      if (!ignore) {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, [queryKeyword, queryPlatform, queryRating, currentPage, reloadKey]);

  /** 입력칸이 바뀌었을 때 (아직 검색은 하지 않습니다) */
  function handleChange(field: SearchFormField, value: string) {
    if (field === 'keyword') setKeyword(value);
    if (field === 'platform') setPlatform(value);
    if (field === 'rating') setRating(value);
  }

  /** 검색 버튼: 입력값을 주소에 반영합니다. (개인정보는 절대 넣지 않습니다) */
  function handleSubmit() {
    const next: Record<string, string> = {};
    const trimmed = keyword.trim();

    if (trimmed !== '') next.q = trimmed;
    if (platform !== '' && platform !== ALL) next.platform = platform;
    if (rating !== '' && rating !== ALL) next.rating = rating;

    setSearchParams(next);
  }

  /** 초기화 버튼: 입력칸과 주소를 모두 비웁니다. */
  function handleReset() {
    setKeyword('');
    setPlatform(ALL);
    setRating(ALL);
    setSearchParams({});
  }

  /** '더 보기' 버튼: 보여 주는 개수를 PAGE_SIZE만큼 늘립니다. */
  function handleLoadMore() {
    setPageState({ signature: querySignature, page: currentPage + 1 });
  }

  // 지금 어떤 조건으로 찾았는지 안내 문구로 보여 주기
  const hasFilter =
    queryKeyword !== '' || queryPlatform !== ALL || queryRating !== ALL;

  return (
    <>
      <style>{PAGE_STYLE}</style>

      {/*
        App.tsx가 이미 <main className="app-main container">로 감싸 주기 때문에
        여기서 <main>이나 .container를 또 쓰면 안 됩니다(main 두 개 = HTML 규칙 위반,
        container 두 개 = 좌우 여백이 16px씩 두 번 붙어 모바일에서 화면이 좁아짐).
      */}
      <header className="search-page__header">
        <h1 className="search-page__title">게임 검색</h1>
        <p className="search-page__desc">
          게임 이름으로 찾거나 플랫폼·이용등급으로 걸러 볼 수 있어요.
          마음에 드는 게임은 상세 화면에서 추천할 수 있습니다.
        </p>
      </header>

      <section className="search-page__panel">
        <SearchForm
          keyword={keyword}
          platform={platform}
          rating={rating}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onReset={handleReset}
        />
      </section>

      {/* 샘플 데이터로 동작 중일 때 등, 알려 줄 말이 있으면 보여 줍니다. */}
      {noticeMessage !== '' && (
        <p className="search-page__notice">{noticeMessage}</p>
      )}

      {/* 추천 수만 못 불러온 경우 (검색 결과는 정상이라 목록은 그대로 보여 줍니다) */}
      {voteWarning !== '' && (
        <p className="error-box" role="alert" style={{ marginTop: '14px' }}>
          {voteWarning}
        </p>
      )}

      {/* 1) 불러오는 중 */}
      {isLoading && (
        <>
          <p className="search-page__count">게임 정보를 불러오는 중이에요...</p>
          <div className="search-page__list">
            <div className="skeleton search-page__skeleton" />
            <div className="skeleton search-page__skeleton" />
            <div className="skeleton search-page__skeleton" />
            <div className="skeleton search-page__skeleton" />
          </div>
        </>
      )}

      {/* 2) 에러가 났을 때 (흰 화면이 되지 않도록 꼭 안내합니다) */}
      {!isLoading && errorMessage !== '' && (
        <div className="error-box" style={{ marginTop: '18px' }}>
          <p style={{ margin: 0 }}>{errorMessage}</p>
          <button
            type="button"
            className="btn"
            style={{ marginTop: '10px' }}
            onClick={() => setReloadKey((count) => count + 1)}
          >
            다시 시도
          </button>
        </div>
      )}

      {/* 3) 결과가 하나도 없을 때 */}
      {!isLoading && errorMessage === '' && games.length === 0 && (
        <div className="empty" style={{ marginTop: '18px' }}>
          조건에 맞는 게임이 없어요. 다른 검색어를 써보세요.
        </div>
      )}

      {/* 4) 정상적으로 결과가 있을 때 */}
      {/* 전체가 몇 개인지는 알 수 없으므로 '찾았어요'가 아니라 '보여주고 있어요'라고 씁니다. */}
      {!isLoading && games.length > 0 && (
        <>
          <p className="search-page__count">
            {hasFilter ? '검색 결과 ' : '게임 '}
            <strong>{games.length}</strong>개를 보여주고 있어요.
            {hasMore && " 아래 '더 보기'를 누르면 더 볼 수 있어요."}
          </p>
          <div className="search-page__list">
            {games.map((game, index) => (
              <ResultCard
                key={game.id !== '' ? game.id : `game-${index}`}
                game={game}
                voteCount={voteCounts[game.id] ?? 0}
              />
            ))}
          </div>

          {/* 아직 더 남아 있을 수 있으면 '더 보기' 버튼을 보여 줍니다. */}
          {hasMore && (
            <div className="search-page__more">
              <button
                type="button"
                className="btn"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? '불러오는 중...' : '더 보기'}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
