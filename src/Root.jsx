
import React from 'react';
import { Composition } from 'remotion';
import VideoComposition from './VideoComposition.jsx';

export default function RemotionRoot() {
  return (
    <>
      <Composition
        id="EstudioIA"
        component={VideoComposition}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: 'Meu vídeo criado no Estúdio IA',
          background: '#101a35'
        }}
      />
    </>
  );
}
