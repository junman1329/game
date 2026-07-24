/**
 * SearchForm.tsx
 * 게임을 찾기 위한 검색 입력 폼입니다. 검색어 + 플랫폼 + 이용등급 세 가지만 받습니다.
 * 이름·이메일·전화번호 같은 개인정보는 절대 입력받지 않습니다.
 * 모바일에서는 위아래로 쌓이고, 화면이 768px 이상이면 가로로 나란히 놓입니다.
 */

import type { FormEvent } from 'react';
import { PLATFORM_OPTIONS, RATING_OPTIONS } from '../types/publicData';

/** 어떤 칸이 바뀌었는지 알려 주기 위한 이름 */
export type SearchFormField = 'keyword' | 'platform' | 'rating';

export interface SearchFormProps {
  /** 검색어 입력칸에 보여줄 값 */
  keyword: string;
  /** 선택된 플랫폼 ('전체'면 필터를 걸지 않습니다) */
  platform: string;
  /** 선택된 이용등급 ('전체'면 필터를 걸지 않습니다) */
  rating: string;
  /** 입력값이 바뀔 때마다 부모에게 알려 줍니다. */
  onChange: (field: SearchFormField, value: string) => void;
  /** 검색 버튼을 누르거나 엔터를 쳤을 때 실행됩니다. */
  onSubmit: () => void;
  /** 초기화 버튼을 눌렀을 때 실행됩니다. (없으면 입력칸만 비웁니다) */
  onReset?: () => void;
}

/** 폼 안에서 쓰는 스타일. 색상은 전부 index.css의 디자인 토큰(var)만 사용합니다. */
const FORM_STYLE = `
.search-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.search-form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.search-form__label {
  font-size: 13px;
  color: var(--text-muted);
}
.search-form__input,
.search-form__select {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  font-size: 15px;
  font-family: inherit;
  color: var(--text);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.search-form__input::placeholder {
  color: var(--text-muted);
}
.search-form__input:focus,
.search-form__select:focus {
  outline: 2px solid var(--primary);
  outline-offset: 1px;
}
.search-form__buttons {
  display: flex;
  gap: 8px;
}
.search-form__buttons .btn {
  flex: 1 1 0;
}

/* 화면이 넓어지면(태블릿·PC) 한 줄로 나란히 배치합니다. */
@media (min-width: 768px) {
  .search-form {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-end;
  }
  .search-form__field {
    flex: 1 1 150px;
  }
  .search-form__field--keyword {
    flex: 2 1 260px;
  }
  .search-form__buttons {
    flex: 0 0 auto;
  }
  .search-form__buttons .btn {
    flex: 0 0 auto;
    min-width: 92px;
  }
}
`;

export function SearchForm({
  keyword,
  platform,
  rating,
  onChange,
  onSubmit,
  onReset,
}: SearchFormProps) {
  /** 폼 제출: 페이지가 새로고침되지 않도록 preventDefault를 꼭 해 줍니다. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  /** 초기화: 부모가 처리 방법을 주면 그대로 쓰고, 없으면 입력칸만 비웁니다. */
  function handleReset() {
    if (onReset) {
      onReset();
      return;
    }
    onChange('keyword', '');
    onChange('platform', '전체');
    onChange('rating', '전체');
  }

  return (
    <>
      <style>{FORM_STYLE}</style>

      <form className="search-form" onSubmit={handleSubmit}>
        {/* 검색어 (개인정보가 아닌 '게임 이름'만 입력합니다) */}
        <div className="search-form__field search-form__field--keyword">
          <label className="search-form__label" htmlFor="search-keyword">
            검색어
          </label>
          <input
            id="search-keyword"
            className="search-form__input"
            type="search"
            name="keyword"
            autoComplete="off"
            placeholder="게임 이름을 입력하세요"
            value={keyword}
            onChange={(event) => onChange('keyword', event.target.value)}
          />
        </div>

        {/* 플랫폼 고르기 */}
        <div className="search-form__field">
          <label className="search-form__label" htmlFor="search-platform">
            플랫폼
          </label>
          <select
            id="search-platform"
            className="search-form__select"
            name="platform"
            value={platform}
            onChange={(event) => onChange('platform', event.target.value)}
          >
            {PLATFORM_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* 이용등급 고르기 */}
        <div className="search-form__field">
          <label className="search-form__label" htmlFor="search-rating">
            이용등급
          </label>
          <select
            id="search-rating"
            className="search-form__select"
            name="rating"
            value={rating}
            onChange={(event) => onChange('rating', event.target.value)}
          >
            {RATING_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* 버튼 두 개 */}
        <div className="search-form__buttons">
          <button type="submit" className="btn btn-primary">
            검색
          </button>
          <button type="button" className="btn" onClick={handleReset}>
            초기화
          </button>
        </div>
      </form>
    </>
  );
}
