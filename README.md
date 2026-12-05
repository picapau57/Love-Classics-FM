# Love Classics FM — Rádio Online 24h (Custo Zero)

Aplicação web completa para uma **Rádio Online 24h dedicada a clássicos internacionais românticos (anos 70, 80 e 90)**, com programação sincronizada pelo relógio global **UTC** para que todos os ouvintes escutem exatamente a mesma faixa no mesmo segundo — sem precisar de servidores de streaming ou bancos de dados pagos.

---

## Estrutura do Projeto

- **`src/` + `public/playlist.json`**: Aplicação principal moderna em React + Vite + Tailwind CSS com Visualizador Web Audio API, Media Session API (tela de bloqueio no celular), relógio UTC ao vivo, 3 espaços de anúncios (`728×90` e `300×250`) e modal **Anuncie na Rádio**.
- **`standalone/`**: Versão estática pura organizada exatamente nos 4 arquivos (`index.html`, `style.css`, `app.js`, `playlist.json`) usando HTML5 + Tailwind CDN + Vanilla JS.

---

## 1. Sobre Sucessos Famosos dos Anos 70, 80 e 90 e Direitos Autorais

**Atenção legal importante:** grandes sucessos comerciais das décadas de 1970, 1980 e 1990 (como Lionel Richie, Whitney Houston, Air Supply, Roxette, Phil Collins, etc.) **ainda NÃO estão em domínio público**. Pela Lei de Direitos Autorais no Brasil (Lei nº 9.610/98) e tratados internacionais, a proteção dura **70 anos após a morte do autor** (e 70 anos para as gravações).

Para operar sua rádio com tranquilidade jurídica e custo zero, você tem **3 caminhos práticos**:

1. **Modo YouTube Oficial (integrado na aplicação)**: No botão **Personalizar Acervo (MP3 / YouTube)** dentro da rádio, ou preenchendo `"youtubeId"` no `playlist.json`, o player utiliza o embed oficial do YouTube sincronizado ao relógio UTC. Nesse formato, a própria plataforma monetiza e remunera os titulares via Content ID (observação: alguns vídeos têm incorporação externa bloqueada pela gravadora, caso em que o player aciona automaticamente o áudio reserva).
2. **Covers / Artistas Independentes Creative Commons com vocal**: Plataformas como **Jamendo** (licenças CC), **Free Music Archive** e **Pixabay Music** possuem baladas românticas com vocal real no estilo anos 70, 80 e 90 liberadas pelos autores.
3. **Licenciamento ECAD (para MP3s comerciais originais)**: Caso deseje transmitir os arquivos `.mp3` originais das grandes gravadoras diretamente em seu domínio, é necessária autorização/recolhimento ao ECAD para webcasting.

---

## 2. Como adicionar músicas gratuitas e sem direitos autorais

### Onde baixar músicas românticas gratuitas (.mp3)
1. **Pixabay Music** (`https://pixabay.com/music/`): busque por termos como *"romantic piano"*, *"slow jazz"*, *"acoustic ballad"*, *"70s soul"* ou *"vocal ballad"*. Baixe em `.mp3`.
2. **Free Music Archive (FMA)** (`https://freemusicarchive.org/`): filtre por licença **CC0 (Domínio Público)** ou **CC BY** nos gêneros *Jazz*, *Soul* e *Acoustic*.
3. **Internet Archive** (`https://archive.org/details/audio_music`): acervo aberto com links diretos `.mp3`.

### Onde hospedar seus MP3s gratuitamente
- **GitHub + jsDelivr CDN (100% gratuito)**:
  1. Crie um repositório público no GitHub (ex.: `radio-audio-acervo`).
  2. Suba seus arquivos `.mp3`.
  3. Use a URL de CDN gratuita:
     `https://cdn.jsdelivr.net/gh/SEU_USUARIO/radio-audio-acervo@main/musica-01.mp3`
- **Cloudinary (Plano Free — 25 GB de banda/mês)**:
  1. Crie uma conta gratuita no Cloudinary.
  2. Faça upload do `.mp3` na aba **Media Library**.
  3. Copie a URL direta HTTPS gerada.

### Como editar o `playlist.json`
Você pode usar o editor visual direto na página (**Personalizar Acervo > Baixar playlist.json**) ou editar `public/playlist.json` manualmente informando `"audioUrl"` (MP3 direto) ou `"youtubeId"` (ID do vídeo no YouTube):

```json
{
  "id": "track-01",
  "type": "music",
  "title": "Sua Música Romântica",
  "artist": "Artista",
  "year": "1985",
  "era": "Anos 80",
  "genre": "Balada Romântica",
  "duration": 214,
  "cover": "/src/assets/images/cover_velvet_piano_1796505441334.jpg",
  "audioUrl": "https://cdn.jsdelivr.net/gh/SEU_USUARIO/radio-audio-acervo@main/faixa.mp3",
  "youtubeId": ""
}
```

> **Importante:** informe a duração exata da faixa em **segundos** no campo `"duration"` para que a sincronia UTC entre todos os ouvintes seja precisa ao segundo. Enquanto `"audioUrl"` estiver vazio (`""`), a rádio ativa automaticamente o motor Web Audio integrado com arranjos instrumentais românticos.

---

## 2. Como gerar vinhetas gratuitas usando Voz por IA

Você pode criar vinhetas profissionais em português ou inglês em poucos minutos sem gastar nada:

1. **Microsoft Clipchamp / Edge TTS (Gratuito e ilimitado)**:
   - No Clipchamp web (`app.clipchamp.com`), clique em **Gravar e criar > Conversor de texto em fala**.
   - Escolha uma voz grave e acolhedora (ex.: *Antônio* ou *Francisca* em PT-BR, ou *Brian* / *Aria* em Inglês).
   - Digite o roteiro:
     > *"Você está ouvindo a Love Classics FM. Os maiores sucessos românticos dos anos 70, 80 e 90, 24 horas com você."*
2. **ElevenLabs (Plano Gratuito)**:
   - Gera locuções ultra-realistas com entonação de rádio FM.
3. **Misture com uma trilha suave (opcional)**:
   - Use o **Audacity** (gratuito) para juntar a voz gerada por IA com 8 segundos de um acorde de piano do Pixabay e exporte como `vinheta-01.mp3`.
   - Adicione na seção `"jingles"` do `playlist.json` — o sistema intercala automaticamente 1 vinheta a cada 3 músicas.

---

## 3. Como colocar a rádio no ar gratuitamente em menos de 10 minutos

### Opção A: Vercel (Recomendado para o projeto completo)
1. Suba este projeto para um repositório no seu **GitHub**.
2. Acesse `https://vercel.com` e faça login com sua conta GitHub.
3. Clique em **Add New Project**, selecione o repositório e clique em **Deploy**.
4. Em ~60 segundos sua rádio estará no ar com HTTPS gratuito em `https://seu-projeto.vercel.app`.

### Opção B: GitHub Pages (Ideal para a pasta `standalone/` ou build)
1. Crie um repositório público no GitHub.
2. Envie os arquivos da pasta `standalone/` (`index.html`, `style.css`, `app.js`, `playlist.json`) para a raiz do repositório (lembrando de copiar também as imagens de capa para a pasta referenciada).
3. No repositório, acesse **Settings > Pages**.
4. Em **Source**, selecione **Deploy from a branch** → branch `main` → pasta `/ (root)` → **Save**.
5. Em 2 minutos sua emissora estará online em `https://seu-usuario.github.io/nome-do-repo/`.

---

## 4. Como ativar Monetização (Anúncios e Patrocínios)

- **Espaços para Banners**: Os 3 blocos reservados (`Topo 728×90`, `Lateral 300×250` e `Rodapé 728×90`) estão localizados em `src/components/AdSlot.tsx` (ou diretamente no `standalone/index.html`). Basta substituir o conteúdo interno pelo código `<ins class="adsbygoogle">` do Google AdSense ou por uma imagem `<a href="..."><img src="..." /></a>` de um patrocinador local.
- **Comerciais em Áudio (a cada 30 minutos)**: Basta inserir o `.mp3` do anunciante no array `"ads"` do `playlist.json`. O motor UTC injeta automaticamente o comercial a cada 30 minutos acumulados de programação.
- **Dados de Contato Comercial**: Edite o WhatsApp e o e-mail em `src/config/station.ts`.
