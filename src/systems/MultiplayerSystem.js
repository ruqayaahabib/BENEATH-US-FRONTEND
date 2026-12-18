import socket from '../services/socket';

export default class MultiplayerSystem {
    constructor(scene) {
        this.scene = scene;

        this.playerRole = scene.playerRole;
        this.localPlayer = scene.localPlayer;
        this.remotePlayer = scene.remotePlayer;

        this.sceneKey = scene.sys.settings.key;

        this.direction = 'down';
        this.lastSentTime = -Infinity;
        this.sendInterval = 50;

        // Listen for remote player movement
        this.handleMovement = this.handleMovement.bind(this);

        socket.on('player:moved', this.handleMovement);

        // Clean up when leaving the scene
        this.scene.events.once('shutdown', () => {
            this.destroy();
        });
    }

    // Send local player movement
    update(time) {
        if (!socket.connected) return;

        if (time - this.lastSentTime < this.sendInterval) {
            return;
        }

        const velocity = this.localPlayer.body.velocity;

        const isMoving =
            velocity.x !== 0 ||
            velocity.y !== 0;

        if (velocity.x < 0) {
            this.direction = 'left';
        } else if (velocity.x > 0) {
            this.direction = 'right';
        } else if (velocity.y < 0) {
            this.direction = 'up';
        } else if (velocity.y > 0) {
            this.direction = 'down';
        }

        socket.volatile.emit('player:move', {
            x: this.localPlayer.x,
            y: this.localPlayer.y,
            direction: this.direction,
            isMoving,
            scene: this.sceneKey
        });

        this.lastSentTime = time;
    }

    // Receive remote player movement
    handleMovement(data) {
        if (data.playerRole === this.playerRole) {
            return;
        }

        if (data.scene !== this.sceneKey) {
            return;
        }

        this.remotePlayer.body.reset(
            data.x,
            data.y
        );

        if (data.isMoving) {
            this.remotePlayer.anims.play(
                `${data.playerRole}-walk-${data.direction}`,
                true
            );
        } else {
            this.remotePlayer.anims.stop();
        }
    }

    // Remove socket listener
    destroy() {
        socket.off(
            'player:moved',
            this.handleMovement
        );
    }
}