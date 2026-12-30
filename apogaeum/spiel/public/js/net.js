// Verbindung zum Server mit automatischem Wiederverbinden
export class Net {
  constructor(on) { this.on = on; this.ok = false; this.wait = 800; this.open(); }
  open() {
    const w = this.w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    w.onopen = () => { this.ok = true; this.wait = 800; this.on({ t: 'open' }); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } this.on(m); };
    w.onclose = () => { const was = this.ok; this.ok = false; if (was) this.on({ t: 'closed' }); setTimeout(() => this.open(), this.wait); this.wait = Math.min(15000, this.wait * 1.7); };
  }
  send(t, o = {}) { if (this.w.readyState === 1) { this.w.send(JSON.stringify({ t, ...o })); return true; } return false; }
}
