/**
 * Supabase 클라이언트를 만드는 파일입니다.
 * 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)가 둘 다 있으면 클라이언트를 만들고,
 * 하나라도 없으면 null 을 내보내서 앱이 "샘플 모드"로 계속 동작하게 합니다.
 */

import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

// 환경변수는 반드시 import.meta.env 로 읽습니다. (소스코드에 키를 직접 적으면 안 됩니다)
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** 두 값이 모두 채워져 있을 때만 Supabase를 쓸 수 있습니다. */
function createSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    // 키가 없으면 에러를 던지지 않고 조용히 null 을 돌려줍니다.
    return null;
  }

  try {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // 이 서비스는 로그인 기능이 전혀 없습니다.
        // 브라우저에 세션을 저장하거나 URL에서 토큰을 읽는 동작을 모두 꺼둡니다.
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  } catch {
    // 주소 형식이 잘못된 경우 등에도 앱이 멈추지 않도록 null 로 처리합니다.
    return null;
  }
}

/** Supabase 클라이언트. 환경변수가 없으면 null 입니다. */
export const supabase: SupabaseClient | null = createSupabaseClient();

/** true 이면 실제 Supabase에 투표를 저장할 수 있는 상태입니다. */
export const isSupabaseReady: boolean = supabase !== null;
