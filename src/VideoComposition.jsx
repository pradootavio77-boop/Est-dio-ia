
import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate
} from 'remotion';

function AnimatedText({ text }) {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, 20],
    [0, 1],
    { extrapolateRight: 'clamp' }
  );

  const scale = interpolate(
    frame,
    [0, 20],
    [0.7, 1],
    { extrapolateRight: 'clamp' }
  );

  return (
    <div style={{
      opacity,
      transform: `scale(${scale})`,
      fontSize: 64,
      fontWeight: 900,
      textAlign: 'center',
      color: 'white',
      padding: 40
    }}>
      {text}
    </div>
  );
}

export default function VideoComposition({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35'
}) {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{
      background,
      justifyContent: 'center',
      alignItems: 'center'
    }}>
      <Sequence durationInFrames={fps * 10}>
        <AnimatedText text={title} />
      </Sequence>
    </AbsoluteFill>
  );
}
