
import React from 'react';
import { Player } from '@remotion/player';
import VideoComposition from './VideoComposition.jsx';

export default function VideoPlayer({
  title = 'Meu vídeo',
  background = '#101a35'
}) {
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
        inputProps={{ title, background }}
        durationInFrames={300}
        compositionWidth={1920}
        compositionHeight={1080}
        fps={30}
        controls
        style={{
          width: '100%',
          height: '100%'
        }}
      />
    </div>
  );
}
