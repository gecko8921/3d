import React from 'react';
import { Composition } from 'remotion';
import { SocialVideo, SocialVideoProps } from './SocialVideo';

export const FPS = 30;
export const FORMATS = {
  '9x16': { width: 1080, height: 1920 },
  '1x1': { width: 1080, height: 1080 },
  '16x9': { width: 1920, height: 1080 },
} as const;

const defaults: SocialVideoProps = {
  title: 'Preview', avatar: null, audio: null, duration: 5,
  words: [{ text: 'Preview', start: 0, end: 1 }], broll: [], accent: '#FFD400',
};

export const Root: React.FC = () => (
  <>
    {Object.entries(FORMATS).map(([id, size]) => (
      <Composition
        key={id}
        id={`social-${id}`}
        component={SocialVideo}
        fps={FPS}
        {...size}
        durationInFrames={FPS * 5}
        defaultProps={defaults}
        calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.duration * FPS) })}
      />
    ))}
  </>
);
