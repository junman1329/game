/*
  이 파일은 프로젝트 리더가 관리합니다. 라우트 추가 외의 수정은 리더와 상의하세요.

  앱 전체의 뼈대입니다. 헤더 → 페이지 내용 → 푸터 순서로 항상 그려지고,
  주소(URL)에 따라 가운데 내용만 홈/검색/상세 화면으로 바뀝니다.
*/

import { Link, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { DetailPage } from './pages/DetailPage';

/** 주소가 잘못됐을 때 보여 주는 안내 화면 (흰 화면이 나오지 않게 합니다) */
function NotFound() {
  return (
    <div className="notfound">
      <p className="notfound__code">404</p>
      <h1 className="page-title">주소를 찾을 수 없어요</h1>
      <p className="page-desc">
        입력한 주소가 없거나 바뀌었습니다. 아래 버튼을 눌러 순위 화면으로 돌아가세요.
      </p>
      <Link className="btn btn-primary" to="/">
        인기 순위로 가기
      </Link>
    </div>
  );
}

export function App() {
  return (
    <div className="app-shell">
      <Header />

      <main className="app-main container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/game/:id" element={<DetailPage />} />
          {/* 위에 없는 주소는 전부 안내 화면으로 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>데이터 출처: 게임물관리위원회 게임물 등급분류 정보 (공공데이터포털)</p>
          <p>추천 수는 방문자 투표로 모은 값이며, 실제 판매량이나 이용자 수와는 다릅니다.</p>
          <p>학교 수업 과제로 만든 비영리 학습용 프로젝트입니다.</p>
        </div>
      </footer>
    </div>
  );
}
