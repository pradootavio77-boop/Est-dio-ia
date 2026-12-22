
import React from 'react';
import { Composition, registerRoot } from 'remotion';
import VideoComposition from './VideoComposition.jsx';

function RemotionRoot() {
  return (
    <Composition
      id="EstudioIA"
      component={VideoComposition}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        title: 'Meu primeiro vídeo',
        background: '#101a35',
        characters: [],
        scenes: [],
        sceneDurations: [],
        audioClips: []
      }}
    />
  );
}

registerRoot(RemotionRoot);
