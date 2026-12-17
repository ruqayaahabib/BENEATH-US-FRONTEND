import Phaser from 'phaser';

// The creature hiding in the dark maze.
// It is always hunting the closest player, and charges when it gets close.
// Every few seconds the lights flicker and go out (blackout): then it rushes
// closer, and when the lights come back it lunges.
// If it touches a player, it is Game Over.
export default class MazeCreatureSystem {
    constructor(scene, spawnPoint) {
        this.scene = scene;
        this.isActive = true;          // set to false to stop the creature (e.g. ending)
        this.isMoving = false;
        this.waitingToLunge = false;   // true = lights just came back, lunge is coming

        // Grid used to find a path through the maze (one cell = 16 x 16 pixels)
        this.cellSize = 16;
        this.buildGrid();

        // How far it moves in one blackout (gets further each time)
        this.stepsPerBlackout = 10;

        // In the dark it stops this many squares away from a player,
        // so when the lights come back you can SEE it next to you
        this.keepAwaySteps = 3;

        // After the lights come back: wait a moment, then lunge
        this.reactionTime = 1000;       // time the players get to run (ms)
        this.lungeSteps = 6;            // how far the lunge reaches (squares)
        this.lungeStepTime = 70;        // speed of the lunge (ms per square)

        // Always hunting the closest player (time per square: smaller = faster)
        // Players walk 100 px/s = 160 ms per square
        this.huntStepTime = 320;        // far away: steady, about half the players' speed
        this.chaseStepTime = 200;       // close: charging, almost as fast as the players
        this.chaseDistance = 180;       // "close" = this many pixels away

        // Creature picture: 3 frames for each direction (stand, step, step)
        // down = 0-2, up = 3-5, left = 6-8, right = 9-11
        this.standFrames = { down: 0, up: 3, left: 6, right: 9 };
        this.facing = 'down';

        // Walking animations (stand -> step -> stand -> other step)
        Object.entries(this.standFrames).forEach(([direction, first]) => {
            const key = `creature-walk-${direction}`;

            if (!scene.anims.exists(key)) {
                scene.anims.create({
                    key: key,
                    frames: scene.anims.generateFrameNumbers('mazeCreature', {
                        frames: [first + 1, first, first + 2, first]
                    }),
                    frameRate: 10,
                    repeat: -1
                });
            }
        });

        this.sprite = scene.add.sprite(
            spawnPoint.x,
            spawnPoint.y,
            'mazeCreature',
            this.standFrames.down
        )
            .setOrigin(0.5, 1);            // position = its feet

        // Slow breathing so it never looks completely still
        scene.tweens.add({
            targets: this.sprite,
            scaleY: 1.04,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // World objects are drawn by the main camera only
        scene.uiCamera.ignore(this.sprite);

        // Glowing eyes that show through the darkness
        this.makeEyes();

        // Start the first blackout a bit after entering the maze
        this.scheduleBlackout(10000);
    }

    // Hunt the closest player, one square at a time (follows them when they move).
    // Called every frame from update(), so there are no pauses between steps.
    creep() {
        const scene = this.scene;

        // Already walking: nothing to do
        if (this.isMoving) {
            return;
        }

        // Waiting (blackout, about to lunge, walkie-talkie): stand still
        if (!this.isActive || this.waitingToLunge || scene.lightsOut || scene.dialogue.isActive) {
            this.standStill();
            return;
        }

        const path = this.findPathToClosestPlayer();

        if (!path || path.length < 2) {
            this.standStill();
            return;
        }

        // Close to a player? Charge. Far away? Hunt steadily.
        const distance = this.distanceToClosestPlayer();
        const stepTime = distance < this.chaseDistance ? this.chaseStepTime : this.huntStepTime;

        // Just one square, then it looks again where the players are
        this.walkPath([path[1]], stepTime);
    }

    // Two small glowing eyes, drawn ABOVE the darkness,
    // so the players can see it coming in the dark
    makeEyes() {
        const scene = this.scene;

        // Make the eye picture once: white dot with a red glow around it
        if (!scene.textures.exists('creatureEye')) {
            const g = scene.make.graphics({ x: 0, y: 0 }, false);
            g.fillStyle(0xff2a2a, 0.35);
            g.fillCircle(3, 3, 3);
            g.fillStyle(0xffffff, 1);
            g.fillRect(2, 2, 2, 2);
            g.generateTexture('creatureEye', 6, 6);
            g.destroy();
        }

        this.eyes = [
            scene.add.image(0, 0, 'creatureEye'),
            scene.add.image(0, 0, 'creatureEye')
        ];

        this.eyes.forEach(eye => {
            eye.setDepth(1000000.5);            // above the darkness (1000000), below the text
            scene.uiCamera.ignore(eye);
        });

        // Slow glow pulse (creepy)
        scene.tweens.add({
            targets: this.eyes,
            alpha: 0.55,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Where the eyes are on each picture (from its feet, in pixels)
        // up = facing away, so no eyes
        this.eyeSpots = {
            down: [[-4, -39], [2, -39]],
            left: [[-13, -43]],
            right: [[10, -37]],
            up: []
        };
    }

    // Keep the eyes on the creature's face
    updateEyes() {
        const spots = this.eyeSpots[this.facing];

        this.eyes.forEach((eye, index) => {
            const spot = spots[index];
            eye.setVisible(Boolean(spot));

            if (spot) {
                eye.setPosition(
                    this.sprite.x + spot[0],
                    this.sprite.y + spot[1] * this.sprite.scaleY
                );
            }
        });
    }

    // Stop the walking animation and show the standing picture
    standStill() {
        if (this.sprite.anims.isPlaying) {
            this.sprite.anims.stop();
        }

        this.sprite.setFrame(this.standFrames[this.facing]);
    }

    // Play the walking animation facing a direction.
    // Faster steps = faster leg movement.
    walkAnimation(direction, stepTime) {
        this.facing = direction;
        this.sprite.anims.play(`creature-walk-${direction}`, true);
        this.sprite.anims.timeScale = Phaser.Math.Clamp(200 / stepTime, 0.6, 2.5);
    }

    // Straight-line distance to the closest player (in pixels)
    distanceToClosestPlayer() {
        const players = [this.scene.player1, this.scene.player2];

        return Math.min(...players.map(player =>
            Phaser.Math.Distance.Between(player.x, player.y + 12, this.sprite.x, this.sprite.y - 10)
        ));
    }

    // Mark which 16 x 16 cells are blocked by walls (from the scene's walls group)
    buildGrid() {
        const map = this.scene.map ?? this.scene.make.tilemap({ key: 'mazeMap' });
        this.cols = Math.ceil(map.widthInPixels / this.cellSize);
        this.rows = Math.ceil(map.heightInPixels / this.cellSize);
        this.blocked = new Uint8Array(this.cols * this.rows);

        this.scene.walls.getChildren().forEach(wall => {
            const left = wall.x - wall.width / 2;
            const top = wall.y - wall.height / 2;

            const c0 = Math.floor(left / this.cellSize);
            const c1 = Math.floor((left + wall.width - 1) / this.cellSize);
            const r0 = Math.floor(top / this.cellSize);
            const r1 = Math.floor((top + wall.height - 1) / this.cellSize);

            for (let r = r0; r <= r1; r++) {
                for (let c = c0; c <= c1; c++) {
                    if (r >= 0 && c >= 0 && r < this.rows && c < this.cols) {
                        this.blocked[r * this.cols + c] = 1;
                    }
                }
            }
        });

        // The elevator is a no-go area: the creature never goes in,
        // even when the doors are open (a player inside is safe)
        this.noGo = new Uint8Array(this.cols * this.rows);
        const e = this.scene.elevatorObject;

        const c0 = Math.floor(e.x / this.cellSize);
        const c1 = Math.floor((e.x + 95) / this.cellSize);
        const r0 = Math.floor(e.y / this.cellSize);
        const r1 = Math.floor((e.y + 79) / this.cellSize);

        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                this.noGo[r * this.cols + c] = 1;
            }
        }
    }

    // Wait, then flicker the lights, then black out
    scheduleBlackout(delay) {
        this.blackoutTimer = this.scene.time.delayedCall(delay, () => {
            // Don't black out while someone is reading the walkie-talkie
            if (!this.isActive || this.scene.dialogue.isActive) {
                this.scheduleBlackout(2000);
                return;
            }

            this.flickerThenBlackout();
        });
    }

    // Two quick flickers as a warning, then lights out
    flickerThenBlackout() {
        const scene = this.scene;
        const flickers = [0, 120, 260, 380];

        flickers.forEach((time, index) => {
            scene.time.delayedCall(time, () => {
                scene.lightsFlicker = index % 2 === 0;
            });
        });

        scene.time.delayedCall(600, () => {
            scene.lightsFlicker = false;
            this.blackout();
        });
    }

    // Lights out: the creature moves
    blackout() {
        const scene = this.scene;
        const duration = 1500;

        scene.lightsOut = true;
        this.moveTowardClosestPlayer(duration);

        scene.time.delayedCall(duration, () => {
            scene.lightsOut = false;

            // A lot further every time (faster = harder)
            this.stepsPerBlackout = Math.min(this.stepsPerBlackout + 2, 24);

            // A bit faster after every blackout (but always slower than the players)
            this.huntStepTime = Math.max(this.huntStepTime - 20, 220);
            this.chaseStepTime = Math.max(this.chaseStepTime - 6, 175);

            // It waits (does not creep) until the lunge
            this.waitingToLunge = true;

            // Lights are back: the players see it, then it lunges
            scene.time.delayedCall(this.reactionTime, () => this.lunge());

            if (this.isActive) {
                this.scheduleBlackout(Phaser.Math.Between(8000, 12000));
            }
        });
    }

    // Quick attack with the lights on.
    // If a player is still close (did not run), it reaches them.
    lunge() {
        this.waitingToLunge = false;

        if (!this.isActive || this.scene.lightsOut) {
            return;
        }

        const path = this.findPathToClosestPlayer();

        // Too far away: the players got away this time (it goes back to creeping)
        if (!path || path.length < 2 || path.length - 1 > this.lungeSteps) {
            return;
        }

        this.walkPath(path.slice(1), this.lungeStepTime * (path.length - 1));
    }

    // Path from the creature to whichever player is closest
    findPathToClosestPlayer() {
        const players = [this.scene.player1, this.scene.player2];

        const start = this.toCell(this.sprite.x, this.sprite.y - 4);
        const targets = players.map(p => this.toCell(p.x, p.y + 12));

        return this.findPath(start, targets);
    }

    // In the dark: walk toward the closest player, but stop a few squares away
    moveTowardClosestPlayer(duration) {
        const path = this.findPathToClosestPlayer();

        if (!path) {
            return;
        }

        // Never closer than keepAwaySteps, and only part of the way in one blackout
        const maxSteps = path.length - 1 - this.keepAwaySteps;
        const stepCount = Math.min(this.stepsPerBlackout, maxSteps);

        if (stepCount < 1) {
            return;
        }

        this.walkPath(path.slice(1, stepCount + 1), duration);
    }

    // Walk along a list of cells in the given time
    walkPath(steps, duration) {
        const stepTime = duration / steps.length;

        // Stop any walk that is still going
        this.walkTween?.stop();
        this.isMoving = true;

        // Each step: turn to face the way it is going, then move one cell
        let previous = this.toCell(this.sprite.x, this.sprite.y - 4);

        const moves = steps.map(cell => {
            const direction = this.getDirection(previous, cell);
            previous = cell;

            return {
                x: cell.c * this.cellSize + this.cellSize / 2,
                y: cell.r * this.cellSize + this.cellSize / 2 + 4,
                duration: stepTime,
                onStart: () => this.walkAnimation(direction, stepTime)
            };
        });

        this.walkTween = this.scene.tweens.chain({
            targets: this.sprite,
            tweens: moves,
            onComplete: () => {
                this.isMoving = false;
            }
        });
    }

    // Breadth-first search from the creature to the closest of the target cells
    findPath(start, targets) {
        const total = this.cols * this.rows;
        const previous = new Int32Array(total).fill(-1);
        const visited = new Uint8Array(total);

        const startIndex = start.r * this.cols + start.c;
        // A player inside the elevator can't be reached
        const targetSet = new Set(
            targets
                .map(t => t.r * this.cols + t.c)
                .filter(index => !this.noGo[index])
        );

        const queue = [startIndex];
        visited[startIndex] = 1;

        let found = -1;

        while (queue.length > 0) {
            const index = queue.shift();

            if (targetSet.has(index)) {
                found = index;
                break;
            }

            const r = Math.floor(index / this.cols);
            const c = index % this.cols;

            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
                const nr = r + dr;
                const nc = c + dc;

                if (nr < 0 || nc < 0 || nr >= this.rows || nc >= this.cols) {
                    return;
                }

                const next = nr * this.cols + nc;

                // Walls block it (but a player's own cell is always allowed),
                // and it never goes into the elevator
                if (visited[next] || this.noGo[next] || (this.blocked[next] && !targetSet.has(next))) {
                    return;
                }

                visited[next] = 1;
                previous[next] = index;
                queue.push(next);
            });
        }

        if (found === -1) {
            return null;
        }

        // Walk back from the target to the start
        const path = [];

        for (let i = found; i !== -1; i = previous[i]) {
            path.unshift({ r: Math.floor(i / this.cols), c: i % this.cols });
        }

        return path;
    }

    // Which way is it walking from one cell to the next?
    getDirection(from, to) {
        if (to.c > from.c) return 'right';
        if (to.c < from.c) return 'left';
        if (to.r < from.r) return 'up';
        return 'down';
    }

    toCell(x, y) {
        return {
            c: Phaser.Math.Clamp(Math.floor(x / this.cellSize), 0, this.cols - 1),
            r: Phaser.Math.Clamp(Math.floor(y / this.cellSize), 0, this.rows - 1)
        };
    }

    // Call every frame: draw order + catching players
    update() {
        // In front of / behind players depending on who is lower
        this.sprite.setDepth(this.sprite.y);

        // Eyes follow the face
        this.updateEyes();

        if (!this.isActive) {
            return;
        }

        // Take the next step toward the players
        this.creep();

        const players = [this.scene.player1, this.scene.player2];

        const caught = players.some(player =>
            Phaser.Math.Distance.Between(
                player.x,
                player.y + 12,
                this.sprite.x,
                this.sprite.y - 10
            ) < 20
        );

        if (caught) {
            this.catchPlayer();
        }
    }

    // Game Over (same as the blood game)
    catchPlayer() {
        this.isActive = false;
        this.blackoutTimer?.remove();
        this.walkTween?.stop();
        this.standStill();

        const scene = this.scene;
        scene.isCaught = true;
        scene.stopPlayers();

        console.log('The creature caught a player');

        scene.cameras.main.shake(400, 0.01);
        scene.cameras.main.fadeOut(1200, 0, 0, 0);

        scene.cameras.main.once('camerafadeoutcomplete', () => {
            scene.scene.start('GameOverScene', {
                message: 'IT FOUND YOU IN THE DARK.'
            });
        });
    }
}