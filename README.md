# 유성우 레이더 (Meteor Sky Radar)

오늘 밤 별똥별·은하수를 볼 수 있는지 1분 안에 판독하는 정적 웹사이트입니다.
Google AdSense(`ca-pub-9322237054308441`) 승인을 목표로 모든 페이지를 **정적 HTML로 프리렌더링**했습니다.

- 한국어: `/index.html` — 관측 판독기, 2026–2027 유성우 일정(카운트다운·복사점), 국내외 어두운 하늘 관측지, 가이드 8편
- English: `/en/index.html` — same tools in English, plus guides for visitors to Korea

## 무엇을 계산하나

| 항목 | 방식 | 출처 |
|---|---|---|
| 구름량·강수확률·시정·기온·이슬점 | 시간 단위 예보, 브라우저에서 직접 조회 | Open-Meteo API (키 불필요, CORS 공개) |
| 달 위상·조명·월출·월몰·달 고도 | Meeus 저정밀 태양·달 위치식, 브라우저 계산 | `assets/astro.js` |
| 태양 고도·천문박명 | NOAA 계열 태양 위치식 | `assets/astro.js` |
| 유성우 극대·ZHR·복사점 | IMO 2026/2027 Meteor Shower Calendar | `data.py` |
| 복사점 방위·고도 | 적경·적위 → 지평좌표 변환 | `assets/astro.js` |
| 은하수 중심부 고도 | 궁수자리 A* (RA 266.417°, Dec −29.008°) | `data.py` |

관측 적합도 점수는 구름 70%, 달빛 12%, 강수확률 10%, 시정 8% 가중에
구름 70% 초과 시 0.7 배수를 적용합니다. 70점 이상 최적, 45~69 보통, 44 이하 어려움.

## 디자인

야간 관측 콘솔을 기준으로 만든 다크 테마다. 순백 표 디자인을 버리고 실제 천문대 관제 화면에 가깝게 맞췄다.

- 바탕 `#090e17` / 패널 `#0c131f` / 헤어라인 `1px solid rgba(150,175,205,.13)`
- 포인트: 스타골드 `#e2b764`(핵심 수치·활성 상태), 쿨 블루 `#6ea8fe`(보조 수치·링크), 적색 `#e2695f`(관측 어려움)
- 그라데이션·글로우·글래스모피즘·이모지 없음. 숫자는 고정폭(tabular)으로 정렬
- **적색광 관측 모드**: 헤더 토글(`#redmode`)로 화면 전체를 적색 단색 팔레트로 바꾼다.
  야간 시력 보존용이며 선택은 `localStorage`(`msr.red`)에만 저장한다.
- **SKY DOME**: 첫 화면 판독 요약 옆의 HTML5 Canvas. 방위각 0–360°, 고도 0–90° 원형 돔에
  유성우 복사점, 달(조명 비율 크기), 은하수 중심을 표시하고, 아래에 시간대별 관측 적합도 막대와
  구름량 선을 그린다. 판독할 때마다 `radar.js`가 `msr:sky` 이벤트로 계산값을 넘긴다.

## 구조

```
build.py              # 정적 사이트 생성기 (모든 HTML을 실제 텍스트로 출력)
data.py               # 유성우·관측지·도시 데이터 (표와 assets/data.js가 함께 사용)
content_ko.py         # 한국어 가이드 8편
content_en.py         # 영문 가이드 8편
assets/style.css      # 디자인 시스템 (토큰 기반, 외부 폰트·그라데이션 없음, 적색광 팔레트 포함)
assets/astro.js       # 천문 계산 (태양·달·출몰·지평좌표)
assets/radar.js       # 판독기·카운트다운·표 UI (KO/EN 공용), msr:sky 이벤트 발행
assets/skydome.js     # 하늘 돔 캔버스 + 시간대별 적합도 차트 (index 전용)
assets/ui.js          # 적색광 모드 토글 (전 페이지 공통)
assets/data.js        # build.py가 data.py에서 생성
index.html, guides/, en/   # 빌드 산출물 (직접 수정하지 말 것)
ads.txt, robots.txt, sitemap.xml
```

## 빌드

```bash
python3 build.py
```

의존성 없음(Python 3.9+). 도메인이 다르면:

```bash
BASE_URL="https://your-domain.com" python3 build.py
```

`BASE_URL`은 canonical, `og:url`, `hreflang`, `sitemap.xml`, `robots.txt`에 들어갑니다.

## 검증

```bash
# 내부 링크·sitemap 전수 확인 (로컬 전용 스크립트)
python3 _dev/linkcheck.py

# 디자인 레이어 감사
python3 tools/ui-design-pack/audit_ui.py _dev/audit   # 94.0/100, P0 0

# 로컬 확인
python3 -m http.server 8000

# 브라우저 검증 (KO/EN·모바일·적색광 모드·캔버스 픽셀·콘솔 에러)
LD_LIBRARY_PATH=/workspace/.libs/lib:/workspace/.chromedeps python3 _dev/v2_check.py
```

`audit_ui.py`를 사이트 전체에 돌리면 SEC-04(외부 URL 금지)·VIEW-03(핀치줌 금지)가 대량 검출되지만,
둘 다 인앱토스 미니앱 웹뷰 전용 규칙입니다. AdSense 스크립트·canonical·출처 링크·접근성 있는
확대가 필수인 공개 웹사이트에는 적용할 수 없습니다.

## 데이터 기준

- 유성우: IMO 2026 Meteor Shower Calendar(2026 극대), IMO 2027 Meteor Shower Calendar(2027 극대)
- 기상: Open-Meteo (`/v1/forecast`, timezone=auto)
- 천문: Meeus, *Astronomical Algorithms* 저정밀식 (달 위치 약 0.1°, 월출·월몰 오차 2분 내외)

운영: 하오딘 (사업자등록번호 567-41-01368)
