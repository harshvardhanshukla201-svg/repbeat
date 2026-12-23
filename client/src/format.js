export const BLOCK_TYPES = {
  warmup: 'Warm-up',
  heavy: 'Heavy',
  light: 'Light',
  cooldown: 'Cool-down',
};

/** 214 -> "3:34" */
export function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "3:34" -> 214, or null if the text is not a time. */
export function parseTime(text) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(text.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export const totalMinutes = (blocks) => blocks.reduce((sum, block) => sum + block.minutes, 0);

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
