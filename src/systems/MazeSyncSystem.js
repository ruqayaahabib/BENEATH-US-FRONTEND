import socket from '../services/socket';


export default class MazeSyncSystem {
    constructor(scene) {
        this.scene = scene;
        this.role = scene.playerRole;
        this.isLeader = this.role === 'player1';
        this.lastStream = -Infinity;

        // The maze state we started with (after a restart this is the new attempt)
        const startState = scene.registry.get('session')?.maze;
        this.attempt = startState?.attempt ?? 0;

        // How many times the walkie-talkie was used (so it only plays once per use)
        this.radioSeen = startState?.radio ?? 0;

        // New state from the server
        this.applyState = state => this.apply(state?.maze);
        this.onRole = data => this.apply(data?.session?.maze);

        // Player 2's laptop: creature + lights from Player 1's laptop
        this.onCreature = data => {
            if (!this.isLeader) {
                scene.creatureSystem.applyState(data);
            }
        };

        socket.on('game:state', this.applyState);
        socket.on('game:role-assigned', this.onRole);
        socket.on('maze:creature', this.onCreature);

        // Stop listening when the maze closes (or restarts)
        scene.events.once('shutdown', () => {
            socket.off('game:state', this.applyState);
            socket.off('game:role-assigned', this.onRole);
            socket.off('maze:creature', this.onCreature);
        });

        // Show anything that already happened (e.g. after a page reload)
        this.apply(startState);
    }

    // ---- Ask the server (it checks, then tells both laptops) ----

    pickUp(keyId) {
        socket.emit('maze:pickup', { keyId });
    }

    insertKey() {
        socket.emit('maze:insert');
    }

    openElevator() {
        socket.emit('maze:open-elevator');
    }

    escape() {
        socket.emit('maze:escape');
    }

    // Player 1's laptop: the creature caught someone
    caught(victim) {
        socket.emit('maze:caught', { victim });
    }

    retry() {
        socket.emit('maze:retry');
    }

    // Someone used the walkie-talkie: the server tells both laptops
    useRadio() {
        // Pressing Z twice quickly should only play it once
        if (this.radioPending) {
            return;
        }

        this.radioPending = true;
        socket.emit('maze:radio');
    }

    // Player 1's laptop: send the creature and the lights (about 12 times a second)
    update(time) {
        if (!this.isLeader || !socket.connected || time - this.lastStream < 80) {
            return;
        }

        this.lastStream = time;
        socket.volatile.emit('maze:creature', this.scene.creatureSystem.getState());
    }

    // ---- Show what the server says ----
    apply(maze) {
        if (!maze) {
            return;
        }

        const scene = this.scene;

        // Someone pressed TRY AGAIN: both players start the maze again
        if (maze.attempt > this.attempt) {
            this.attempt = maze.attempt;
            scene.scene.restart();
            return;
        }

        scene.keySystem.keys.forEach(key => {
            const holder = maze.holders?.[key.id];

            // A key was picked up
            if (holder && key.holder === null) {
                scene.keySystem.pickUp(key, holder);
            }

            // A key was put into the panel: real (ACCESS GRANTED) or fake (KEY REJECTED)
            if (maze.used?.[key.id] && !key.used && key.holder) {
                scene.keySystem.useKey(key);

                if (maze.survivor === key.holder) {
                    scene.panelSystem.accessGranted(key.holder);
                } else {
                    scene.panelSystem.keyRejected();
                }
            }
        });

        // Someone used the walkie-talkie: play it here too (same time on both laptops)
        if ((maze.radio ?? 0) > this.radioSeen) {
            this.radioSeen = maze.radio;
            this.radioPending = false;

            if (!scene.isCaught && !scene.endingSystem.isPlaying) {
                scene.playRadio();
            }
        }

        // The survivor opened the elevator
        if (maze.elevatorOpen && !scene.elevatorOpen) {
            scene.openElevator();
        }

        // The survivor walked into the elevator: the ending starts
        if (maze.escaped && !scene.endingSystem.isPlaying && !scene.isCaught) {
            scene.endingSystem.start(maze.survivor);
        }

        // The creature caught someone: jump-scare + Game Over on both laptops
        if (maze.caught && !scene.isCaught && !scene.endingSystem.isPlaying) {
            scene.creatureSystem.catchPlayer(
                scene.creatureSystem.creatures[0],
                scene[maze.caught]
            );
        }
    }
}