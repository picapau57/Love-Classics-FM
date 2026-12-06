# Love Românticas FM — Rádio Online 24h (YouTube + Custo Zero)

Aplicação web completa para a **Love Românticas FM**, rádio online 24h dedicada aos grandes sucessos românticos internacionais dos **anos 70, 80 e 90**, reproduzidos diretamente por **links compartilhados do YouTube** em sincronia com o relógio global **UTC** — sem servidores de streaming pagos e sem toques instrumentais sintéticos.

---

## Estrutura do Projeto

- **`src/` + `public/playlist.json`**: Aplicação principal em React + Vite + Tailwind CSS com player integrado do YouTube sincronizado por UTC, visualizador de ondas, Media Session API, 3 espaços de anúncios (`728×90` e `300×250`), modal **Anuncie na Rádio** e editor **Adicionar Links do YouTube**.
- **`standalone/`**: Versão estática pura em 4 arquivos (`index.html`, `style.css`, `app.js`, `playlist.json`) com HTML5 + Tailwind CDN + Vanilla JS.

---

## 1. Como adicionar novas músicas com link compartilhado do YouTube

1. Copie qualquer link compartilhado no YouTube:
   - `https://youtu.be/XpqqjU7u5Yc`
   - `https://www.youtube.com/watch?v=XpqqjU7u5Yc`
   - `https://music.youtube.com/watch?v=XpqqjU7u5Yc`
2. Na página da rádio, clique em **Adicionar Links do YouTube** na seção **Acervo em Rotação**, preencha nome, artista, década e duração em segundos e salve.
3. Clique em **Baixar playlist.json** e substitua o arquivo `public/playlist.json` do seu repositório.

> **Dica importante:** Se algum videoclipe oficial exibir aviso de incorporação bloqueada pela gravadora (`embed disabled`), troque por um link compartilhado do YouTube em versão *Audio*, *Lyrics*, *Live* ou *Acoustic* que permita incorporação externa.

---

## 2. Como colocar a rádio no ar gratuitamente em menos de 10 minutos

### Opção A: Vercel (Recomendado)
1. Suba este projeto para um repositório no seu **GitHub**.
2. Acesse `https://vercel.com` e faça login com sua conta GitHub.
3. Clique em **Add New Project**, selecione o repositório e clique em **Deploy**.
4. Em ~60 segundos a **Love Românticas FM** estará online com HTTPS gratuito.

### Opção B: GitHub Pages (Pasta `standalone/`)
1. Crie um repositório público no GitHub.
2. Envie os arquivos da pasta `standalone/` (`index.html`, `style.css`, `app.js`, `playlist.json`) para a raiz do repositório.
3. Em **Settings > Pages**, selecione **Deploy from a branch** → `main` → `/ (root)`.

---

## 3. Como ativar Monetização (Anúncios e Patrocínios)

- **Banners (`728×90` e `300×250`)**: Edite `src/components/AdSlot.tsx` (ou `standalone/index.html`) para colar seu código `<ins class="adsbygoogle">` do Google AdSense ou imagem de patrocinador local.
- **Contato Comercial**: Atualize o WhatsApp e o e-mail em `src/config/station.ts`.
