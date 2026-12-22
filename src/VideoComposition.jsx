
import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate
} from 'remotion';

export default function VideoComposition({
  title = 'Meu vídeo',
  background = '#101a35',
  characters = [],
  scenes = []
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = interpolate(
    frame,
    [0, Math.max(1, fps * 0.8)],
    [0, 1],
    { extrapolateRight: 'clamp' }
  );

  const activeScene = scenes.length > 0
    ? scenes[Math.floor(frame / (fps * 5)) % scenes.length]
    : null;

  return (
    <AbsoluteFill
      style={{
        background,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: activeScene?.background || background,
          opacity: 0.8
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 70,
          width: '90%',
          color: 'white',
          fontSize: 64,
          fontWeight: 900,
          textAlign: 'center',
          opacity: entrance,
          transform: `translateY(${(1 - entrance) * 50}px)`
        }}
      >
        {activeScene?.name || title}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 50,
          marginTop: 100
        }}
      >
        {characters.map((character, index) => (
          <div
            key={character.id || index}
            style={{
              textAlign: 'center',
              color: 'white',
              opacity: entrance,
              transform: `translateY(${Math.sin(frame / 12 + index) * 12}px)`
            }}
          >
            {character.photo ? (
              <img
                src={character.photo}
                alt={character.name}
                style={{
                  width: 280,
                  height: 350,
                  objectFit: 'contain',
                  borderRadius: 20
                }}
              />
            ) : (
              <div
                style={{
                  width: 220,
                  height: 300,
                  borderRadius: 100,
                  background: '#6655e8',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  fontSize: 90
                }}
              >
                🧍
              </div>
            )}

            <h2 style={{ fontSize: 34 }}>
              {character.name}
            </h2>
          </div>
        ))}
      </div>

      {activeScene?.description && (
        <div
          style={{
            position: 'absolute',
            bottom: 90,
            color: 'white',
            fontSize: 30,
            textAlign: 'center',
            width: '85%'
          }}
        >
          {activeScene.description}
        </div>
      )}
    </AbsoluteFill>
  );
}
