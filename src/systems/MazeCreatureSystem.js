import Phaser from 'phaser';

export default class MazeCreatureSystem {
    constructor(scene, spawnPoints, isLeader = true) {
        this.scene = scene;
        this.isLeader = isLeader;
        this.target = null;            // follower: where Player 1's laptop says the creature is
        this.isActive = true;          // set to false to stop the creature (e.g. ending)
        this.isChasing = false;        // true while it is chasing in the dark
        this.catchPending = false;
        this.restUntil = 0;            // no blackouts until this time (see rest())

        // Grid used to find a path through the maze (one cell = 16 x 16 pixels)
        this.cellSize = 16;
        this.buildGrid();

        // Blackouts
        this.blackoutTime = 5000;       // ms of darkness (the chase)
        this.minWait = 5000;            // ms between blackouts (random between min and max)
        this.maxWait = 8000;
        this.eyesOpenTime = 500;        // ms the eyes glow before it starts moving (warning)

        // Speed (time per square: smaller = faster). Players walk 160 ms per square.
        this.farStepTime = 60;          // far away (off screen): it closes in quickly
        this.chaseStepTime = 170;       // near the players: a little slower than them
        this.nearDistance = 260;        // "near" = this many pixels away

        // Creature picture: 3 frames for each direction (stand, step, step)
        // down = 0-2, up = 3-5, left = 6-8, right = 9-11
        this.standFrames = { down: 0, up: 3, left: 6, right: 9 };

        // Where the eyes are on each picture (from its feet, in pixels).
        // Facing away (up) the eyes still glow through the dark, so you always see it coming.
        this.eyeSpots = {
            down: [[-4, -39], [2, -39]],
            up: [[-4, -41], [2, -41]],
            left: [[-13, -43]],
            right: [[10, -37]]
        };

        this.makeAnimations();
        this.makeEyePicture();

        // One creature for every spawn point
        this.creatures = spawnPoints.map(point => this.makeCreature(point));

        // Start the first blackout a bit after entering the maze (leader only)
        if (this.isLeader) {
            this.scheduleBlackout(10000);
        }
    }

    // Is the creature taking a break right now?
    isResting() {
        return this.scene.time.now < this.restUntil;
    }

    // A short break, e.g. while the voice talks after the key goes into the panel.
    // If it's dark right now, the chase stops and the lights come back.
    // Only Player 1's laptop runs the creature; Player 2's laptop gets the lights from it.
    rest(time) {
        if (!this.isLeader || !this.isActive) {
            return;
        }

        this.restUntil = this.scene.time.now + time;
        this.isChasing = false;

        if (this.scene.lightsOut) {
            this.scene.lightsOut = false;
            this.scene.lightsFlicker = false;

            this.creatures.forEach(creature => {
                creature.walkTween?.stop();
                creature.isMoving = false;
                this.standStill(creature);
            });
        }
    }

    // Leader: what Player 2's laptop needs to show the same creature
    getState() {
        const creature = this.creatures[0];

        return {
            x: Math.round(creature.sprite.x),
            y: Math.round(creature.sprite.y),
            facing: creature.facing,
            moving: creature.isMoving,
            lightsOut: this.scene.lightsOut,
            flicker: this.scene.lightsFlicker,
            active: this.isActive
        };
    }

    // Follower: copy the creature and the lights from Player 1's laptop
    applyState(state) {
        if (!state || this.isLeader || !this.isActive) {
            return;
        }

        const creature = this.creatures[0];

        // First message: jump straight there
        if (!this.target) {
            creature.sprite.setPosition(state.x, state.y);
        }

        this.target = { x: state.x, y: state.y };

        // Walking or standing, facing the same way
        creature.facing = state.facing;

        if (state.moving) {
            creature.sprite.anims.play(`creature-walk-${state.facing}`, true);
        } else {
            this.standStill(creature);
        }

        // Same lights as Player 1
        this.scene.lightsOut = state.lightsOut;
        this.scene.lightsFlicker = state.flicker;
    }

    // Follower: glide smoothly toward the last position (no jumping)
    followTarget() {
        if (!this.target) {
            return;
        }

        const sprite = this.creatures[0].sprite;
        const distance = Phaser.Math.Distance.Between(sprite.x, sprite.y, this.target.x, this.target.y);

        // Very far (e.g. it jumped across the maze): just move it there
        if (distance > 120) {
            sprite.setPosition(this.target.x, this.target.y);
            return;
        }

        sprite.x += (this.target.x - sprite.x) * 0.25;
        sprite.y += (this.target.y - sprite.y) * 0.25;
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

    // One creature: its (invisible) body, its glowing eyes and what it is doing
    makeCreature(point) {
        const scene = this.scene;

        // The body is invisible. It is only shown for the jump-scare when it catches someone.
        const sprite = scene.add.sprite(point.x, point.y, 'mazeCreature', this.standFrames.down)
            .setOrigin(0.5, 1)             // position = its feet
            .setAlpha(0);
        scene.uiCamera.ignore(sprite);

        // Two glowing eyes, drawn ABOVE the darkness (1000000), below the text.
        // They only show in the dark.
        const eyes = [
            scene.add.image(0, 0, 'creatureEye'),
            scene.add.image(0, 0, 'creatureEye')
        ];

        eyes.forEach(eye => {
            eye.setDepth(1000000.5);
            eye.setVisible(false);
            scene.uiCamera.ignore(eye);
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

            // Don't black out while someone is reading a dialogue, or during a break
            if (this.scene.dialogue.isActive || this.isResting()) {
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

    // Lights out: the eyes open, then the chase starts
    blackout() {
        const scene = this.scene;

        // A break started during the flicker: no blackout now, try again later
        if (this.isResting()) {
            scene.lightsFlicker = false;
            this.scheduleBlackout(2000);
            return;
        }

        scene.lightsOut = true;

        // The eyes glow for a moment first: that's the warning to run
        scene.time.delayedCall(this.eyesOpenTime, () => {
            if (this.isActive && scene.lightsOut) {
                this.isChasing = true;
            }
        });

        scene.time.delayedCall(this.blackoutTime, () => {
            // Lights are back: it freezes where it is (invisible)
            scene.lightsOut = false;
            this.isChasing = false;

            this.creatures.forEach(creature => {
                creature.walkTween?.stop();
                creature.isMoving = false;
                this.standStill(creature);
            });

            if (this.isActive) {
                this.scheduleBlackout(Phaser.Math.Between(this.minWait, this.maxWait));
            }
        });
    }

    // One step toward the closest player (called every frame during the chase)
    chaseStep(creature) {
        if (creature.isMoving) {
            return;
        }

        const path = this.findPathToClosestPlayer(creature);

        if (!path || path.length < 2) {
            return;
        }

        // Far away: it closes in fast. Near: a bit slower than the players.
        const distance = this.distanceToClosestPlayer(creature);
        const stepTime = distance > this.nearDistance ? this.farStepTime : this.chaseStepTime;

        this.walkPath(creature, [path[1]], stepTime);
    }

    // Walk along a list of cells in exactly the given time per cell
    walkPath(creature, steps, stepTime) {
        creature.walkTween?.stop();
        creature.isMoving = true;

        let previous = this.toCell(creature.sprite.x, creature.sprite.y - 4);

        const moves = steps.map(cell => {
            const direction = this.getDirection(previous, cell);
            previous = cell;

            return {
                x: cell.c * this.cellSize + this.cellSize / 2,
                y: cell.r * this.cellSize + this.cellSize / 2 + 4,
                duration: stepTime,
                onStart: () => {
                    creature.facing = direction;
                    creature.sprite.anims.play(`creature-walk-${direction}`, true);
                }
            };
        });

        creature.walkTween = this.scene.tweens.chain({
            targets: creature.sprite,
            tweens: moves,
            onComplete: () => {
                creature.isMoving = false;
            }
        });
    }

    // Stop the walking animation and show the standing picture
    standStill(creature) {
        if (creature.sprite.anims.isPlaying) {
            creature.sprite.anims.stop();
        }

        creature.sprite.setFrame(this.standFrames[creature.facing]);
    }

    // Eyes: on its face, and only visible in the dark
    updateEyes(creature) {
        const showEyes = this.isActive && this.scene.lightsOut && !this.scene.totalDarkness;
        const spots = this.eyeSpots[creature.facing];

        creature.eyes.forEach((eye, index) => {
            const spot = spots[index];
            eye.setVisible(showEyes && Boolean(spot));

            if (spot) {
                eye.setPosition(creature.sprite.x + spot[0], creature.sprite.y + spot[1]);
            }
        });
    }

    // The player closest to a creature
    closestPlayer(creature) {
        const players = [this.scene.player1, this.scene.player2];

        return players.reduce((closest, player) => {
            const d = Phaser.Math.Distance.Between(player.x, player.y, creature.sprite.x, creature.sprite.y);
            const best = Phaser.Math.Distance.Between(closest.x, closest.y, creature.sprite.x, creature.sprite.y);
            return d < best ? player : closest;
        });
    }

    // Straight-line distance from a creature to the closest player (in pixels)
    distanceToClosestPlayer(creature) {
        const players = [this.scene.player1, this.scene.player2];

        return Math.min(...players.map(player =>
            Phaser.Math.Distance.Between(player.x, player.y + 12, creature.sprite.x, creature.sprite.y - 10)
        ));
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

        // A player inside the safe zone can't be reached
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
                // and it never goes into the safe zone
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

    // Call every frame: eyes, chasing and catching
    update() {
        if (this.scene.registry.get('isPaused') === true || this.catchPending) {
            return;
        }
        // Player 2's laptop: just follow Player 1's creature (Player 1 decides who gets caught)
        if (!this.isLeader) {
            if (this.isActive) {
                this.followTarget();
            }

            this.creatures.forEach(creature => {
                creature.sprite.setDepth(creature.sprite.y);
                this.updateEyes(creature);
            });

            return;
        }

        this.creatures.forEach(creature => {
            creature.sprite.setDepth(creature.sprite.y);
            this.updateEyes(creature);
        });

        // Only dangerous while chasing in the dark
        if (!this.isActive || !this.isChasing) {
            return;
        }

        this.creatures.forEach(creature => this.chaseStep(creature));

        const players = [this.scene.player1, this.scene.player2];

        const caught = this.creatures.find(creature =>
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
            this.catchPending = true;

            caught.walkTween?.stop();
            caught.isMoving = false;

            const victim = this.closestPlayer(caught);

            this.scene.mazeSync.caught(
                victim === this.scene.player1 ? 'player1' : 'player2',
                success => {
                    if (!success) {
                        this.catchPending = false;
                    }
                }
            );
        }
    }

    // Caught: jump-scare (the body shows for a moment), then Game Over.
    // victim = the player who was caught (Player 2's laptop gets it from Player 1)
    catchPlayer(creature, victim = null) {
        this.isActive = false;
        this.isChasing = false;
        this.catchPending = false;
        this.blackoutTimer?.remove();

        this.creatures.forEach(c => {
            c.walkTween?.stop();
            this.standStill(c);
        });

        const scene = this.scene;
        scene.isCaught = true;
        scene.stopPlayers();
        // Stop all gameplay audio
        scene.stopMazeAudio();

        // Creature attack sound
        scene.attackSound.stop();
        scene.attackSound.play();

        console.log('The creature caught a player');

        // Jump-scare: the creature's body appears right BESIDE the caught player,
        // facing them, ABOVE the darkness
        const player = victim || this.closestPlayer(creature);
        const fromLeft = creature.sprite.x < player.x;

        creature.facing = fromLeft ? 'right' : 'left';
        this.standStill(creature);
        creature.sprite
            .setPosition(player.x + (fromLeft ? -28 : 28), player.y + 24)   // next to them, same floor level
            .setDepth(1000000.6)
            .setAlpha(1)
            .setScale(1);

        // Small lunge toward the player
        scene.tweens.add({
            targets: creature.sprite,
            x: player.x + (fromLeft ? -20 : 20),
            scale: 1.15,
            duration: 200,
            ease: 'Back.easeOut'
        });

        scene.cameras.main.flash(200, 120, 0, 0);
        scene.cameras.main.shake(500, 0.015);

        // The maze's own Game Over screen (with try again).
        // The caught player sees "IT FOUND YOU", the other player sees who was caught.
        const victimNumber = player === scene.player1 ? 1 : 2;
        const message = player === scene.localPlayer
            ? 'IT FOUND YOU IN THE DARK.'
            : `PLAYER ${victimNumber} WAS FOUND IN THE DARK.`;

        scene.time.delayedCall(700, () => {
            scene.endingSystem.showGameOver(message);
        });
    }
}