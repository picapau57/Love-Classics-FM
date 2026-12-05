import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MessageCircle, X } from 'lucide-react';
import { STATION_CONFIG } from '../config/station';

interface AdvertiseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdvertiseModal({ isOpen, onClose }: AdvertiseModalProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [format, setFormat] = useState('audio-30min');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const whatsappText = encodeURIComponent(
    `Olá! Tenho interesse em anunciar na ${STATION_CONFIG.name}. Gostaria de saber sobre valores para patrocinadores.`,
  );
  const whatsappHref = `https://wa.me/${STATION_CONFIG.advertise.whatsappNumber}?text=${whatsappText}`;
  const mailtoHref = `mailto:${STATION_CONFIG.advertise.email}?subject=${encodeURIComponent(
    `Anunciar na ${STATION_CONFIG.name}`,
  )}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !company.trim()) return;
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="advertise-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#0D152B] border border-[#D4A853]/25 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-6 border-b border-white/10 bg-gradient-to-r from-[#131F40] to-[#2B1221]/70">
          <div>
            <p className="text-xs text-[#D4A853] font-medium mb-1">
              Mídia Kit & Patrocínio · {STATION_CONFIG.name}
            </p>
            <h2 id="advertise-modal-title" className="font-serif text-2xl font-semibold text-[#F5EFE6]">
              Anuncie na Rádio
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fechar janela de patrocínio"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A5B1CC] hover:text-[#F5EFE6] hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-xs font-semibold text-[#D4A853]">Spot em Áudio</p>
              <p className="text-xs text-[#B8C2D9] mt-1 leading-relaxed">
                Inserção automática a cada 30 minutos na programação 24h.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-xs font-semibold text-[#D4A853]">Banner 728×90</p>
              <p className="text-xs text-[#B8C2D9] mt-1 leading-relaxed">
                Visibilidade no topo e rodapé em todos os dispositivos.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-xs font-semibold text-[#D4A853]">Destaque 300×250</p>
              <p className="text-xs text-[#B8C2D9] mt-1 leading-relaxed">
                Posição nobre ao lado do player ao vivo durante toda a escuta.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D4A853] text-[#080E1E] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#E2B967] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Falar no WhatsApp
            </a>
            <a
              href={mailtoHref}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-[#F5EFE6] font-medium text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              {STATION_CONFIG.advertise.email}
            </a>
          </div>

          <div className="border-t border-white/10 pt-5">
            {submitted ? (
              <div className="p-5 rounded-xl bg-[#14253B]/70 border border-[#D4A853]/30 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#D4A853] mx-auto" />
                <p className="font-serif text-lg text-[#F5EFE6]">Proposta preparada com sucesso</p>
                <p className="text-xs text-[#B8C2D9] leading-relaxed">
                  Como esta emissora opera sem servidor pago, finalize o envio pelo WhatsApp ou e-mail acima para falar diretamente com a equipe comercial de {company}.
                </p>
                <a
                  href={`https://wa.me/${STATION_CONFIG.advertise.whatsappNumber}?text=${encodeURIComponent(
                    `Olá! Sou ${name} da empresa ${company}. Formato de interesse: ${format}. ${message}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 mt-2 rounded-lg bg-[#D4A853] text-[#080E1E] text-xs font-semibold hover:bg-[#E2B967] transition-colors"
                >
                  Enviar dados no WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <p className="text-xs font-medium text-[#A5B1CC]">
                  Ou preencha seus dados para gerar uma mensagem comercial pronta:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ad-name" className="block text-xs text-[#B8C2D9] mb-1">
                      Seu nome
                    </label>
                    <input
                      id="ad-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Mariana Silva"
                      className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ad-company" className="block text-xs text-[#B8C2D9] mb-1">
                      Empresa / Marca
                    </label>
                    <input
                      id="ad-company"
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Ex.: Cafeteria Bellini"
                      className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ad-format" className="block text-xs text-[#B8C2D9] mb-1">
                    Formato desejado
                  </label>
                  <select
                    id="ad-format"
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4A853]"
                  >
                    <option value="audio-30min">Spot em Áudio (a cada 30 min)</option>
                    <option value="banner-728x90">Banner Topo ou Rodapé (728×90)</option>
                    <option value="banner-300x250">Banner Lateral do Player (300×250)</option>
                    <option value="combo">Pacote Completo (Áudio + Banners)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ad-message" className="block text-xs text-[#B8C2D9] mb-1">
                    Observações (opcional)
                  </label>
                  <textarea
                    id="ad-message"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Período de campanha ou objetivo..."
                    className="w-full p-3 rounded-lg bg-[#080E1E] border border-white/15 text-sm text-[#F5EFE6] placeholder:text-[#657393] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#4A192C] hover:bg-[#5E2038] border border-[#D4A853]/30 text-[#F5EFE6] text-sm font-medium transition-colors"
                >
                  Preparar Proposta Comercial
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
