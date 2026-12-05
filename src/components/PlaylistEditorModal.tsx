import { useEffect, useState, type FormEvent } from 'react';
import { Download, Info, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { STATION_CONFIG } from '../config/station';
import { formatTimeMMSS, type PlaylistData, type PlaylistItem } from '../lib/broadcastEngine';

interface PlaylistEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: PlaylistData | null;
  onUpdatePlaylist: (next: PlaylistData) => void;
  onResetPlaylist: () => void;
}

/**
 * Extrai o ID de um vídeo do YouTube a partir de URLs comuns (watch?v=, youtu.be/, embed/) ou ID direto.
 */
export function extractYoutubeId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '').slice(0, 11);
    }
    const vParam = url.searchParams.get('v');
    if (vParam) return vParam.slice(0, 11);
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIdx = parts.indexOf('embed');
    if (embedIdx !== -1 && parts[embedIdx + 1]) {
      return parts[embedIdx + 1].slice(0, 11);
    }
  } catch {
    return '';
  }
  return '';
}

export function PlaylistEditorModal({
  isOpen,
  onClose,
  playlist,
  onUpdatePlaylist,
  onResetPlaylist,
}: PlaylistEditorModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [era, setEra] = useState<'Anos 70' | 'Anos 80' | 'Anos 90'>('Anos 80');
  const [duration, setDuration] = useState('220');
  const [sourceType, setSourceType] = useState<'mp3' | 'youtube'>('youtube');
  const [sourceInput, setSourceInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !playlist) return null;

  const handleAddTrack = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedDuration = Math.max(30, parseInt(duration, 10) || 210);
    if (!title.trim() || !artist.trim()) {
      setFormError('Informe o nome da música e o artista.');
      return;
    }

    let audioUrl = '';
    let youtubeId = '';

    if (sourceType === 'youtube') {
      youtubeId = extractYoutubeId(sourceInput);
      if (!youtubeId) {
        setFormError('Cole um link válido do YouTube (ex.: https://www.youtube.com/watch?v=...).');
        return;
      }
    } else {
      audioUrl = sourceInput.trim();
      if (!audioUrl.startsWith('http://') && !audioUrl.startsWith('https://')) {
        setFormError('Cole uma URL direta válida começando com https://');
        return;
      }
    }

    const coverByEra =
      era === 'Anos 70'
        ? STATION_CONFIG.covers.sax
        : era === 'Anos 80'
          ? STATION_CONFIG.covers.piano
          : STATION_CONFIG.covers.acoustic;

    const newTrack: PlaylistItem = {
      id: `custom-${Date.now()}`,
      type: 'music',
      title: title.trim(),
      artist: artist.trim(),
      year: era === 'Anos 70' ? '1978' : era === 'Anos 80' ? '1985' : '1994',
      era,
      genre: sourceType === 'youtube' ? 'Clássico Romântico (YouTube Oficial)' : 'Acervo MP3',
      duration: parsedDuration,
      cover: coverByEra,
      audioUrl,
      youtubeId: youtubeId || undefined,
      note:
        sourceType === 'youtube'
          ? 'Reprodução sincronizada via embed oficial do YouTube.'
          : 'Faixa MP3 adicionada ao acervo da emissora.',
      synthProfile: {
        style: era === 'Anos 70' ? 'sax_soul' : era === 'Anos 80' ? 'velvet_piano' : 'acoustic_serenade',
        bpm: 68,
        chords: ['Cmaj7', 'Am7', 'Dm9', 'G13'],
      },
    };

    onUpdatePlaylist({
      ...playlist,
      tracks: [newTrack, ...playlist.tracks],
    });

    setTitle('');
    setArtist('');
    setSourceInput('');
  };

  const handleRemoveTrack = (id: string) => {
    if (playlist.tracks.length <= 1) return;
    onUpdatePlaylist({
      ...playlist,
      tracks: playlist.tracks.filter((t) => t.id !== id),
    });
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(playlist, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlist.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#0D152B] border border-[#D4A853]/25 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-6 border-b border-white/10 bg-[#121D3B]">
          <div>
            <p className="text-xs text-[#D4A853] font-medium mb-1">
              Curadoria & Fontes de Áudio
            </p>
            <h2 id="playlist-editor-title" className="font-serif text-2xl font-semibold text-[#F5EFE6]">
              Personalizar Acervo da Rádio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor de acervo"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A5B1CC] hover:text-[#F5EFE6] hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Nota transparente sobre Direitos Autorais anos 70/80/90 */}
          <div className="rounded-xl bg-[#142040] border border-[#D4A853]/25 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#D4A853] shrink-0 mt-0.5" />
            <div className="text-xs text-[#D7DFEE] leading-relaxed space-y-1">
              <p className="font-semibold text-[#F5EFE6]">
                Sobre grandes sucessos comerciais dos anos 70, 80 e 90
              </p>
              <p>
                Sucessos comerciais dessa época ainda têm direitos autorais ativos por lei (70 anos após a morte do autor). Para tocar grandes sucessos sem hospedar MP3 protegido, use o modo <strong>YouTube Oficial</strong> abaixo (o Content ID remunera os autores) ou adicione links <strong>MP3 diretos</strong> de covers/faixas Creative Commons ou licenciadas.
              </p>
            </div>
          </div>

          {/* Formulário de Nova Faixa */}
          <form onSubmit={handleAddTrack} className="space-y-4 rounded-xl bg-white/[0.02] border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#F5EFE6]">Adicionar Nova Música</p>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080E1E] border border-white/10">
                <button
                  type="button"
                  onClick={() => setSourceType('youtube')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    sourceType === 'youtube' ? 'bg-[#D4A853] text-[#080E1E]' : 'text-[#B8C2D9]'
                  }`}
                >
                  YouTube Oficial
                </button>
                <button
                  type="button"
                  onClick={() => setSourceType('mp3')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    sourceType === 'mp3' ? 'bg-[#D4A853] text-[#080E1E]' : 'text-[#B8C2D9]'
                  }`}
                >
                  Link MP3 Direto
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ed-title" className="block text-xs text-[#B8C2D9] mb-1">
                  Nome da música
                </label>
                <input
                  id="ed-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Careless Whisper"
                  className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                />
              </div>
              <div>
                <label htmlFor="ed-artist" className="block text-xs text-[#B8C2D9] mb-1">
                  Artista / Intérprete
                </label>
                <input
                  id="ed-artist"
                  type="text"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="Ex.: George Michael"
                  className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="ed-era" className="block text-xs text-[#B8C2D9] mb-1">
                  Década
                </label>
                <select
                  id="ed-era"
                  value={era}
                  onChange={(e) => setEra(e.target.value as 'Anos 70' | 'Anos 80' | 'Anos 90')}
                  className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4A853]"
                >
                  <option value="Anos 70">Anos 70</option>
                  <option value="Anos 80">Anos 80</option>
                  <option value="Anos 90">Anos 90</option>
                </select>
              </div>
              <div>
                <label htmlFor="ed-dur" className="block text-xs text-[#B8C2D9] mb-1">
                  Duração (segundos)
                </label>
                <input
                  id="ed-dur"
                  type="number"
                  min={30}
                  max={900}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] font-mono tabular-nums focus:outline-none focus:border-[#D4A853]"
                />
              </div>
              <div>
                <label htmlFor="ed-src" className="block text-xs text-[#B8C2D9] mb-1">
                  {sourceType === 'youtube' ? 'Link ou ID do YouTube' : 'URL direta do .mp3'}
                </label>
                <input
                  id="ed-src"
                  type="text"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  placeholder={
                    sourceType === 'youtube'
                      ? 'https://youtube.com/watch?v=...'
                      : 'https://cdn.../musica.mp3'
                  }
                  className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                />
              </div>
            </div>

            {formError && <p className="text-xs text-[#F29BA8]">{formError}</p>}

            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A853] hover:bg-[#E2B967] text-[#080E1E] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Adicionar à Grade Ao Vivo
            </button>
          </form>

          {/* Lista atual de faixas musicais */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#B8C2D9]">
                Músicas ativas na rotação ({playlist.tracks.length})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetPlaylist}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#B8C2D9] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar Padrão
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#4A192C] hover:bg-[#5E2038] border border-[#D4A853]/30 text-xs text-[#F5EFE6] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#D4A853]" />
                  Baixar playlist.json
                </button>
              </div>
            </div>

            <ul className="rounded-xl border border-white/10 divide-y divide-white/10 bg-[#080E1E]/60 max-h-60 overflow-y-auto">
              {playlist.tracks.map((track) => (
                <li key={track.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5EFE6] truncate">{track.title}</p>
                    <p className="text-xs text-[#9AA6C2] truncate">
                      {track.artist} · {track.era} ·{' '}
                      {track.youtubeId ? 'YouTube Oficial' : track.audioUrl ? 'MP3 Direto' : 'Áudio Integrado'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-[#8E9BB8]">
                      {formatTimeMMSS(track.duration)}
                    </span>
                    <button
                      type="button"
                      disabled={playlist.tracks.length <= 1}
                      onClick={() => handleRemoveTrack(track.id)}
                      aria-label={`Remover ${track.title}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#9AA6C2] hover:text-[#F29BA8] hover:bg-white/5 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
