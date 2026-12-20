import socket from '../services/socket.js';
class BloodGameSystem {
    constructor() { this.state = { status: 'waiting' }; this.view = null; this.role = null; this.listeners = new Set(); this.pending = false; socket.on('blood:state', v => this.receive(v)); socket.on('game:role-assigned', a => { this.role = a.playerRole; this.refresh(); }); socket.on('disconnect', () => { this.pending = false; this.notify(); }); }
    receive(v) { if (!v) return; this.view = v; this.state = { status: v.status }; this.notify(); }
    subscribe(fn) { this.listeners.add(fn); this.refresh(); return () => this.listeners.delete(fn); }
    notify() { this.listeners.forEach(fn => fn()); }
    refresh() { if (socket.connected) socket.timeout(5000).emit('blood:get', (err, v) => { if (!err) this.receive(v); }); }
    send(type, data) { if (!socket.connected || this.pending) return false; this.pending = true; this.notify(); socket.timeout(5000).emit('blood:' + type, data, (err, res) => { this.pending = false; if (!err && res?.view) this.receive(res.view); else this.refresh(); this.notify(); }); return true; }
    setPlayerReady(id) { this.role = id; return this.send('ready', {}); }
    submitDecision(id, decision) { return this.send('decision', { decision, attempt: this.view?.attempt }); }
    nextRound() { return this.send('next', { attempt: this.view?.attempt }); }
    getPlayerView(id) { if (!this.view || id !== this.role) return null; return { ...this.view, personalDecision: this.view.personalDecision, blocked: this.pending || !socket.connected }; }
}
export const bloodGame = new BloodGameSystem();
export default BloodGameSystem;
