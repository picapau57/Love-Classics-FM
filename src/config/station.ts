/**
 * Configuração central da emissora Love Românticas FM.
 * Edite estas variáveis para personalizar o nome, slogan e canais comerciais da rádio.
 */
export const STATION_CONFIG = {
  name: 'Love Românticas FM',
  shortFrequency: '98.5 Web',
  tagline: 'Grandes Clássicos Românticos · Anos 70, 80 & 90 · 24h no Ar',
  studioLocation: 'Transmissão Global Sincronizada via UTC',
  heroImage: '/src/assets/images/hero_vinyl_studio_1796505441345.jpg',
  covers: {
    sax: '/src/assets/images/cover_midnight_sax_1796505440131.jpg',
    piano: '/src/assets/images/cover_velvet_piano_1796505441334.jpg',
    acoustic: '/src/assets/images/cover_golden_acoustic_1796505441311.jpg',
    jingle: '/src/assets/images/cover_station_jingle_1796505441272.jpg',
  },
  advertise: {
    whatsappNumber: '5511999999999',
    whatsappDisplay: '+55 (11) 99999-9999',
    email: 'comercial@loveromanticasfm.com.br',
    mediaKitNote: 'Inserções a cada 30 minutos + banners 728×90 e 300×250.',
  },
} as const;
