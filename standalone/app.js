/**
 * Love Classics FM — Versão Estática Pura (Vanilla JS)
 * Edite STATION_NAME abaixo para personalizar o nome da rádio.
 */
const STATION_NAME = 'Love Classics FM';

const state = {
  slots: /** @type {any[]} */ ([]),
  totalDuration: 0,
  isPlaying: false,
  isMuted: false,
  volume: 0.8,
  activeSlotIndex: /** @type {number | null} */ (null),
  /** @type {AudioContext | null} */
  audioCtx: null,
  /** @type {AnalyserNode | null} */
  analyser: null,
  /** @type {GainNode | null} */
  gainNode: null,
  /** @type {HTMLAudioElement | null} */
  htmlAudio: null,
  /** @type {number | null} */
  synthTimer: null,
};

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

function stopPlayback() {
  if (state.synthTimer !== null) {
    window.clearInterval(state.synthTimer);
    state.synthTimer = null;
  }
  if (state.htmlAudio) state.htmlAudio.pause();
}

function startFallbackSynth() {
  stopPlayback();
  if (!state.audioCtx || !state.analyser) return;
  const chords = [261.63, 329.63, 392.0, 493.88];
  const trigger = () => {
    if (!state.audioCtx || !state.analyser || !state.isPlaying) return;
    const now = state.audioCtx.currentTime;
    chords.forEach((freq, i) => {
      if (!state.audioCtx || !state.analyser) return;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.04, now + i * 0.06 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(gain);
      gain.connect(state.analyser);
      osc.start(now + i * 0.06);
      osc.stop(now + 1.85);
    });
  };
  trigger();
  state.synthTimer = window.setInterval(trigger, 1900);
}

function playSlot(slot, elapsed) {
  if (!state.audioCtx) {
    const Ctx = window.AudioContext || window['webkitAudioContext'];
    state.audioCtx = new Ctx();
    state.analyser = state.audioCtx.createAnalyser();
    state.analyser.fftSize = 128;
    state.gainNode = state.audioCtx.createGain();
    state.gainNode.gain.value = state.isMuted ? 0 : state.volume;
    state.analyser.connect(state.gainNode);
    state.gainNode.connect(state.audioCtx.destination);
  }
  if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

  stopPlayback();
  if (slot.item.audioUrl) {
    if (!state.htmlAudio) state.htmlAudio = new Audio();
    state.htmlAudio.src = slot.item.audioUrl;
    state.htmlAudio.volume = state.isMuted ? 0 : state.volume;
    state.htmlAudio.oncanplay = () => {
      if (state.htmlAudio && Number.isFinite(state.htmlAudio.duration)) {
        state.htmlAudio.currentTime = Math.min(elapsed, Math.max(0, state.htmlAudio.duration - 1));
      }
      state.htmlAudio?.play().catch(startFallbackSynth);
    };
    state.htmlAudio.onerror = startFallbackSynth;
    state.htmlAudio.load();
  } else {
    startFallbackSynth();
  }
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
  const built = buildSchedule(playlist);
  state.slots = built.slots;
  state.totalDuration = built.totalDuration;
  renderUI();
  window.setInterval(renderUI, 1000);

  document.getElementById('btn-play-pause')?.addEventListener('click', () => {
    const live = getLiveState();
    state.isPlaying = !state.isPlaying;
    const icon = document.getElementById('play-icon');
    if (icon) icon.textContent = state.isPlaying ? '❚❚' : '▶';
    if (state.isPlaying) {
      state.activeSlotIndex = live.current.slotIndex;
      playSlot(live.current, live.elapsed);
    } else {
      state.activeSlotIndex = null;
      stopPlayback();
    }
    renderUI();
  });

  document.getElementById('btn-mute')?.addEventListener('click', () => {
    state.isMuted = !state.isMuted;
    if (state.gainNode && state.audioCtx) {
      state.gainNode.gain.setTargetAtTime(state.isMuted ? 0 : state.volume, state.audioCtx.currentTime, 0.03);
    }
    if (state.htmlAudio) state.htmlAudio.volume = state.isMuted ? 0 : state.volume;
  });

  document.getElementById('volume-slider')?.addEventListener('input', (e) => {
    const target = /** @type {HTMLInputElement} */ (e.target);
    state.volume = parseFloat(target.value);
    if (state.volume > 0) state.isMuted = false;
    if (state.gainNode && state.audioCtx) {
      state.gainNode.gain.setTargetAtTime(state.isMuted ? 0 : state.volume, state.audioCtx.currentTime, 0.03);
    }
    if (state.htmlAudio) state.htmlAudio.volume = state.isMuted ? 0 : state.volume;
  });

  const modal = document.getElementById('advertise-modal');
  document.querySelectorAll('.open-ad-modal, #btn-open-advertise-header').forEach((btn) => {
    btn.addEventListener('click', () => modal?.classList.remove('hidden'));
  });
  document.getElementById('btn-close-modal')?.addEventListener('click', () => modal?.classList.add('hidden'));
});
