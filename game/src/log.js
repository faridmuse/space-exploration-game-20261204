// Starfall Expedition — the expedition log.
// Every discovery, docking and warning is stamped with the mission clock
// and kept in order. The render layer shows the newest entries.
export function createLog() {
  const entries = [];
  return {
    entries,
    add(clockSeconds, text, kind = 'info') {
      const m = Math.floor(clockSeconds / 60);
      const s = Math.floor(clockSeconds % 60);
      const stamp = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      entries.push({ stamp, text, kind });
      if (entries.length > 40) entries.shift();
    },
    recent(n) {
      return entries.slice(-n);
    },
    clear() {
      entries.length = 0;
    },
  };
}
