# VIDDO-RENDER

VIDDO의 실제 영상 합성 서버입니다. 이미지 + 음성 + 자막을 받아서 Remotion으로 실제 MP4 파일을 렌더링합니다.

이전 버전은 `POST /render-video`가 입력값과 무관하게 항상 같은 샘플 영상(flower.mp4) URL을 반환하는
자리표시자(stub)였습니다. 이번 버전은 실제로 Remotion(`@remotion/bundler`, `@remotion/renderer`)을
사용해 이미지에 Ken Burns 줌 효과를 주고, 음성을 입히고, 자막을 타이밍에 맞춰 번인(burn-in)한 뒤
`/renders` 폴더에 MP4로 저장하고 그 공개 URL을 돌려줍니다.

## API

### `POST /render-video`

```json
{
  "imageUrl": "https://.../scene.png",
  "audioUrl": "https://.../voice.mp3",
  "subtitles": [
    { "id": 1, "start": 0, "end": 2.4, "text": "첫 번째 자막" }
  ],
  "videoFormat": "shorts"
}
```

- `imageUrl`은 반드시 **공개 접근 가능한 URL**이어야 합니다 (base64 data URL 불가).
- `audioUrl`은 선택 사항입니다. 없으면 무음 영상이 만들어집니다.
- `videoFormat`은 `shorts`(9:16) / `longform`(16:9) / `square`(1:1) 중 하나입니다.
- 응답:

```json
{ "success": true, "videoUrl": "https://.../renders/viddo-xxxx.mp4" }
```

## 로컬 실행

```bash
npm install
npm start
```

## 배포 시 주의사항 (중요)

Remotion 렌더링은 내부적으로 **헤드리스 Chromium**과 **ffmpeg**를 사용합니다. Render.com의 기본
Node 웹 서비스 환경에는 Chromium 실행에 필요한 시스템 라이브러리가 빠져 있을 수 있습니다.

권장 방법:

1. Render.com에서 **Docker** 배포를 사용하고, Remotion 공식 Docker 가이드를 따르세요.
   (https://www.remotion.dev/docs/miscellaneous/render-in-docker)
2. 또는 렌더링 전용 서버를 Chromium이 기본 설치된 환경(Fly.io, 자체 VM 등)에 올리세요.
3. `PUBLIC_BASE_URL` 환경 변수를 설정하면 응답으로 내려주는 `videoUrl`의 도메인을 명시적으로
   고정할 수 있습니다 (프록시/CDN 뒤에 있을 때 유용).

## 폴더 구조

- `server.js` — Express API. 요청을 받아 Remotion 번들을 렌더링합니다.
- `remotion/Root.jsx` — Remotion 컴포지션 등록.
- `remotion/KenBurnsSubtitleVideo.jsx` — 실제 영상 템플릿(이미지 줌 + 오디오 + 자막).
- `renders/` — 렌더링된 mp4 파일이 저장되는 폴더(정적 서빙됨). 실행 시 자동 생성됩니다.
