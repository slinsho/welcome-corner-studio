import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useAudio } from '@/contexts/AudioContext';

interface AudioWaveformProps {
  barCount?: number;
  className?: string;
}

const AudioWaveform: React.FC<AudioWaveformProps> = ({ barCount = 40, className = '' }) => {
  const { isPlaying, currentTime, duration, audioRef } = useAudio();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationRef = useRef<number>(0);
  const [bars, setBars] = useState<number[]>(Array(barCount).fill(0.15));

  // Connect analyser to audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;

      if (!sourceRef.current) {
        sourceRef.current = ctx.createMediaElementSource(audio);
      }

      if (!analyserRef.current) {
        analyserRef.current = ctx.createAnalyser();
        analyserRef.current.fftSize = 128;
        analyserRef.current.smoothingTimeConstant = 0.75;
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(ctx.destination);
      }
    } catch (e) {
      // AudioContext already created or not supported
      console.warn('[Waveform] Audio context setup:', e);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [audioRef]);

  // Animate bars from analyser data
  const animate = useCallback(() => {
    if (!analyserRef.current || !isPlaying) return;

    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    // Map frequency data to bar heights
    const step = Math.floor(dataArray.length / barCount);
    const newBars: number[] = [];
    for (let i = 0; i < barCount; i++) {
      const idx = Math.min(i * step, dataArray.length - 1);
      const value = dataArray[idx] / 255;
      // Add minimum height and smooth
      newBars.push(Math.max(0.08, value * 0.9));
    }
    setBars(newBars);

    animationRef.current = requestAnimationFrame(animate);
  }, [isPlaying, barCount]);

  useEffect(() => {
    if (isPlaying && analyserRef.current) {
      // Resume audio context if suspended
      audioContextRef.current?.resume();
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      // Set idle bars when paused
      setBars(prev => prev.map(v => Math.max(0.08, v * 0.5)));
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, animate]);

  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <div className={`flex items-end gap-[1.5px] h-8 ${className}`}>
      {bars.map((height, i) => {
        const barProgress = i / barCount;
        const isPast = barProgress <= progress;

        return (
          <div
            key={i}
            className="flex-1 rounded-full transition-all duration-75"
            style={{
              height: `${Math.max(12, height * 100)}%`,
              backgroundColor: isPast
                ? 'hsl(var(--primary))'
                : 'hsl(var(--muted-foreground) / 0.3)',
              minWidth: '2px',
            }}
          />
        );
      })}
    </div>
  );
};

export default AudioWaveform;
