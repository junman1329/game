// Vite 설정 파일입니다.
// React 플러그인을 켜고, 개발 서버 주소를 http://localhost:5173 으로 고정합니다.
// (Vite 8 + @vitejs/plugin-react 6 조합이므로 plugins 외의 설정은 최소한으로 둡니다.)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 5173 포트가 이미 사용 중이면 다른 포트로 도망가지 말고 에러를 보여줍니다.
    strictPort: true,
  },
  preview: {
    port: 5173,
  },
});
