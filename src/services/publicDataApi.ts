/**
 * 이 파일은 게임물관리위원회(GRAC) 공공데이터에서 게임 목록을 불러오는 곳입니다.
 * 응답이 XML이라 브라우저의 DOMParser로 읽은 뒤, 우리가 정한 Game 타입으로 바꿔서 돌려줍니다.
 * 키가 없거나 통신이 실패하면 절대 에러를 던지지 않고 샘플 데이터(MOCK_GAMES)로 대신합니다.
 */

import type { ApiResult, Game, GameQuery } from '../types/publicData';
import { MOCK_GAMES } from './mockGames';

/** 한 번 호출할 때 공공데이터에서 받아올 최대 건수 (GRAC 최대치는 1000) */
const DISPLAY_COUNT = 300;

/** 응답을 기다릴 최대 시간 (8초). 이 시간을 넘기면 요청을 취소하고 샘플로 넘어갑니다. */
const TIMEOUT_MS = 8000;

/** 공공데이터는 하루 1000번만 부를 수 있어서, 받아온 결과를 잠깐 저장해 둡니다. (6시간) */
const CACHE_PREFIX = 'game-ranking:api-cache:';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

/**
 * 샘플(예시) 데이터만 쓰도록 강제할지 확인합니다.
 *
 * 우리가 쓰는 게임물관리위원회 API는 인증키 없이도 누구나 부를 수 있고,
 * 브라우저에서 직접 불러도 막히지 않는다는 것을 확인했습니다.
 * 그래서 아무 설정을 하지 않아도 곧바로 진짜 공공데이터가 보입니다.
 *
 * 인터넷이 안 되는 교실이나 발표 리허설처럼 항상 똑같은 화면이 필요할 때만
 * .env.local 에 VITE_USE_SAMPLE_DATA=true 를 넣어 예시 데이터로 고정하세요.
 */
function useSampleDataOnly(): boolean {
  return (import.meta.env.VITE_USE_SAMPLE_DATA ?? '').trim().toLowerCase() === 'true';
}

/** 공공데이터 주소를 읽어옵니다. .env 에 없으면 조사해 둔 기본 주소를 씁니다. */
function getBaseUrl(): string {
  const fromEnv = (import.meta.env.VITE_PUBLIC_DATA_BASE_URL ?? '').trim();
  return fromEnv || 'https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game';
}

/** 값이 없거나 공백만 있을 때를 대비해, 안전하게 문자열로 바꿔 주는 함수 */
function toText(value: string | null | undefined, fallback = ''): string {
  const text = (value ?? '').trim();
  return text.length > 0 ? text : fallback;
}

/**
 * 공공데이터의 플랫폼 값('PC/온라인 게임', '모바일 게임' 등)을
 * 우리 화면에서 쓰는 짧은 이름(PC / 모바일 / 콘솔 / 아케이드 / 기타)으로 바꿉니다.
 */
function normalizePlatform(raw: string): string {
  const text = raw.replace(/\s/g, '');
  if (text === '') return '기타';
  if (text.includes('모바일')) return '모바일';
  if (text.includes('아케이드')) return '아케이드';
  if (text.includes('비디오') || text.includes('콘솔')) return '콘솔';
  if (text.includes('PC') || text.includes('온라인')) return 'PC';
  return '기타';
}

/** 이용등급 값을 정리합니다. 값이 비어 있으면 '등급정보없음'으로 표시합니다. */
function normalizeRating(raw: string): string {
  const text = raw.trim();
  return text.length > 0 ? text : '등급정보없음';
}

/** 날짜를 YYYY-MM-DD 형태로 맞춥니다. 형식이 이상하면 빈 문자열을 돌려줍니다. */
function normalizeDate(raw: string): string {
  const text = raw.trim().replace(/\./g, '-').replace(/\//g, '-');
  const matched = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!matched) return '';
  const [, year, month, day] = matched;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/**
 * XML의 <item> 한 덩어리를 우리가 쓰는 Game 하나로 바꿔 주는 함수입니다.
 * 공공데이터는 빈 값이 자주 있어서, 필드마다 기본값을 넉넉히 넣어 두었습니다.
 * @param item XML에서 뽑아낸 <item> 요소
 * @param index 몇 번째 항목인지 (등급분류번호가 비어 있을 때 id를 만들기 위해 사용)
 */
export function normalizeGame(item: Element, index = 0): Game {
  /** <item> 안에서 태그 이름으로 글자를 꺼내는 작은 도우미 */
  const pick = (tagName: string): string =>
    toText(item.querySelector(tagName)?.textContent);

  const rateNo = pick('rateno');
  const title = toText(pick('gametitle'), '이름 없는 게임');
  const ratedDate = normalizeDate(pick('rateddate'));

  return {
    // 등급분류번호가 비어 있는 경우(등급거부 건 등)가 있어서 대신 쓸 id를 만들어 둡니다.
    id: rateNo !== '' ? rateNo : `NO-ID-${index}-${ratedDate}-${title}`,
    title,
    publisher: toText(pick('entname'), '정보 없음'),
    platform: normalizePlatform(pick('platform')),
    genre: toText(pick('genre'), '기타'),
    rating: normalizeRating(pick('givenrate')),
    releaseDate: ratedDate,
    summary: toText(pick('summary'), '소개 정보가 등록되어 있지 않습니다.'),
  };
}

/**
 * 받아온 XML 글자를 읽어서 Game 배열로 바꿉니다.
 * 오류가 나면 루트 태그가 <result>가 아니라 <error>라서, 그것도 함께 확인합니다.
 * 문제가 있으면 에러를 던지고, 부르는 쪽에서 잡아 샘플로 넘어갑니다.
 */
function parseXmlToGames(xmlText: string): Game[] {
  const xml = new DOMParser().parseFromString(xmlText, 'application/xml');

  // XML 자체가 깨졌을 때 브라우저가 넣어 주는 태그입니다.
  if (xml.querySelector('parsererror')) {
    throw new Error('응답 내용을 읽을 수 없습니다.');
  }

  const rootName = xml.documentElement?.nodeName ?? '';
  if (rootName === 'error') {
    const message = toText(xml.querySelector('message')?.textContent, '알 수 없는 오류');
    const code = toText(xml.querySelector('error_code')?.textContent);
    throw new Error(`공공데이터 오류: ${message}${code !== '' ? ` (코드 ${code})` : ''}`);
  }

  const items = Array.from(xml.querySelectorAll('item'));
  return items
    // 등급이 취소된 게임은 목록에서 빼 줍니다. ('True'라는 글자로 오기 때문에 문자열로 비교합니다.)
    .filter((item) => toText(item.querySelector('cancelstatus')?.textContent) !== 'True')
    .map((item, index) => normalizeGame(item, index));
}

/** 저장해 둔(캐시) 결과를 꺼내옵니다. 없거나 오래됐으면 null을 돌려줍니다. */
function readCache(key: string): string | null {
  try {
    const saved = localStorage.getItem(CACHE_PREFIX + key);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as { savedAt: number; body: string };
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed.body;
  } catch {
    // 저장 공간을 못 쓰는 브라우저도 있으니 조용히 넘어갑니다.
    return null;
  }
}

/** 받아온 결과를 잠시 저장해 둡니다. (하루 1000회 호출 제한을 아끼기 위해) */
function writeCache(key: string, body: string): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ savedAt: Date.now(), body }));
  } catch {
    // 저장 공간이 꽉 찼을 수도 있지만, 앱 동작에는 문제가 없으므로 그냥 넘어갑니다.
  }
}

/**
 * 실제로 공공데이터 서버에 요청을 보내고 XML 글자를 받아옵니다.
 * 8초가 지나면 AbortController로 요청을 취소합니다.
 */
async function requestXml(params: Record<string, string>): Promise<string> {
  const searchParams = new URLSearchParams({ op: 'game', ...params });
  const url = `${getBaseUrl()}?${searchParams.toString()}`;

  // 같은 조건으로 이미 불러온 적이 있으면 그대로 재사용합니다.
  const cached = readCache(searchParams.toString());
  if (cached !== null) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`서버가 ${res.status} 상태로 응답했습니다.`);
    }
    const text = await res.text();
    writeCache(searchParams.toString(), text);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 검색 조건(키워드/플랫폼/등급)에 맞는 게임만 걸러 냅니다.
 * 공공데이터 서버가 플랫폼·등급 필터를 지원하지 않아서 여기(브라우저)에서 처리합니다.
 */
function filterGames(games: Game[], query: GameQuery): Game[] {
  const keyword = (query.keyword ?? '').trim().toLowerCase();
  const platform = (query.platform ?? '').trim();
  const rating = (query.rating ?? '').trim();

  return games.filter((game) => {
    if (keyword !== '') {
      const haystack = `${game.title} ${game.publisher} ${game.genre}`.toLowerCase();
      if (!haystack.includes(keyword)) return false;
    }
    if (platform !== '' && platform !== '전체' && game.platform !== platform) return false;
    if (rating !== '' && rating !== '전체' && game.rating !== rating) return false;
    return true;
  });
}

/** 최신 등급분류일이 위로 오도록 정렬합니다. (날짜가 없는 건 뒤로) */
function sortByDateDesc(games: Game[]): Game[] {
  return [...games].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
}

/** page(1부터), size(기본 20)에 맞게 목록을 잘라 냅니다. */
function paginate(games: Game[], query: GameQuery): Game[] {
  const size = query.size && query.size > 0 ? query.size : 20;
  const page = query.page && query.page > 0 ? query.page : 1;
  const start = (page - 1) * size;
  return games.slice(start, start + size);
}

/** 샘플 데이터를 검색 조건에 맞춰 돌려주는 함수 (키가 없거나 통신 실패일 때 사용) */
function mockResult(query: GameQuery, message: string): ApiResult<Game[]> {
  const filtered = paginate(sortByDateDesc(filterGames(MOCK_GAMES, query)), query);
  return { data: filtered, isMock: true, message };
}

/**
 * 게임 목록을 불러옵니다.
 * 1) 기본은 진짜 공공데이터입니다. (인증키가 필요 없는 API라 설정 없이 바로 됩니다)
 * 2) 통신에 실패하면 샘플 데이터로 대신 보여 줍니다. (에러를 던지지 않습니다)
 * 3) VITE_USE_SAMPLE_DATA=true 로 두면 항상 샘플 데이터만 씁니다.
 * @param query 검색어, 플랫폼, 등급, 페이지 정보 (없어도 됩니다)
 */
export async function fetchGames(query: GameQuery = {}): Promise<ApiResult<Game[]>> {
  if (useSampleDataOnly()) {
    return mockResult(query, '샘플 데이터로 고정해 둔 상태예요. (VITE_USE_SAMPLE_DATA=true)');
  }

  try {
    const keyword = (query.keyword ?? '').trim();
    const params: Record<string, string> = {
      display: String(DISPLAY_COUNT),
      pageno: '1',
    };
    // 게임 이름 검색은 서버가 지원하므로 서버에 맡깁니다. (한글은 URLSearchParams가 알아서 인코딩합니다)
    if (keyword !== '') params.gametitle = keyword;

    const xmlText = await requestXml(params);
    const games = parseXmlToGames(xmlText);

    if (games.length === 0) {
      return { data: [], isMock: false, message: '검색 결과가 없습니다. 다른 조건으로 찾아보세요.' };
    }

    // 서버가 이름 검색만 지원하므로, 플랫폼·등급 필터와 페이지 나누기는 여기서 처리합니다.
    const result = paginate(sortByDateDesc(filterGames(games, query)), query);
    return { data: result, isMock: false };
  } catch (error) {
    const reason = error instanceof Error ? error.message : '알 수 없는 오류';
    const isTimeout = error instanceof DOMException && error.name === 'AbortError';
    const message = isTimeout
      ? '공공데이터 서버 응답이 늦어서 샘플 데이터를 대신 보여드려요.'
      : `공공데이터를 불러오지 못해 샘플 데이터를 보여드려요. (${reason})`;
    return mockResult(query, message);
  }
}

/**
 * 게임 하나의 자세한 정보를 불러옵니다.
 * 등급분류번호(id)로 공공데이터를 찾고, 못 찾으면 샘플 데이터에서 같은 id를 찾아봅니다.
 * @param id 게임 고유 번호 (주소창의 /game/:id 값)
 */
export async function fetchGameById(id: string): Promise<ApiResult<Game | null>> {
  const wantedId = (id ?? '').trim();

  /** 샘플 데이터에서 같은 id를 찾아 돌려주는 도우미 */
  const findInMock = (message: string): ApiResult<Game | null> => {
    const found = MOCK_GAMES.find((game) => game.id === wantedId) ?? null;
    return {
      data: found,
      isMock: true,
      message: found ? message : '요청하신 게임 정보를 찾을 수 없습니다.',
    };
  };

  if (wantedId === '') {
    return { data: null, isMock: true, message: '게임 번호가 없어서 정보를 불러올 수 없습니다.' };
  }

  if (useSampleDataOnly()) {
    return findInMock('샘플 데이터로 고정해 둔 상태예요. (VITE_USE_SAMPLE_DATA=true)');
  }

  try {
    // rateno 파라미터로 한 건만 콕 집어서 검색합니다.
    const xmlText = await requestXml({ display: '10', pageno: '1', rateno: wantedId });
    const games = parseXmlToGames(xmlText);
    const found = games.find((game) => game.id === wantedId) ?? games[0] ?? null;

    if (!found) {
      return findInMock('공공데이터에서 찾지 못해 샘플 데이터를 보여드려요.');
    }
    return { data: found, isMock: false };
  } catch (error) {
    const reason = error instanceof Error ? error.message : '알 수 없는 오류';
    const isTimeout = error instanceof DOMException && error.name === 'AbortError';
    const message = isTimeout
      ? '공공데이터 서버 응답이 늦어서 샘플 데이터를 대신 보여드려요.'
      : `공공데이터를 불러오지 못해 샘플 데이터를 보여드려요. (${reason})`;
    return findInMock(message);
  }
}
