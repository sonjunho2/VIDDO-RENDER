import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const KenBurnsSubtitleVideo = ({ imageUrl, audioUrl, subtitles = [] }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  // Slow Ken Burns zoom across the whole clip so a single still image
  // doesn't feel static.
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {imageUrl ? (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <Img
            src={imageUrl}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${scale})`,
            }}
          />
        </AbsoluteFill>
      ) : null}

      {audioUrl ? <Audio src={audioUrl} /> : null}

      {subtitles.map((cue) => {
        const from = Math.max(0, Math.round(cue.start * fps));
        const cueDuration = Math.max(1, Math.round((cue.end - cue.start) * fps));

        return (
          <Sequence key={cue.id} from={from} durationInFrames={cueDuration} layout="none">
            <AbsoluteFill
              style={{
                justifyContent: "flex-end",
                alignItems: "center",
                paddingBottom: 140,
                paddingLeft: 60,
                paddingRight: 60,
              }}
            >
              <div
                style={{
                  background: "rgba(0,0,0,0.6)",
                  color: "white",
                  fontSize: 46,
                  fontWeight: 800,
                  padding: "18px 28px",
                  borderRadius: 20,
                  textAlign: "center",
                  lineHeight: 1.35,
                  fontFamily: "'Noto Sans KR', 'Apple SD Gothic Neo', Arial, sans-serif",
                  maxWidth: "100%",
                }}
              >
                {cue.text}
              </div>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
