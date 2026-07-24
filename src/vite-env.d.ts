/// <reference types="vite/client" />

// 이 파일은 Vite가 제공하는 타입 정보를 TypeScript에게 알려줍니다.
// 덕분에 import.meta.env.VITE_... 를 쓸 수 있고, CSS 파일을 import 할 수 있습니다.
// 직접 수정할 일은 거의 없습니다.

/** .env 파일에 넣는 환경변수 목록 (여기에 적어두면 자동완성이 됩니다) */
interface ImportMetaEnv {
  /** 'true' 로 두면 진짜 공공데이터 대신 예시 데이터만 사용 */
  readonly VITE_USE_SAMPLE_DATA?: string;
  /** 공공데이터 API 주소 (비워두면 기본값 사용) */
  readonly VITE_PUBLIC_DATA_BASE_URL?: string;
  /** Supabase 프로젝트 URL */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anon(공개) 키 */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
