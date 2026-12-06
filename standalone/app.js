/**
 * Love Românticas FM — Versão Estática Pura (YouTube Links Only)
 * Edite STATION_NAME abaixo para personalizar o nome da rádio.
 */
const STATION_NAME = 'Love Românticas FM';

// Faixas que o YouTube recusou tocar (incorporação bloqueada, removidas etc.)
const BLOCKED_STORAGE_KEY = 'love_romanticas_blocked_v1';
// Depois desse tempo a faixa ganha uma nova chance (o dono do vídeo pode liberar)
const BLOCKED_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Se o vídeo não começar a tocar nesse prazo, ele é tratado como bloqueado
const START_WATCHDOG_MS = 12000;
// Erros permanentes do YouTube: 2 (id inválido), 100 (removido/privado), 101 e 150 (incorporação proibida).
// O erro 5 (falha do player) e o watchdog são temporários e valem só para esta sessão.
const PERMANENT_ERROR_CODES = [2, 100, 101, 150];

const state = {
  slots: /** @type {any[]} */ ([]),
  totalDuration: 0,
  isPlaying: false,
  isMuted: false,
  volume: 0.8,
  activeSlotIndex: /** @type {number | null} */ (null),
  ytPlayer: /** @type {any} */ (null),
  fullPlaylist: /** @type {any} */ (null),
  blockedPermanent: /** @type {Record<string, number>} */ ({}),
  blockedSession: /** @type {Set<string>} */ (new Set()),
  failStreak: 0,
  watchdog: /** @type {number | null} */ (null),
  noticeTimer: /** @type {number | null} */ (null),
};

function loadBlockedMap() {
  try {
    const raw = localStorage.getItem(BLOCKED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const now = Date.now();
    const fresh = {};
    Object.keys(parsed).forEach((id) => {
      if (typeof parsed[id] === 'number' && now - parsed[id] < BLOCKED_TTL_MS) fresh[id] = parsed[id];
    });
    return fresh;
  } catch {
    return {};
  }
}

function saveBlockedMap(map) {
  try {
    localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function clearWatchdog() {
  if (state.watchdog !== null) {
    window.clearTimeout(state.watchdog);
    state.watchdog = null;
  }
}

// Devolve a playlist só com o que o YouTube deixa tocar
function withoutBlocked(data) {
  const blocked = new Set([...Object.keys(state.blockedPermanent), ...state.blockedSession]);
  if (blocked.size === 0) return data;
  const keep = (item) => !item.youtubeId || !blocked.has(String(item.youtubeId).trim());
  const tracks = data.tracks.filter(keep);
  // Nunca deixa a rádio sem músicas: se tudo foi bloqueado, usa a lista completa
  if (tracks.length === 0) return data;
  return { ...data, tracks, jingles: data.jingles.filter(keep), ads: data.ads.filter(keep) };
}

function rebuildSchedule() {
  const built = buildSchedule(withoutBlocked(state.fullPlaylist));
  state.slots = built.slots;
  state.totalDuration = built.totalDuration;
  state.activeSlotIndex = null;
}

function showYtMessage(text, autoHideMs) {
  const el = document.getElementById('yt-error-msg');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  if (state.noticeTimer !== null) window.clearTimeout(state.noticeTimer);
  if (autoHideMs) {
    state.noticeTimer = window.setTimeout(() => el.classList.add('hidden'), autoHideMs);
  }
}

// Faixa que o YouTube não tocou: marca como bloqueada e a grade segue sem ela, na hora
function handlePlaybackFailure(videoId, errorCode, title) {
  clearWatchdog();
  state.failStreak += 1;

  if (errorCode !== null && PERMANENT_ERROR_CODES.includes(errorCode)) {
    state.blockedPermanent[videoId] = Date.now();
    saveBlockedMap(state.blockedPermanent);
  } else {
    state.blockedSession.add(videoId);
  }

  // Se várias faixas seguidas falharam, provavelmente é a conexão: não fica pulando sem parar
  if (state.failStreak >= 5 || !state.fullPlaylist) {
    stopYouTube();
    showYtMessage('Não foi possível reproduzir pelo YouTube agora. Verifique sua conexão e tente de novo.', 0);
    return;
  }

  showYtMessage(`“${title}” não pôde ser reproduzida no YouTube. Passando para a próxima.`, 6000);
  rebuildSchedule();
  renderUI();
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function buildSchedule(playlist) {
  const slots = [];
  let cursor = 0;
  let musicCount = 0;
  let adElapsed = 0;
  let jingleIdx = 0;
  let adIdx = 0;
  const perJingle = playlist.station.tracksPerJingle || 3;
  const adInterval = (playlist.station.adIntervalMinutes || 30) * 60;

  const push = (item) => {
    slots.push({ slotIndex: slots.length, start: cursor, end: cursor + item.duration, item });
    cursor += item.duration;
    adElapsed += item.duration;
  };

  for (let pass = 0; pass < 2; pass++) {
    for (const track of playlist.tracks) {
      push(track);
      musicCount++;
      if (adElapsed >= adInterval && playlist.ads.length > 0) {
        push(playlist.ads[adIdx % playlist.ads.length]);
        adIdx++;
        adElapsed = 0;
        if (playlist.jingles.length > 0) {
          push(playlist.jingles[jingleIdx % playlist.jingles.length]);
          jingleIdx++;
          musicCount = 0;
        }
      } else if (musicCount >= perJingle && playlist.jingles.length > 0) {
        push(playlist.jingles[jingleIdx % playlist.jingles.length]);
        jingleIdx++;
        musicCount = 0;
      }
    }
  }
  return { slots, totalDuration: cursor };
}

function getLiveState() {
  const now = new Date();
  const epochSec = Math.floor(now.getTime() / 1000);
  const pos = ((epochSec % state.totalDuration) + state.totalDuration) % state.totalDuration;
  let currentIdx = 0;
  for (let i = 0; i < state.slots.length; i++) {
    if (pos >= state.slots[i].start && pos < state.slots[i].end) {
      currentIdx = i;
      break;
    }
  }
  const current = state.slots[currentIdx];
  const elapsed = pos - current.start;
  const remaining = Math.max(0, current.item.duration - elapsed);

  const recent = [];
  for (let k = 1; k <= 3; k++) {
    recent.push(state.slots[(currentIdx - k + state.slots.length) % state.slots.length]);
  }
  const upNext = [];
  for (let k = 1; k <= 3; k++) {
    upNext.push(state.slots[(currentIdx + k) % state.slots.length]);
  }

  return {
    current,
    elapsed,
    remaining,
    recent,
    upNext,
    utcLabel: `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')} UTC`,
  };
}

function stopYouTube() {
  clearWatchdog();
  if (state.ytPlayer) {
    try {
      state.ytPlayer.destroy();
    } catch {
      // ignore
    }
    state.ytPlayer = null;
  }
  const mount = document.getElementById('yt-player-mount');
  if (mount) {
    mount.innerHTML = '';
    mount.classList.add('hidden');
  }
  document.getElementById('track-cover')?.classList.remove('hidden');
}

function loadYouTubeApi() {
  const win = /** @type {any} */ (window);
  if (win.YT && win.YT.Player) return Promise.resolve();
  return new Promise((resolve) => {
    win.onYouTubeIframeAPIReady = () => resolve();
    if (!document.getElementById('yt-iframe-api')) {
      const s = document.createElement('script');
      s.id = 'yt-iframe-api';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    }
  });
}

function playSlot(slot, elapsed) {
  stopYouTube();

  const videoId = slot.item.youtubeId;
  if (!videoId) return;

  loadYouTubeApi().then(() => {
    const mount = document.getElementById('yt-player-mount');
    const win = /** @type {any} */ (window);
    if (!mount || !win.YT || !win.YT.Player) return;

    mount.innerHTML = '';
    const inner = document.createElement('div');
    mount.appendChild(inner);
    mount.classList.remove('hidden');
    document.getElementById('track-cover')?.classList.add('hidden');

    state.ytPlayer = new win.YT.Player(inner, {
      videoId,
      playerVars: {
        autoplay: 1,
        controls: 1,
        modestbranding: 1,
        rel: 0,
        start: Math.floor(elapsed),
      },
      events: {
        onReady: ({ target }) => {
          target.setVolume(Math.round(state.volume * 100));
          if (state.isMuted) target.mute();
          else target.unMute();
          target.seekTo(elapsed, true);
          target.playVideo();

          // Alguns bloqueios não geram erro: o vídeo simplesmente não começa
          clearWatchdog();
          state.watchdog = window.setTimeout(() => {
            handlePlaybackFailure(videoId, null, slot.item.title);
          }, START_WATCHDOG_MS);
        },
        onStateChange: ({ data }) => {
          // 1 = tocando, 3 = carregando: o vídeo está funcionando
          if (data === 1 || data === 3) {
            clearWatchdog();
            if (data === 1) state.failStreak = 0;
          }
        },
        onError: ({ data }) => {
          handlePlaybackFailure(videoId, data, slot.item.title);
        },
      },
    });
  });
}

function renderUI() {
  if (state.slots.length === 0) return;
  const live = getLiveState();

  const brandEl = document.getElementById('brand-name');
  if (brandEl) brandEl.textContent = STATION_NAME;

  const clockEl = document.getElementById('utc-clock');
  if (clockEl) clockEl.textContent = live.utcLabel;

  const statusEl = document.getElementById('live-status-text');
  if (statusEl) statusEl.textContent = state.isPlaying ? 'No Ar Agora · 98.5 Web' : 'Pronto para Sintonizar · 98.5 Web';

  const titleEl = document.getElementById('track-title');
  const artistEl = document.getElementById('track-artist');
  const metaEl = document.getElementById('track-meta');
  const noteEl = document.getElementById('track-note');
  const coverEl = /** @type {HTMLImageElement | null} */ (document.getElementById('track-cover'));

  if (titleEl) titleEl.textContent = live.current.item.title;
  if (artistEl) artistEl.textContent = live.current.item.artist;
  if (metaEl) metaEl.textContent = `${live.current.item.era} · ${live.current.item.genre}`;
  if (noteEl) noteEl.textContent = live.current.item.note || '';
  if (coverEl && live.current.item.cover) coverEl.src = live.current.item.cover;

  const fillEl = document.getElementById('progress-fill');
  if (fillEl) fillEl.style.width = `${(live.elapsed / live.current.item.duration) * 100}%`;

  const elapsedEl = document.getElementById('time-elapsed');
  const remainEl = document.getElementById('time-remaining');
  const totalEl = document.getElementById('time-total');
  if (elapsedEl) elapsedEl.textContent = formatMMSS(live.elapsed);
  if (remainEl) remainEl.textContent = `Próxima em ${formatMMSS(live.remaining)}`;
  if (totalEl) totalEl.textContent = formatMMSS(live.current.item.duration);

  const waBtn = /** @type {HTMLAnchorElement | null} */ (document.getElementById('btn-share-whatsapp'));
  if (waBtn) {
    const msg = `Estou ouvindo "${live.current.item.title}" ao vivo na ${STATION_NAME}! ${window.location.href}`;
    waBtn.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  const renderList = (id, list) => {
    const ul = document.getElementById(id);
    if (!ul) return;
    ul.innerHTML = list
      .map(
        (s) =>
          `<li class="py-2.5 flex items-center justify-between gap-2"><div class="min-w-0"><p class="font-medium text-[#F5EFE6] truncate">${s.item.title}</p><p class="text-xs text-[#9AA6C2] truncate">${s.item.artist}</p></div><span class="text-xs font-mono text-[#8E9BB8] shrink-0">${formatMMSS(s.item.duration)}</span></li>`,
      )
      .join('');
  };
  renderList('up-next-list', live.upNext);
  renderList('recent-list', live.recent);

  if (state.isPlaying && state.activeSlotIndex !== live.current.slotIndex) {
    state.activeSlotIndex = live.current.slotIndex;
    playSlot(live.current, live.elapsed);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const res = await fetch('./playlist.json');
  const playlist = await res.json();
  state.fullPlaylist = playlist;
  state.blockedPermanent = loadBlockedMap();
  rebuildSchedule();
  renderUI();
  window.setInterval(renderUI, 1000);

  document.getElementById('btn-play-pause')?.addEventListener('click', () => {
    const live = getLiveState();
    state.isPlaying = !state.isPlaying;
    const icon = document.getElementById('play-icon');
    if (icon) icon.textContent = state.isPlaying ? '❚❚' : '▶';
    if (state.isPlaying) {
      state.failStreak = 0;
      state.activeSlotIndex = live.current.slotIndex;
      playSlot(live.current, live.elapsed);
    } else {
      state.activeSlotIndex = null;
      stopYouTube();
    }
    renderUI();
  });

  document.getElementById('btn-mute')?.addEventListener('click', () => {
    state.isMuted = !state.isMuted;
    if (state.ytPlayer) {
      if (state.isMuted) state.ytPlayer.mute();
      else state.ytPlayer.unMute();
    }
  });

  document.getElementById('volume-slider')?.addEventListener('input', (e) => {
    const target = /** @type {HTMLInputElement} */ (e.target);
    state.volume = parseFloat(target.value);
    if (state.volume > 0) state.isMuted = false;
    if (state.ytPlayer) {
      state.ytPlayer.setVolume(Math.round(state.volume * 100));
      if (state.isMuted) state.ytPlayer.mute();
      else state.ytPlayer.unMute();
    }
  });

  const modal = document.getElementById('advertise-modal');
  document.querySelectorAll('.open-ad-modal, #btn-open-advertise-header').forEach((btn) => {
    btn.addEventListener('click', () => modal?.classList.remove('hidden'));
  });
  document.getElementById('btn-close-modal')?.addEventListener('click', () => modal?.classList.add('hidden'));
});
