import socket from '../services/socket.js';

class BloodGameSystem {

    constructor() {

        this.state = { status: 'waiting' };
        this.view = null;
        this.role = null;
        this.listeners = new Set();

        this.pending = false;
        this.paused = false;
        this.readyRequested = false;
        this.inBloodRoom = false;

        socket.on('blood:state', v => this.receive(v));

        socket.on('game:state', session => {
            this.syncPause(session);
        });

        socket.on('game:role-assigned', a => {

            this.role = a.playerRole;

            this.syncPause(a.session);
            this.refresh();
        });

        socket.on('disconnect', () => {

            this.pending = false;
            this.notify();
        });
    }

    syncPause(session) {
        if (!session) return;

        this.paused = session.bothPaused === true;

        this.inBloodRoom =
            session.scene === 'BloodRoomAScene' ||
            session.scene === 'BloodRoomBScene';

        if (!this.inBloodRoom) {

            this.readyRequested = false;
            this.pending = false;
            this.view = null;
            this.state = { status: 'waiting' };

            this.notify();

            return;
        }

        if (!this.paused && this.readyRequested) {
            this.send('ready', {});
        }

        this.notify();
    }

    receive(v) {

        if (!v || !this.inBloodRoom) return;

        this.view = v;
        this.state = { status: v.status };

        if (v.ready || v.status !== 'waiting') {
            this.readyRequested = false;
        }

        this.notify();
    }

    subscribe(fn) {

        this.listeners.add(fn);
        this.refresh();

        return () => this.listeners.delete(fn);
    }

    notify() {
        this.listeners.forEach(fn => fn());
    }

    refresh() {

        if (socket.connected && this.inBloodRoom) {

            socket.timeout(5000).emit('blood:get', (err, v) => {

                if (!err) {
                    this.receive(v);
                }
            });
        }
    }

    send(type, data) {

        if (
            !socket.connected ||
            this.pending ||
            this.paused
        ) return false;

        this.pending = true;
        this.notify();

        socket.timeout(5000).emit(
            'blood:' + type,
            data,
            (err, res) => {

                this.pending = false;

                if (
                    type === 'ready' &&
                    !err &&
                    res?.message !== 'GAME PAUSED'
                ) {
                    this.readyRequested = false;
                }

                if (!err && res?.view) {

                    this.receive(res.view);

                } else {

                    this.refresh();
                }

                this.notify();
            }
        );

        return true;
    }

    setPlayerReady(id) {

        this.role = id;
        this.readyRequested = true;

        return this.send('ready', {});
    }

    submitDecision(id, decision) {

        return this.send('decision', {
            decision,
            attempt: this.view?.attempt
        });
    }

    nextRound() {

        return this.send('next', {
            attempt: this.view?.attempt
        });
    }

    getPlayerView(id) {

        if (!this.view || id !== this.role) {
            return null;
        }

        return {
            ...this.view,
            personalDecision: this.view.personalDecision,

            blocked:
                this.pending ||
                this.paused ||
                !socket.connected
        };
    }
}

export const bloodGame = new BloodGameSystem();

export default BloodGameSystem;