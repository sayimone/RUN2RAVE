# RUN2RAVE

〈RUN2RAVE: 공명〉 소전시 테마 사이트 (UX미디어스튜디오 기말 과제, 최종 버전 · 작업 기록은 [run2rave_raw](https://github.com/sayimone/run2rave_raw))

모바일 전용 UI. 데스크톱에서는 폰 목업 프레임 안에 표시된다(시연용).

> 달린 자만이 플로어로 들어간다.
> 서울의 코스를 비트에 맞춰 달리고, 코스 끝 가상의 레이빙 베뉴에 입장한다.

## 흐름

처음 열면 5초짜리 로고 모션 영상(`assets/video/intro.mp4`, 원본 4K HEVC → 1080p H.264로 변환)이 화면 전체에 나온다: 심볼 '2'가 모이고 워드마크 RUN2RAVE가 완성된 뒤 홈으로. 탭·SKIP으로 건너뛰고 열 때마다 나온다(`?nointro`로 끔).

| 단계 | 화면 | 하는 일 |
| --- | --- | --- |
| 01 RUN | 서울 외곽선 지도 | 코스 고르기, 음악 10곡 중 선택, BPM 슬라이더로 내 페이스에 맞추기 |
| 02 TO | 출발 전에 게임 속도(실제 러닝 속도의 ×5 · 10 · 20배)를 고르고 예상 시간을 확인 → 러닝 게임 (오른쪽 아래 ⏸/▶ 또는 Esc, P로 일시정지 · 왼쪽 아래 −/+로 BPM) | 실제 코스 지도 위를 달림. 지도에는 건물 블록·한강·하천·호수·산(숲 면)이 깔리고, 코스 주변 실제 시설(화장실·음수대·편의점·지하철역·전망대·명소·운동기구, OpenStreetMap)을 표시. 100m마다 눈금. 길 위로 내려오는 원형 패드가 공에 닿을 때 탭(Space), 오르막은 HOLD, 어려움 코스는 드롭 구간에 SLIDE(눌러서 두 박 동안 길을 따라 미끄러지고 끝에서 떼기), 8콤보부터 음악에 코드·오픈 하이햇 층, 16콤보부터 FEVER(속도 +12%, 훅 멜로디·라이드 추가. 미스하면 음악도 다시 얇아짐). 1km마다 구간 페이스 |
| 03 RAVE | RAVE 탭은 플레이리스트만. 레이브 패스(아래 내용)는 코스를 완주한 직후 한 번만 나온다 · 베뉴 도착 · 엔딩 곡 You Know Me (배경 음악은 본게임 TO에서만 끔) | 요약(등급 S~D · 달린 코스 · 정확도) → 표(평균 속도·거리·페이스·실제 기록·최대 콤보·판정 수·게임 속도), 축하 효과, 이름 넣고 입장권 PNG 저장(스텁에 등급, 라임 요소는 난이도 색: 쉬움 라임·보통 블루·어려움 핑크), 플레이리스트 |
| 소개 | 오른쪽 위 '소개' 버튼 | 비핸스 프로젝트 [RUN2RAVE - BI](https://www.behance.net/gallery/259797923/RUN2RAVE-BI)의 이미지 13장과 모션 영상을 순서대로 세로 스크롤 (이미지는 Behance CDN에서 바로 불러옴) |

## 코스와 가상 베뉴

쉬움 4 · 중간 5 · 어려움 4, 모두 13코스. 코스 선택 화면에서 EASY / NORMAL / HARD 탭을 누른 뒤 코스를 고른다. 코스마다 기본 곡이 모두 다르다. 쉬움은 딥하우스·멜로딕·미니멀, 보통은 덥·피크 타임·애시드·최면 테크노, 어려움은 요즘 하드 테크노(키에 맞춘 럼블 킥 위 최면 아르프 · 애시드 · 하드 트랜스)로, 난이도가 오를수록 빠르고 거칠어진다. 11~13 코스 곡은 Cakeshop 플레이리스트 풍(2스텝 UK 개러지 · 일렉트로 브레이크)과 팝 테크노(장조 I–V–vi–IV, 보컬 찹 훅)로 따로 만들었다. 믹스: 스테레오 패닝, 핑퐁 딜레이, 화성 악기 저역 컷, 리미터, 곡별 음량 보정.

| 코스 | 구간 | 거리·누적 오르막 | 기본 곡 | 도착 베뉴(가상) |
| --- | --- | --- | --- | --- |
| 01 EASY 경춘선숲길 | 과기대 방면 숲길 → 화랑대철도공원 | 1.8km · +26m | Lime Light 122 | R2R LOOP |
| 02 EASY 청계천 | 청계광장 → 마전교 | 2.2km · +19m | Warm Up 120 | R2R STREAM |
| 03 EASY 석촌호수 | 서호(롯데월드 앞) → 동호 돌아 서호 (한 바퀴) | 2.4km · +18m | Riverside 124 | R2R ORBIT |
| 04 NORMAL 반포한강공원 | 동작대교 남단 → 반포대교 달빛광장 | 2.0km · +31m | Pulse 130 | R2R RIPPLE |
| 05 NORMAL 여의도한강공원 | 국회 뒤 한강변 → 63빌딩 앞 | 2.7km · +34m | Night Bus 128 | R2R TIDE |
| 06 NORMAL 양재천 | 영동1교 → 대치동 양재천변 | 3.0km · +47m | Acid Run 132 | R2R FLOW |
| 07 NORMAL 올림픽공원 | 평화의광장 → 몽촌토성 → 88호수 → 만남의광장 | 2.5km · +29m | Uphill 134 | R2R ARENA |
| 08 HARD 남산 북측순환로 | 국립극장 앞 → 북측순환로 입구 쉼터 | 3.4km · +82m | Namsan 138 | R2R WAVE |
| 09 HARD 인왕산 자락길 | 사직단 → 수성동계곡 → 초소책방 → 윤동주문학관 | 3.1km · +125m | Afterburn 142 | R2R ECHO |
| 10 HARD 하늘공원·노을공원 | 하늘계단 → 하늘공원 → 노을공원 | 2.7km · +148m | Rave Floor 145 | R2R PEAK |
| 11 EASY 안양천 | 오목교 → 안양천 체육생태공원 (목동 쪽 둑길) | 2.4km · +6m | Frosting 126 (UK 개러지 · Cakeshop 플레이리스트 풍) | R2R CURRENT |
| 12 NORMAL 우이천·북서울꿈의숲 | 우이천 벚꽃길 → 꿈의숲 동문 → 칠폭지 → 월영지 → 꿈의숲 전망대 | 2.7km · +74m | Back Room 133 (일렉트로 브레이크 · Cakeshop 플레이리스트 풍) | R2R VISTA |
| 13 HARD 관악산 둘레길 | 낙성대공원 → 새실고개 → 관악산 입구 → 돌산 국기봉 | 3.0km · +222m | Sugar High 148 (팝 테크노) | R2R SUMMIT |

- 판정 폭·기준 속도·색은 난이도별로 같다(EASY 0.15초·8km/h, NORMAL 0.12초·10km/h, HARD 0.09초·12km/h).
- 결과 화면 그림과 입장권 도장 모양은 난이도별(loop / ripple / wave), 도장 글자는 베뉴 이름.
- 코스를 고르면 PC 화면에서 폰 목업 바깥 배경으로 그 장소의 풍경 사진이 깔린다(`js/photos.js`, Wikimedia Commons 사진을 바로 불러옴, 출처는 PC 화면 오른쪽 아래).
- 양재천·청계천처럼 평평한 길도 SRTM 잡음 때문에 오르막이 조금 잡힌다(아래 '속도 계산' 참고).

## 속도 계산

- 실시간 속도 = 기준 속도 × (0.7 + 0.5 × 최근 8박 정확도) × 지형 계수(평지 1.0 · 오르막 0.85 · 내리막 1.1)
- 지형(오르막·내리막)은 SRTM 고도에서 계산 (`tools/build_elevation.py`). SRTM은 나무·건물이 섞인 표면 고도라 평지(한강변)에도 약간의 잡음이 있다
- 페이스 = 60 ÷ 속도, 환산 시간 = 실제 거리 ÷ 평균 속도
- 게임 속도는 플레이어가 고른다: 지도 위 이동 = 실제 속도 × 배수(×5 · ×10 · ×20, ×5면 1.8km 쉬움 코스가 약 2분 50초). 마지막 선택은 브라우저에 저장된다. (`courses.js`의 `duration`은 이제 쓰지 않음)
- FEVER(콤보 16 이상) 동안 속도 × 1.12

## 폴더

```
index.html        화면(홈 · RUN · TO · RAVE · 소개)
css/style.css     A안 컬러·타입·레이아웃
js/courses.js     코스 데이터 10개 (코스 추가는 여기만, 기본 곡은 js/tracks.js의 DEFAULT_TRACK)
js/tracks.js      오리지널 테크노 10곡 패턴 (120~145 BPM)
js/beat.js        음악 엔진: 드럼·베이스·애시드·스탭·아르페지오·패드를 실시간 합성, 일시정지는 오디오 시계 정지.
                  곡 구성: 인트로 8마디 → [그루브 8 · 드롭 16 · 브레이크 8] 32마디 반복. 8마디마다 필인, 섹션 첫 박에 크래시,
                  브레이크는 킥·베이스를 빼고 필터를 닫았다가 스네어 롤·라이저로 드롭. 게임 노트도 브레이크에선 반 박자.
                  플레이리스트는 누르면 엔진으로 바로 틀고, 뒤에서 32마디(약 1분) 루프 파일을 만들어 같은 자리에서 넘긴다(반복 재생)
js/scenery.js     달리는 화면 지도 배경: 건물 블록·한강(서울 구 경계선 기반)·하천·호수·산·공원(숲 면)·다리 + 시설 표시. 코스별 설정은 SCENE
js/pois.js        코스 주변 실제 시설 목록 (OpenStreetMap API에서 받아 길에서 가까운 것만 고름)
js/seoul.js       서울 외곽선·구 경계·한강 (통계청 2013 행정구역, southkorea/seoul-maps)
assets/audio/     홈 화면 배경 음악 (달리는 화면에서는 꺼짐)
js/route.js       위도·경도 → 지도 좌표 변환, 따라가는 지도와 미니맵
js/ticket.js      입장권 캔버스
js/app.js         화면 전환 · 게임 루프 · 판정 · 결과
assets/svg/       A안 원본 SVG(source-A-logo-*.svg)와 이를 묶은 sprite.svg
assets/img/       시그니처·워드마크·초록 심볼 (PNG)
assets/mockup/    포스터·리스트밴드·캔 목업 (JPG로 압축)
```

## 피규어 쓰는 법

`index.html` 맨 위에 SVG 스프라이트가 들어 있다. 아무 데서나 이렇게 쓰면 `app.js`가 채워 준다.

```html
<svg class="내클래스" data-fig="fig-run"></svg>
```

| id | 그림 |
| --- | --- |
| `fig-run` · `fig-jump` · `fig-dance` | 꽉 찬 피규어 3종 (별 포함) |
| `line-run` · `line-jump` · `line-dance` | 선 피규어 3종 |
| `fig-group` · `line-group` | 세 피규어가 이어진 그룹 |
| `line-two` | 선으로 된 심볼 '2' |
| `r2r-sig` · `r2r-stack` · `r2r-short` · `r2r-symbol` | 로고: 기본형 · 세로형 · 약칭형 R2R · 심볼 (Figma 브랜드 매뉴얼) |

색은 CSS `color`(몸), `--star`(별), 선 굵기는 `--line`으로 바꾼다.

## 로컬에서 보기

입장권 저장(canvas)은 `file://`에서 막히므로 로컬 서버로 연다.

```bash
python3 -m http.server 8000
# http://localhost:8000
```

테스트용 주소 옵션: `?nointro`(시작 모션 끄기), `?fast=5`(고른 게임 속도에 5배 더), `?screen=about`(특정 화면으로 바로), `?debug=1`

## GitHub Pages

Settings → Pages → Branch `main` / `(root)` → Save. 잠시 뒤 `https://<아이디>.github.io/run2rave_raw/`에서 열린다.

## 할 일

- [x] 피규어·심볼 '2'를 원본 SVG로 교체
- [x] 시그니처·워드마크·약칭형·심볼을 Figma 브랜드 매뉴얼의 원본 벡터로 교체 (`assets/svg/brand/`, 스프라이트 `r2r-sig` · `r2r-stack` · `r2r-short` · `r2r-symbol`, 입장권은 `js/brand.js` 패스)
- [x] 첫 화면과 PC 배경은 비우고, 브랜드 포즈 한 장만 스티커처럼(굵은 컷 라인) 둠: 첫 화면은 달리기 포즈, PC 배경은 코스 사진 위에 난이도별 포즈
- [x] 서체·색을 브랜드 매뉴얼 기준으로: Unbounded + Noto Sans KR (작은 한글·UI는 Pretendard), #EBFF50 · #0A0A0A · #EEEEEE · #3E5FD8 · #F04BA6 · #8EE000
- [x] 코스 경로를 OpenStreetMap 실제 길 데이터로 교체 (`data/osm-export.geojson` → `tools/build_routes.py`)
- [x] 코스 10개로 확장 (추가 7코스: OSM API에서 받은 길로 경로 계산 → `data/new-routes-raw.json` → `tools/build_new_routes.py` → `tools/build_elevation.py`)
- [ ] 코스별 배경 일러스트 (철길·동네 / 강변·다리 / 숲·언덕)
- [ ] 전시 태블릿에서 박자 판정 테스트

## 크레딧과 고지

- RUN2RAVE는 수업 과제를 위해 만든 **가상의 브랜드**이며, 같은 이름의 실제 행사·단체와 관련이 없다. 코스 끝 레이빙 베뉴도 모두 가상의 장소다.
- 브랜드 기획·디자인 시스템(로고, 심볼, 피규어): Team 3 브랜드 프로포절 A안 '살아있는 내면의 공명'
- 지도 데이터: © OpenStreetMap contributors (ODbL) · 고도: NASA SRTM
- AI: Claude (Anthropic) — 테크노 10곡 작곡·사운드, 코딩 (사이트에는 CREDITS와 플레이리스트에 한 줄로 표기)
- 배경 음악: Jeremy Black, "You Know Me" (사용 조건 확인 필요)
- 폰트: Unbounded, Noto Sans KR (SIL Open Font License)
- 코스 사진: Wikimedia Commons (사진마다 저작자·라이선스는 `js/photos.js`와 소개 화면 CREDITS)
