import socket from '../services/socket';

export default class RoomTimerSystem {
    // lines = what UNKNOWN says before the timer starts
    constructor(scene, lines) {
        this.scene = scene;
        this.key = scene.scene.key;
        this.lines = lines;

        this.offset = 0;              // difference between the server clock and this laptop's clock
        this.timer = null;            // the timer from the server
        this.solved = false;
        this.hintsSent = [];
        this.pendingHints = [];
        this.introShown = false;
        this.introPending = false;
        this.introOpen = false;        // our "time" dialogue is on screen
        this.introDoneSent = false;
        this.introDonePending = false;
        this.timeUpShown = false;

        // The attempt we started with (after TRY AGAIN this goes up by 1)
        const start = scene.registry.get('session');
        this.attempt = start?.timer?.scene === this.key ? start.timer.attempt : 0;

        // ---- Countdown in the top-left corner of the SCREEN (not the room), inside the timer box picture.
        // It's on the UI camera with scroll factor 0, so it never moves when the player walks ----
        this.box = null;
        this.makeBox();

        this.text = scene.add.text(72, 32, '', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#e8d6c8',
            stroke: '#000000',
            strokeThickness: 4
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(5000)
            .setVisible(false);

        // ---- TIME'S UP screen ----
        this.overlay = scene.add.rectangle(384, 256, 768, 512, 0x000000, 0.85)
            .setScrollFactor(0)
            .setDepth(6000)
            .setVisible(false);

        this.overTitle = scene.add.text(384, 220, "TIME'S UP", {
            fontFamily: 'monospace',
            fontSize: '48px',
            color: '#b3241d'
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(6001)
            .setVisible(false);

        this.overHint = scene.add.text(384, 300, '[ Z ] TRY AGAIN', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#e8d6c8'
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(6001)
            .setVisible(false);

        // Only the UI camera shows these (same as the dialogue box)
        this.elements = [this.text, this.overlay, this.overTitle, this.overHint];
        if (this.box) this.elements.push(this.box);
        scene.cameras.main.ignore(this.elements);

        // ---- Listen to the server ----
        this.onState = state => this.apply(state);
        socket.on('game:state', this.onState);

        this.onUpdate = () => this.update();
        scene.events.on('update', this.onUpdate);

        scene.events.once('shutdown', () => {
            socket.off('game:state', this.onState);
            scene.events.off('update', this.onUpdate);
            scene.input.keyboard.off('keydown-Z', this.onRetry);
        });

        // Show anything that already happened (e.g. after a page reload)
        this.apply(start);
    }

    // The timer box picture (public/assets/ui/timer_box.png).
    // It's loaded here, so the rooms don't need to change their preload.
    makeBox() {
        const scene = this.scene;

        const add = () => {
            if ((!scene.sys.isActive() && !scene.scene.isPaused()) || this.box) return;

            this.box = scene.add.image(70, 32, 'timerBox')
                .setScrollFactor(0)
                .setDepth(4999)
                .setVisible(false);

            scene.cameras.main.ignore(this.box);
        };

        if (scene.textures.exists('timerBox')) {
            add();
            return;
        }

        scene.load.image('timerBox', '/assets/ui/timer_box.png');
        scene.load.once('complete', add);
        scene.load.start();
    }

    // Show / hide the box and the numbers together
    showClock(visible) {
        this.text.setVisible(visible);
        this.box?.setVisible(visible);
    }

    hintSeen(hint) {
        if (
            this.hintsSent.includes(hint) ||
            this.pendingHints.includes(hint)
        ) {
            return;
        }

        this.pendingHints.push(hint);
    }

    // New state from the server
    apply(state) {
        if (!state || state.scene !== this.key) {
            return;
        }

        if (Number.isFinite(state.serverNow)) {
            this.offset = state.serverNow - Date.now();
        }

        // Room solved: the timer stops
        this.solved = this.key === 'GameScene' ? !!state.graveyard : !!state.laboratory;

        const timer = state.timer?.scene === this.key ? state.timer : null;

        // Someone pressed TRY AGAIN: both players start the room again
        if (timer && timer.attempt > this.attempt) {
            this.attempt = timer.attempt;
            this.scene.scene.restart();
            return;
        }

        this.timer = timer;

        // All hints read: show the "time" dialogue (once)
        if (timer?.introAt && !this.introShown) {
            this.introShown = true;
            this.introPending = true;
        }

        // Time ran out
        if (timer?.expired && !this.solved && !this.timeUpShown) {
            this.showTimeUp();
        }
    }

    update() {
        if (this.scene.registry.get('isPaused') === true) {
            return;
        }

        if (socket.connected) {
            for (const hint of this.pendingHints.splice(0)) {
                this.hintsSent.push(hint);

                socket.emit('timer:hint-seen', {
                    scene: this.key,
                    hint
                }, response => {
                    if (response?.message === 'GAME PAUSED') {
                        this.hintsSent = this.hintsSent.filter(h => h !== hint);
                        this.pendingHints.push(hint);
                    }
                });
            }
        }
        const dialogue = this.scene.dialogue;

        // Show the dialogue when no other dialogue is open
        const popupOpen = this.scene.graveSystem?.isActive || this.scene.laboratoryUI?.isOpen;

        if (this.introPending && !dialogue?.isActive && !popupOpen) {
            this.introPending = false;
            this.introOpen = true;
            dialogue?.start(this.lines, 'UNKNOWN');
        }

        // The player closed the dialogue with Z: tell the server (the timer starts for both)
        if (this.introOpen && !dialogue?.isActive) {
            this.introOpen = false;
            this.introDonePending = true;
        }

        if (
            this.introDonePending &&
            !this.introDoneSent &&
            socket.connected
        ) {
            this.introDoneSent = true;

            socket.emit('timer:intro-done', {}, response => {
                if (response?.message === 'GAME PAUSED') {
                    this.introDoneSent = false;
                } else {
                    this.introDonePending = false;
                }
            });
        }

        const timer = this.timer;

        if (!timer?.endsAt || this.solved || this.timeUpShown) {
            this.showClock(false);
            return;
        }

        const now = this.timer.pausedAt || (Date.now() + this.offset);

        // Still in the dialogue part: the clock hasn't started yet
        if (now < timer.startsAt) {
            this.showClock(false);
            return;
        }

        const left = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
        const minutes = Math.floor(left / 60);
        const seconds = String(left % 60).padStart(2, '0');

        this.text.setText(`${minutes}:${seconds}`);
        this.text.setColor(left <= 30 ? '#ff3b30' : '#e8d6c8');   // red in the last 30 seconds
        this.showClock(true);
    }

    showTimeUp() {
        this.timeUpShown = true;
        this.showClock(false);

        // Nobody moves anymore
        this.scene.physics.pause();
        this.scene.localPlayer?.anims.stop();

        this.overlay.setVisible(true);
        this.overTitle.setVisible(true);
        this.overHint.setVisible(true);

        // [ Z ] TRY AGAIN: ask the server, it restarts the room for both players
        this.onRetry = () => {
            this.scene.input.keyboard.off('keydown-Z', this.onRetry);
            socket.emit('timer:retry');
        };

        this.scene.time.delayedCall(800, () => {
            this.scene.input.keyboard.on('keydown-Z', this.onRetry);
        });
    }
}