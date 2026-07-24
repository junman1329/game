/**
 * 게임 "추천(투표)" 기능을 담당하는 파일입니다.
 * Supabase가 연결돼 있으면 game_votes 표에 표를 쌓고, 연결이 안 돼 있으면
 * 브라우저의 localStorage 에만 표를 저장해서 샘플 모드로 계속 동작하게 합니다.
 */

import { supabase, isSupabaseReady } from './supabase';

/** 이미 추천한 게임 id 목록을 저장하는 localStorage 키 */
const VOTED_KEY = 'game-ranking:voted';
/** 이 브라우저에서 누른 게임별 표 수를 저장하는 localStorage 키 */
const LOCAL_VOTES_KEY = 'game-ranking:local-votes';

/**
 * 추천 수 조회 결과입니다.
 * failed 가 true 면 진짜 표를 못 가져온 것이라, 화면에서 "순위가 정확하지 않을 수 있어요"
 * 같은 안내를 반드시 보여 주어야 합니다. (0표를 정상 데이터처럼 보여 주면 안 됩니다)
 */
export interface VoteCountsResult {
  /** 게임 id → 표 수 */
  counts: Record<string, number>;
  /** true 면 조회 실패라서 counts 를 믿으면 안 됩니다. */
  failed: boolean;
  /** 실패했을 때 화면에 보여 줄 한국어 안내 문구 */
  message?: string;
}

/**
 * localStorage 에서 값을 읽어 JSON 으로 바꿔줍니다.
 * 브라우저가 저장소를 막아두었거나 값이 깨져 있으면 기본값을 돌려줍니다.
 */
function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** localStorage 에 값을 저장합니다. 실패해도 앱이 멈추지 않게 조용히 넘어갑니다. */
function writeStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 꽉 찼거나 브라우저가 막은 경우 — 무시하고 계속 진행합니다.
  }
}

/** 이미 추천한 게임 id 배열을 가져옵니다. */
function getVotedIds(): string[] {
  const saved = readStorage<unknown>(VOTED_KEY, []);
  if (!Array.isArray(saved)) return [];
  // 혹시 숫자나 이상한 값이 섞여 있어도 문자열만 골라냅니다.
  return saved.filter((v): v is string => typeof v === 'string');
}

/** 이 브라우저에 쌓아 둔 "게임 id → 표 수" 지도를 가져옵니다. */
function getLocalVotes(): Record<string, number> {
  const saved = readStorage<unknown>(LOCAL_VOTES_KEY, {});
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};

  const result: Record<string, number> = {};
  for (const [gameId, count] of Object.entries(saved as Record<string, unknown>)) {
    if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
      result[gameId] = count;
    }
  }
  return result;
}

/**
 * 해당 게임의 표를 브라우저 기록에서 1 올립니다.
 * 샘플 모드에서는 이 값이 곧 표 수이고, Supabase 모드에서도 함께 기록해 두었다가
 * 서버 조회가 실패했을 때 "최소한 내가 누른 표"라도 보여 주는 용도로 씁니다.
 */
function addLocalVote(gameId: string): void {
  const votes = getLocalVotes();
  votes[gameId] = (votes[gameId] ?? 0) + 1;
  writeStorage(LOCAL_VOTES_KEY, votes);
}

/**
 * 이 게임에 이미 추천했는지 확인합니다.
 * 로그인이 없으니 브라우저에 기록을 남겨서 중복 투표를 막습니다.
 */
export function hasVoted(gameId: string): boolean {
  if (!gameId) return false;
  return getVotedIds().includes(gameId);
}

/** 이 게임에 추천했다고 브라우저에 기록합니다. */
export function markVoted(gameId: string): void {
  if (!gameId) return;
  const votedIds = getVotedIds();
  if (votedIds.includes(gameId)) return;
  votedIds.push(gameId);
  writeStorage(VOTED_KEY, votedIds);
}

/**
 * 게임별 추천 수를 가져오되, 성공했는지 실패했는지까지 함께 알려 줍니다.
 * 조회에 실패했을 때 0표를 "진짜 0표"처럼 보여 주면 순위가 통째로 엉터리가 되므로,
 * 화면에서 failed 값을 보고 안내 문구와 다시 시도 버튼을 꼭 띄워 주세요.
 */
export async function fetchVoteCountsDetailed(): Promise<VoteCountsResult> {
  // Supabase 가 준비 안 됐으면 바로 샘플(로컬) 표를 돌려줍니다.
  // 이때는 로컬 표가 곧 전부이므로 실패가 아닙니다.
  if (!isSupabaseReady || !supabase) {
    return { counts: getLocalVotes(), failed: false };
  }

  try {
    // game_id 컬럼만 가져와서 직접 세어봅니다. (개인정보 컬럼은 애초에 없습니다)
    const { data, error } = await supabase.from('game_votes').select('game_id');

    if (error) {
      // 서버가 거절한 경우 — 화면이 비지 않게 로컬 표를 쓰되, 실패였다고 알려 줍니다.
      return {
        counts: getLocalVotes(),
        failed: true,
        message: '추천 수를 불러오지 못해 순위가 정확하지 않을 수 있어요. 다시 시도해 주세요.',
      };
    }

    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      const gameId = (row as { game_id: string | null }).game_id;
      if (!gameId) continue;
      counts[gameId] = (counts[gameId] ?? 0) + 1;
    }
    return { counts, failed: false };
  } catch {
    // 인터넷 연결이 끊긴 경우 등 — 역시 실패였다고 알려 줍니다.
    return {
      counts: getLocalVotes(),
      failed: true,
      message: '인터넷 연결이 불안정해서 추천 수를 불러오지 못했어요. 순위가 정확하지 않을 수 있어요.',
    };
  }
}

/**
 * 게임별 추천 수를 모두 가져옵니다.
 * 돌려주는 모양: { '게임id': 표수, ... }
 *
 * 참고: 지금 화면들(HomePage / SearchPage / DetailPage)은 실패를 안내해야 해서
 * 전부 위의 fetchVoteCountsDetailed() 를 씁니다. 이 함수는 프로젝트 약속(계약서)에 적힌
 * 시그니처를 그대로 지키기 위해 남겨 둔 간단한 껍데기입니다.
 */
export async function fetchVoteCounts(): Promise<Record<string, number>> {
  const result = await fetchVoteCountsDetailed();
  return result.counts;
}

/**
 * 게임에 추천 한 표를 넣습니다.
 * 돌려주는 모양: { ok: 성공여부, message: 화면에 보여줄 한국어 안내 }
 */
export async function addVote(
  gameId: string,
  gameTitle: string,
): Promise<{ ok: boolean; message: string }> {
  // 1) 값이 비었는지 먼저 확인합니다.
  if (!gameId) {
    return { ok: false, message: '게임 정보를 찾을 수 없어서 추천하지 못했어요.' };
  }

  // 2) 이미 추천한 게임이면 더 넣지 않습니다.
  if (hasVoted(gameId)) {
    return { ok: false, message: '이미 추천한 게임이에요' };
  }

  // 3) Supabase 가 없으면 샘플 모드로 브라우저에만 저장합니다.
  if (!isSupabaseReady || !supabase) {
    addLocalVote(gameId);
    markVoted(gameId);
    return {
      ok: true,
      message: '추천했어요! (샘플 모드 - 이 표는 내 브라우저에만 저장돼요)',
    };
  }

  // 4) 실제 Supabase 에 한 줄 추가합니다.
  try {
    const { error } = await supabase.from('game_votes').insert({
      game_id: gameId,
      game_title: gameTitle || '이름 없는 게임',
    });

    if (error) {
      // 서버가 거절한 경우 (정책 문제, 표가 없는 경우 등)
      return {
        ok: false,
        message: '추천을 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.',
      };
    }

    // 서버에 잘 들어갔어도 브라우저에도 한 표 적어 둡니다.
    // 나중에 서버 조회가 실패했을 때 표가 전부 0으로 보이는 일을 줄여 줍니다.
    addLocalVote(gameId);
    markVoted(gameId);
    return { ok: true, message: '추천했어요! 고마워요.' };
  } catch {
    // 인터넷 연결 문제 등으로 요청 자체가 실패한 경우
    return {
      ok: false,
      message: '인터넷 연결이 불안정해서 추천하지 못했어요. 다시 시도해 주세요.',
    };
  }
}
