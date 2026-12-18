import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

type Word = { text: string; start: number; end: number };
type Broll = { src: string; start: number; end: number };
export type SocialVideoProps = {
  title: string;
  avatar: string | null;   // avatar.mp4 from Tavus (has the voice baked in)
  audio: string | null;    // used only when there is no avatar video
  duration: number;
  words: Word[];
  broll: Broll[];
  accent: string;
};

const isVideo = (s: string) => /\.(mp4|mov|webm)$/i.test(s);

const AvatarLayer: React.FC<{ src: string | null }> = ({ src }) =>
  src ? (
    <OffthreadVideo src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  ) : (
    <AbsoluteFill style={{ background: 'linear-gradient(160deg,#1b2735,#090a0f)', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ color: '#ffffff55', fontSize: 48, fontFamily: 'sans-serif' }}>avatar.mp4 goes here</div>
    </AbsoluteFill>
  );

// Full-screen B-roll with a slow pan (360° panoramas pan sideways, others gently zoom).
const BrollLayer: React.FC<{ src: string; frames: number }> = ({ src, frames }) => {
  const f = useCurrentFrame();
  const t = f / Math.max(frames, 1);
  const fade = interpolate(f, [0, 6, frames - 6, frames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (isVideo(src)) {
    return <AbsoluteFill style={{ opacity: fade }}><OffthreadVideo muted src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></AbsoluteFill>;
  }
  const pano = /360|pano/i.test(src);
  const style: React.CSSProperties = pano
    ? { height: '100%', width: 'auto', maxWidth: 'none', transform: `translateX(${-t * 35}%)` }
    : { width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + t * 0.1})` };
  return (
    <AbsoluteFill style={{ opacity: fade, overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(src)} style={style} />
    </AbsoluteFill>
  );
};

// Picture-in-picture bubble so your face stays on screen during B-roll.
const Bubble: React.FC<{ src: string | null; size: number; from: number }> = ({ src, size, from }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  if (!src) return null;
  return (
    <div style={{
      position: 'absolute', right: size * 0.25, top: size * 0.35, width: size, height: size,
      borderRadius: '50%', overflow: 'hidden', border: '6px solid white', transform: `scale(${s})`,
      boxShadow: '0 10px 40px #0008',
    }}>
      <OffthreadVideo muted startFrom={from} src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );
};

// Word-by-word captions, 3 words per line, current word highlighted and popped.
const Captions: React.FC<{ words: Word[]; accent: string }> = ({ words, accent }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const now = f / fps;
  const idx = words.findIndex((w) => now >= w.start && now < w.end + 0.15);
  if (idx < 0) return null;
  const g0 = idx - (idx % 3);
  const group = words.slice(g0, g0 + 3);
  const fontSize = Math.round(Math.min(width, height) * 0.085);
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: height * 0.2 }}>
      <div style={{ display: 'flex', gap: fontSize * 0.3, flexWrap: 'wrap', justifyContent: 'center', maxWidth: width * 0.9 }}>
        {group.map((w, i) => {
          const active = g0 + i === idx;
          const pop = active ? spring({ frame: f - Math.round(w.start * fps), fps, config: { damping: 12, stiffness: 200 } }) : 0;
          return (
            <span key={i} style={{
              fontFamily: '"Montserrat","Arial Black",sans-serif', fontWeight: 900, fontSize,
              textTransform: 'uppercase', color: active ? accent : 'white',
              WebkitTextStroke: `${fontSize * 0.06}px black`, paintOrder: 'stroke',
              textShadow: '0 6px 18px #000a', transform: `scale(${1 + pop * 0.12})`, display: 'inline-block',
            }}>{w.text}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC<{ accent: string }> = ({ accent }) => {
  const f = useCurrentFrame();
  const { durationInFrames, height } = useVideoConfig();
  return <div style={{ position: 'absolute', top: 0, left: 0, height: height * 0.006, width: `${(f / durationInFrames) * 100}%`, background: accent }} />;
};

export const SocialVideo: React.FC<SocialVideoProps> = (p) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: 'black' }}>
      <AvatarLayer src={p.avatar} />
      {!p.avatar && p.audio ? <Audio src={staticFile(p.audio)} /> : null}
      {p.broll.map((b, i) => {
        const from = Math.round(b.start * fps);
        const frames = Math.max(1, Math.round((b.end - b.start) * fps) + 8);
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <BrollLayer src={b.src} frames={frames} />
            <Bubble src={p.avatar} size={Math.min(width, height) * 0.32} from={from} />
          </Sequence>
        );
      })}
      <Captions words={p.words} accent={p.accent} />
      <ProgressBar accent={p.accent} />
    </AbsoluteFill>
  );
};
