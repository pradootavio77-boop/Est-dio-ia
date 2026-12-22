
import React from 'react';
import { Player } from '@remotion/player';
import VideoComposition from './VideoComposition.jsx';

export default function VideoPlayer({
  title = 'Meu vídeo',
  background = '#101a35',
  characters = [],
  scenes = [],
  durationInSeconds = 30,
  audio = null
}) {
  const fps = 30;

  const durationInFrames = Math.max(
    1,
    Math.round(durationInSeconds * fps)
  );

  return (
    <div style={{
      width: '100%',
      aspectRatio: '16 / 9',
      overflow: 'hidden',
      borderRadius: 12,
      background: '#050812'
    }}>
      <Player
        component={VideoComposition}
        inputProps={{
          title,
          background,
          characters,
          scenes,
          audio
        }}
        durationInFrames={durationInFrames}
        compositionWidth={1920}
        compositionHeight={1080}
        fps={fps}
        controls
        style={{
          width: '100%',
          height: '100%'
        }}
      />
    </div>
  );
}
