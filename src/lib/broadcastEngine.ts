export type BroadcastItemType = 'music' | 'jingle' | 'ad';

export interface PlaylistItem {
  id: string;
  type: BroadcastItemType;
  title: string;
  artist: string;
  year: string;
  era: string;
  genre: string;
  duration: number;
  cover: string;
  youtubeId: string;
  youtubeUrl?: string;
  note?: string;
}

export interface PlaylistData {
  station: {
    name: string;
    tracksPerJingle: number;
    adIntervalMinutes: number;
    sourceGuide?: string;
  };
  tracks: PlaylistItem[];
  jingles: PlaylistItem[];
  ads: PlaylistItem[];
}

export interface ScheduledSlot {
  slotIndex: number;
  startInCycle: number;
  endInCycle: number;
  item: PlaylistItem;
}

export interface TimedSlotSnapshot {
  slot: ScheduledSlot;
  airTimeUtcLabel: string;
  startsInSeconds?: number;
}

export interface LiveBroadcastState {
  currentSlot: ScheduledSlot;
  elapsedInSlot: number;
  remainingInSlot: number;
  progressPct: number;
  recentSlots: TimedSlotSnapshot[];
  upNextSlots: TimedSlotSnapshot[];
  utcClockFormatted: string;
  totalCycleDuration: number;
}

/**
 * Monta um ciclo determinístico de programação 24h usando links do YouTube:
 * - 3 faixas musicais seguidas
 * - 1 vinheta oficial da rádio (quando possuir youtubeId ou intervalo visual)
 * - A cada 30 minutos acumulados, 1 espaço comercial/anúncio
 */
export function buildBroadcastCycle(playlist: PlaylistData): {
  slots: ScheduledSlot[];
  totalDuration: number;
} {
  const { tracks, jingles, ads, station } = playlist;
  const tracksPerJingle = Math.max(2, station.tracksPerJingle || 3);
  const adIntervalSec = Math.max(300, (station.adIntervalMinutes || 30) * 60);

  const slots: ScheduledSlot[] = [];
  let cursor = 0;
  let musicSinceJingle = 0;
  let elapsedSinceAd = 0;
  let jingleIdx = 0;
  let adIdx = 0;

  const pushItem = (item: PlaylistItem) => {
    const start = cursor;
    const end = cursor + item.duration;
    slots.push({
      slotIndex: slots.length,
      startInCycle: start,
      endInCycle: end,
      item,
    });
    cursor = end;
    elapsedSinceAd += item.duration;
  };

  const passes = tracks.length < 8 ? 3 : 2;

  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i];
      pushItem(track);
      musicSinceJingle++;

      if (elapsedSinceAd >= adIntervalSec && ads.length > 0) {
        const ad = ads[adIdx % ads.length];
        adIdx++;
        pushItem(ad);
        elapsedSinceAd = 0;

        if (jingles.length > 0) {
          pushItem(jingles[jingleIdx % jingles.length]);
          jingleIdx++;
          musicSinceJingle = 0;
        }
      } else if (musicSinceJingle >= tracksPerJingle && jingles.length > 0) {
        pushItem(jingles[jingleIdx % jingles.length]);
        jingleIdx++;
        musicSinceJingle = 0;
      }
    }
  }

  return { slots, totalDuration: cursor };
}

export function formatTimeMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatUtcHourMinuteFromEpochSec(epochSec: number): string {
  const d = new Date(epochSec * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} UTC`;
}

/**
 * Calcula exatamente qual faixa do YouTube está no ar no segundo UTC atual.
 */
export function getLiveBroadcastState(
  slots: ScheduledSlot[],
  totalCycleDuration: number,
  nowMs: number = Date.now(),
): LiveBroadcastState {
  const nowDate = new Date(nowMs);
  const utcClockFormatted = `${String(nowDate.getUTCHours()).padStart(2, '0')}:${String(
    nowDate.getUTCMinutes(),
  ).padStart(2, '0')}:${String(nowDate.getUTCSeconds()).padStart(2, '0')} UTC`;

  const epochSec = Math.floor(nowMs / 1000);
  const cyclePos = ((epochSec % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;

  let currentIdx = 0;
  for (let i = 0; i < slots.length; i++) {
    if (cyclePos >= slots[i].startInCycle && cyclePos < slots[i].endInCycle) {
      currentIdx = i;
      break;
    }
  }

  const currentSlot = slots[currentIdx];
  const elapsedInSlot = cyclePos - currentSlot.startInCycle;
  const remainingInSlot = Math.max(0, currentSlot.item.duration - elapsedInSlot);
  const progressPct = Math.min(100, Math.max(0, (elapsedInSlot / currentSlot.item.duration) * 100));

  const currentSlotStartEpoch = epochSec - elapsedInSlot;

  const recentSlots: TimedSlotSnapshot[] = [];
  let backEpoch = currentSlotStartEpoch;
  for (let k = 1; k <= 3; k++) {
    const idx = (currentIdx - k + slots.length) % slots.length;
    const prevSlot = slots[idx];
    backEpoch -= prevSlot.item.duration;
    recentSlots.push({
      slot: prevSlot,
      airTimeUtcLabel: formatUtcHourMinuteFromEpochSec(backEpoch),
    });
  }

  const upNextSlots: TimedSlotSnapshot[] = [];
  let forwardEpoch = currentSlotStartEpoch + currentSlot.item.duration;
  let startsIn = remainingInSlot;
  for (let k = 1; k <= 3; k++) {
    const idx = (currentIdx + k) % slots.length;
    const nextSlot = slots[idx];
    upNextSlots.push({
      slot: nextSlot,
      airTimeUtcLabel: formatUtcHourMinuteFromEpochSec(forwardEpoch),
      startsInSeconds: startsIn,
    });
    forwardEpoch += nextSlot.item.duration;
    startsIn += nextSlot.item.duration;
  }

  return {
    currentSlot,
    elapsedInSlot,
    remainingInSlot,
    progressPct,
    recentSlots,
    upNextSlots,
    utcClockFormatted,
    totalCycleDuration,
  };
}
