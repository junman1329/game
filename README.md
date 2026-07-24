# 인기 게임 순위 (game-ranking)

공공데이터로 게임 목록을 불러오고, 방문자가 **로그인 없이 "추천" 투표**를 하면
그 표를 Supabase에 모아서 **우리만의 인기 게임 순위**를 보여주는 웹 서비스입니다.

고등학교 1학년 수행평가용 팀 프로젝트입니다. 이 문서만 그대로 따라 하면
설치 → 실행 → 배포까지 끝낼 수 있게 썼습니다.

---

## 목차

1. [프로젝트 소개](#1-프로젝트-소개)
2. [기술 스택](#2-기술-스택)
3. [Node.js LTS 설치 방법 (윈도우)](#3-nodejs-lts-설치-방법-윈도우)
4. [설치 및 실행](#4-설치-및-실행)
5. [폴더 구조 설명](#5-폴더-구조-설명)
6. [환경변수 설정 방법](#6-환경변수-설정-방법)
7. [Vercel 배포 방법](#7-vercel-배포-방법)
8. [팀 협업 규칙 요약](#8-팀-협업-규칙-요약)
9. [완료 기준 체크리스트](#9-완료-기준-체크리스트)
10. [자주 나는 오류와 해결법](#10-자주-나는-오류와-해결법)

---

## 1. 프로젝트 소개

### 무엇을 만드나요?

| 화면 | 주소(경로) | 하는 일 |
| --- | --- | --- |
| 홈 | `/` | 추천 수가 많은 순서대로 **인기 게임 TOP 순위**를 보여줍니다. 1·2·3위는 금·은·동 색 배지가 붙습니다. |
| 검색 | `/search` | 게임 이름으로 검색하고, 플랫폼(PC/모바일/콘솔/아케이드)과 이용등급으로 걸러서 봅니다. |
| 상세 | `/game/:id` | 게임 한 개의 자세한 정보를 보고, **"추천" 버튼**을 눌러 투표합니다. |
| 없는 주소 | 그 외 전부 | "페이지를 찾을 수 없어요" 안내를 보여줍니다. 흰 화면이 나오면 안 됩니다. |

### 데이터는 어디서 오나요?

- **게임 정보**: 게임물관리위원회(GRAC)의 공공데이터 API에서 가져옵니다.
  등급분류를 받은 게임의 이름 / 제작사 / 플랫폼 / 장르 / 이용등급 / 등급분류일이 들어 있습니다.
- **추천(투표) 수**: 우리가 만든 Supabase 데이터베이스의 `game_votes` 테이블에 쌓입니다.

### ⚠️ 중요한 기획 포인트 (발표할 때 꼭 말하세요)

공공데이터 API에는 **"인기도" 데이터가 아예 없습니다.**
다운로드 수, 동시접속자 수, 판매량, 평점 같은 필드가 존재하지 않습니다.
이 API는 "등급분류 심의 기록 데이터베이스"이기 때문입니다.

그래서 우리는 **인기 순위를 직접 정의**했습니다.

> **우리 서비스의 인기 순위 = 방문자들이 누른 "추천" 버튼의 개수 순위**

즉 공공데이터는 **게임 목록(재료)** 을 제공하고,
인기 순위는 **우리 서비스 방문자들이 직접 만드는 것**입니다.
이게 이 프로젝트의 핵심 아이디어입니다.

### 이 프로젝트가 일부러 안 만드는 것 (채점 기준)

| 안 만드는 것 | 이유 |
| --- | --- |
| 회원가입 / 로그인 / 인증 | 과제 규칙. `supabase.auth`를 아예 쓰지 않습니다. |
| 이름·전화번호·이메일·생년월일 입력칸 | 개인정보를 한 글자도 받지 않습니다. DB 컬럼에도 없습니다. |
| 수정 / 삭제 기능 | **조회 + 투표(insert)** 만 합니다. Supabase RLS에도 update·delete 정책을 만들지 않습니다. |
| 소스코드에 박아 넣은 API 키 / URL | 전부 `import.meta.env`로 읽습니다. |
| tailwind, MUI, styled-components 등 UI 라이브러리 | **순수 CSS만** 씁니다. |

> 중복 투표는 브라우저의 `localStorage`로 막습니다.
> 사람을 식별해서 막는 게 아니라 **"이 브라우저에서 이미 눌렀다"** 는 기록만 남기는 방식이라
> 개인정보를 전혀 쓰지 않습니다.

---

## 2. 기술 스택

| 구분 | 사용 기술 | 버전 |
| --- | --- | --- |
| 화면 만들기 | React | `^19.2.8` |
| 화면 만들기 | React DOM | `^19.2.8` |
| 타입 검사 | TypeScript | `^6.0.3` |
| 개발 서버 / 빌드 | Vite | `^8.1.5` |
| Vite용 React 플러그인 | @vitejs/plugin-react | `^6.0.4` |
| 페이지 이동(라우팅) | react-router-dom | `^7.18.1` |
| 데이터베이스 | @supabase/supabase-js | `^2.110.8` |
| 타입 정의 | @types/react | `^19.2.17` |
| 타입 정의 | @types/react-dom | `^19.2.3` |
| 디자인 | 순수 CSS (CSS 변수) | — |
| 배포 | Vercel | — |

**필요한 Node.js 버전: 최소 22.12.0 / 권장 Node 24 LTS**

왜 22.12.0 이상인가요?
Vite 8은 Node 20.19도 허용하지만, `@supabase/supabase-js` 2.110.8이 **Node 22 이상**을 요구합니다.
둘 다 만족하는 가장 낮은 버전이 22.12.0이라서 그렇습니다.
학교 컴퓨터에 Node 20이 깔려 있으면 설치할 때 `EBADENGINE` 경고가 뜹니다.

### 버전을 마음대로 바꾸면 안 되는 이유 (중요)

- `@vitejs/plugin-react` **6.x는 Vite 8 전용**입니다. Vite 7에 깔면 `ERESOLVE` 에러가 납니다.
  → 안전한 짝은 **[Vite 8 + plugin-react 6]** 하나뿐입니다. 섞지 마세요.
- `react-router-dom`은 **7.18.1이 마지막 버전**입니다. v8부터 이 패키지 자체가 사라졌습니다.
  → 인터넷 강의가 `Switch`, `useHistory`, `component={...}`를 쓰면 **옛날(v5) 문법**입니다.
  우리는 `Routes`, `useNavigate`, `element={<HomePage />}`를 씁니다.
- TypeScript는 일부러 최신 7.x가 아니라 **6.0.x**를 씁니다.
  TS 7은 여러 도구가 아직 안 맞고, `npm create vite`도 아직 TS 6을 깔아줍니다.

---

## 3. Node.js LTS 설치 방법 (윈도우)

Node.js가 없으면 아무것도 실행되지 않습니다. **가장 먼저** 설치하세요.

### 3-1. 이미 깔려 있는지 확인

**시작 버튼 → "cmd" 또는 "PowerShell" 검색 → 터미널을 열고** 아래를 입력합니다.

```
node -v
```

- `v24.x.x` 또는 `v22.12.0` 이상이 나오면 → **설치 완료. 4번으로 넘어가세요.**
- `v20.x.x`처럼 낮은 버전이 나오면 → 아래 순서대로 **새로 설치**하세요 (덮어쓰기됩니다).
- `'node'은(는) 내부 또는 외부 명령... 이 아닙니다` 가 나오면 → 아래 순서대로 설치하세요.

### 3-2. 설치 순서

1. 브라우저에서 **https://nodejs.org** 에 접속합니다.
2. 초록색 다운로드 버튼 중 **`LTS`** 라고 적힌 쪽을 누릅니다.
   (`Current`는 최신 실험 버전이라 수업에서는 쓰지 않습니다.)
3. 윈도우용 설치 파일 **`node-v24.x.x-x64.msi`** 가 다운로드됩니다.
   (`.msi`가 윈도우 설치 파일입니다. 64비트를 고르면 됩니다.)
4. 받은 `.msi` 파일을 **더블클릭**합니다.
5. 설치 창이 뜨면 순서대로 진행합니다.
   - `Next` → **`I accept the terms...` 체크** → `Next`
   - 설치 경로는 **그대로 두고** `Next`
   - 기능 선택 화면도 **그대로 두고** `Next`
     (여기 있는 `Add to PATH`가 반드시 켜져 있어야 터미널에서 `node` 명령이 먹습니다. 기본값이 켜짐입니다.)
   - "Tools for Native Modules" 화면이 나오면 **체크하지 말고** `Next` (안 써도 됩니다)
   - `Install` → 사용자 계정 컨트롤 창이 뜨면 `예`
6. `Finish`를 눌러 설치를 끝냅니다.

### 3-3. ⚠️ 반드시 새 터미널을 열어서 확인

설치 전에 열어 둔 터미널에서는 **절대 인식되지 않습니다.**
열려 있던 터미널을 **모두 닫고, 새로 여세요.** (VS Code도 껐다 켜세요.)

새 터미널에서:

```
node -v
```

```
npm -v
```

`node -v`가 `v22.12.0` 이상(권장 `v24.x.x`), `npm -v`가 `10.x.x` 이상이면 성공입니다.

> **그래도 `node`를 못 찾는다면?**
> 컴퓨터를 한 번 **재부팅**하세요. 대부분 해결됩니다.
> 그래도 안 되면 설치 파일을 다시 실행해 `Repair`를 눌러 보세요.

---

## 4. 설치 및 실행

터미널에서 **프로젝트 폴더로 이동**한 뒤 명령을 실행합니다.

### 4-1. 프로젝트 폴더로 이동

```
cd C:\Users\jangj\OneDrive\Desktop\프로그램\game-ranking
```

> 팁: 탐색기에서 `game-ranking` 폴더를 열고, 주소창에 `cmd`를 치고 Enter를 누르면
> 그 폴더에서 터미널이 바로 열립니다.

### 4-2. 패키지 설치 (처음 한 번, 그리고 package.json이 바뀔 때마다)

```
npm install
```

`node_modules` 폴더와 `package-lock.json` 파일이 생기면 성공입니다.
1~3분 정도 걸립니다. 경고(`warn`)는 무시해도 되지만, `ERR!`가 나오면 10번을 보세요.

### 4-3. 개발 서버 실행

```
npm run dev
```

터미널에 `Local: http://localhost:5173/` 같은 주소가 뜹니다.
**Ctrl 키를 누른 채 주소를 클릭**하거나, 브라우저 주소창에 직접 붙여 넣으세요.

코드를 저장하면 브라우저가 **자동으로 새로고침**됩니다.
서버를 끄려면 터미널에서 **Ctrl + C**를 누릅니다.

### 4-4. 타입 검사 + 빌드 (제출 전 필수)

```
npm run build
```

`tsc -b && vite build`가 순서대로 돌아갑니다.
타입 에러가 하나라도 있으면 여기서 멈추므로, **제출 전에 반드시 한 번 돌려 보세요.**
성공하면 `dist` 폴더가 생깁니다.

### 4-5. 빌드 결과 미리보기

```
npm run preview
```

실제 배포된 것과 똑같은 상태를 로컬에서 확인합니다.
`npm run build`를 먼저 해야 동작합니다.

---

## 5. 폴더 구조 설명

```
game-ranking/
├── public/                      정적 파일 폴더 (지금은 비어 있습니다)
├── src/                         우리가 실제로 코드를 쓰는 곳
│   ├── components/              여러 화면에서 재사용하는 조각 부품
│   │   ├── Header.tsx           맨 위 헤더 + 메뉴
│   │   ├── RankCard.tsx         순위 목록의 카드 한 장
│   │   ├── ResultCard.tsx       검색 결과의 카드 한 장
│   │   ├── SearchForm.tsx       검색어 + 플랫폼 + 등급 입력 폼
│   │   └── VoteButton.tsx       추천(투표) 버튼
│   ├── pages/                   주소 하나당 화면 하나
│   │   ├── HomePage.tsx         "/"        인기 순위 TOP 20
│   │   ├── SearchPage.tsx       "/search"  게임 검색 + 더 보기
│   │   └── DetailPage.tsx       "/game/:id" 게임 상세 + 추천
│   ├── services/                데이터를 가져오는 코드 (화면 없음)
│   │   ├── publicDataApi.ts     공공데이터(GRAC) 호출 + 샘플 대체
│   │   ├── mockGames.ts         샘플 게임 26개
│   │   ├── supabase.ts          Supabase 클라이언트 (키 없으면 null)
│   │   └── voteApi.ts           추천 저장·조회 (Supabase / localStorage)
│   ├── types/                   타입(데이터 모양) 정의
│   │   └── publicData.ts        Game, RankedGame, ApiResult, GameQuery 등
│   ├── App.tsx                  라우팅 담당 — 리더만 수정
│   ├── main.tsx                 앱의 시작점
│   ├── index.css                디자인 토큰 + 공용 CSS
│   └── vite-env.d.ts            환경변수 타입 정의
├── supabase/
│   └── schema.sql               데이터베이스 테이블 만드는 SQL
├── docs/                        팀 문서
├── .env.example                 환경변수 예시 (진짜 키는 절대 적지 않음)
├── .env.local                   비밀 값 (직접 만드는 파일, GitHub에 올리지 않음)
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json                (옵션 없음! 아래 설명 참고)
├── tsconfig.app.json            src/ 용 실제 타입 설정
├── tsconfig.node.json           vite.config.ts 용 설정
├── vercel.json                  배포할 때 새로고침 404를 막는 설정
└── vite.config.ts
```

### 각 폴더가 하는 일

#### `public/`
빌드해도 **그대로 복사되는** 파일을 두는 곳입니다.
파비콘(`favicon.ico`) 같은 것을 넣습니다. 코드에서는 `/파일이름`으로 씁니다.

#### `src/components/` — 재사용 부품
여러 화면에서 **똑같이 쓰이는 조각**입니다. 예를 들면:
- `GameCard.tsx` — 게임 한 개를 카드 모양으로 그리는 부품
- `RankBadge.tsx` — 1·2·3위 금·은·동 배지
- `Loading.tsx` / `ErrorBox.tsx` / `EmptyState.tsx` — 로딩 중 / 에러 / 결과 없음 표시

> 이걸 왜 나누나요? 홈과 검색 두 화면에서 게임 카드를 똑같이 쓰는데,
> 복붙해 두면 디자인을 고칠 때 **두 군데를 다 고쳐야** 하고 하나를 빼먹게 됩니다.

#### `src/pages/` — 화면 한 장
주소 하나에 파일 하나가 대응됩니다.
- `HomePage.tsx` → `/`
- `SearchPage.tsx` → `/search`
- `DetailPage.tsx` → `/game/:id`

#### `src/services/` — 데이터 담당 (화면이 없는 코드)
"어디서 데이터를 가져오는가"를 여기에 **몰아 둡니다.**
- `publicDataApi.ts` — 공공데이터 API 호출 + XML 파싱 + 실패 시 목업으로 폴백
- `mockGames.ts` — 키가 없거나 API가 죽었을 때 쓰는 **샘플 게임 26개**
- `supabase.ts` — Supabase 접속 준비 (환경변수 없으면 `null`)
- `voteApi.ts` — 투표 수 읽기 / 투표하기 / 중복 투표 확인

> 화면 파일에서 `fetch`를 직접 부르지 않는 게 핵심입니다.
> API 주소가 바뀌면 `services` 폴더만 고치면 되고, 화면 코드는 건드릴 필요가 없습니다.

#### `src/types/` — 데이터 모양 약속
`publicData.ts` 안에 `Game`, `RankedGame`, `ApiResult<T>`, `GameQuery` 같은
**타입(설계도)** 이 들어 있습니다.
팀원 전체가 이 파일 하나를 보고 "게임 데이터는 이렇게 생겼다"고 약속하는 것이라
**임의로 바꾸면 다른 사람 코드가 전부 깨집니다.**

#### `src/App.tsx` — 🚨 리더 전용
어떤 주소에 어떤 화면을 보여줄지 정하는 파일입니다.
**모든 사람이 건드리게 되는 파일**이라 충돌이 제일 많이 납니다.
그래서 **리더만** 수정합니다. 다른 사람은 절대 열지 마세요.

#### `src/index.css` — 색과 공용 스타일
`:root`에 **디자인 토큰**(색·둥근모서리·그림자)이 CSS 변수로 정의돼 있습니다.
다른 파일에서는 **반드시 이 변수만** 씁니다. 색을 직접 쓰면 안 됩니다.

```css
/* 좋은 예 */
.my-box { background: var(--surface); color: var(--text); }

/* 나쁜 예 — 색상 하드코딩 금지 */
.my-box { background: #181b23; color: #eef1f6; }
```

공용 클래스 `.container`, `.btn`, `.btn-primary`, `.card`, `.badge`,
`.skeleton`, `.empty`, `.error-box`도 여기 정의돼 있으니 가져다 쓰세요.

#### `supabase/schema.sql`
Supabase의 SQL Editor에 **복사-붙여넣기**해서 실행하는 파일입니다.
`game_votes` 테이블을 만들고 RLS(보안 규칙)를 켭니다. 자세한 건 `docs/공공데이터-Supabase-설정.md`에 있습니다.

### ⚠️ tsconfig가 3개인 이유 (제일 많이 헤매는 부분)

루트의 `tsconfig.json`에는 **설정이 하나도 없습니다.** 이렇게만 생겼습니다.

```json
{ "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }] }
```

실제 설정은 **`tsconfig.app.json`(우리 `src/` 코드용)** 과
**`tsconfig.node.json`(`vite.config.ts`용)** 에 나뉘어 들어 있습니다.

> 그래서 `strict`나 `paths` 같은 옵션을 루트 `tsconfig.json`에 적으면 **아무 효과가 없습니다.**
> 반드시 **`tsconfig.app.json`** 에 넣으세요.

또 템플릿에 켜져 있는 두 옵션이 코드를 막을 수 있습니다.

| 옵션 | 막히는 것 | 해결 |
| --- | --- | --- |
| `erasableSyntaxOnly: true` | `enum`, `constructor(private x: string)` | `enum` 대신 `as const` 객체를 쓰세요 |
| `verbatimModuleSyntax: true` | `import { Game } from './types/publicData'` | 타입은 **`import type { Game } from ...`** 로 쓰세요 |

두 번째는 정말 자주 터집니다. **타입을 가져올 땐 무조건 `import type`** 이라고 외우세요.

---

## 6. 환경변수 설정 방법

### 환경변수가 뭔가요?

API 키나 데이터베이스 주소처럼 **소스코드에 직접 쓰면 안 되는 값**을
따로 파일에 빼 두고 코드에서 불러 쓰는 것입니다.
GitHub에 코드를 올려도 이 파일은 안 올라가므로 비밀이 지켜집니다.

### 6-1. `.env.local` 파일 만들기

프로젝트 **최상위 폴더**(`package.json`이 있는 그 폴더)에
`.env.local`이라는 이름의 파일을 만듭니다.

> 파일 이름이 점(`.`)으로 시작합니다. 윈도우 탐색기에서 만들기 어려우면
> VS Code에서 **새 파일** 버튼을 누르고 `.env.local`을 그대로 입력하세요.

내용:

```
VITE_PUBLIC_DATA_API_KEY=여기에_발급받은_키
VITE_PUBLIC_DATA_BASE_URL=https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game
VITE_SUPABASE_URL=https://여기에_프로젝트주소.supabase.co
VITE_SUPABASE_ANON_KEY=여기에_anon_key
```

각 값이 어디서 오는지는 **`docs/공공데이터-Supabase-설정.md`** 에 그림 없이도 따라갈 수 있게 정리해 두었습니다.

### 6-2. 네 개 규칙

1. **`VITE_`로 시작해야 합니다.** Vite는 `VITE_`가 붙은 것만 브라우저로 넘겨줍니다.
   `SUPABASE_URL`처럼 쓰면 `undefined`가 됩니다.
2. **읽을 때는 `import.meta.env`** 를 씁니다. `process.env`는 브라우저에서 동작하지 않습니다.
   ```ts
   const key = import.meta.env.VITE_PUBLIC_DATA_API_KEY ?? '';
   ```
3. **값을 바꾸면 개발 서버를 껐다가(Ctrl+C) 다시 켜야** 반영됩니다.
4. **`.env.local`은 절대 GitHub에 올리지 않습니다.** `.gitignore`에 반드시 들어 있어야 합니다.

### 6-3. 값이 하나도 없어도 앱은 돌아갑니다

이 프로젝트는 **환경변수가 전부 비어 있어도 흰 화면이 나오지 않도록** 만들어졌습니다.

| 상황 | 앱의 동작 |
| --- | --- |
| `VITE_PUBLIC_DATA_API_KEY`가 비어 있음 | `MOCK_GAMES` 샘플 26개를 보여주고 "샘플 데이터입니다" 안내 |
| API 호출이 실패함 (네트워크·일일 한도 초과 등) | 에러를 잡아서 샘플로 되돌리고 한국어 이유를 안내 |
| Supabase 환경변수가 비어 있음 | 투표를 `localStorage`에만 저장하고 "샘플 모드"라고 안내 |

그래서 **아무것도 설정하지 않은 팀원도 `npm install` → `npm run dev`만으로 화면을 볼 수 있습니다.**

> **참고**: 조사 결과 GRAC 공공데이터 API는 원래 **인증키가 필요 없습니다.**
> (`https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game?op=game&display=5&pageno=1`
> 를 브라우저 주소창에 넣으면 키 없이도 XML이 나옵니다.)
> 그래서 우리 코드에서 `VITE_PUBLIC_DATA_API_KEY`는 **"실제 API를 쓸지 샘플을 쓸지 정하는 스위치"** 역할을 합니다.
> 수행평가에 "공공데이터 활용신청 완료" 근거를 남기려면 포털에서 신청해 발급받은 키를 넣으면 되고,
> 신청 전이라면 임시로 아무 글자나 넣어도 실제 API가 호출됩니다.

---

## 7. Vercel 배포 방법

Vercel은 GitHub에 올린 코드를 **자동으로 빌드해서 인터넷 주소로 만들어 주는** 무료 서비스입니다.

### 7-1. 준비물

- GitHub 계정
- 이 프로젝트가 GitHub 저장소(repository)에 올라가 있을 것
- `npm run build`가 **에러 없이 성공**할 것 (실패하면 Vercel에서도 똑같이 실패합니다)

### 7-2. 배포 순서

1. **https://vercel.com** 접속 → `Sign Up` → **`Continue with GitHub`** 으로 가입합니다.
   (이메일·비밀번호를 따로 만들지 말고 GitHub 연동이 편합니다.)
2. 로그인 후 **`Add New...` → `Project`** 를 누릅니다.
3. `Import Git Repository` 목록에서 **`game-ranking`** 저장소를 찾아 **`Import`** 를 누릅니다.
   - 목록에 안 보이면 `Adjust GitHub App Permissions`를 눌러 저장소 접근을 허용하세요.
4. 설정 화면이 나옵니다. **대부분 자동으로 채워집니다.** 아래만 확인하세요.

   | 항목 | 값 |
   | --- | --- |
   | Framework Preset | `Vite` |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Install Command | `npm install` |

5. **`Environment Variables`** 를 펼쳐서 `.env.local`에 있는 **4개를 하나씩 그대로** 추가합니다.
   - `VITE_PUBLIC_DATA_API_KEY`
   - `VITE_PUBLIC_DATA_BASE_URL`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

   > 🚨 여기에 넣는 Supabase 키는 반드시 **`anon` (publishable) 키**여야 합니다.
   > **`service_role` 키는 절대 넣지 마세요.** 빌드 결과물에 그대로 노출됩니다.

6. **`Deploy`** 를 누릅니다. 1~3분 기다리면 축하 화면과 함께
   `https://game-ranking-xxxx.vercel.app` 같은 주소가 생깁니다.

### 7-3. 배포 후 확인

- 휴대폰으로 그 주소에 접속해 봅니다. (360px 폭에서도 깨지면 안 됩니다.)
- `/` `/search` `/game/아무거나` 를 직접 주소창에 쳐 봅니다.
- **주소 직접 입력 시 404가 뜬다면** SPA 라우팅 설정이 필요합니다.
  프로젝트 루트에 `vercel.json`을 만들고 아래를 넣은 뒤 다시 푸시하세요.
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```

### 7-4. 다시 배포하기

`main` 브랜치에 새 커밋이 들어오면 **Vercel이 알아서 다시 배포**합니다.
따로 누를 버튼이 없습니다.

환경변수를 나중에 바꿨다면 반드시
**Vercel 대시보드 → Deployments → 맨 위 배포 → `⋯` → `Redeploy`** 를 눌러야 반영됩니다.
(환경변수는 빌드할 때 코드에 박히기 때문입니다.)

---

## 8. 팀 협업 규칙 요약

> 자세한 담당 파일과 작업 목록은 **`docs/팀-작업분배.md`** 를 보세요.

### 8-1. 브랜치 규칙

**`main` 브랜치에 직접 푸시하는 것은 금지입니다.**
반드시 자기 브랜치를 만들어 작업하고, PR(Pull Request)로 합칩니다.

| 브랜치 | 담당 |
| --- | --- |
| `main` | 완성된 코드만. 여기서 Vercel이 자동 배포됩니다. |
| `feature/main-page` | 리더 — 홈 화면, App.tsx, 공용 CSS |
| `feature/search` | 화면 담당 — 검색 화면, 재사용 부품 |
| `feature/public-api` | 기능 담당 — 공공데이터 API, 목업 |
| `feature/supabase` | 데이터 담당 — Supabase, 투표 |
| `fix/mobile-layout` | 테스트/발표 담당 — 모바일 레이아웃 점검, 문서 |

새 브랜치를 만들고 이동하는 명령:

```
git switch -c feature/search
```

### 8-2. 커밋 메시지 접두어

커밋 메시지는 **`접두어: 무엇을 했는지 한국어로`** 형식으로 씁니다.

| 접두어 | 언제 쓰나 | 예시 |
| --- | --- | --- |
| `feat` | 새 기능을 추가했을 때 | `feat: 게임 검색 화면 기본 틀 추가` |
| `fix` | 버그를 고쳤을 때 | `fix: 검색 결과 없을 때 흰 화면 나오는 문제 수정` |
| `style` | 화면/CSS만 바꿨을 때 (기능 변화 없음) | `style: 모바일에서 카드 여백 조정` |
| `docs` | 문서만 바꿨을 때 | `docs: README에 배포 방법 추가` |

커밋 명령:

```
git commit -m "feat: 추천 버튼 클릭 시 투표 저장 기능 추가"
```

### 8-3. 절대 규칙 5가지

1. **`main`에 직접 푸시 금지.** 항상 브랜치 → PR.
2. **PR 필수.** 아무리 작은 변경도 PR로 올리고, 최소 1명이 확인한 뒤 합칩니다.
3. **전원 커밋.** 5명 모두 자기 이름으로 커밋 기록이 남아야 합니다. (평가 항목입니다.)
   한 사람이 몰아서 올리면 나머지는 기여 기록이 0이 됩니다.
4. **같은 파일 동시 수정 금지.** 꼭 필요하면 단톡방에 "OO 파일 지금 만질게" 라고 먼저 말합니다.
5. **`App.tsx`는 리더 전용.** 새 페이지를 추가하고 싶으면 리더에게 요청하세요.

### 8-4. 매일 작업 시작 전 루틴

내 브랜치를 최신 `main` 위에 올려 두면 충돌이 확 줄어듭니다.

```
git switch main
```

```
git pull origin main
```

```
git switch feature/내브랜치
```

```
git merge main
```

---

## 9. 완료 기준 체크리스트

제출 전에 팀 전원이 하나씩 직접 확인하고 체크하세요.

- [ ] **1. 실행이 된다** — `npm install` 후 `npm run dev`로 에러 없이 켜지고 홈 화면이 보인다.
- [ ] **2. 빌드가 된다** — `npm run build`가 타입 에러 없이 성공하고 `dist` 폴더가 생긴다.
- [ ] **3. 4개 화면이 전부 동작한다** — `/`, `/search`, `/game/:id`, 그리고 이상한 주소에서 안내 문구가 뜬다.
- [ ] **4. 공공데이터가 연결된다** — 실제 API에서 게임 목록을 불러오고, 실패하면 샘플로 자동 전환된다.
- [ ] **5. 투표가 저장된다** — 추천 버튼을 누르면 Supabase `game_votes`에 행이 쌓이고, 홈 순위가 바뀐다.
- [ ] **6. 중복 투표가 막힌다** — 같은 게임에 두 번 누르면 "이미 추천했어요" 안내가 뜬다.
- [ ] **7. 세 가지 상태가 다 보인다** — 로딩 중 / 에러 / 결과 없음이 각각 화면에 한국어로 표시된다. **흰 화면이 없다.**
- [ ] **8. 모바일에서 안 깨진다** — 브라우저 개발자도구를 **360px** 폭으로 줄여도 가로 스크롤이 안 생기고 글자가 안 잘린다.
- [ ] **9. 규칙을 안 어겼다** — 로그인 코드 없음 / 개인정보 입력칸 없음 / 수정·삭제 기능 없음 / 소스코드에 키 하드코딩 없음 / 외부 UI 라이브러리 없음 / 색상 하드코딩 없음.
- [ ] **10. 배포와 기록이 끝났다** — Vercel 주소가 살아 있고, `.env.local`은 GitHub에 없으며, 팀원 5명 모두 커밋 기록이 남아 있다.

---

## 10. 자주 나는 오류와 해결법

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| `'node'은(는) 내부 또는 외부 명령...` | Node 미설치 또는 터미널을 안 껐다 켬 | 3번 참고. 터미널 닫고 새로 열기 → 안 되면 재부팅 |
| `npm ERR! ERESOLVE could not resolve` | Vite와 plugin-react 메이저 버전이 안 맞음 | `package.json`에서 vite `^8.x` + plugin-react `^6.x` 짝을 확인 |
| `npm WARN EBADENGINE` | Node 버전이 22.12.0보다 낮음 | Node 24 LTS로 다시 설치 |
| 화면이 **완전히 하얗다** | JS 실행 중 에러 발생 | F12 → `Console` 탭에서 빨간 글씨를 읽고, 그 파일을 확인 |
| `import.meta.env.VITE_XXX`가 `undefined` | 이름에 `VITE_` 없음 / 서버 재시작 안 함 | 이름 확인 후 Ctrl+C → `npm run dev` 다시 실행 |
| `'Game' is a type and must be imported using a type-only import` | `verbatimModuleSyntax` 옵션 | `import type { Game } from '...'` 으로 고치기 |
| `Cannot find module './types/publicData'` | 파일 경로 오타 / 아직 그 파일이 없음 | 경로 대소문자까지 정확히 확인 |
| 개발 중 Supabase 요청이 **두 번** 나감 | React StrictMode의 정상 동작 | 버그 아님. 배포본에서는 한 번만 나갑니다 |
| API가 갑자기 데이터를 안 줌 (`error_code 0020`) | GRAC **1일 1,000회 호출 제한** 초과 | 다음 날까지 기다리거나 샘플 모드로 개발. 결과를 캐싱하도록 만들기 |
| 새로고침하면 404 | Vercel SPA 라우팅 설정 없음 | 7-3의 `vercel.json` 추가 |

### 도움을 요청할 때는 이렇게

"안 돼요" 대신 **아래 3개를 같이** 보내세요. 훨씬 빨리 해결됩니다.

1. 어떤 명령을 실행했는지
2. 터미널 또는 F12 콘솔에 나온 **빨간 글씨 전체**
3. 마지막으로 고친 파일 이름

---

## 참고 문서

- **`docs/팀-작업분배.md`** — 누가 어떤 파일을 맡는지, 작업 체크리스트
- **`docs/공공데이터-Supabase-설정.md`** — API 신청, DB 만들기, 키 관리
- **`supabase/schema.sql`** — 데이터베이스 테이블 정의
