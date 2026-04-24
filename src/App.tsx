/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  Music as MusicIcon,
  Trophy,
  RefreshCw,
  Terminal,
  Activity,
  Zap,
  Cpu
} from 'lucide-react';

// --- System Types ---

interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number;
  color: string;
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

interface Position {
  x: number;
  y: number;
}

// --- Data Streams ---

const TRACKS: Track[] = [
  { id: '1', title: 'SYNTH_HORIZON_v1.0', artist: 'DEEP_SYNTH_COLL', duration: 184, color: '#00f3ff' }, // Cyan
  { id: '2', title: 'VOID_ENSEMBLE_2099', artist: 'NEURAL_BEATS', duration: 212, color: '#ff00ff' }, // Magenta
  { id: '3', title: 'DATA_DRIFT_BETA', artist: 'CYBER_GEN_AI', duration: 156, color: '#4ade80' }, // Lime
];

const GRID_SIZE = 20;
const INITIAL_SNAKE: Position[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

// --- Sub-Systems ---

const GlitchOverlay = () => (
  <>
    <div className="noise-overlay" />
    <div className="fixed inset-0 scanlines opacity-20 pointer-events-none z-[200]" />
    <div className="fixed inset-0 crt-flicker pointer-events-none z-[199] bg-white/[0.01]" />
  </>
);

const Visualizer = ({ isPlaying }: { isPlaying: boolean }) => (
  <div className="h-[120px] flex items-end justify-end gap-1 px-4">
    {Array.from({ length: 12 }).map((_, i) => (
      <motion.div
        key={i}
        animate={isPlaying ? { 
          height: [`${Math.random() * 80 + 20}%`, `${Math.random() * 80 + 20}%`, `${Math.random() * 80 + 20}%`],
          opacity: [0.3, 0.8, 0.3]
        } : { height: '10%', opacity: 0.1 }}
        transition={{ duration: 0.3 + i * 0.05, repeat: Infinity, ease: 'easeInOut' }}
        className="w-1.5 bg-neon-cyan/50 rounded-t-sm shadow-[0_0_10px_rgba(0,243,255,0.3)]"
      />
    ))}
  </div>
);

const SystemLog = ({ score }: { score: number }) => (
  <div className="p-5 rounded-xl bg-black/60 border border-white/5 font-mono text-[10px] space-y-1 text-white/40">
    <div className="flex justify-between items-center text-neon-magenta/60 border-b border-white/5 pb-2 mb-2">
      <span className="flex items-center gap-2"><Terminal size={10} /> SYS_FEED</span>
      <Activity size={10} />
    </div>
    <p>&gt; MEMORY_USAGE: {Math.floor(Math.random() * 100)}MB</p>
    <p>&gt; SYNC_FREQ: {(1.0 + score / 1000).toFixed(2)}Hz</p>
    <p>&gt; FRAGMENT_BUFF: {score / 10}</p>
    <p>&gt; STATUS: {score > 0 ? 'SYNCHRONIZED' : 'IDLE'}</p>
    <motion.div 
      animate={{ opacity: [1, 0] }}
      transition={{ duration: 0.5, repeat: Infinity }}
      className="w-2 h-3 bg-neon-cyan inline-block translate-y-0.5 ml-1"
    />
  </div>
);

export default function App() {
  // --- Audio State ---
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const currentTrack = TRACKS[trackIndex];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress((prev) => (prev >= 100 ? 0 : prev + 0.1));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  // --- Core Game State ---
  const [snake, setSnake] = useState<Position[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('UP');
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameStarted, setIsGameStarted] = useState(false);

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  const generateFood = useCallback((currentSnake: Position[]) => {
    let newFood: Position;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(seg => seg.x === newFood.x && seg.y === newFood.y)) break;
    }
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection('UP');
    setIsGameOver(false);
    setScore(0);
    setIsGameStarted(true);
    generateFood(INITIAL_SNAKE);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || !isGameStarted) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some((seg) => seg.x === newHead.x && seg.y === newHead.y)
      ) {
        setIsGameOver(true);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => s + 10);
        generateFood(newSnake);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isGameStarted, score, highScore, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    const speed = Math.max(120 - Math.floor(score / 50) * 5, 60);
    gameLoopRef.current = setInterval(moveSnake, speed);
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [moveSnake, score]);

  const toggleMusic = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  return (
    <div className="min-h-screen bg-[#050505] text-slate-200 flex flex-col p-8 font-sans overflow-hidden selection:bg-neon-magenta/30 relative">
      <GlitchOverlay />

      {/* Main Container */}
      <div className="flex-1 max-w-7xl mx-auto w-full flex flex-col z-10">
        
        {/* Header - SOPHISTICATED DARK + GLITCH */}
        <header className="flex justify-between items-center mb-12 border-b border-white/5 pb-10">
          <div className="relative group">
            <h1 className="text-4xl font-serif italic tracking-tighter text-white flex items-baseline glitch-text">
              NeuroSerpent
              <span className="text-[10px] font-pixel not-italic uppercase tracking-[0.4em] ml-8 text-neon-cyan opacity-80 border border-neon-cyan/20 px-3 py-1 rounded bg-black/40">
                Audio_Reactive_Kernel_v2.4
              </span>
            </h1>
            <div className="absolute -bottom-2 left-0 w-32 h-[1px] bg-neon-magenta shadow-[0_0_10px_#ff00ff]" />
          </div>
          
          <div className="flex gap-20 items-center">
            <div className="text-right">
              <p className="text-[9px] uppercase tracking-widest text-white/30 mb-2 font-pixel">Sync_Score</p>
              <p className="text-4xl font-mono text-neon-cyan tracking-tighter font-black">
                {score.toString().padStart(6, '0')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] uppercase tracking-widest text-white/30 mb-2 font-pixel">High_Frequency</p>
              <p className="text-4xl font-mono text-neon-magenta tracking-tighter font-black">
                {highScore.toString().padStart(6, '0')}
              </p>
            </div>
          </div>
        </header>

        {/* Content Matrix */}
        <main className="flex-1 grid grid-cols-12 gap-12 items-start mb-8 overflow-hidden pointer-events-auto">
          
          {/* Library Sub-System */}
          <section className="col-span-3 space-y-8 h-full">
            <div className="space-y-6">
              <h2 className="text-[10px] font-pixel uppercase tracking-[0.2em] text-white/40 border-l-2 border-neon-magenta pl-5">Audio_Repository</h2>
              <div className="space-y-3">
                {TRACKS.map((track, i) => (
                  <motion.div 
                    key={track.id}
                    whileHover={{ x: 5 }}
                    onClick={() => setTrackIndex(i)}
                    className={`group p-5 rounded-2xl transition-all cursor-pointer border ${
                      trackIndex === i 
                      ? 'bg-white/5 border-white/10' 
                      : 'bg-transparent border-white/[0.02] hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className={`text-xs font-pixel ${trackIndex === i ? 'text-white' : 'text-white/40'}`}>
                          0{i + 1}. {track.title}
                        </p>
                        <p className="text-[10px] text-white/20 italic mt-1 font-mono">{track.artist}</p>
                      </div>
                      <div className="translate-y-1">
                        {trackIndex === i && isPlaying ? (
                          <Zap size={12} className="text-neon-cyan animate-pulse" />
                        ) : (
                          <div className="w-1.5 h-1.5 bg-white/5 rounded-full" />
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
            
            <div className="p-6 rounded-2xl bg-gradient-to-br from-white/[0.03] to-transparent border border-white/5 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <p className="text-[10px] font-pixel uppercase tracking-widest text-neon-magenta/60 mb-4">Operational_Log</p>
              <p className="text-[11px] leading-relaxed text-slate-400 font-mono italic">
                &gt; Guided neural snake interface active.
                <br />&gt; Consume data blocks.
                <br />&gt; Avoid perimeter rupture.
              </p>
            </div>

            <SystemLog score={score} />
          </section>

          {/* Core Processing: Snake Game */}
          <section className="col-span-6 flex flex-col items-center justify-center h-full relative">
            <div className="relative w-full max-w-[500px] aspect-square bg-[#030303] border border-white/5 rounded-2xl overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)] ring-8 ring-black/50">
              
              {/* Virtual Grid */}
              <div className="absolute inset-0 grid grid-cols-20 grid-rows-20 opacity-[0.05] pointer-events-none">
                {Array.from({ length: GRID_SIZE }).map((_, i) => (
                  <div key={`v-${i}`} className="border-r border-white/20 h-full" />
                ))}
                {Array.from({ length: GRID_SIZE }).map((_, i) => (
                  <div key={`h-${i}`} className="absolute w-full border-b border-white/20" style={{ top: `${(i/GRID_SIZE)*100}%` }} />
                ))}
              </div>

              {/* Viewport Frame */}
              <div className="absolute inset-0 border-[20px] border-[#050505] pointer-events-none z-20" />

              {!isGameStarted ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#050505]/95 z-30 ring-1 ring-white/10 m-5 rounded-sm">
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-10">
                    <h2 className="text-4xl font-serif italic text-white tracking-tight glitch-text">NEURAL_INIT</h2>
                    <button 
                      onClick={resetGame}
                      className="px-12 py-5 bg-white text-black font-pixel uppercase tracking-[0.3em] text-[9px] rounded-sm hover:invert transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)] active:scale-95"
                    >
                      Establish_Connection
                    </button>
                    <div className="flex gap-2 justify-center">
                      <div className="w-1 h-1 bg-white/40" />
                      <div className="w-1 h-1 bg-white/40" />
                      <div className="w-1 h-1 bg-white/40" />
                    </div>
                  </motion.div>
                </div>
              ) : (
                <div className="relative w-full h-full p-[20px]">
                  <div className="relative w-full h-full">
                    {/* Serpent String */}
                    {snake.map((segment, i) => (
                      <div
                        key={`${segment.x}-${segment.y}-${i}`}
                        className="absolute rounded-sm transition-all duration-75"
                        style={{
                          left: `${(segment.x / GRID_SIZE) * 100}%`,
                          top: `${(segment.y / GRID_SIZE) * 100}%`,
                          width: `${100 / GRID_SIZE}%`,
                          height: `${100 / GRID_SIZE}%`,
                          backgroundColor: i === 0 ? 'white' : i % 2 === 0 ? '#00f3ff' : '#00f3ff80',
                          boxShadow: i === 0 ? '0 0 20px #00f3ff' : 'none',
                          zIndex: 10 + (snake.length - i),
                          transform: `scale(${1 - (i / snake.length) * 0.5})`,
                        }}
                      />
                    ))}

                    {/* Fragment Anchor */}
                    <motion.div
                      animate={{ 
                        scale: [1, 1.4, 1], 
                        rotate: [0, 90, 180, 270, 360],
                        opacity: [0.6, 1, 0.6] 
                      }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="absolute bg-neon-magenta rounded-sm shadow-[0_0_30px_#ff00ff]"
                      style={{
                        left: `${(food.x / GRID_SIZE) * 100}%`,
                        top: `${(food.y / GRID_SIZE) * 100}%`,
                        width: `${100 / GRID_SIZE}%`,
                        height: `${100 / GRID_SIZE}%`,
                        padding: '4px',
                      }}
                    >
                      <div className="w-full h-full bg-white opacity-80" />
                    </motion.div>
                  </div>
                </div>
              )}

              {/* Failure State */}
              <AnimatePresence>
                {isGameOver && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-[#050505]/98 z-40 flex flex-col items-center justify-center p-8 text-center m-5 ring-1 ring-neon-magenta/20 rounded-sm"
                  >
                    <div className="relative mb-6">
                      <h2 className="text-5xl font-serif italic text-white glitch-text">SYNC_LOST</h2>
                      <div className="absolute -inset-1 bg-neon-magenta/20 blur-xl -z-10" />
                    </div>
                    <p className="text-white/20 mb-12 font-pixel tracking-[0.4em] text-[8px] uppercase ring-1 ring-white/5 px-4 py-2">
                      LOG_FINAL: {score}
                    </p>
                    <button 
                      onClick={resetGame}
                      className="px-10 py-4 border border-white/10 text-white font-pixel uppercase tracking-[0.3em] text-[9px] rounded-sm hover:bg-white hover:text-black transition-all"
                    >
                      RE_INITIALIZE
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>

          {/* Feedback Loops */}
          <section className="col-span-3 space-y-14 text-right h-full flex flex-col pt-2 w-full">
            <div className="space-y-6">
              <h2 className="text-[10px] font-pixel uppercase tracking-[0.2em] text-white/40 border-r-2 border-neon-cyan pr-5">Neuro_Vis</h2>
              <Visualizer isPlaying={isPlaying} />
            </div>

            <div className="space-y-10 mt-auto pb-6 pr-2">
              <div className="group">
                <p className="text-[8px] font-pixel uppercase tracking-widest text-white/20 mb-2">Sync_Mult</p>
                <div className="flex items-center justify-end gap-3 translate-x-1 transition-transform group-hover:translate-x-0">
                  <div className="w-12 h-0.5 bg-white/5 flex-grow" />
                  <p className="text-3xl font-serif italic text-white">x{(1 + score / 500).toFixed(2)}</p>
                </div>
              </div>
              <div className="pt-8 border-t border-white/5">
                <p className="text-[8px] font-pixel uppercase tracking-widest text-white/20 mb-2">Bit_Fidelity</p>
                <p className="text-3xl font-serif italic text-white flex items-center justify-end gap-3">
                  <span className="text-[10px] text-neon-cyan font-mono not-italic mt-2">STEREO</span>
                  {isPlaying ? '320_K' : 'SIGNAL_0'}
                </p>
              </div>
              <div className="flex justify-end gap-3 opacity-20">
                <Cpu size={14} />
                <Activity size={14} />
              </div>
            </div>
          </section>
        </main>

        {/* Global Control Bar */}
        <footer className="mt-auto bg-black/60 border border-white/10 rounded-2xl p-7 flex items-center gap-20 backdrop-blur-2xl ring-1 ring-white/5 relative group overflow-hidden">
          <div className="absolute top-0 left-0 h-[1.5px] bg-white w-0 group-hover:w-full transition-all duration-1000 ease-in-out opacity-20" />
          
          <div className="flex-1 flex items-center gap-10">
            <div 
              className="w-16 h-16 rounded-xl flex items-center justify-center transition-all duration-700 relative overflow-hidden"
              style={{ 
                backgroundColor: isPlaying ? 'rgba(0,243,255,0.05)' : 'rgba(255,255,255,0.02)',
                border: `1px solid ${isPlaying ? 'rgba(0,243,255,0.2)' : 'rgba(255,255,255,0.05)'}`
              }}
            >
              <MusicIcon className={isPlaying ? 'text-neon-cyan' : 'text-white/10'} size={24} />
              {isPlaying && (
                <motion.div 
                  animate={{ scale: [1, 1.5, 1], opacity: [0.1, 0, 0.1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-neon-cyan rounded-full filter blur-xl"
                />
              )}
            </div>
            <div>
              <p className="text-lg font-serif italic text-white tracking-tight">{currentTrack.title}</p>
              <div className="flex items-center gap-4 mt-2">
               <p className="text-[9px] text-white/30 font-pixel uppercase tracking-widest flex items-center gap-3">
                 {isPlaying ? 'LINK_ACTIVE' : 'LINK_STANDBY'} 
                 <span className="w-1 h-1 rounded-full bg-white/10" /> 
                 {currentTrack.artist}
               </p>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-center gap-5">
            <div className="flex items-center gap-16">
              <button 
                onClick={prevTrack} 
                className="text-white/20 hover:text-white transition-all transform active:scale-90 cursor-pointer"
              >
                <SkipBack size={20} />
              </button>
              <button 
                onClick={toggleMusic}
                className="w-16 h-16 bg-white text-black rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.15)] hover:scale-105 active:scale-95 transition-all cursor-pointer ring-8 ring-black/40"
              >
                {isPlaying ? <Pause size={30} fill="currentColor" /> : <Play size={30} className="ml-1" fill="currentColor" />}
              </button>
              <button 
                onClick={nextTrack} 
                className="text-white/20 hover:text-white transition-all transform active:scale-90 cursor-pointer"
              >
                <SkipForward size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-end gap-10">
            <div className="flex flex-col items-end gap-3">
              <div className="flex items-center gap-4">
                <Volume2 size={16} className="text-white/20" />
                <div className="w-40 h-[1.5px] bg-white/5 rounded-full overflow-hidden relative">
                  <div className="absolute inset-0 bg-white/10 opacity-30 blur-sm" />
                  <div className="h-full bg-white/60 w-3/4 rounded-full relative z-10" />
                </div>
              </div>
              <p className="text-[8px] font-pixel text-white/20 tracking-[0.2em]">DEEP_FIELD_OUTPUT • v2.0</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
