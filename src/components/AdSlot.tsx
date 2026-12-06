import { Megaphone } from 'lucide-react';

interface AdSlotProps {
  variant: 'leaderboard' | 'rectangle';
  slotName: string;
  onAdvertiseClick: () => void;
}

/**
 * Espaço reservado e estilizado para monetização (Google AdSense ou patrocinadores diretos).
 * Para ativar o AdSense, substitua o conteúdo interno pelo bloco <ins class="adsbygoogle">...</ins>
 * ou insira a imagem/link do patrocinador local mantendo as dimensões padrão IAB.
 */
export function AdSlot({ variant, slotName, onAdvertiseClick }: AdSlotProps) {
  if (variant === 'rectangle') {
    return (
      <aside
        aria-label={`Espaço publicitário ${slotName} 300 por 250`}
        className="w-full max-w-[300px] h-[250px] mx-auto rounded-2xl bg-[#0D1630]/85 border border-dashed border-[#D4A853]/25 p-5 flex flex-col items-center justify-between text-center"
      >
        <span className="text-[11px] tracking-wider uppercase text-[#8E9BB8]">
          Publicidade · 300×250
        </span>

        <div className="space-y-2 max-w-[230px]">
          <div className="w-10 h-10 rounded-full bg-[#4A192C]/60 border border-[#D4A853]/25 flex items-center justify-center mx-auto text-[#D4A853]">
            <Megaphone className="w-4 h-4" />
          </div>
          <p className="font-serif text-base text-[#F5EFE6]">
            Sua marca nos Clássicos do Romance
          </p>
          <p className="text-xs text-[#9AA6C2] leading-relaxed">
            Espaço pronto para Google AdSense ou banner de patrocinador local.
          </p>
        </div>

        <button
          type="button"
          onClick={onAdvertiseClick}
          className="min-h-[40px] px-4 py-2 text-xs font-medium text-[#D4A853] border border-[#D4A853]/35 rounded-lg hover:bg-[#D4A853]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#D4A853] whitespace-nowrap"
        >
          Reservar espaço
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`Espaço publicitário ${slotName} 728 por 90`}
      className="w-full max-w-[728px] min-h-[72px] sm:h-[90px] mx-auto rounded-xl bg-[#0D1630]/80 border border-dashed border-[#D4A853]/20 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 text-center sm:text-left">
        <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#4A192C]/50 border border-[#D4A853]/20 items-center justify-center shrink-0 text-[#D4A853]">
          <Megaphone className="w-4 h-4" />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#8E9BB8]">
            Espaço Publicitário · {slotName} (728×90 / 320×50)
          </p>
          <p className="text-xs sm:text-sm text-[#D7DFEE]">
            Pronto para Google AdSense ou patrocínio direto na Love Românticas FM
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onAdvertiseClick}
        className="min-h-[40px] px-4 py-2 text-xs font-medium text-[#D4A853] border border-[#D4A853]/35 rounded-lg hover:bg-[#D4A853]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#D4A853] whitespace-nowrap shrink-0"
      >
        Anunciar aqui
      </button>
    </aside>
  );
}
