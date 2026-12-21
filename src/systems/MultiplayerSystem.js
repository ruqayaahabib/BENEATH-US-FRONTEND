import socket from '../services/socket';

export default class MultiplayerSystem {

    constructor(scene) {

        this.scene = scene;
        this.role = scene.playerRole;
        this.key = scene.sys.settings.key;
        this.local = scene.localPlayer;
        this.remote = scene.remotePlayer;

        this.last = -Infinity;
        this.direction = 'down';
        this.ready = null;
        this.transitioning = false;

        this.moved = a => {

            if (
                this.isPaused() ||
                a.scene !== this.key ||
                a.playerRole === this.role
            ) return;

            this.remote.body.reset(a.x, a.y);

            if (a.isMoving) {
                this.remote.anims.play(
                    a.playerRole + '-walk-' + a.direction,
                    true
                );
            } else {
                this.remote.anims.stop();
            }
        };

        this.state = s => {

            scene.registry.set('session', s);

            if (s.scene !== this.key) {

                if (this.transitioning) return;

                this.transitioning = true;
                scene.isTransitioning = true;
                scene.isEntering = true;

                this.local.setVelocity(0);
                this.remote.setVelocity(0);

                this.local.anims.stop();
                this.remote.anims.stop();

                scene.cameras.main.once(
                    'camerafadeoutcomplete',
                    () => scene.scene.start(s.scene)
                );

                scene.cameras.main.fadeOut(1000, 0, 0, 0);
            }
        };

        if (!this.local?.body || !this.remote?.body) {
            return;
        }

        this.restore = s => {

            if (!s) return;

            this.state(s);

            if (s.scene !== this.key) return;

            for (const role of ['player1', 'player2']) {

                const p = s.positions?.[role];

                if (p?.scene === this.key) {
                    scene[role]?.body?.reset(p.x, p.y);
                }
            }

            this.ready = null;
        };

        this.reconnect = a => this.restore(a.session);

        socket.on('player:moved', this.moved);
        socket.on('game:state', this.state);
        socket.on('game:role-assigned', this.reconnect);

        this.restore(scene.registry.get('session'));

        const cleanup = () => {
            socket.off('player:moved', this.moved);
            socket.off('game:state', this.state);
            socket.off('game:role-assigned', this.reconnect);
        };

        scene.events.once('shutdown', cleanup);
        scene.events.once('destroy', cleanup);
    }

    isPaused() {
        return this.scene.registry.get('isPaused') === true;
    }

    update(time) {

        if (
            this.isPaused() ||
            !socket.connected ||
            this.transitioning ||
            time - this.last < 50
        ) return;

        const v = this.local.body.velocity;

        if (v.x < 0) {
            this.direction = 'left';
        } else if (v.x > 0) {
            this.direction = 'right';
        } else if (v.y < 0) {
            this.direction = 'up';
        } else if (v.y > 0) {
            this.direction = 'down';
        }

        socket.volatile.emit('player:move', {
            scene: this.key,
            x: this.local.x,
            y: this.local.y,
            direction: this.direction,
            isMoving: !!(v.x || v.y)
        });

        this.last = time;
    }

    setReady(ready) {

        if (
            this.isPaused() ||
            !socket.connected ||
            this.transitioning ||
            this.ready === ready
        ) return;

        this.ready = ready;

        socket.timeout(5000).emit('game:ready', {
            scene: this.key,
            ready
        }, (error, response) => {

            if (
                (error || response?.message === 'GAME PAUSED') &&
                this.ready === ready
            ) {
                this.ready = null;
            }
        });
    }
}