/**
 * 이 파일은 우리 서비스에서 쓰는 "게임 데이터의 모양(타입)"을 정해 둔 곳입니다.
 * 여기서 정한 모양대로 API 서비스, 화면 컴포넌트가 모두 데이터를 주고받습니다.
 * 타입을 한곳에 모아 두면 나중에 필드 이름을 잘못 쓰는 실수를 컴파일 단계에서 잡을 수 있습니다.
 */

/** 게임 한 개의 정보 */
export interface Game {
  id: string;            // 고유 식별자 (공공데이터 등급분류번호 등)
  title: string;         // 게임 이름
  publisher: string;     // 제작사 또는 배급사
  platform: string;      // 플랫폼 (PC / 모바일 / 콘솔 / 아케이드 / 기타)
  genre: string;         // 장르
  rating: string;        // 이용등급 (전체이용가 / 12세이용가 / 15세이용가 / 청소년이용불가)
  releaseDate: string;   // 등급분류일 또는 출시일 (YYYY-MM-DD, 없으면 빈 문자열)
  summary: string;       // 한 줄 소개
  imageUrl?: string;     // 대표 이미지 주소 (없을 수 있음)
}

/** 투표 수와 순위가 붙은 게임 */
export interface RankedGame extends Game {
  voteCount: number;     // 추천 수
  rank: number;          // 1부터 시작하는 순위
}

/** API 응답 공통 껍데기 */
export interface ApiResult<T> {
  data: T;
  isMock: boolean;       // true면 샘플 데이터(키 없음/에러), false면 실제 공공데이터
  message?: string;      // 사용자에게 보여줄 안내 문구
}

/** 게임 목록을 불러올 때 쓰는 검색 조건 */
export interface GameQuery {
  keyword?: string;
  platform?: string;     // '' 또는 '전체'면 필터 안 함
  rating?: string;
  page?: number;         // 1부터
  size?: number;         // 기본 20
}

/** 플랫폼 필터 드롭다운에 쓰는 선택지 목록 */
export const PLATFORM_OPTIONS: string[] = [
  '전체',
  'PC',
  '모바일',
  '콘솔',
  '아케이드',
];

/** 이용등급 필터 드롭다운에 쓰는 선택지 목록 */
export const RATING_OPTIONS: string[] = [
  '전체',
  '전체이용가',
  '12세이용가',
  '15세이용가',
  '청소년이용불가',
];
