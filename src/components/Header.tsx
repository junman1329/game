/*
  화면 맨 위에 항상 붙어 있는 헤더(머리말)입니다.
  왼쪽에는 서비스 로고, 오른쪽에는 "순위"와 "검색" 메뉴 두 개가 있습니다.
  지금 보고 있는 메뉴는 NavLink의 isActive 값을 이용해 색으로 강조합니다.
*/

import { NavLink } from 'react-router-dom';

/** NavLink에 붙일 클래스 이름을 만들어 주는 함수 (활성 상태면 강조 클래스 추가) */
function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'site-nav__link is-active' : 'site-nav__link';
}

export function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        {/* 로고를 누르면 순위(홈) 화면으로 이동합니다 */}
        <NavLink to="/" className="site-header__logo" aria-label="인기 게임 순위 홈으로 이동">
          <span aria-hidden="true">🎮</span>
          <span>인기 게임 순위</span>
        </NavLink>

        <nav className="site-nav" aria-label="주요 메뉴">
          {/* end를 붙이면 "/"일 때만 활성으로 표시됩니다 */}
          <NavLink to="/" end className={navClass}>
            순위
          </NavLink>
          <NavLink to="/search" className={navClass}>
            검색
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
