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

## 구조

```
build.py              # 정적 사이트 생성기 (모든 HTML을 실제 텍스트로 출력)
data.py               # 유성우·관측지·도시 데이터 (표와 assets/data.js가 함께 사용)
content_ko.py         # 한국어 가이드 8편
content_en.py         # 영문 가이드 8편
assets/style.css      # 디자인 시스템 (토큰 기반, 외부 폰트·그림자·그라데이션 없음)
assets/astro.js       # 천문 계산 (태양·달·출몰·지평좌표)
assets/radar.js       # 판독기·카운트다운·표 UI (KO/EN 공용)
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
```

`audit_ui.py`를 사이트 전체에 돌리면 SEC-04(외부 URL 금지)·VIEW-03(핀치줌 금지)가 대량 검출되지만,
둘 다 인앱토스 미니앱 웹뷰 전용 규칙입니다. AdSense 스크립트·canonical·출처 링크·접근성 있는
확대가 필수인 공개 웹사이트에는 적용할 수 없습니다.

## 데이터 기준

- 유성우: IMO 2026 Meteor Shower Calendar(2026 극대), IMO 2027 Meteor Shower Calendar(2027 극대)
- 기상: Open-Meteo (`/v1/forecast`, timezone=auto)
- 천문: Meeus, *Astronomical Algorithms* 저정밀식 (달 위치 약 0.1°, 월출·월몰 오차 2분 내외)

운영: 하오딘 (사업자등록번호 567-41-01368)
