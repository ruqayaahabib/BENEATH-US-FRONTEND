import Phaser from 'phaser';

// The creature(s) hiding in the dark maze.
// Every few seconds the lights flicker and go out (blackout).
// During each blackout every creature jumps a LOT closer to the closest player,
// but it stops a few squares away, so when the lights come back you can SEE it.
// One second later it lunges: if you are still close, it is Game Over.
export default class MazeCreatureSystem {
    constructor(scene, spawnPoints) {
        this.scene = scene;
        this.isActive = true;          // set to false to stop the creatures (e.g. ending)

        // Grid used to find a path through the maze (one cell = 16 x 16 pixels)
        this.cellSize = 16;
        this.buildGrid();

        // How far each creature moves in one blackout (squares).
        // It gets a lot further every time.
        this.stepsPerBlackout = 20;
        this.extraStepsEachTime = 6;
        this.maxStepsPerBlackout = 60;

        // In the dark it stops this many squares away from a player,
        // so when the lights come back it is inside your light
        this.keepAwaySteps = 3;

        // Blackout length, and how often they happen
        this.blackoutTime = 1500;       // ms of total darkness
        this.minWait = 7000;            // ms between blackouts (random between min and max)
        this.maxWait = 10000;

        // After the lights come back: wait a moment, then lunge
        this.reactionTime = 1000;       // time the players get to run (ms)
        this.lungeSteps = 6;            // how far the lunge reaches (squares)
        this.lungeStepTime = 70;        // speed of the lunge (ms per square)

        // Creature picture: 3 frames for each direction (stand, step, step)
        // down = 0-2, up = 3-5, left = 6-8, right = 9-11
        this.standFrames = { down: 0, up: 3, left: 6, right: 9 };

        // Where the eyes are on each picture (from its feet, in pixels)
        // up = facing away, so no eyes
        this.eyeSpots = {
            down: [[-4, -39], [2, -39]],
            left: [[-13, -43]],
            right: [[10, -37]],
            up: []
        };

        this.makeAnimations();
        this.makeEyePicture();

        // One creature for every spawn point
        this.creatures = spawnPoints.map(point => this.makeCreature(point));

        // Start the first blackout a bit after entering the maze
        this.scheduleBlackout(10000);
    }

    // Walking animations (stand -> step -> stand -> other step), made once
    makeAnimations() {
        Object.entries(this.standFrames).forEach(([direction, first]) => {
            const key = `creature-walk-${direction}`;

            if (!this.scene.anims.exists(key)) {
                this.scene.anims.create({
                    key: key,
                    frames: this.scene.anims.generateFrameNumbers('mazeCreature', {
                        frames: [first + 1, first, first + 2, first]
                    }),
                    frameRate: 10,
                    repeat: -1
                });
            }
        });
    }

    // Eye picture: white dot with a red glow around it, made once
    makeEyePicture() {
        if (this.scene.textures.exists('creatureEye')) {
            return;
        }

        const g = this.scene.make.graphics({ x: 0, y: 0 }, false);
        g.fillStyle(0xff2a2a, 0.35);
        g.fillCircle(3, 3, 3);
        g.fillStyle(0xffffff, 1);
        g.fillRect(2, 2, 2, 2);
        g.generateTexture('creatureEye', 6, 6);
        g.destroy();
    }

    // One creature: its body, its glowing eyes and what it is doing
    makeCreature(point) {
        const scene = this.scene;

        const sprite = scene.add.sprite(point.x, point.y, 'mazeCreature', this.standFrames.down)
            .setOrigin(0.5, 1);            // position = its feet
        scene.uiCamera.ignore(sprite);

        // Slow breathing so it never looks completely still
        scene.tweens.add({
            targets: sprite,
            scaleY: 1.04,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Two glowing eyes, drawn ABOVE the darkness (1000000), below the text
        const eyes = [
            scene.add.image(0, 0, 'creatureEye'),
            scene.add.image(0, 0, 'creatureEye')
        ];

        eyes.forEach(eye => {
            eye.setDepth(1000000.5);
            scene.uiCamera.ignore(eye);
        });

        scene.tweens.add({
            targets: eyes,
            alpha: 0.55,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return {
            sprite: sprite,
            eyes: eyes,
            facing: 'down',
            isMoving: false,
            walkTween: null
        };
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

        // The centre of the maze (the round room with the elevator and the panel)
        // is a safe zone: the creature never goes in there.
        // A player inside it can't be reached.
        this.noGo = new Uint8Array(this.cols * this.rows);
        const e = this.scene.elevatorObject;

        const safeZone = {
            x: e.x + e.width / 2,        // middle of the round room
            y: e.y + 123,
            radius: 205                  // just past the inner round wall
        };

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const x = c * this.cellSize + this.cellSize / 2;
                const y = r * this.cellSize + this.cellSize / 2;

                if (Phaser.Math.Distance.Between(x, y, safeZone.x, safeZone.y) < safeZone.radius) {
                    this.noGo[r * this.cols + c] = 1;
                }
            }
        }
    }

    // Wait, then flicker the lights, then black out
    scheduleBlackout(delay) {
        this.blackoutTimer = this.scene.time.delayedCall(delay, () => {
            if (!this.isActive) {
                return;
            }

            // Don't black out while someone is reading the walkie-talkie
            if (this.scene.dialogue.isActive) {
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

    // Lights out: every creature jumps closer
    blackout() {
        const scene = this.scene;

        scene.lightsOut = true;

        // Cells where a creature will stop, so two creatures don't end up on the same spot
        const takenCells = new Set();

        this.creatures.forEach(creature => {
            this.moveTowardClosestPlayer(creature, takenCells);
        });

        scene.time.delayedCall(this.blackoutTime, () => {
            scene.lightsOut = false;

            // A lot further next time
            this.stepsPerBlackout = Math.min(
                this.stepsPerBlackout + this.extraStepsEachTime,
                this.maxStepsPerBlackout
            );

            // Lights are back: the players see them, then they lunge
            scene.time.delayedCall(this.reactionTime, () => {
                this.creatures.forEach(creature => this.lunge(creature));
            });

            if (this.isActive) {
                this.scheduleBlackout(Phaser.Math.Between(this.minWait, this.maxWait));
            }
        });
    }

    // In the dark: walk toward the closest player, but stop a few squares away
    moveTowardClosestPlayer(creature, takenCells) {
        const path = this.findPathToClosestPlayer(creature);

        if (!path) {
            return;
        }

        // Never closer than keepAwaySteps, and only part of the way in one blackout
        let stepCount = Math.min(this.stepsPerBlackout, path.length - 1 - this.keepAwaySteps);

        // Don't stop on the same square as the other creature
        while (stepCount > 0 && takenCells.has(this.cellIndex(path[stepCount]))) {
            stepCount--;
        }

        if (stepCount < 1) {
            return;
        }

        takenCells.add(this.cellIndex(path[stepCount]));

        // Finish the walk just before the lights come back on
        this.walkPath(creature, path.slice(1, stepCount + 1), this.blackoutTime - 100);
    }

    // Quick attack with the lights on.
    // If a player is still close (did not run), it reaches them.
    lunge(creature) {
        if (!this.isActive || this.scene.lightsOut) {
            return;
        }

        const path = this.findPathToClosestPlayer(creature);

        // Too far away: the players got away this time
        if (!path || path.length < 2 || path.length - 1 > this.lungeSteps) {
            return;
        }

        this.walkPath(creature, path.slice(1), this.lungeStepTime * (path.length - 1));
    }

    // Walk along a list of cells in exactly the given time
    // (one smooth movement along the whole path)
    walkPath(creature, steps, duration) {
        // Stop any walk that is still going
        creature.walkTween?.stop();
        creature.isMoving = true;

        // Pixel points to walk through: where it is now, then the centre of each cell
        const points = [{ x: creature.sprite.x, y: creature.sprite.y }].concat(
            steps.map(cell => ({
                x: cell.c * this.cellSize + this.cellSize / 2,
                y: cell.r * this.cellSize + this.cellSize / 2 + 4
            }))
        );

        const segments = points.length - 1;
        const stepTime = duration / segments;
        const progress = { value: 0 };

        creature.walkTween = this.scene.tweens.add({
            targets: progress,
            value: segments,
            duration: duration,
            onUpdate: () => {
                // Which part of the path are we on, and how far along it
                const index = Math.min(Math.floor(progress.value), segments - 1);
                const t = progress.value - index;
                const from = points[index];
                const to = points[index + 1];

                creature.sprite.setPosition(
                    Phaser.Math.Linear(from.x, to.x, t),
                    Phaser.Math.Linear(from.y, to.y, t)
                );

                // Face the way it is walking
                const direction = this.getDirection(
                    this.toCell(from.x, from.y - 4),
                    this.toCell(to.x, to.y - 4)
                );
                this.walkAnimation(creature, direction, stepTime);
            },
            onComplete: () => {
                creature.isMoving = false;
                this.standStill(creature);
            }
        });
    }

    // Play the walking animation facing a direction (faster steps = faster legs)
    walkAnimation(creature, direction, stepTime) {
        creature.facing = direction;
        creature.sprite.anims.play(`creature-walk-${direction}`, true);
        creature.sprite.anims.timeScale = Phaser.Math.Clamp(200 / stepTime, 0.6, 2.5);
    }

    // Stop the walking animation and show the standing picture
    standStill(creature) {
        if (creature.sprite.anims.isPlaying) {
            creature.sprite.anims.stop();
        }

        creature.sprite.setFrame(this.standFrames[creature.facing]);
    }

    // Keep the eyes on the creature's face
    updateEyes(creature) {
        const spots = this.eyeSpots[creature.facing];

        creature.eyes.forEach((eye, index) => {
            const spot = spots[index];
            eye.setVisible(Boolean(spot));

            if (spot) {
                eye.setPosition(
                    creature.sprite.x + spot[0],
                    creature.sprite.y + spot[1] * creature.sprite.scaleY
                );
            }
        });
    }

    // Path from a creature to whichever player is closest
    findPathToClosestPlayer(creature) {
        const players = [this.scene.player1, this.scene.player2];

        const start = this.toCell(creature.sprite.x, creature.sprite.y - 4);
        const targets = players.map(p => this.toCell(p.x, p.y + 12));

        return this.findPath(start, targets);
    }

    // Breadth-first search from the creature to the closest of the target cells
    findPath(start, targets) {
        const total = this.cols * this.rows;
        const previous = new Int32Array(total).fill(-1);
        const visited = new Uint8Array(total);

        const startIndex = this.cellIndex(start);

        // A player inside the elevator can't be reached
        const targetSet = new Set(
            targets
                .map(t => this.cellIndex(t))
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

    cellIndex(cell) {
        return cell.r * this.cols + cell.c;
    }

    // Call every frame: draw order, eyes, and catching players
    update() {
        this.creatures.forEach(creature => {
            // In front of / behind players depending on who is lower
            creature.sprite.setDepth(creature.sprite.y);
            this.updateEyes(creature);
        });

        // Can only catch someone when the lights are on (so you always see it)
        if (!this.isActive || this.scene.lightsOut) {
            return;
        }

        const players = [this.scene.player1, this.scene.player2];

        const caught = this.creatures.some(creature =>
            players.some(player =>
                Phaser.Math.Distance.Between(
                    player.x,
                    player.y + 12,
                    creature.sprite.x,
                    creature.sprite.y - 10
                ) < 20
            )
        );

        if (caught) {
            this.catchPlayer();
        }
    }

    // Game Over (same as the blood game)
    catchPlayer() {
        this.isActive = false;
        this.blackoutTimer?.remove();

        this.creatures.forEach(creature => {
            creature.walkTween?.stop();
            this.standStill(creature);
        });

        const scene = this.scene;
        scene.isCaught = true;
        scene.stopPlayers();

        console.log('A creature caught a player');

        scene.cameras.main.shake(400, 0.01);
        scene.cameras.main.fadeOut(1200, 0, 0, 0);

        scene.cameras.main.once('camerafadeoutcomplete', () => {
            scene.scene.start('GameOverScene', {
                message: 'IT FOUND YOU IN THE DARK.'
            });
        });
    }
}