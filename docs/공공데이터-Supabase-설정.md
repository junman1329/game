# 공공데이터 · Supabase 설정 가이드

이 문서 하나만 순서대로 따라 하면 **게임 데이터 불러오기 + 투표 저장 + 배포**까지 전부 연결됩니다.
컴퓨터를 처음 만지는 사람 기준으로 썼으니 **건너뛰지 말고 위에서부터** 하세요.

---

## 목차

- [0. 먼저 알아둘 것](#0-먼저-알아둘-것)
- [1. 공공데이터 API 설정](#1-공공데이터-api-설정)
- [2. Supabase 설정](#2-supabase-설정)
- [3. Vercel 환경변수 등록](#3-vercel-환경변수-등록)
- [4. 🚨 API 키를 절대 올리면 안 되는 이유와 대처법](#4--api-키를-절대-올리면-안-되는-이유와-대처법)
- [5. 최종 확인 체크리스트](#5-최종-확인-체크리스트)

---

## 0. 먼저 알아둘 것

우리가 채워야 할 환경변수는 **4개**입니다.

| 환경변수 이름 | 어디서 얻나 | 없으면? |
| --- | --- | --- |
| `VITE_PUBLIC_DATA_API_KEY` | 공공데이터포털 (1장) | 샘플 게임 26개로 동작 |
| `VITE_PUBLIC_DATA_BASE_URL` | 이미 조사 완료 (그냥 복붙) | 기본값이 코드에 있음 |
| `VITE_SUPABASE_URL` | Supabase 대시보드 (2장) | 투표가 내 브라우저에만 저장 |
| `VITE_SUPABASE_ANON_KEY` | Supabase 대시보드 (2장) | 투표가 내 브라우저에만 저장 |

> **핵심**: 4개가 전부 비어 있어도 **앱은 정상적으로 켜집니다.**
> 그러니 설정이 막혀도 개발은 계속할 수 있습니다. 겁먹지 마세요.

이 값들은 전부 프로젝트 루트의 **`.env.local`** 파일 한 곳에 모입니다.
최종 모습은 이렇습니다.

```
VITE_PUBLIC_DATA_API_KEY=abcd1234여기에실제키
VITE_PUBLIC_DATA_BASE_URL=https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game
VITE_SUPABASE_URL=https://abcdefghijk.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5...아주긴문자열
```

⚠️ 값 주위에 **따옴표를 넣지 마세요.** `=` 양옆에 **띄어쓰기도 넣지 마세요.**

```
VITE_SUPABASE_URL = "https://..."   ← ❌ 틀림
VITE_SUPABASE_URL=https://...       ← ⭕ 맞음
```

---

## 1. 공공데이터 API 설정

### 1-0. 🎉 좋은 소식부터: 이 API는 인증키가 없어도 됩니다

우리가 쓰는 API는 **게임물관리위원회(GRAC)의 "등급분류 게임물 검색 오픈API"** 입니다.
(공공데이터포털 데이터번호 **15120667**)

조사 결과 **이 API는 인증키를 아예 받지 않습니다.** 실제로 확인했습니다.
아래 주소를 **브라우저 주소창에 그대로 붙여넣어 보세요.** 지금 바로 XML이 나옵니다.

```
https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game?op=game&display=5&pageno=1
```

게임 5개가 XML로 보이면 성공입니다. **키 발급 승인을 기다릴 필요가 없다는 뜻입니다.**
이게 이 API를 고른 가장 큰 이유입니다.

> **그런데 왜 `VITE_PUBLIC_DATA_API_KEY`가 있나요?**
> 우리 코드에서는 이 값을 **"진짜 API를 쓸지, 샘플 데이터를 쓸지 정하는 스위치"** 로 씁니다.
> - 비어 있으면 → 샘플(목업) 26개
> - 뭐라도 채워져 있으면 → 진짜 공공데이터 API 호출
>
> 그리고 수행평가에 **"공공데이터 활용신청을 완료했다"** 는 근거를 남기려면
> 아래 1-1을 따라 실제로 신청해서 받은 키를 넣는 게 좋습니다.
> (GRAC 서버는 그 키를 무시하지만, **신청 화면 캡처가 평가 자료가 됩니다.**)

### 1-1. 공공데이터포털 회원가입

1. **https://www.data.go.kr** 에 접속합니다.
2. 오른쪽 위 **`회원가입`** 클릭 → **`일반회원`** 선택.
3. 약관 동의 → **이메일 인증** → **휴대폰 본인확인** 순서로 진행합니다.
   > ⚠️ **만 14세 미만이면 법정대리인(부모님) 동의가 필요합니다.**
   > 고1이면 대부분 만 14세 이상이라 혼자 가입할 수 있습니다.
   > 만약 안 되면 **선생님 계정으로 신청한 키를 팀이 공유**받는 방법도 있습니다.
4. 아이디·비밀번호를 정하고 가입을 끝냅니다.

### 1-2. API 활용신청

1. 로그인한 상태에서 아래 주소로 바로 이동합니다.
   ```
   https://www.data.go.kr/data/15120667/openapi.do
   ```
   > 페이지가 안 열리거나 데이터 번호가 바뀌었으면,
   > 포털 검색창에 **"게임물관리위원회 게임 정보"** 또는 **"등급분류 게임물 검색"** 을 검색해서 찾으세요.
   > (공공데이터포털은 가끔 주소를 바꿉니다. 그럴 땐 직접 검색하는 게 확실합니다.)
2. 페이지 오른쪽 위의 **`활용신청`** 버튼을 클릭합니다.
3. 신청 양식을 채웁니다.
   | 항목 | 이렇게 쓰세요 |
   | --- | --- |
   | 활용목적 | **웹 사이트 개발** (또는 앱 개발) |
   | 상세 활용 내용 | `학교 수행평가용 게임 정보 조회 웹 서비스 제작` |
   | 라이선스 표시 동의 | **체크** |
4. **`신청`** 을 누릅니다.
5. **승인 확인**: 상단 **`마이페이지` → `데이터활용` → `Open API` → `활용신청 현황`**
   - 공공데이터포털의 오픈API는 대부분 **자동승인**입니다.
   - 보통 **즉시~1시간**, 늦어도 영업일 기준 1~2일이면 상태가 **`승인`** 으로 바뀝니다.

   > 📸 **이 승인 화면을 캡처해서 발표 자료에 넣으세요.** 평가 근거가 됩니다.

### 1-3. 키 확인

1. `활용신청 현황`에서 승인된 **API 이름을 클릭**합니다.
2. 상세 화면에 **`일반 인증키(Encoding)`** 와 **`일반 인증키(Decoding)`** 두 개가 보입니다.
3. 둘 중 **`Decoding` 키**를 복사하세요.
   - `Encoding` 키는 `%2B`, `%3D` 같은 이상한 글자가 섞여 있습니다.
   - 자바스크립트로 주소를 만들 때는 Decoding 키가 사고가 적습니다.

> 다시 말하지만 **GRAC 서버는 이 키를 검사하지 않습니다.**
> 키가 안 나오거나 승인이 늦어도 **개발은 그냥 진행하세요.**

### 1-4. `.env.local`에 넣기

프로젝트 루트(= `package.json`이 있는 폴더)에 **`.env.local`** 파일을 만들고 아래 두 줄을 넣습니다.

```
VITE_PUBLIC_DATA_API_KEY=여기에_복사한_Decoding_키
VITE_PUBLIC_DATA_BASE_URL=https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game
```

> **키 발급이 아직 안 됐다면?**
> `VITE_PUBLIC_DATA_API_KEY=temp` 처럼 아무 글자나 넣어도 실제 API가 호출됩니다.
> 진짜로 샘플 데이터만 보고 싶으면 이 줄을 비우거나 지우면 됩니다.

**개발 서버를 껐다 켜세요.** (`Ctrl + C` → `npm run dev`)
환경변수는 서버가 켜질 때 한 번만 읽히므로, 안 그러면 반영되지 않습니다.

### 1-5. 이 API에 대해 알아둘 것 (기능 담당은 필독)

#### 요청 파라미터

| 이름 | 필수 | 뜻 |
| --- | --- | --- |
| `op` | ✅ | 고정값 `game` |
| `display` | ✅ | 한 번에 받을 개수. **최대 1000**. 1001 이상이면 `error_code 0013` |
| `pageno` | ✅ | 페이지 번호 (1부터) |
| `gametitle` | ❌ | 게임 이름 부분검색. **한글은 `encodeURIComponent()` 필수** |
| `entname` | ❌ | 회사명 검색 (예: 넥슨, 넷마블) |
| `rateno` | ❌ | 등급분류번호로 단건 검색 |
| `startdate` / `enddate` | ❌ | 기간 검색 (`yyyy-mm-dd`) |

`display`나 `pageno`를 빼먹으면 `error_code 0011`이 옵니다.

#### 응답에서 우리 `Game` 타입으로 옮기기

| API 필드 | 우리 `Game` 필드 |
| --- | --- |
| `rateno` | `id` (빈 문자열인 경우가 있으니 대비책 필요) |
| `gametitle` | `title` |
| `entname` | `publisher` |
| `platform` | `platform` (`PC/온라인 게임`, `모바일 게임`, `아케이드 게임` 등) |
| `genre` | `genre` |
| `givenrate` | `rating` (전체이용가/12세/15세/청소년이용불가/등급거부/등급취소) |
| `rateddate` | `releaseDate` |
| `summary` | `summary` (**빈 값이 아주 많음**, `trim()` 권장) |

#### 🚨 함정 4가지

1. **JSON이 아니라 XML입니다.** `Accept: application/json`을 보내도 XML이 옵니다.
   ```ts
   const xml = new DOMParser().parseFromString(await res.text(), 'application/xml');
   const items = [...xml.querySelectorAll('item')];
   ```
2. **오류일 때 루트 태그가 바뀝니다.** 정상은 `<result>`, 오류는 `<error>` 안에 `<message>`와 `<error_code>`.
   → **파싱 전에 루트 태그를 먼저 확인**하세요.
3. **`cancelstatus`는 문자열 `'True'`/`'False'`입니다.**
   `Boolean('False')`는 `true`가 됩니다. 반드시 `=== 'True'`로 비교하세요.
4. **1일 1,000회 호출 제한**이 있습니다. 초과하면 `error_code 0020`.
   인증키가 없으니 **IP 기준**일 가능성이 큽니다. 즉 **학교 와이파이를 쓰는 팀 전체가 한 덩어리**로 셀 수 있습니다.
   → 페이지를 열 때마다 호출하지 말고, `display=1000`으로 한 번 받아 **`localStorage`에 캐싱**하세요.

#### CORS는 문제없습니다

응답 헤더에 `Access-Control-Allow-Origin: *`가 들어 있고 HTTPS도 정상 지원합니다.
그래서 **브라우저에서 `fetch`로 바로 호출**할 수 있고, 프록시 서버가 필요 없습니다.

---

## 2. Supabase 설정

Supabase는 **무료로 쓸 수 있는 온라인 데이터베이스**입니다.
우리는 여기에 **추천 표만** 저장합니다.

### 2-1. 프로젝트 만들기

1. **https://supabase.com** 접속 → 오른쪽 위 **`Start your project`** 클릭.
2. **`Continue with GitHub`** 로 로그인합니다. (GitHub 계정을 이미 만들었으니 그게 편합니다.)
3. 처음이면 조직(Organization)을 만들라고 합니다.
   - Name: `game-ranking-team` (아무거나)
   - Plan: **`Free`** 선택
4. **`New project`** 를 누르고 채웁니다.

   | 항목 | 값 |
   | --- | --- |
   | Name | `game-ranking` |
   | Database Password | **자동 생성 버튼**을 누르고 그대로 사용 |
   | Region | **`Northeast Asia (Seoul)`** — 한국에서 제일 빠릅니다 |
   | Plan | `Free` |

   > ⚠️ **Database Password는 우리 코드에서 쓰지 않습니다.**
   > 그래도 어딘가 안전하게 적어 두세요. 절대 GitHub나 단톡방에 올리지 마세요.

5. **`Create new project`** 클릭 → 준비되는 데 **1~2분** 걸립니다. 기다리세요.

### 2-2. 테이블 만들기 (SQL 붙여넣기)

1. 왼쪽 메뉴에서 **`SQL Editor`** (종이에 `>_` 모양 아이콘)를 클릭합니다.
2. **`New query`** 를 누릅니다.
3. 프로젝트의 **`supabase/schema.sql`** 파일을 열어 **내용 전체를 복사**해서 붙여넣습니다.
4. 오른쪽 아래 **`Run`** 버튼(또는 `Ctrl + Enter`)을 누릅니다.
5. 아래에 **`Success. No rows returned`** 가 나오면 성공입니다.

`schema.sql`이 하는 일:

```sql
create table if not exists game_votes (
  id bigint generated always as identity primary key,
  game_id text not null,
  game_title text not null,
  created_at timestamptz not null default now()
);
```

| 컬럼 | 뜻 |
| --- | --- |
| `id` | 표 하나하나의 번호. 자동으로 1씩 늘어납니다 |
| `game_id` | 어떤 게임에 투표했는지 (공공데이터의 등급분류번호) |
| `game_title` | 게임 이름 (나중에 보기 편하려고 같이 저장) |
| `created_at` | 언제 눌렀는지. 자동으로 채워집니다 |

> 🚨 **여기에 이름·이메일·전화번호·IP 컬럼은 절대 없습니다.**
> 개인정보를 한 글자도 저장하지 않는 것이 이 프로젝트의 규칙입니다.
> `schema.sql`에 컬럼을 함부로 추가하지 마세요.

### 2-3. 보안 규칙(RLS) 확인

`schema.sql`에는 RLS(Row Level Security) 설정도 들어 있습니다. 아주 중요합니다.

| 동작 | 허용? | 이유 |
| --- | --- | --- |
| **select** (읽기) | ⭕ 허용 | 순위를 보여주려면 표를 읽어야 함 |
| **insert** (추가) | ⭕ 허용 | 추천 버튼을 누르면 표가 하나 추가돼야 함 |
| **update** (수정) | ❌ 정책 없음 | 과제 규칙: 수정 기능 금지 |
| **delete** (삭제) | ❌ 정책 없음 | 과제 규칙: 삭제 기능 금지 |

Supabase는 **정책이 없으면 그 동작을 아예 막습니다.**
그래서 update·delete 정책을 안 만드는 것만으로 **아무도 데이터를 고치거나 지울 수 없습니다.**

**확인 방법**: 왼쪽 메뉴 **`Authentication` → `Policies`** 에서 `game_votes`를 찾으세요.
정책이 2개(select, insert)만 있고, 테이블 이름 옆에 **`RLS enabled`** 라고 떠 있어야 합니다.

> 🚨 **RLS를 안 켜면 anon 키만으로 테이블 전체를 지울 수도 있습니다.**
> 우리 키는 브라우저 코드 안에 들어 있어서 누구나 볼 수 있기 때문입니다.
> **RLS는 반드시 켜져 있어야 합니다.**

> 참고: 우리는 로그인을 만들지 않으므로 `Authentication` 메뉴의 다른 기능은 **전혀 쓰지 않습니다.**
> `supabase.auth`를 코드에 쓰면 과제 규칙 위반입니다.

### 2-4. Project URL과 anon key 찾기

1. 왼쪽 메뉴 맨 아래 **`Project Settings`** (톱니바퀴 ⚙️) 클릭.
2. **`API`** 탭(또는 `API Keys`)을 클릭합니다.
3. 두 가지를 복사합니다.

| 화면에 적힌 이름 | 생김새 | 우리 환경변수 |
| --- | --- | --- |
| **Project URL** | `https://abcdefghijk.supabase.co` | `VITE_SUPABASE_URL` |
| **anon** / **public** / **publishable** | `eyJhbGci...` 로 시작하는 아주 긴 문자열 | `VITE_SUPABASE_ANON_KEY` |

> 🚨🚨 **같은 화면에 `service_role` 키도 있습니다. 이건 절대 쓰면 안 됩니다.**
> `service_role`은 **RLS를 전부 무시하는 마스터 키**입니다.
> 브라우저 코드에 넣으면 빌드 결과물에 그대로 노출되고,
> 그걸 본 사람이 우리 데이터를 **전부 지울 수 있습니다.**
>
> **반드시 `anon`(= public / publishable) 키만 복사하세요.**
> Supabase 화면에서 `service_role` 옆에는 보통 `secret`, `never expose` 같은 경고가 붙어 있습니다.

### 2-5. `.env.local`에 넣기

1장에서 만든 `.env.local`에 두 줄을 더합니다. 최종 모습:

```
VITE_PUBLIC_DATA_API_KEY=발급받은_키
VITE_PUBLIC_DATA_BASE_URL=https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game
VITE_SUPABASE_URL=https://여기에_복사한_Project_URL.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5...
```

**개발 서버를 껐다가(`Ctrl + C`) 다시 켜세요** (`npm run dev`).

### 2-6. 잘 됐는지 확인하기

1. 앱에서 아무 게임 상세 화면(`/game/...`)에 들어가 **추천 버튼**을 누릅니다.
2. Supabase 왼쪽 메뉴 **`Table Editor` → `game_votes`** 를 엽니다.
3. **행이 하나 늘어나 있으면 성공입니다!** 🎉
4. 홈 화면(`/`)으로 돌아가서 그 게임의 순위가 올라갔는지 확인합니다.

**행이 안 늘어난다면:**

| 확인할 것 | 방법 |
| --- | --- |
| 환경변수 이름 오타 | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 철자 확인 |
| 서버 재시작 안 함 | `Ctrl + C` 후 `npm run dev` |
| RLS insert 정책 없음 | `Authentication → Policies`에서 insert 정책 확인 |
| 이미 투표한 게임 | 다른 게임으로 시도 (중복 투표는 막혀 있습니다) |
| 그 외 | **F12 → Console 탭**의 빨간 글씨를 읽기 |

---

## 3. Vercel 환경변수 등록

`.env.local`은 **내 컴퓨터에만** 있습니다. GitHub에 안 올라가니 Vercel도 모릅니다.
그래서 **Vercel에 따로 등록**해 줘야 합니다.

### 3-1. 처음 배포할 때

Vercel에서 `Import Project` 후 나오는 설정 화면에서 **`Environment Variables`** 를 펼치고
아래 4개를 하나씩 추가합니다.

| Key (이름) | Value (값) |
| --- | --- |
| `VITE_PUBLIC_DATA_API_KEY` | `.env.local`의 그 값 |
| `VITE_PUBLIC_DATA_BASE_URL` | `https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game` |
| `VITE_SUPABASE_URL` | `https://....supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGci...` |

`Add`를 눌러 4개를 다 넣은 뒤 **`Deploy`** 를 누릅니다.

### 3-2. 이미 배포한 뒤에 추가/수정할 때

1. Vercel 대시보드에서 프로젝트 클릭.
2. **`Settings` → `Environment Variables`**.
3. `Key`와 `Value`를 넣고, 환경은 **`Production` / `Preview` / `Development` 전부 체크**합니다.
4. **`Save`**.

### 3-3. 🚨 저장만 하면 반영되지 않습니다

Vite의 환경변수는 **빌드할 때 코드 안에 박히는** 방식입니다.
그래서 값을 바꾸면 **반드시 다시 빌드**해야 합니다.

**`Deployments` 탭 → 맨 위 배포의 `⋯` 메뉴 → `Redeploy` → `Redeploy` 확인**

이걸 안 해서 "환경변수 넣었는데 왜 안 되지?" 하는 경우가 정말 많습니다.

### 3-4. 배포 후 확인

- 배포 주소에 접속해서 게임 목록이 보이는지 확인.
- 추천 버튼을 누르고 Supabase `Table Editor`에 행이 늘어나는지 확인.
- **휴대폰으로도** 접속해 봅니다.
- "샘플 데이터입니다" 안내가 계속 뜬다면 → 환경변수가 반영 안 된 것. **3-3의 Redeploy**를 하세요.

---

## 4. 🚨 API 키를 절대 올리면 안 되는 이유와 대처법

### 4-1. 왜 안 되나요?

**키는 비밀번호와 같습니다.** 그 키를 가진 사람은 **나인 척**할 수 있습니다.

| 어디에 올리면 | 무슨 일이 생기나 |
| --- | --- |
| **GitHub 공개 저장소** | 전 세계가 봅니다. 봇이 **몇 분 만에** 자동으로 찾아냅니다. GitHub 전체를 훑으며 키를 수집하는 프로그램이 실제로 돌아다닙니다. |
| **단톡방 / 카톡 / 디스코드** | 캡처가 남고, 나중에 다른 사람에게 전달될 수 있습니다. 지워도 이미 본 사람은 알고 있습니다. |
| **발표 자료 PPT** | 화면에 띄우는 순간 교실 전체가 봅니다. 사진 찍히면 끝입니다. |
| **블로그 / 유튜브 화면 녹화** | 영상은 되감기가 됩니다. 한 프레임만 나와도 노출입니다. |

**구체적으로 생기는 피해:**

- **공공데이터 키가 유출되면** → 남이 내 키로 API를 막 호출해 **일일 1,000회 한도를 다 써버립니다.**
  그러면 우리 서비스는 발표 당일에 데이터를 못 불러옵니다. 최악의 시나리오입니다.
- **Supabase `anon` 키가 유출되면** → RLS를 안 켰을 경우 **테이블 전체가 읽히고 지워집니다.**
  RLS를 켰다면 피해가 작지만, 그래도 **표를 무한정 넣는 장난(스팸)** 을 당할 수 있습니다.
- **Supabase `service_role` 키가 유출되면** → 🔥 **최악입니다.**
  RLS를 무시하는 마스터 키라 데이터베이스를 **통째로 삭제**당할 수 있습니다.
  그래서 이 키는 **처음부터 `.env.local`에도 넣지 않습니다.**

### 4-2. 애초에 막는 방법

**① `.gitignore`에 `.env.local`이 있는지 확인 (가장 중요)**

프로젝트 루트의 `.gitignore` 파일을 열어 아래 줄이 있는지 보세요. 없으면 추가합니다.

```
.env
.env.local
.env.*.local
node_modules
dist
```

**② 진짜로 무시되고 있는지 확인**

```
git status
```

결과에 **`.env.local`이 보이면 안 됩니다.** 보인다면 `.gitignore` 설정이 안 먹은 것입니다.

**③ 팀원에게 키를 나눠줄 때**

- ❌ 단톡방에 텍스트로 붙여넣기
- ⭕ 각자 **자기 계정으로 직접 발급**받기 (제일 좋음)
- ⭕ 꼭 공유해야 하면 **1:1 DM**으로 보내고, 받은 사람이 확인한 뒤 **메시지를 삭제**하기

**④ `.env.example`은 올려도 됩니다**

값 없이 **이름만** 적은 파일은 GitHub에 올려도 안전합니다. 오히려 팀원에게 도움이 됩니다.

```
VITE_PUBLIC_DATA_API_KEY=
VITE_PUBLIC_DATA_BASE_URL=https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

**⑤ 코드에 직접 쓰지 않기**

```ts
// ❌ 절대 금지 — 이대로 GitHub에 올라갑니다
const key = 'abcd1234실제키';

// ⭕ 이렇게
const key = import.meta.env.VITE_PUBLIC_DATA_API_KEY ?? '';
```

### 4-3. 😱 이미 올려버렸다면? (당황하지 말고 순서대로)

**가장 먼저 알아야 할 것:**
GitHub에서 그 커밋을 지워도 **키는 이미 유출된 것으로 봐야 합니다.**
Git은 모든 기록을 남기기 때문에 누군가 이미 받아갔을 수 있습니다.

> **그래서 "파일을 지우는 것"이 해결책이 아닙니다.**
> **반드시 키 자체를 새로 발급받아야(= 기존 키를 무효로 만들어야) 합니다.**

#### 순서 1 — 팀에 알리기 (숨기지 마세요)

바로 단톡방에 말하세요. 혼나는 것보다 **키가 살아 있는 게 훨씬 위험합니다.**
숨기고 있다가 발표 당일에 터지는 게 최악입니다.

#### 순서 2 — 키 재발급 (핵심)

**공공데이터포털 키를 올린 경우**

1. data.go.kr 로그인 → `마이페이지` → `데이터활용` → `Open API` → `활용신청 현황`
2. 해당 API 클릭 → 인증키 관련 메뉴에서 **재발급 / 변경** 진행
3. 재발급 메뉴가 안 보이면 → **기존 신청을 중지(활용중지)하고 다시 활용신청**하면 새 키가 나옵니다
4. 그래도 안 되면 포털의 **`고객센터` → `문의하기`** 로 요청

> 다행히 우리가 쓰는 GRAC API는 키를 검사하지 않아서 **실질적 피해는 거의 없습니다.**
> 하지만 **연습이라고 생각하고 반드시 재발급 절차를 밟아 보세요.** 실무에서는 이게 필수입니다.

**Supabase `anon` 키를 올린 경우**

1. Supabase 대시보드 → `Project Settings` → `API` (또는 `API Keys`)
2. anon / publishable 키 항목에서 **`Roll` 또는 `Rotate`** 버튼을 눌러 새 키를 만듭니다
   - 화면에 따라 `Reveal` → `Roll key` 순서일 수 있습니다
3. 새 키를 **`.env.local`** 과 **Vercel 환경변수** 양쪽에 다시 넣습니다
4. Vercel에서 **`Redeploy`** 합니다
5. **`Authentication` → `Policies`** 에서 RLS가 켜져 있고 update·delete 정책이 없는지 다시 확인합니다

**Supabase `service_role` 키를 올린 경우 — 🚨 최우선 대응**

1. 즉시 `Project Settings` → `API`에서 **service_role 키를 rotate** 합니다
2. `Table Editor`에서 `game_votes` 데이터가 이상하게 지워지거나 늘어나지 않았는지 확인합니다
3. 피해가 크면 **프로젝트를 새로 만들고** `schema.sql`을 다시 실행하는 게 가장 확실합니다
   (우리 테이블은 투표 기록뿐이라 새로 만들어도 손해가 적습니다)

**Database Password를 올린 경우**

`Project Settings` → `Database` → **`Reset database password`** 로 즉시 변경합니다.

#### 순서 3 — 저장소 정리

```
git rm --cached .env.local
```

```
git commit -m "fix: 실수로 올라간 환경변수 파일 제거"
```

그리고 `.gitignore`에 `.env.local`을 반드시 추가한 뒤 다시 커밋합니다.

> 이건 **"앞으로 안 올라가게 막는" 조치**일 뿐입니다.
> **과거 커밋 기록에는 키가 그대로 남아 있습니다.**
> 완전히 지우려면 저장소 히스토리를 다시 쓰는 어려운 작업(`git filter-repo` 등)이 필요합니다.
> 수업 프로젝트라면 **키만 재발급했으면 충분**하고,
> 정말 걱정되면 **저장소를 새로 만들어 최신 코드만 올리는 게 제일 간단합니다.**

#### 순서 4 — 재발 방지

- `.gitignore` 확인
- 커밋하기 전에 항상 `git status`로 **무슨 파일이 올라가는지 눈으로 확인**
- 발표 자료를 만들 때 화면 캡처에 키가 안 나오게 **가리기**

### 4-4. 한 줄 요약

> **키는 비밀번호다. 파일을 지우는 게 아니라 키를 새로 발급받는 게 정답이다.**

---

## 5. 최종 확인 체크리스트

- [ ] 브라우저에서 `https://www.grac.or.kr/WebService/GameSearchSvc.asmx/game?op=game&display=5&pageno=1` 를 열어 XML이 나오는 것을 확인했다
- [ ] 공공데이터포털에 가입하고 활용신청을 했으며, **승인 화면을 캡처**해 두었다
- [ ] 프로젝트 루트에 `.env.local`을 만들고 **4개 값**을 채웠다 (따옴표 없이, `=` 양옆 공백 없이)
- [ ] Supabase 프로젝트를 만들고 **Region은 Seoul**로 지정했다
- [ ] `supabase/schema.sql`을 SQL Editor에서 실행해 `game_votes` 테이블을 만들었다
- [ ] `Authentication → Policies`에서 **RLS가 켜져 있고 select·insert 정책만** 있는 것을 확인했다
- [ ] 복사한 Supabase 키가 **`anon`(public)** 이고 **`service_role`이 아님**을 확인했다
- [ ] 개발 서버를 **껐다 켜서** 환경변수를 반영했다
- [ ] 추천 버튼을 눌러 Supabase `Table Editor`의 `game_votes`에 **행이 늘어나는 것**을 확인했다
- [ ] Vercel에 환경변수 4개를 등록하고 **Redeploy** 했으며, 배포 주소에서 정상 동작을 확인했다
- [ ] `git status`에 **`.env.local`이 보이지 않는 것**을 확인했다
- [ ] 키를 단톡방·PPT·GitHub 어디에도 올리지 않았다

---

## 참고

- 실행 방법과 폴더 구조: **`README.md`**
- 누가 무엇을 맡는지: **`docs/팀-작업분배.md`**
- 테이블 정의: **`supabase/schema.sql`**
