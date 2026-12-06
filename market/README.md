# 국장 브리핑 (`/market/`)

매일 아침 장전 3분용 무료 웹앱. 정적 파일만으로 동작하고, 데이터는 `data.json` 한 곳에 모아 둡니다.
설치형 PWA(안드로이드·갤럭시/아이폰 홈화면 추가)로 동작합니다.

- 주소: https://wodyd664.github.io/market/
- 구성: `index.html`(화면) · `data.json`(데이터) · `manifest.json` · `sw.js`(오프라인 캐시) · 아이콘 PNG 3종 + `apple-touch-icon.png`

## 매일 갱신하는 법

1. `data.json`만 수정합니다. (`index.html`은 건드리지 않습니다.)
2. `site.updated_at`을 수정 시각으로 바꿉니다.
3. `session.trade_date` / `trade_weekday` / `headline` / `summary` / `cause` — 직전 거래일 기준으로.
4. `indices[]` — 코스피·코스닥 `value`, `change`, `pct`, `open/high/low`, `turnover`.
5. `flows[]` — 투자자별 순매수(외국인·개인·기관·연기금). `dir`은 `buy`/`sell`.
6. `volume_share[]` — 거래대금 상위 종목을 업종으로 묶은 비중(`share`)과 평균 등락(`avg`).
7. `themes[]` — 그날 돈이 붙은 축과 이유, 대표 종목.
8. `calendar[]` — 이번 주(월~금) 지표 일정. `star` 1~5, `country` KR/US/CN.
9. `news[]` — 근거 기사 링크(출처·날짜).

## 원칙

- **추정·허위 금지**: 확인된 시세·보도만 넣습니다. 잠정치임을 화면에 표기합니다.
- 투자 자문·매매 권유가 아니라 정보 정리입니다. `disclaimer` 문구를 유지합니다.
- 애드센스: `site.adsense_client` (ca-pub-4127134330704032). 수동 광고 단위를 쓰려면 `site.ad_slot`에 슬롯 ID를 넣으면 해당 영역이 표시됩니다. 비워 두면 자동 광고 설정에만 맡깁니다.
