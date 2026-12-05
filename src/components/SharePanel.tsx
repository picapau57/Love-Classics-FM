import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { STATION_CONFIG } from '../config/station';

interface SharePanelProps {
  currentTrackTitle: string;
  currentArtist: string;
}

export function SharePanel({ currentTrackTitle, currentArtist }: SharePanelProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareMessage = `Estou ouvindo "${currentTrackTitle}" (${currentArtist}) ao vivo na ${STATION_CONFIG.name}! Sintonize você também:`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${shareUrl}`)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(shareUrl)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
      >
        <Share2 className="w-3.5 h-3.5 text-[#D4A853]" />
        WhatsApp
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
      >
        Compartilhar
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#D4A853]" />
            Link copiado
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-[#A5B1CC]" />
            Copiar link
          </>
        )}
      </button>
    </div>
  );
}
