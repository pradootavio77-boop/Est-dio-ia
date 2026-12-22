
import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  useVideoConfig
} from 'remotion';

export default function VideoComposition({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35'
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(
    frame,
    [0, Math.min(20, fps)],
    [0, 1],
    { extrapolateRight: 'clamp' }
  );

  const scale = interpolate(
    frame,
    [0, Math.min(20, fps)],
    [0.7, 1],
    { extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        background,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 60
      }}
    >
      <div
        style={{
          opacity,
          transform: `scale(${scale})`,
          fontSize: 64,
          fontWeight: 900,
          textAlign: 'center',
          color: 'white'
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
}
