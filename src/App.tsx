import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Disc3,
  Heart,
  ListMusic,
  Pause,
  Play,
  Radio,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STATION_CONFIG } from './config/station';
import {
  buildBroadcastCycle,
  formatTimeMMSS,
  getLiveBroadcastState,
  type LiveBroadcastState,
  type PlaylistData,
  type PlaylistItem,
  type ScheduledSlot,
} from './lib/broadcastEngine';
import { RomanticSynthEngine } from './lib/romanticSynth';
import { AudioVisualizer } from './components/AudioVisualizer';
import { AdSlot } from './components/AdSlot';
import { AdvertiseModal } from './components/AdvertiseModal';
import { PlaylistEditorModal } from './components/PlaylistEditorModal';
import { SharePanel } from './components/SharePanel';

type EraFilter = 'all' | '70s' | '80s' | '90s' | 'spots';

const STORAGE_KEY = 'love_classics_custom_playlist_v1';

interface YTPlayerInstance {
  destroy: () => void;
  pauseVideo: () => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function CoverArtwork({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#162244] via-[#2B1221] to-[#0B1226] text-[#D4A853] ${className}`}
      >
        <Disc3 className="w-10 h-10 opacity-85" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export default function App() {
  const [playlist, setPlaylist] = useState<PlaylistData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<{
    slots: ScheduledSlot[];
    totalDuration: number;
  } | null>(null);
  const [liveState, setLiveState] = useState<LiveBroadcastState | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isAdvertiseOpen, setIsAdvertiseOpen] = useState(false);
  const [isPlaylistEditorOpen, setIsPlaylistEditorOpen] = useState(false);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [selectedArchiveItem, setSelectedArchiveItem] = useState<PlaylistItem | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const synthRef = useRef<RomanticSynthEngine | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytMountRef = useRef<HTMLDivElement | null>(null);
  const mediaSourceConnectedRef = useRef(false);
  const activeSlotIndexRef = useRef<number | null>(null);

  const applyPlaylistData = useCallback((data: PlaylistData) => {
    const built = buildBroadcastCycle(data);
    setPlaylist(data);
    setSchedule(built);
    setLiveState(getLiveBroadcastState(built.slots, built.totalDuration));
    if (data.tracks.length > 0) {
      setSelectedArchiveItem(data.tracks[0]);
    }
    activeSlotIndexRef.current = null;
  }, []);

  // Carrega o acervo salvo localmente ou o playlist.json padrão
  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PlaylistData;
        if (parsed && Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
          applyPlaylistData(parsed);
          return;
        }
      }
    } catch {
      // Ignora cache inválido e busca playlist.json
    }

    fetch('/playlist.json')
      .then((res) => {
        if (!res.ok) throw new Error('Não foi possível carregar playlist.json');
        return res.json() as Promise<PlaylistData>;
      })
      .then((data) => {
        if (!active) return;
        applyPlaylistData(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Erro ao inicializar a programação.');
      });

    return () => {
      active = false;
    };
  }, [applyPlaylistData]);

  const handleUpdatePlaylist = useCallback(
    (next: PlaylistData) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora limite de storage
      }
      applyPlaylistData(next);
    },
    [applyPlaylistData],
  );

  const handleResetPlaylist = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de storage
    }
    fetch('/playlist.json')
      .then((res) => res.json() as Promise<PlaylistData>)
      .then((data) => applyPlaylistData(data))
      .catch(() => {});
  }, [applyPlaylistData]);

  // Relógio global UTC atualizado a cada segundo
  useEffect(() => {
    if (!schedule) return;
    const tick = () => {
      setLiveState(getLiveBroadcastState(schedule.slots, schedule.totalDuration));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [schedule]);

  // Garante inicialização do contexto Web Audio e dos nós de ganho/análise
  const ensureAudioGraph = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      const gain = ctx.createGain();
      gain.gain.value = isMuted ? 0 : volume;

      analyser.connect(gain);
      gain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      gainNodeRef.current = gain;
      synthRef.current = new RomanticSynthEngine(ctx, analyser);
    }

    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
  }, [isMuted, volume]);

  const stopAllAudio = useCallback(() => {
    synthRef.current?.stop();
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch {
        // Ignora erro de destruição
      }
      ytPlayerRef.current = null;
    }
  }, []);

  const loadYouTubeApi = useCallback((): Promise<void> => {
    if (window.YT?.Player) return Promise.resolve();
    return new Promise((resolve) => {
      const existing = document.getElementById('yt-iframe-api');
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        resolve();
      };
      if (!existing) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    });
  }, []);

  const startSlotPlayback = useCallback(
    (slot: ScheduledSlot, elapsedInSlot: number) => {
      ensureAudioGraph();
      const synth = synthRef.current;
      const analyser = analyserRef.current;
      const ctx = audioCtxRef.current;
      if (!ctx || !analyser || !synth) return;

      stopAllAudio();
      setPlaybackNotice(null);

      const item = slot.item;
      const hasExternalUrl = Boolean(item.audioUrl && item.audioUrl.trim().length > 0);
      const hasYoutubeId = Boolean(item.youtubeId && item.youtubeId.trim().length > 0);

      // 1. Se possuir YouTube Oficial configurado (sem audioUrl MP3 prioritário)
      if (!hasExternalUrl && hasYoutubeId && item.youtubeId) {
        const targetId = item.youtubeId;
        void loadYouTubeApi().then(() => {
          if (!ytMountRef.current || !window.YT?.Player) return;
          ytMountRef.current.innerHTML = '';
          const inner = document.createElement('div');
          ytMountRef.current.appendChild(inner);

          ytPlayerRef.current = new window.YT.Player(inner, {
            videoId: targetId,
            playerVars: {
              autoplay: 1,
              controls: 0,
              modestbranding: 1,
              rel: 0,
              start: Math.floor(elapsedInSlot),
              origin: window.location.origin,
            },
            events: {
              onReady: ({ target }) => {
                target.setVolume(Math.round(volume * 100));
                if (isMuted) target.mute();
                else target.unMute();
                target.seekTo(elapsedInSlot, true);
                target.playVideo();
              },
              onError: () => {
                setPlaybackNotice(
                  'Este vídeo não permite incorporação externa; reproduzindo áudio reserva.',
                );
                synth.start(
                  item.synthProfile || {
                    style: 'sax_soul',
                    bpm: 68,
                    chords: ['Cmaj7', 'Am7', 'Dm9', 'G13'],
                  },
                  elapsedInSlot,
                );
              },
            },
          });
        });
        return;
      }

      if (!hasExternalUrl) {
        synth.start(
          item.synthProfile || {
            style: item.type === 'jingle' ? 'station_jingle' : 'sax_soul',
            bpm: 68,
            chords: ['Cmaj7', 'Am7', 'Dm9', 'G13'],
          },
          elapsedInSlot,
        );
        return;
      }

      // 2. Reprodução real de MP3 externo sincronizado ao segundo exato da programação
      if (!htmlAudioRef.current) {
        htmlAudioRef.current = new Audio();
        htmlAudioRef.current.preload = 'auto';
      }
      const audio = htmlAudioRef.current;
      audio.crossOrigin = 'anonymous';
      audio.src = item.audioUrl;
      audio.volume = isMuted ? 0 : volume;

      if (!mediaSourceConnectedRef.current) {
        try {
          const source = ctx.createMediaElementSource(audio);
          source.connect(analyser);
          mediaSourceConnectedRef.current = true;
        } catch {
          // Segue reproduzindo mesmo se o servidor externo limitar Web Audio CORS
        }
      }

      const handleReady = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 1) {
          audio.currentTime = Math.min(elapsedInSlot, Math.max(0, audio.duration - 1));
        }
        audio.play().catch(() => {
          synth.start(
            item.synthProfile || {
              style: 'sax_soul',
              bpm: 68,
              chords: ['Cmaj7', 'Am7', 'Dm9', 'G13'],
            },
            elapsedInSlot,
          );
        });
      };

      const handleError = () => {
        setPlaybackNotice('Link MP3 indisponível no momento; reproduzindo áudio reserva.');
        synth.start(
          item.synthProfile || {
            style: item.type === 'jingle' ? 'station_jingle' : 'sax_soul',
            bpm: 68,
            chords: ['Cmaj7', 'Am7', 'Dm9', 'G13'],
          },
          elapsedInSlot,
        );
      };

      audio.addEventListener('canplay', handleReady, { once: true });
      audio.addEventListener('error', handleError, { once: true });
      audio.load();
    },
    [ensureAudioGraph, isMuted, loadYouTubeApi, stopAllAudio, volume],
  );

  // Troca automática de faixa quando o relógio UTC avança para o próximo bloco
  useEffect(() => {
    if (!isPlaying || !liveState) return;
    if (activeSlotIndexRef.current !== liveState.currentSlot.slotIndex) {
      activeSlotIndexRef.current = liveState.currentSlot.slotIndex;
      startSlotPlayback(liveState.currentSlot, liveState.elapsedInSlot);
    }
  }, [isPlaying, liveState, startSlotPlayback]);

  // Atualiza volume e modo mudo em tempo real
  useEffect(() => {
    const effectiveVol = isMuted ? 0 : volume;
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(effectiveVol, audioCtxRef.current.currentTime, 0.04);
    }
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = effectiveVol;
    }
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(Math.round(volume * 100));
        if (isMuted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {
        // Ignora se player ainda não estiver pronto
      }
    }
  }, [isMuted, volume]);

  const handleTogglePlay = useCallback(() => {
    if (!liveState) return;
    if (isPlaying) {
      setIsPlaying(false);
      activeSlotIndexRef.current = null;
      stopAllAudio();
    } else {
      setIsPlaying(true);
      activeSlotIndexRef.current = liveState.currentSlot.slotIndex;
      startSlotPlayback(liveState.currentSlot, liveState.elapsedInSlot);
    }
  }, [isPlaying, liveState, startSlotPlayback, stopAllAudio]);

  // Suporte à Media Session API (tela de bloqueio do celular e controles de mídia do sistema)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !liveState) return;
    const item = liveState.currentSlot.item;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: item.title,
      artist: item.artist,
      album: `${STATION_CONFIG.name} · ${item.era}`,
      artwork: [
        {
          src: new URL(item.cover, window.location.origin).href,
          sizes: '512x512',
          type: 'image/jpeg',
        },
      ],
    });

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', () => {
      if (!isPlaying) handleTogglePlay();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      if (isPlaying) handleTogglePlay();
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      if (isPlaying) handleTogglePlay();
    });
  }, [handleTogglePlay, isPlaying, liveState]);

  // Limpeza ao desmontar
  useEffect(() => {
    return () => {
      stopAllAudio();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [stopAllAudio]);

  // Lista filtrada para a seção Acervo
  const filteredArchive = useMemo(() => {
    if (!playlist) return [];
    const allItems = [...playlist.tracks, ...playlist.jingles, ...playlist.ads];
    if (eraFilter === 'all') return allItems;
    if (eraFilter === '70s') return playlist.tracks.filter((t) => t.era === 'Anos 70');
    if (eraFilter === '80s') return playlist.tracks.filter((t) => t.era === 'Anos 80');
    if (eraFilter === '90s') return playlist.tracks.filter((t) => t.era === 'Anos 90');
    return [...playlist.jingles, ...playlist.ads];
  }, [eraFilter, playlist]);

  // Calcula o próximo horário UTC previsto de um item do acervo
  const getNextScheduledUtc = useCallback(
    (itemId: string): string => {
      if (!schedule || !liveState) return 'Em rotação';
      const currentIdx = liveState.currentSlot.slotIndex;
      if (liveState.currentSlot.item.id === itemId) return 'Tocando agora';

      let offsetSeconds = liveState.remainingInSlot;
      for (let i = 1; i <= schedule.slots.length; i++) {
        const candidate = schedule.slots[(currentIdx + i) % schedule.slots.length];
        if (candidate.item.id === itemId) {
          const targetDate = new Date(Date.now() + offsetSeconds * 1000);
          const hh = String(targetDate.getUTCHours()).padStart(2, '0');
          const mm = String(targetDate.getUTCMinutes()).padStart(2, '0');
          return `Prevista às ${hh}:${mm} UTC`;
        }
        offsetSeconds += candidate.item.duration;
      }
      return 'Em rotação';
    },
    [liveState, schedule],
  );

  const currentItem = liveState?.currentSlot.item;

  return (
    <div className="min-h-screen flex flex-col bg-[#080E1E] text-[#F5EFE6]">
      {/* Barra superior seguindo o contrato de 3 zonas (Marca · Navegação · Ação Principal) */}
      <header className="border-b border-white/10 bg-[#080E1E]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#ao-vivo"
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#F5EFE6] whitespace-nowrap shrink-0"
          >
            {STATION_CONFIG.name}
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8C2D9]"
          >
            <a
              href="#ao-vivo"
              className="hover:text-[#D4A853] transition-colors whitespace-nowrap shrink-0"
            >
              Ao Vivo
            </a>
            <a
              href="#programacao"
              className="hover:text-[#D4A853] transition-colors whitespace-nowrap shrink-0"
            >
              Programação
            </a>
            <a
              href="#acervo"
              className="hover:text-[#D4A853] transition-colors whitespace-nowrap shrink-0"
            >
              Acervo
            </a>
            <a
              href="#patrocinio"
              className="hover:text-[#D4A853] transition-colors whitespace-nowrap shrink-0"
            >
              Patrocínio
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsAdvertiseOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D4A853] text-[#080E1E] text-xs font-semibold hover:bg-[#E2B967] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A853]"
            >
              Anuncie na Rádio
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Espaço Publicitário 1: Topo (728x90) */}
        <section className="px-4 sm:px-6 pt-5 pb-2 max-w-6xl mx-auto">
          <AdSlot
            variant="leaderboard"
            slotName="Topo"
            onAdvertiseClick={() => setIsAdvertiseOpen(true)}
          />
        </section>

        {/* Palco Principal Ao Vivo */}
        <section id="ao-vivo" className="relative overflow-hidden py-6 sm:py-10">
          {/* Atmosfera visual de estúdio vintage */}
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={STATION_CONFIG.heroImage}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#080E1E] via-[#080E1E]/85 to-[#080E1E]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(74,25,44,0.35),transparent_60%)]" />
          </div>

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
            {loadError ? (
              <div className="rounded-2xl bg-[#101A36] border border-[#8C2D46]/50 p-8 text-center max-w-xl mx-auto">
                <p className="font-serif text-xl text-[#F5EFE6] mb-2">
                  Sinal temporariamente indisponível
                </p>
                <p className="text-sm text-[#B8C2D9]">{loadError}</p>
              </div>
            ) : !liveState || !currentItem ? (
              <div className="rounded-2xl bg-[#101A36]/80 border border-white/10 p-10 text-center">
                <p className="text-sm text-[#B8C2D9]">Sintonizando programação global...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Coluna Esquerda (7 cols): Player Central & Visualizador */}
                <div className="lg:col-span-7 rounded-2xl bg-[#0F1833]/92 border border-white/10 shadow-2xl p-5 sm:p-8 space-y-6">
                  {/* Cabeçalho editorial sem pills */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2 text-xs text-[#D4A853] font-medium">
                      <Radio className="w-4 h-4 shrink-0" />
                      <span>{isPlaying ? 'No Ar Agora' : 'Pronto para Sintonizar'}</span>
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                      <span className="text-[#B8C2D9]">{STATION_CONFIG.shortFrequency}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#9AA6C2]">
                      <Clock className="w-3.5 h-3.5 text-[#D4A853]/80" />
                      <span>{liveState.utcClockFormatted}</span>
                    </div>
                  </div>

                  {/* Capa + Informações da Faixa Atual */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-stretch gap-6">
                    <div className="relative w-44 h-44 sm:w-48 sm:h-48 shrink-0">
                      {/* Disco de vinil sutil emergindo atrás da capa */}
                      <div
                        className={`hidden sm:block absolute top-2 -right-5 w-44 h-44 rounded-full bg-gradient-to-br from-[#141418] via-[#26262d] to-[#0a0a0d] border border-white/10 shadow-xl ${
                          isPlaying ? 'animate-vinyl-slow' : 'animate-vinyl-paused'
                        }`}
                        aria-hidden="true"
                      >
                        <div className="absolute inset-8 rounded-full border border-white/5" />
                        <div className="absolute inset-[68px] rounded-full bg-[#4A192C] border border-[#D4A853]/50" />
                      </div>

                      <div className="relative z-10 w-full h-full rounded-xl overflow-hidden border border-[#D4A853]/25 shadow-xl bg-[#080E1E]">
                        {isPlaying && currentItem.youtubeId && !currentItem.audioUrl ? (
                          <div ref={ytMountRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
                        ) : (
                          <CoverArtwork
                            src={currentItem.cover}
                            alt={`Capa de ${currentItem.title}`}
                            className="w-full h-full"
                          />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col justify-between text-center sm:text-left min-w-0">
                      <div className="space-y-2">
                        <p className="text-xs text-[#D4A853] font-medium">
                          <span>{currentItem.era}</span>
                          <span aria-hidden="true" className="mx-2 text-white/30">
                            ·
                          </span>
                          <span className="text-[#B8C2D9]">{currentItem.genre}</span>
                          <span aria-hidden="true" className="mx-2 text-white/30">
                            ·
                          </span>
                          <span className="text-[#9AA6C2]">{currentItem.year}</span>
                        </p>

                        <h1 className="font-serif text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold leading-tight text-[#F5EFE6]">
                          {currentItem.title}
                        </h1>

                        <p className="text-base sm:text-lg text-[#D7DFEE] font-medium">
                          {currentItem.artist}
                        </p>

                        {currentItem.note && (
                          <p className="text-xs sm:text-sm text-[#9AA6C2] leading-relaxed pt-1">
                            {currentItem.note}
                          </p>
                        )}
                        {playbackNotice && (
                          <p className="text-xs text-[#D4A853] pt-1">{playbackNotice}</p>
                        )}
                      </div>

                      {currentItem.type === 'ad' && (
                        <div className="pt-3">
                          <button
                            type="button"
                            onClick={() => setIsAdvertiseOpen(true)}
                            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#4A192C] hover:bg-[#5E2038] border border-[#D4A853]/30 text-xs font-medium text-[#F5EFE6] transition-colors"
                          >
                            Quero anunciar neste espaço
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Visualizador Web Audio API */}
                  <div className="pt-1">
                    <AudioVisualizer analyser={analyserRef.current} isPlaying={isPlaying} />
                  </div>

                  {/* Barra de Progresso Ao Vivo */}
                  <div className="space-y-2">
                    <div
                      role="progressbar"
                      aria-label="Progresso ao vivo da faixa atual"
                      aria-valuemin={0}
                      aria-valuemax={currentItem.duration}
                      aria-valuenow={liveState.elapsedInSlot}
                      className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8C2D46] via-[#D4A853] to-[#F2CA7B] transition-all duration-700 ease-linear"
                        style={{ width: `${liveState.progressPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#9AA6C2]">
                      <span>{formatTimeMMSS(liveState.elapsedInSlot)}</span>
                      <span className="font-sans text-[11px] text-[#8E9BB8]">
                        Próxima em {formatTimeMMSS(liveState.remainingInSlot)}
                      </span>
                      <span>{formatTimeMMSS(currentItem.duration)}</span>
                    </div>
                  </div>

                  {/* Controles Principais: Play/Pause, Volume e Compartilhar */}
                  <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-5">
                    <div className="flex items-center gap-4 w-full sm:w-auto justify-center sm:justify-start">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Pausar transmissão ao vivo' : 'Ouvir rádio ao vivo'}
                        className="w-16 h-16 rounded-full bg-gradient-to-br from-[#E4B861] to-[#C2913B] text-[#080E1E] flex items-center justify-center shadow-lg shadow-[#D4A853]/20 hover:brightness-110 active:scale-95 transition-all shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A853]"
                      >
                        {isPlaying ? (
                          <Pause className="w-7 h-7 fill-current" />
                        ) : (
                          <Play className="w-7 h-7 fill-current ml-0.5" />
                        )}
                      </button>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setIsMuted((prev) => !prev)}
                          aria-label={isMuted ? 'Ativar som' : 'Silenciar áudio'}
                          className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-[#D4A853] transition-colors"
                        >
                          {isMuted || volume === 0 ? (
                            <VolumeX className="w-5 h-5" />
                          ) : (
                            <Volume2 className="w-5 h-5" />
                          )}
                        </button>

                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={isMuted ? 0 : volume}
                          onChange={(e) => {
                            const nextVal = parseFloat(e.target.value);
                            setVolume(nextVal);
                            if (nextVal > 0 && isMuted) setIsMuted(false);
                          }}
                          aria-label="Controle de volume"
                          className="radio-volume w-24 sm:w-28"
                        />
                      </div>
                    </div>

                    <SharePanel
                      currentTrackTitle={currentItem.title}
                      currentArtist={currentItem.artist}
                    />
                  </div>
                </div>

                {/* Coluna Direita (5 cols): A Seguir, Tocou Recentemente e Banner 300x250 */}
                <div className="lg:col-span-5 space-y-6">
                  {/* A Seguir */}
                  <div className="rounded-2xl bg-[#0F1833]/90 border border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h2 className="font-serif text-lg font-semibold text-[#F5EFE6]">
                        A Seguir na Programação
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-[#D4A853]">
                        Em {formatTimeMMSS(liveState.remainingInSlot)}
                      </span>
                    </div>

                    <ul className="divide-y divide-white/10">
                      {liveState.upNextSlots.map((snap, idx) => (
                        <li key={`${snap.slot.slotIndex}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-[#080E1E]">
                            <CoverArtwork
                              src={snap.slot.item.cover}
                              alt={snap.slot.item.title}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#F5EFE6] truncate">
                              {snap.slot.item.title}
                            </p>
                            <p className="text-xs text-[#9AA6C2] truncate">
                              {snap.slot.item.artist}
                              <span aria-hidden="true" className="mx-1.5 text-white/25">
                                ·
                              </span>
                              {snap.slot.item.era}
                            </p>
                          </div>
                          <span className="text-xs font-mono tabular-nums text-[#8E9BB8] shrink-0">
                            {snap.airTimeUtcLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Tocou Recentemente (3 últimas faixas) */}
                  <div className="rounded-2xl bg-[#0F1833]/90 border border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h2 className="font-serif text-lg font-semibold text-[#F5EFE6]">
                        Tocou Recentemente
                      </h2>
                      <span className="text-xs text-[#8E9BB8]">Últimas 3 faixas</span>
                    </div>

                    <ul className="divide-y divide-white/10">
                      {liveState.recentSlots.map((snap, idx) => (
                        <li key={`${snap.slot.slotIndex}-recent-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-[#080E1E]">
                            <CoverArtwork
                              src={snap.slot.item.cover}
                              alt={snap.slot.item.title}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#E5ECF9] truncate">
                              {snap.slot.item.title}
                            </p>
                            <p className="text-xs text-[#9AA6C2] truncate">
                              {snap.slot.item.artist}
                            </p>
                          </div>
                          <span className="text-xs font-mono tabular-nums text-[#8E9BB8] shrink-0">
                            {snap.airTimeUtcLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Espaço Publicitário 2: Lateral / Abaixo do Player (300x250) */}
                  <div id="patrocinio" className="pt-1">
                    <AdSlot
                      variant="rectangle"
                      slotName="Lateral Player"
                      onAdvertiseClick={() => setIsAdvertiseOpen(true)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Seção Programação & Arquitetura da Rádio */}
        <section id="programacao" className="border-t border-white/10 bg-[#0B1226] py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#D4A853]">Grade Contínua 24 Horas</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
                Programação Sincronizada pelo Relógio Global
              </h2>
              <p className="text-sm text-[#A5B1CC] leading-relaxed">
                Todos os ouvintes conectados escutam exatamente a mesma música no mesmo segundo, sem servidores de streaming pagos e com rotação automática de vinhetas e intervalos comerciais.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl bg-[#101A36] border border-white/10 p-6 space-y-2">
                <p className="text-xs font-medium text-[#D4A853]">01. Sequência Romântica</p>
                <h3 className="font-serif text-lg font-semibold text-[#F5EFE6]">
                  Blocos de 3 Clássicos
                </h3>
                <p className="text-sm text-[#A5B1CC] leading-relaxed">
                  Baladas dos anos 70, 80 e 90, smooth jazz e acústicos selecionados em sequência ininterrupta.
                </p>
              </div>

              <div className="rounded-2xl bg-[#101A36] border border-white/10 p-6 space-y-2">
                <p className="text-xs font-medium text-[#D4A853]">02. Identidade Sonora</p>
                <h3 className="font-serif text-lg font-semibold text-[#F5EFE6]">
                  Vinhetas da Emissora
                </h3>
                <p className="text-sm text-[#A5B1CC] leading-relaxed">
                  Vinhetas curtas intercaladas automaticamente entre os blocos musicais para manter a identidade da rádio.
                </p>
              </div>

              <div className="rounded-2xl bg-[#101A36] border border-white/10 p-6 space-y-2">
                <p className="text-xs font-medium text-[#D4A853]">03. Monetização em Áudio</p>
                <h3 className="font-serif text-lg font-semibold text-[#F5EFE6]">
                  Comerciais a Cada 30 Min
                </h3>
                <p className="text-sm text-[#A5B1CC] leading-relaxed">
                  A cada 30 minutos de programação, um espaço comercial em áudio é aberto automaticamente para patrocinadores.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Seção Acervo em Rotação */}
        <section id="acervo" className="border-t border-white/10 py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#D4A853]">Curadoria Livre de Direitos</p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
                  Acervo em Rotação
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Botões de filtro interativos */}
                <div
                  role="tablist"
                  aria-label="Filtrar acervo por década ou formato"
                  className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#0F1833] border border-white/10"
                >
                  {(
                    [
                      { id: 'all', label: 'Todos' },
                      { id: '70s', label: 'Anos 70' },
                      { id: '80s', label: 'Anos 80' },
                      { id: '90s', label: 'Anos 90' },
                      { id: 'spots', label: 'Vinhetas & Spots' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={eraFilter === tab.id}
                      onClick={() => setEraFilter(tab.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        eraFilter === tab.id
                          ? 'bg-[#D4A853] text-[#080E1E]'
                          : 'text-[#B8C2D9] hover:text-[#F5EFE6]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlaylistEditorOpen(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4A192C] hover:bg-[#5E2038] border border-[#D4A853]/30 text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <ListMusic className="w-4 h-4 text-[#D4A853]" />
                  Personalizar Acervo (MP3 / YouTube)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Lista de faixas */}
              <div className="lg:col-span-8 rounded-2xl bg-[#0F1833]/85 border border-white/10 divide-y divide-white/10">
                {filteredArchive.map((item) => {
                  const isLiveNow = currentItem?.id === item.id;
                  const isSelected = selectedArchiveItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedArchiveItem(item)}
                      className={`w-full text-left p-4 flex items-center gap-4 transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                        isSelected ? 'bg-[#172447]' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-[#080E1E]">
                        <CoverArtwork src={item.cover} alt={item.title} className="w-full h-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#F5EFE6] truncate">
                            {item.title}
                          </p>
                          {isLiveNow && (
                            <span className="text-xs font-medium text-[#D4A853] shrink-0">
                              · No Ar
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9AA6C2] truncate mt-0.5">
                          {item.artist}
                          <span aria-hidden="true" className="mx-1.5 text-white/25">
                            ·
                          </span>
                          {item.era}
                          <span aria-hidden="true" className="mx-1.5 text-white/25">
                            ·
                          </span>
                          {item.genre}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#8E9BB8] shrink-0">
                        {formatTimeMMSS(item.duration)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Detalhe da Faixa Selecionada */}
              <div className="lg:col-span-4 rounded-2xl bg-[#101A36] border border-white/10 p-6 space-y-4">
                {selectedArchiveItem ? (
                  <>
                    <div className="aspect-square w-full max-w-[220px] mx-auto rounded-xl overflow-hidden border border-[#D4A853]/20 bg-[#080E1E]">
                      <CoverArtwork
                        src={selectedArchiveItem.cover}
                        alt={selectedArchiveItem.title}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#D4A853] font-medium">
                        {selectedArchiveItem.era} · {selectedArchiveItem.year}
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-[#F5EFE6]">
                        {selectedArchiveItem.title}
                      </h3>
                      <p className="text-sm text-[#D7DFEE]">{selectedArchiveItem.artist}</p>
                    </div>
                    {selectedArchiveItem.note && (
                      <p className="text-xs text-[#A5B1CC] leading-relaxed">
                        {selectedArchiveItem.note}
                      </p>
                    )}
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#9AA6C2]">
                      <span>Próxima execução</span>
                      <span className="font-mono tabular-nums text-[#D4A853]">
                        {getNextScheduledUtc(selectedArchiveItem.id)}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-[#9AA6C2]">
                    Selecione uma faixa ao lado para ver detalhes e previsão na grade UTC.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Espaço Publicitário 3: Rodapé (728x90) */}
        <section className="px-4 sm:px-6 pb-10 max-w-6xl mx-auto">
          <AdSlot
            variant="leaderboard"
            slotName="Rodapé"
            onAdvertiseClick={() => setIsAdvertiseOpen(true)}
          />
        </section>
      </main>

      {/* Rodapé Discreto */}
      <footer className="border-t border-white/10 bg-[#060B17] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E9BB8]">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <Heart className="w-3.5 h-3.5 text-[#8C2D46] shrink-0" />
            <span>
              {STATION_CONFIG.name} — {STATION_CONFIG.tagline}
            </span>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAdvertiseOpen(true)}
              className="min-h-[40px] px-3 text-[#D4A853] hover:underline font-medium whitespace-nowrap"
            >
              Anuncie na Rádio
            </button>
            <a href="#ao-vivo" className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap">
              Voltar ao topo
            </a>
          </div>
        </div>
      </footer>

      <AdvertiseModal isOpen={isAdvertiseOpen} onClose={() => setIsAdvertiseOpen(false)} />
      <PlaylistEditorModal
        isOpen={isPlaylistEditorOpen}
        onClose={() => setIsPlaylistEditorOpen(false)}
        playlist={playlist}
        onUpdatePlaylist={handleUpdatePlaylist}
        onResetPlaylist={handleResetPlaylist}
      />
    </div>
  );
}
