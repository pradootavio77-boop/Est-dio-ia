
import React from 'react';
import {
  AbsoluteFill,
  Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate
} from 'remotion';

export default function VideoComposition({
  title = 'Meu vídeo',
  background = '#101a35',
  characters = [],
  scenes = [],
  audio = null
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
        background: activeScene?.background || background,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden'
      }}
    >
      {audio?.src && (
        <Audio
          src={audio.src}
          volume={audio.volume ?? 1}
        />
      )}

      <div
        style={{
          position: 'absolute',
          top: 70,
          width: '90%',
          color: 'white',
          fontSize: 64,
          fontWeight: 900,
          textAlign: 'center',
          opacity: entrance
        }}
      >
        {activeScene?.name || title}
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 50,
        marginTop: 100
      }}>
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
              <div style={{
                width: 220,
                height: 300,
                borderRadius: 100,
                background: '#6655e8',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                fontSize: 90
              }}>
                🧍
              </div>
            )}

            <h2>{character.name}</h2>
          </div>
        ))}
      </div>

      {activeScene?.description && (
        <div style={{
          position: 'absolute',
          bottom: 90,
          color: 'white',
          fontSize: 30,
          textAlign: 'center',
          width: '85%'
        }}>
          {activeScene.description}
        </div>
      )}
    </AbsoluteFill>
  );
}
