# Clipmint — 무료 유튜브 크리에이터 웹 툴 (정적 사이트)

영어권 YouTube 크리에이터를 위한 무료 브라우저 툴 4종 + 랜딩/법적 페이지 모음입니다.
**순수 정적 HTML / CSS / JS**라 서버비가 0원이고, 폴더째로 GitHub Pages · Cloudflare Pages · Netlify에 올리면 바로 공개됩니다. 모든 계산·미리보기·파일 생성은 브라우저 안에서만 일어나며(업로드·로그인·서버 없음) 외부 폰트/라이브러리/CDN 의존성도 없습니다.

- 브랜드명: **Clipmint** (흔한 이름·기존 서비스 충돌을 피해 새로 만든 이름. 바꾸고 싶으면 아래 "브랜드명 바꾸기" 참고)
- 문의 이메일: `wooswoos0126@gmail.com`
- 도메인 플레이스홀더: `https://wooswoos0126-cyber.github.io/clipmint/`
- 기준일: 2026-12-28

---

## 1. 폴더 구조

```
webtools/yt-creator-kit/
├── index.html                     랜딩 (툴 카드 4개, SEO 본문, FAQ, JSON-LD)
├── thumbnail-preview.html         YouTube Thumbnail Preview & Contrast Checker
├── shorts-caption-formatter.html  Shorts Script & Caption Formatter
├── title-checker.html             YouTube Title & Hook Checker
├── rpm-calculator.html            YouTube RPM & Revenue Estimator
├── about.html                     소개 (AdSense 심사용 필수)
├── privacy.html                   개인정보처리방침 (쿠키·향후 광고 고지 포함)
├── terms.html                     이용약관
├── contact.html                   문의 (mailto: wooswoos0126@gmail.com)
├── robots.txt                     크롤링 허용 + Sitemap
├── sitemap.xml                    9개 URL (https://wooswoos0126-cyber.github.io/clipmint/ 플레이스홀더)
├── README.md                      이 문서
├── assets/
│   ├── favicon.svg
│   ├── css/style.css              공용 스타일 (라이트/다크 테마, 피드 미리보기, 반응형)
│   └── js/
│       ├── app.js                 테마 토글, 연도, 제목 잘림 측정(visibleChars)
│       ├── thumbnail-preview.js   썸네일 미리보기·canvas 분석
│       ├── shorts-caption-formatter.js  자막 블록·타임스탬프·SRT
│       ├── title-checker.js       제목 점수 규칙 8종·잘림 미리보기
│       └── rpm-calculator.js      롱폼/쇼츠 RPM 프리셋·수익 범위 계산
└── _preview/                      데스크톱(1280px)·모바일(390px) 검수 스크린샷
```

### 툴별 핵심 기능

| 툴 | 파일 | 하는 일 |
|---|---|---|
| Thumbnail Preview & Contrast Checker | `thumbnail-preview.html` | PNG/JPG/WebP 드래그·클릭·붙여넣기(Ctrl/Cmd+V), 홈 피드(데스크톱/모바일)·검색 결과 16:9 미리보기(라이트/다크 피드 전환), 제목 2줄 잘림(보이는 글자 수 측정), 해상도·비율·용량(2MB)·형식 체크, canvas 평균 밝기·톤 대비(표준편차)·WCAG 텍스트 대비비. 샘플 이미지 생성 버튼 포함. |
| Shorts Script & Caption Formatter | `shorts-caption-formatter.html` | 대본 → 단어 수·글자 수·예상 길이(130/150/170 WPM, 한국어는 음절 속도로 자동 전환), 첫 문장 훅 문장 분리 + 첫 1.5초 분량 단어 표시, 줄당 18~28자 슬라이더, 접속사·전치사·관사·한국어 조사가 줄 첫머리에 오지 않게 줄바꿈 보정(최대 +4자 유예), 블록별 타임스탬프, `Copy SRT` / `.srt` 다운로드. |
| YouTube Title & Hook Checker | `title-checker.html` | 제목 → 100점 규칙 점수(길이 20, 구체성 15, 호기심 훅 15, 앞쪽 배치 15, 구조 10, ALL CAPS 10, 반복 10, 깔끔함 5), 모바일(~45자)·데스크톱(~60자) 잘림 미리보기와 보이는 글자 수, 항목별 개선 팁 + 60자 트림/대문자 완화 제안 문구. 휴리스틱임을 화면에 명시. |
| RPM & Revenue Estimator | `rpm-calculator.html` | Long-form / Shorts 탭, 월 조회수 숫자 입력 + 로그 스케일 슬라이더(1K~50M) + 프리셋 버튼, 니치 6종(Finance, Tech, Psychology, Fitness, Gaming, Entertainment) + Custom RPM, 일/월/연 예상 범위와 중간값·범위 바·계산식, YPP 조건(1,000명+4,000시간 또는 1,000명+1,000만 쇼츠 뷰, 500명 팬펀딩 하한) 안내. 모든 수치는 "estimated range"로 표기. |

---

## 2. 로컬에서 미리보기

```bash
cd webtools/yt-creator-kit
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080/ 열기 (확인 후 Ctrl+C로 서버 종료)
```

`file://`로 직접 열어도 대부분 동작하지만, 클립보드 복사 등 일부 브라우저 기능은 로컬 HTTP 서버에서 더 안정적입니다.

---

## 3. 무료 배포 — 1분 체크리스트

배포 전에 아래 **4. 도메인 교체**를 먼저 해 두면 한 번에 끝납니다.

### A. Cloudflare Pages (추천: 커스텀 도메인 연결 무료, HTTPS 자동)
1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Upload assets**(또는 Git 저장소 연결).
2. 프로젝트 이름 입력(예: `clipmint`), `webtools/yt-creator-kit` 폴더 전체를 드래그 업로드. (Git 연결 시 Build command 없음, Output directory `/` 또는 `webtools/yt-creator-kit`)
3. **Deploy** → `https://clipmint.pages.dev` 발급.
4. (선택) **Custom domains**에서 산 도메인 연결 → DNS 자동 설정.

### B. GitHub Pages
1. 새 저장소 생성(공개) → 이 폴더 내용을 루트에 push.
2. 저장소 **Settings → Pages → Source: Deploy from a branch → `main` / `/(root)` → Save**.
3. 1~2분 뒤 `https://<아이디>.github.io/<저장소명>/` 공개. (`index.html`이 루트에 있으므로 바로 열림)
4. 커스텀 도메인을 쓰면 **Settings → Pages → Custom domain** 입력 후 `CNAME` 파일이 저장소 루트에 생김(그 파일도 커밋).

### C. Netlify
1. **Add new site → Deploy manually** → `webtools/yt-creator-kit` 폴더를 드래그 앤 드롭.
2. 사이트 이름 변경: **Site configuration → Change site name** → `https://<이름>.netlify.app`.
3. (선택) **Domain management → Add a domain**으로 커스텀 도메인 연결.

> 세 곳 모두 HTTPS가 자동이고, 정적 파일만 올리므로 서버 비용·유지보수가 없습니다. 같은 폴더를 여러 곳에 올려도 무방합니다.

---

## 4. 도메인 플레이스홀더 교체 (`https://wooswoos0126-cyber.github.io/clipmint/`)

배포 후 받은 주소(예: `https://clipmint.pages.dev` 또는 `https://clipmint.com`)로 아래 파일들의 `https://wooswoos0126-cyber.github.io/clipmint`을 전부 바꿉니다. 끝에 `/`를 붙이지 말고 치환하세요(코드가 `https://wooswoos0126-cyber.github.io/clipmint/페이지.html` 형태로 이어 붙입니다).

**교체 대상 파일 (총 12개)**
- `index.html`, `thumbnail-preview.html`, `shorts-caption-formatter.html`, `title-checker.html`, `rpm-calculator.html`
- `about.html`, `privacy.html`, `terms.html`, `contact.html`
- `sitemap.xml`, `robots.txt`
- `README.md` (이 문서)

**한 번에 바꾸는 명령 (macOS/Linux, 폴더 안에서 실행)**
```bash
cd webtools/yt-creator-kit
DOMAIN="https://clipmint.pages.dev"   # ← 실제 주소로 바꾸세요
grep -rl "https://wooswoos0126-cyber.github.io/clipmint" . --exclude-dir=_preview | xargs sed -i '' "s|https://wooswoos0126-cyber.github.io/clipmint|$DOMAIN|g"   # macOS (BSD sed)
# Linux(GNU sed)는: xargs sed -i "s|https://wooswoos0126-cyber.github.io/clipmint|$DOMAIN|g"
grep -rn "플레이스홀더" . --exclude-dir=_preview          # 남은 곳이 없는지 확인 (없어야 정상)
```
(윈도우는 VS Code에서 폴더 전체 검색 → 바꾸기 `https://wooswoos0126-cyber.github.io/clipmint` → 새 주소.)

각 파일에서 쓰이는 위치:
- `<link rel="canonical">`, `og:url`, JSON-LD 안의 `url`/`@id`
- `sitemap.xml`의 `<loc>`, `robots.txt`의 `Sitemap:` 줄

교체 후 각 페이지의 `<title>`·`meta description`·OG·JSON-LD가 서로 다른지, 404가 없는지 배포 주소에서 한 번 훑어보세요.

---

## 5. 2027-01-26 (만 18세) AdSense 연결 전 확인 사항

> 이 사이트는 만 18세가 되는 날 바로 Google AdSense를 붙일 수 있도록, 그 전 한 달 동안 SEO·트래픽·법적 페이지를 준비해 두는 용도입니다. **지금은 광고 스크립트를 넣지 않은 상태**이며(가짜 애드센스 코드 없음), 아래는 그날 할 일 체크리스트입니다.

### 미리 해 둘 것 (지금 ~ 1/25)
- [ ] **검색엔진 등록**: Google Search Console에 배포 도메인 등록 → `sitemap.xml` 제출, 색인 요청. (Bing Webmaster Tools도 무료)
- [ ] **도메인 소유**: AdSense 심사는 소유한 사이트를 봅니다. `*.github.io`/`*.pages.dev` 무료 서브도메인보다 **커스텀 도메인**(연 1~2만 원대 `.com`/`.xyz` 등)이 승인·신뢰도에 유리합니다. 도메인 구매·결제는 반드시 사용자 본인이 진행.
- [ ] **법적 페이지 확인**: `about.html`, `privacy.html`(쿠키·향후 Google AdSense 광고 고지 포함), `terms.html`, `contact.html`(실제 수신 가능한 이메일) — 모두 준비됨. 광고 코드를 넣는 시점에 privacy.html의 "Today, Clipmint does not set cookies..." 문단과 "Last updated" 날짜를 실제 상태에 맞게 수정.
- [ ] **콘텐츠 신뢰도**: 랜딩·툴 상세 글(각 페이지 하단 SEO 섹션)에 오탈자 없는지, RPM 수치·YPP 조건이 2027년 1월 기준으로 맞는지 확인. (참고: YouTube는 2027-02-01 YPP 약관 개정을 예고했으니 1월 중 재확인)
- [ ] **트래픽**: 검색 유입이 쌓이도록 주 1회라도 X/커뮤니티에 툴 링크를 공유(사용자가 직접 또는 승인 하에). AdSense는 트래픽 자체보다 "유용한 콘텐츠·정책 페이지·탐색 가능한 사이트"를 봅니다.
- [ ] **모바일·속도 확인**: PageSpeed Insights에서 모바일 점수 확인(외부 의존성이 없어 이미 빠름).

### 2027-01-26 당일 ~ 애드센스 연결 순서
- [ ] Google 계정에서 **AdSense 가입** (만 18세 생일 이후 본인 명의로; 생일 전에는 가입 불가/부적합). 주소·세금 정보·본인 확인은 본인이 입력.
- [ ] AdSense 안에서 **사이트 추가** → 배포 도메인 입력 → 제공된 **ads.txt** 내용을 사이트 루트에 `ads.txt` 파일로 업로드(예: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`).
- [ ] AdSense가 주는 **스크립트**(`adsbygoogle.js`)를 모든 페이지 `<head>`에 넣고, 광고를 둘 자리(예: 툴 하단 또는 랜딩 카드 아래)에 `<ins class="adsbygoogle">` 단위 삽입. — 위치·코드는 사용자와 상의 후 진행.
- [ ] EU/UK 트래픽 대비 **동의 메시지(CMP)** 설정(AdSense → Privacy & messaging). `privacy.html` 문구를 실제 광고 상태에 맞게 업데이트.
- [ ] **심사 요청 → 승인 대기**(보통 며칠~2주). 승인 전까지는 광고 코드가 빈칸으로 표시될 수 있음.
- [ ] 승인 후: `ads.txt` 반영 확인, 광고 단위 성과 확인. 수익 지급 기준(잔액 $100 이상, 지급일 21일경) 안내.

### 하지 말 것
- 애드센스 승인 전에는 **광고 코드·ads.txt를 넣지 않기** (심사에 불리).
- 방문자 수·후기 수·"10만 명이 사용 중" 같은 **가짜 수치 넣지 않기** (현재 사이트에는 없음).
- RPM 수치를 확정 수익처럼 쓰지 않기 (전 페이지 "estimated range" 표기 유지).

---

## 6. 브랜드명 바꾸기 (원하면)

`Clipmint`는 이번에 새로 지은 이름입니다. 다른 이름으로 바꾸려면 다음 문자열을 일괄 치환하면 됩니다.

```bash
cd webtools/yt-creator-kit
OLD="Clipmint"; NEW="YourBrand"
grep -rl "$OLD" . --exclude-dir=_preview | xargs sed -i '' "s|$OLD|$NEW|g"   # macOS
# Linux: xargs sed -i "s|$OLD|$NEW|g"
```
- 표시 이름: 각 HTML의 `<title>`, OG, 헤더/푸터 `.brand`, JSON-LD `name`/`site_name`
- 기술 값: `localStorage` 키 `clipmint-theme`(`assets/js/app.js` 및 각 HTML `<head>` 인라인 스크립트), JS 전역 `window.Clipmint*`(디버그용)
- `assets/favicon.svg`의 색·모양, `assets/css/style.css`의 `--accent`로 톤 변경 가능
- 상표·기존 서비스와 겹치지 않는지 배포 전 웹 검색 1회 권장 (`ClipNook`, `Clipwell`, `ShortKit`, `Clipwright` 등은 이미 다른 서비스가 쓰고 있어 피한 이름입니다)

---

## 7. 수정할 때 알아둘 점

- **도메인/경로**: 모든 내부 링크는 상대 경로(`index.html`, `assets/...`)라서 하위 폴더 배포(GitHub Pages `/<repo>/`)에서도 그대로 동작합니다.
- **테마**: `<html data-theme="light|dark">`, 저장 키 `clipmint-theme`. `<head>` 인라인 스크립트가 첫 페인트 전에 적용합니다.
- **피드 미리보기 색**: 사이트 테마와 별개로 `.feed` / `.feed--dark` 클래스가 `--f-*` 변수를 덮어씁니다. 사이트 다크모드와 무관하게 동작.
- **잘림 측정**: `app.js`의 `window.Clipmint.visibleChars(el, maxLines)`가 화면 밖 복제 요소 + Range 줄 수 세기로 보이는 글자 수를 이분 탐색합니다. 제목 폰트/폭이 바뀌면 측정도 자동 반영.
- **RPM 프리셋**: `assets/js/rpm-calculator.js` 맨 위 `NICHES` 객체. 2024~2026년 공개 크리에이터 지급 데이터(롱폼 니치별 중앙값 $2~$12대, 쇼츠는 롱폼의 약 3~14%)를 참고한 **추정 범위**이며, 바꿀 때는 화면의 "estimated range" 표현을 유지하세요.
- **타임스탬프/자막**: 문장 분할 → 줄바꿈 보정(금지 어절 목록은 JS 상단 `KO_PARTICLES`, `KO_CONJ`, `EN_BAD`) → 단어 수(한국어는 음절) 비례 배분.
- **접근성**: 모든 입력에 label, 결과에 `aria-live`, 포커스 링, 스킵 링크, `prefers-reduced-motion` 지원.

---

## 8. 검증 결과 (2026-12-28)

로컬 HTTP 서버(`python3 -m http.server`) + 헤드리스 Chromium(Playwright) 자동 검사 **145개 항목 전부 통과** (확인 후 서버 종료).

- **9개 페이지 × 데스크톱 1280px / 모바일 390px**: 콘솔·페이지 에러 0, 가로 넘침(scrollWidth ≤ innerWidth) 없음, 페이지마다 고유 `<title>`·`meta description`, 헤더/푸터 존재.
- **썸네일 툴**: 샘플 이미지 생성 로드(1280×720·PNG·953KB), 밝기 72/255·톤 대비 σ46·텍스트 대비 6.6:1 산출, 실제 파일 업로드 경로 검증(JPG 800×600 4:3 → 해상도·비율 경고 / 2000×1400 노이즈 PNG 2MB 초과 → 용량 경고 / WebP 1280×720 → 해상도 통과 + WebP 포맷 안내), 제목 잘림 측정(95자 중 데스크톱 95자 Fits, 모바일 88자·검색 78자 Clipped), 다크 피드 전환, 초기화.
- **캡션 툴**: 샘플 58단어 → 0:23(150 WPM)·18블록, 첫 문장 훅 분리 + “첫 1.5초 ≈ 4단어” 표시, 170 WPM → 0:20, 줄 폭 18자 → 블록 증가, 한국어 대본 음절 속도 전환 및 `그리고` 줄바꿈 방지(1건 보정), 60초 초과 경고, `.srt` 다운로드(`shorts-captions.srt`, 표준 SubRip 타임코드)와 클립보드 복사 내용 일치.
- **제목 툴**: 강한 예시 97점 / 약한 예시 44점(항목 8개 합산 100점), 93자 제목 → 모바일 66자 Clipped·데스크톱 93자 Fits, 60자 트림 제안, HTML 특수문자 이스케이프 확인.
- **RPM 툴**: 기본(테크 롱폼 100K) 월 $500–$1,200·연 $6,000–$14,400·일 $16.4–$39.5, Shorts 전환 시 $4–$9, Finance 전환 시 $5–$12, 1M 프리셋 → $50–$120, 직접 입력 250K, Custom RPM $3–$7 → $750–$1,750, 슬라이더·범위 바 갱신.
- **기타**: 다크/라이트 테마 토글 및 localStorage 유지, 랜딩 툴 카드 4개·FAQ 5개, 문의 이메일·개인정보처리방침 광고/쿠키 고지 확인, 내부 링크 193개 전부 존재, `sitemap.xml` XML 유효, JSON-LD 전 페이지 파싱 성공, `https://wooswoos0126-cyber.github.io/clipmint`은 12개 파일에만 존재.
- **스크린샷 (`_preview/`)**: `index-desktop-1280.png`, `index-desktop-1280-dark.png`, `index-mobile-390.png`, `thumbnail-preview-desktop-1280(-empty).png`, `thumbnail-preview-mobile-390.png`, `shorts-caption-formatter-desktop-1280.png`, `shorts-caption-formatter-mobile-390.png`, `title-checker-desktop-1280(-long).png`, `title-checker-mobile-390.png`, `rpm-calculator-desktop-1280.png`, `rpm-calculator-mobile-390.png`, `about-desktop-1280.png`, `contact-mobile-390.png`. 직접 열어 레이아웃 확인 완료.
- 배포할 때 `_preview/`는 올리지 않아도 됩니다(검수용 파일).

---

## 9. 참고

- 이 사이트는 YouTube/Google LLC와 무관하며, "YouTube"는 Google LLC의 상표임을 푸터·약관에 명시했습니다.
- 사이트에 계정·서버·추적 스크립트·가짜 지표는 없습니다.
- 문의: wooswoos0126@gmail.com
