import React, { useState, useRef, useEffect } from 'react';
import { 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Sparkles,
  GraduationCap
} from 'lucide-react';

/**
 * Fullscreen Video Introduction Component
 * 
 * Plays the official "A Seat To Study" LPU promo video before the website opens.
 * Features:
 * - Autoplays seamlessly with intelligent muted fallback if browser policies block audio
 * - Prominent "Skip Intro" button with keyboard & touch accessibility
 * - Interactive audio unmute toggle & playback progress tracking
 * - Smooth fade-out transition revealing the main website upon finish or skip
 * - Session persistence: plays once per browsing session (sessionStorage)
 * - Error resilient: falls back safely to reveal site if video fails to load
 */
export default function IntroAnimation({ onComplete, forceShow = false }) {
  const videoRef = useRef(null);
  const [stage, setStage] = useState('loading'); // 'loading' | 'playing' | 'fadeout' | 'done'
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    // If not forced and already seen in this session, skip immediately
    if (!forceShow) {
      const hasSeen = sessionStorage.getItem('ast_video_intro_seen');
      if (hasSeen) {
        setStage('done');
        if (onComplete) onComplete();
        return;
      }
    }

    setStage('playing');

    // Attempt unmuted autoplay; if browser blocks, fallback to muted autoplay
    const timer = setTimeout(() => {
      if (videoRef.current) {
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
            })
            .catch(() => {
              // Browser blocked unmuted autoplay -> switch to muted and play
              setIsMuted(true);
              if (videoRef.current) {
                videoRef.current.muted = true;
                videoRef.current.play().catch((err) => {
                  console.warn('[VIDEO INTRO] Autoplay failed:', err);
                });
              }
            });
        }
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [forceShow, onComplete]);

  // Graceful exit: fade out and unmount
  const handleFinish = () => {
    if (stage === 'fadeout' || stage === 'done') return;
    setStage('fadeout');
    sessionStorage.setItem('ast_video_intro_seen', 'true');

    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch (e) {
        // ignore
      }
    }

    setTimeout(() => {
      setStage('done');
      if (onComplete) onComplete();
    }, 600);
  };

  // Video time update handler
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Video metadata loaded
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
    }
  };

  // Toggle Mute / Unmute
  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // If session marked as done, remove completely from DOM
  if (stage === 'done') {
    return null;
  }

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      role="dialog"
      aria-label="A Seat To Study - Welcome Video"
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-black text-white select-none overflow-hidden transition-opacity duration-600 ${
        stage === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Ambient Glow */}
      <div className="absolute inset-0 bg-radial from-slate-900/60 via-black to-black pointer-events-none z-0" />

      {/* Main Video Element */}
      <div className="absolute inset-0 flex items-center justify-center z-10 bg-black">
        <video
          ref={videoRef}
          src="/videos/intro-promo.mp4"
          playsInline
          autoPlay
          muted={isMuted}
          onEnded={handleFinish}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onError={handleFinish}
          className="w-full h-full object-cover md:object-contain"
        />
      </div>

      {/* Top Overlay Bar: University Branding & Prominent Skip Button */}
      <div className="relative z-30 p-4 sm:p-6 flex items-center justify-between w-full max-w-7xl mx-auto pointer-events-auto">
        
        {/* Brand Lockup */}
        <div className="flex items-center gap-3 bg-slate-950/70 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/15 shadow-xl">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white p-0.5 shadow-md shrink-0">
            <img
              src="/images/lpu-emblem.png"
              alt="Lovely Professional University"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-black tracking-tight text-white">
                A Seat To Study
              </span>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#F36F21] text-white">
                NAAC A++
              </span>
            </div>
            <p className="text-[11px] text-sky-200 font-medium hidden sm:block">
              Lovely Professional University • Campus Space Availability
            </p>
          </div>
        </div>

        {/* PROMINENT SKIP BUTTON */}
        <button
          type="button"
          onClick={handleFinish}
          className="group flex items-center gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-slate-950 font-black text-xs sm:text-sm shadow-2xl shadow-sky-500/40 border border-white/30 backdrop-blur-xl transition-all transform active:scale-95 cursor-pointer"
          aria-label="Skip video and open website"
        >
          <span>Skip Intro</span>
          <SkipForward className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>

      </div>

      {/* Bottom Overlay Controls & Progress Bar */}
      <div className="relative z-30 p-4 sm:p-6 w-full max-w-7xl mx-auto flex flex-col gap-3 pointer-events-auto">
        
        <div className="flex items-center justify-between gap-4">
          
          {/* Audio & Playback Controls */}
          <div className="flex items-center gap-2 sm:gap-3 bg-slate-950/75 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/15 shadow-lg">
            
            {/* Play / Pause Toggle */}
            <button
              type="button"
              onClick={togglePlay}
              className="p-1.5 rounded-xl hover:bg-white/10 text-white transition-colors"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4 text-sky-300" /> : <Play className="w-4 h-4 text-sky-300 fill-sky-300" />}
            </button>

            {/* Audio Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline text-amber-300">Tap to Unmute</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              )}
            </button>

            {/* Time Stamp */}
            <span className="text-xs font-mono text-slate-300 px-1 font-semibold">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

          </div>

          {/* Quick Skip Link */}
          <button
            type="button"
            onClick={handleFinish}
            className="text-xs font-bold text-slate-300 hover:text-white underline-offset-4 hover:underline transition-colors hidden sm:block bg-slate-950/60 px-3 py-1.5 rounded-xl border border-white/10 backdrop-blur-md"
          >
            Enter Website Now &rarr;
          </button>

        </div>

        {/* Video Progression Track */}
        <div 
          onClick={(e) => {
            if (!videoRef.current || !duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickPos = (e.clientX - rect.left) / rect.width;
            videoRef.current.currentTime = clickPos * duration;
          }}
          className="w-full h-1.5 bg-white/20 hover:h-2.5 rounded-full overflow-hidden cursor-pointer transition-all backdrop-blur-xs relative"
          title="Seek video"
        >
          <div 
            className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-[#F36F21] rounded-full transition-all duration-100 shadow-[0_0_12px_rgba(56,189,248,0.7)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

      </div>

    </div>
  );
}