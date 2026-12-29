import React from 'react';
import { Composition } from 'remotion';
import VideoComposition from './VideoComposition.jsx';
import { resolverFormatoVideo } from './videoTemplates.js';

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
        calculateMetadata={({ props }) => {
          const fmt = resolverFormatoVideo(props?.aspectRatio || props?.formato || '16:9', props?.resolution || '1080p');
          const scenes = Array.isArray(props?.scenes) ? props.scenes : [];
          const durs = Array.isArray(props?.sceneDurations) ? props.sceneDurations : [];
          const totalSec = scenes.length
            ? scenes.reduce((acc, s, i) => acc + Math.max(1, Number(durs[i] ?? s?.durationInSeconds) || 5), 0)
            : 10;
          return {
            width: fmt.width,
            height: fmt.height,
            durationInFrames: Math.max(30, Math.round(totalSec * 30)),
            fps: 30
          };
        }}
        defaultProps={{
          title: 'MOTION STUDIO',
          background: '#0a0a0a',
          aspectRatio: '16:9',
          videoType: 'animacao_2d'
        }}
      />
    </>
  );
}
