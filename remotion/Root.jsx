import React from "react";
import { Composition } from "remotion";
import { KenBurnsSubtitleVideo } from "./KenBurnsSubtitleVideo.jsx";

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="KenBurnsSubtitleVideo"
        component={KenBurnsSubtitleVideo}
        durationInFrames={240}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          imageUrl: "",
          audioUrl: null,
          subtitles: [],
          width: 1080,
          height: 1920,
        }}
      />
    </>
  );
};
