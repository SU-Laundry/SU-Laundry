<div align="center">

<img src="public/icon-192.png" width="96" alt="SU Laundry 아이콘" />

# SU Laundry

**세탁실을 더 똑똑하고 편하게**

삼육대학교 생활교육원(기숙사) 공용 세탁실을 위한 센서 기반 스마트 세탁 관리 서비스

[🔗 미리보기 (모바일 웹)](https://su-laundry.vercel.app/) · [서비스 기획서](docs/SU_Laundry_서비스_기획서_v1.0.md) · [UI 디자인 기획서](docs/SU_Laundry_UI_디자인_기획서_v1.0.md)

</div>

---

## 어떤 문제를 푸나요?

기숙사 세탁실에서 자주 겪는 불편은 이런 것들이에요.

- 세탁실까지 내려갔는데 **빈 세탁기가 없다**
- 세탁이 끝났는데 **세탁물이 그대로 남아 있어** 다음 사람이 못 쓴다
- 저녁 시간에는 **누가 다음에 쓸지** 몰라 기다리기만 한다

SU Laundry는 "세탁기가 돌아가고 있나"만 알려주는 게 아니라
**언제 쓸 수 있는지 · 누가 다음에 쓰는지 · 끝난 뒤 실제로 비워졌는지**까지 관리합니다.

## 어떻게 동작하나요?

```
세탁기 (진동 센서 + 문 개폐 센서)
   → ESP32 센서 노드
   → 백엔드 (상태 · 예약 · 세션 · 알림 · 로그)
   → 모바일 앱 / 웹
```

- **진동 센서**로 세탁기 작동·종료를 자동 감지 → 사용자가 "시작/완료"를 누를 필요가 없어요.
- **문 개폐 센서**로 세탁물을 꺼내는 동작을 추정해요.
- **피크 시간(18:00~22:00)에만 예약제**를 운영하고, 그 외 시간은 자유 이용이에요.
- 카메라는 쓰지 않고, 개인정보는 최소한만 수집합니다.
- 기존 세탁 결제 앱을 대체하지 않아요. 결제 이후의 세탁실 이용 경험을 개선하는 서비스입니다.

## 주요 기능

| 기능 | 설명 |
|---|---|
| 🧺 세탁실 현황 | 생활관별 세탁기·건조기 상태를 한눈에 (사용 가능 / 사용 중 / 사용 완료 / 예약됨 / 점검 중) |
| 📅 피크 시간 예약 | 1시간 단위 슬롯 예약, 1인 1건, 시작 전 취소 가능 |
| ⏱️ 노쇼 자동 해제 | 예약 시간에 사용이 확인되지 않으면 자동 해제, 3회 누적 시 30일 예약 제한 |
| 🔔 알림 | 세탁 완료 · 수거 지연 재알림 · 수거 요청 · 예약 시작 · 예약 자동 해제 |
| 🙋 수거 요청 | 세탁물이 남아 있으면 이전 사용자에게 알리기 |
| 🛠️ 고장 신고 | 유형 선택 + 설명 + 사진(선택) → 즉시 '점검 중'으로 표시 |
| 🏠 생활관 선택 | 시온관 · 브니엘관 · 살렘관 · 에덴관 · 뉴스타트관 |

## 화면 구성

하단 탭 5개: **홈 / 세탁실 / 예약 / 알림 / 마이**

그 밖에 스플래시, 온보딩(3장), 생활관 선택, 세탁기 상세, 고장 신고, 예약 완료, 세탁 완료 안내, 내 세탁, 예약 내역, 도움말 화면이 있어요.

> 이 저장소는 **프론트엔드 + 목(mock) 데이터**로 동작하는 시연용 앱이고, [Vercel](https://su-laundry.vercel.app/)로 배포해요. 별도 백엔드 없이 센서 상태·예약·알림을 목 데이터로 시뮬레이션합니다. 직접 만든 예약·고장 신고·수거 요청은 브라우저(localStorage)에 저장돼 새로고침해도 남고, **마이 > 데모 데이터 초기화**로 처음 상태로 되돌릴 수 있어요.
> 목 데이터는 메모리에만 있어서 새로고침하면 새로 만든 예약·신고가 초기화돼요.

## 기술 스택

- **React 18 + TypeScript + Vite 5**, react-router-dom 6
- **PWA**: vite-plugin-pwa (설치형 모바일 웹)
- **앱 패키징**: Capacitor 6 (Android)
- **배포**: Vercel (`main`에 푸시하면 자동 배포) · Docker(nginx)는 로컬 확인용
- 아이콘 lucide-react, 폰트 Pretendard

## 실행 방법

### Docker로 실행

```bash
docker compose up --build -d
# → http://localhost:8080
docker compose down   # 중지
```

### 개발 서버 (핫리로드)

```bash
npm install
npm run dev
# → http://localhost:5173  (같은 Wi-Fi의 휴대폰에서 PC IP:5173으로 접속 가능)
```

### 빌드 / 앱 패키징

```bash
npm run build          # 타입체크 + 빌드
npm run cap:sync       # 빌드 후 Capacitor 동기화
npx cap add android    # 최초 1회
npx cap open android   # Android Studio에서 열기
npm run cap:icons      # resources/ 아이콘으로 Android·iOS 아이콘 생성 (cap add 후)
```

**앱 아이콘** — 원본은 `resources/icon-source.png`. `resources/icon-only.png`(1024, 모서리 채운 정사각형)·`icon-foreground.png`/`icon-background.png`(Android 적응형)는 `@capacitor/assets`가 읽는 패키징용 원본이고, 웹·PWA용은 `public/`(favicon, apple-touch-icon, icon-192/512, maskable)에 있어요.

> 모바일 화면 기준이에요. PC에서는 브라우저 개발자 도구의 기기 모드(390px)로 보거나, 넓은 화면에서 자동으로 표시되는 폰 프레임으로 확인하세요.

## 폴더 구조

기능(feature) 단위로 나눴어요. 기능 폴더는 `index.ts`로 공개할 것만 내보내고, 바깥에서는 `@/features/<기능>`으로만 가져옵니다.

```
src/
  main.tsx
  app/                 앱 조립: 라우터(App), 스플래시·온보딩 분기(RootGate), 레이아웃·하단 탭·PC 폰 프레임(layout/)
  pages/               라우트별 화면 — 기능을 조합만 하고 로직은 features에 둠
  features/
    machine/           세탁기·건조기 조회, 상태 표시 규칙, 상태 배지·기기 카드
    laundry/           내 세탁(세션), 수거 요청
    reservation/       예약·취소·노쇼, 피크 시간 계산, 예약 상태 표시
    dormitory/         생활관 목록·요약, 선택한 생활관 공유(useDorm)
    notification/      알림 목록, PUSH 추상화
    fault-report/      고장 신고, 사진 압축
      (각 기능: api/ 데이터 접근 · model/ 상태·규칙 · ui/ 컴포넌트 · lib/ 유틸 · index.ts 공개 API)
  shared/
    ui/                Page·캐릭터·확인 시트·안내 배너·Pill 등 공통 UI
    lib/               시간 포맷, useAsync, useNow, 기기 설정 저장(prefs)
    config/            정책 값 (피크 시간, Grace Time, 노쇼 기준 등) — 여기서만 수정
    types/             데이터 모델 타입 (기획서 데이터 모델 기준)
    api/mock/          목 DB·목 서버 헬퍼·변경 저장(persist) — 앱의 모든 데이터가 여기서 나옴
    styles/            디자인 토큰, 전역 스타일
    assets/            캐릭터 이미지
docs/                  서비스·UI 기획서, 캐릭터 원본
```

## 프로젝트 정보

- 삼육대학교 정보기술과혁신 **캡스톤 디자인** 프로젝트
- 일정: 2026년 11월 ~ 12월 3주 발표
- 캐릭터: 삼육대학교 캐릭터 (`docs/assets/SUCharactor.png`)
