/*
  이 파일은 앱이 가장 먼저 실행되는 "진입점"입니다.
  index.html 안의 <div id="root">를 찾아서 App 컴포넌트를 그려 넣고,
  주소(URL)에 따라 화면이 바뀌도록 BrowserRouter로 감싸 줍니다.
*/

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './index.css';

// root 요소를 찾습니다. 혹시 없으면 흰 화면 대신 한국어 안내를 보여 줍니다.
const rootElement = document.getElementById('root');

if (!rootElement) {
  document.body.innerHTML =
    '<p style="padding:24px;font-family:sans-serif">화면을 그릴 곳(id="root")을 찾지 못했습니다. index.html을 확인해 주세요.</p>';
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
}
