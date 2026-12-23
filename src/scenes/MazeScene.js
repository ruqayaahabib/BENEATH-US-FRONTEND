import MultiplayerSystem from '../systems/MultiplayerSystem';
import Phaser from 'phaser';
import DialogueSystem from '../systems/DialogueSystem';
import MazeKeySystem from '../systems/MazeKeySystem';
import MazePanelSystem from '../systems/MazePanelSystem';
import MazeCreatureSystem from '../systems/MazeCreatureSystem';
import MazeEndingSystem from '../systems/MazeEndingSystem';
import MazeSyncSystem from '../systems/MazeSyncSystem';
import PauseSystem from '../systems/PauseSystem';
import AudioSystem from '../systems/AudioSystem';

export default class MazeScene extends Phaser.Scene {
    constructor() {
        super('MazeScene');
    }

    preload() {
        const audioAssets = {
            mazeAmbience: '/assets/audio/ambience/graveyard-ambience.mp3',
            footsteps: '/assets/audio/sfx/footsteps.wav',
            metalEcho: '/assets/audio/sfx/metal-echo.wav',
            heartbeat: '/assets/audio/sfx/heartbeat.mp3',
            doorOpenSound: '/assets/audio/sfx/door-open.wav',
            puzzleCorrect: '/assets/audio/sfx/puzzle-correct.wav',
            creatureGrowl: '/assets/audio/sfx/creature-growl.mp3',
            chaseMusic: '/assets/audio/music/chase-music.mp3',
            keyPickup: '/assets/audio/sfx/key-pickup.mp3',
            radioStatic: '/assets/audio/sfx/radio-static.mp3',
            creatureAttack: '/assets/audio/sfx/creature-attack.mp3'
        };

        for (const [key, path] of Object.entries(audioAssets)) {
            if (!this.cache.audio.exists(key)) {
                this.load.audio(key, path);
            }
        }
        // Map data: spawn point, walls (collision), elevator, puzzle spots, entrance, radio
        this.load.tilemapTiledJSON('mazeMap', '/assets/maps/maze.json');

        // The pixel-art maze picture (floor + walls only)
        this.load.image('mazeHD', '/assets/tilesets/maze_tiles.png');

        // Objects (separate pictures so they can open / close / light up)
        // Elevator in 2 layers: the back (frame + inside) is drawn behind the players,
        // the doors are drawn in front, so a player inside disappears when the doors shut
        this.load.image('mazeElevatorBack', '/assets/puzzles/maze/elevator_back.png');
        this.load.spritesheet('mazeElevatorDoors', '/assets/puzzles/maze/elevator_doors.png', { frameWidth: 96, frameHeight: 88 });
        this.load.spritesheet('mazeRadio', '/assets/puzzles/maze/walkie_talkie.png', { frameWidth: 24, frameHeight: 52 });
        this.load.image('mazeConsole', '/assets/puzzles/maze/console.png');
        this.load.image('mazeKey', '/assets/puzzles/maze/maze_key.png');
        this.load.spritesheet('mazeCreature', '/assets/puzzles/maze/maze_creature_walk.png', { frameWidth: 46, frameHeight: 62 });

        // Entrance door = the SAME door pictures as room 1 (no copies)
        this.load.image('mazeDoorLockedSrc', '/assets/puzzles/room01/doors/door_locked.png');
        this.load.image('mazeDoorUnlockedSrc', '/assets/puzzles/room01/doors/door_unlocked.png');
        this.load.image('mazeDoorOpenSrc', '/assets/puzzles/room01/doors/door_open.png');

        // Characters (same as graveyard)
        this.load.spritesheet('player1', '/assets/characters/player-1.png', {
            frameWidth: 48,
            frameHeight: 48
        });
        this.load.spritesheet('player2', '/assets/characters/player-2.png', {
            frameWidth: 48,
            frameHeight: 48
        });
    }

    create() {
        const map = this.make.tilemap({ key: 'mazeMap' });
        this.map = map;

        // Reset the creature / blackout state (in case the scene restarts)
        this.isCaught = false;
        this.lightsOut = false;
        this.lightsFlicker = false;
        this.totalDarkness = false;
        this.mazeAmbience = AudioSystem.add(this.sound, 'mazeAmbience', {
            loop: true,
            volume: 0.15
        });

        this.footsteps = AudioSystem.add(this.sound, 'footsteps', {
            loop: true,
            volume: 0.2
        });

        this.metalEcho = AudioSystem.add(this.sound, 'metalEcho', {
            volume: 0.1
        });

        this.heartbeat = AudioSystem.add(this.sound, 'heartbeat', {
            loop: true,
            volume: 0.15
        });

        this.creatureGrowl = AudioSystem.add(this.sound, 'creatureGrowl', {
            loop: true,
            volume: 0
        });

        this.chaseMusic = AudioSystem.add(this.sound, 'chaseMusic', {
            loop: true,
            volume: 0.2
        });

        this.doorSound = AudioSystem.add(this.sound, 'doorOpenSound', {
            volume: 0.25
        });

        this.keyPickupSound = AudioSystem.add(this.sound, 'keyPickup', {
            volume: 0.25
        });

        this.radioSound = AudioSystem.add(this.sound, 'radioStatic', {
            volume: 0.2
        });

        this.attackSound = AudioSystem.add(this.sound, 'creatureAttack', {
            volume: 0.4
        });

        this.puzzleCorrectSound = AudioSystem.add(this.sound, 'puzzleCorrect', {
            volume: 0.25
        });

        this.mazeAmbience.play();

        this.nextMetalEcho = this.time.now +
            Phaser.Math.Between(8000, 18000);

        this.events.once('shutdown', () => {
            [
                this.mazeAmbience,
                this.footsteps,
                this.metalEcho,
                this.heartbeat,
                this.creatureGrowl,
                this.chaseMusic,
                this.doorSound,
                this.keyPickupSound,
                this.radioSound,
                this.attackSound,
                this.puzzleCorrectSound
            ].forEach(sound => sound.destroy());
        });

        // Keep all maze pixel art crisp (no blurry smoothing)
        ['mazeHD', 'mazeElevatorBack', 'mazeElevatorDoors', 'mazeConsole', 'mazeKey', 'mazeCreature'].forEach((key) => {
            this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        });

        // Show the maze picture at the map's size
        this.add.image(0, 0, 'mazeHD')
            .setOrigin(0, 0)
            .setDisplaySize(map.widthInPixels, map.heightInPixels)
            .setDepth(0);

        // ---- Spawn point (from Tiled) ----
        const spawn = map.getObjectLayer('PlayerSpawns').objects
            .find((obj) => obj.name === 'Entrance');

        // ---- Players ----
        // (a bit to the left so they don't start inside the entrance door)
        this.player1 = this.physics.add.sprite(spawn.x - 50, spawn.y - 20, 'player1', 1);
        this.player2 = this.physics.add.sprite(spawn.x - 110, spawn.y - 20, 'player2', 1);

        // Small feet hitbox (same as graveyard)
        this.player1.setSize(20, 16).setOffset(14, 28);
        this.player2.setSize(20, 16).setOffset(14, 28);

        this.makeWalkAnims('player1');
        this.makeWalkAnims('player2');

        // ---- Walls: invisible boxes from the "Collision" layer ----
        this.walls = this.physics.add.staticGroup();

        map.getObjectLayer('Collision').objects.forEach((obj) => {
            this.addWallBox(obj.x, obj.y, obj.width, obj.height);
        });

        // ---- Objects in the maze ----
        this.makeObjects(map);

        // Players can't walk through walls or objects
        this.physics.add.collider(this.player1, this.walls);
        this.physics.add.collider(this.player2, this.walls);

        // ---- Controls: each laptop moves its own player (arrows or WASD) ----
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' });

        // ---- Multiplayer (same as the hallways): which player is on this laptop ----
        this.playerRole = this.registry.get('playerRole');
        this.localPlayer = this[this.playerRole];
        this.remotePlayer = this[this.playerRole === 'player1' ? 'player2' : 'player1'];
        this.multiplayerSystem = new MultiplayerSystem(this);
        this.pauseSystem = new PauseSystem(this);

        // ---- Keep players and camera inside the map ----
        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

        // Zoom 2 = every pixel exactly 2x2 on screen = crisp
        this.cameras.main.setZoom(2);
        this.cameras.main.roundPixels = true;
        this.cameras.main.startFollow(this.localPlayer, true);     // follow this laptop's player

        // Stop the browser blurring the game when it stretches it.
        // Put it back to normal when leaving the maze so other rooms don't change.
        this.game.canvas.style.imageRendering = 'pixelated';
        this.events.once('shutdown', () => {
            this.game.canvas.style.imageRendering = '';
        });

        // ---- Darkness + light around each character ----
        this.makeDarkness();

        // ---- Interaction (same as room 1) ----
        this.interact1 = this.input.keyboard.addKey('Z');

        this.interactionText = this.add.text(0, 0, '[ Z ] Use walkie-talkie', {
            fontSize: '10px',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 5, y: 3 }
        });
        this.interactionText.setOrigin(0.5);
        this.interactionText.setDepth(1000001);       // above the darkness
        this.interactionText.setVisible(false);

        // UI camera (not zoomed) for the dialogue box, same as room 1
        this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
        this.uiCamera.setZoom(1);
        this.uiCamera.ignore(this.children.list);

        // The team's dialogue box (typewriter text, [ Z ] CONTINUE)
        this.dialogue = new DialogueSystem(this);

        // Dialogues waiting to be shown one after another (e.g. players talking after the voice)
        this.dialogueQueue = [];
        this.dialogueWaiting = false;     // true while waiting for a dialogue's delay
        this.playersHaveTalked = false;
        this.cameras.main.ignore(this.dialogue.elements);

        // ---- Keys (2 keys hidden in hard-to-reach dead ends, deep in the maze) ----
        const keySpots = [
            { x: 664, y: 472, width: 0, height: 0 },     // top-left: dead end behind a wall
            { x: 968, y: 1544, width: 0, height: 0 }     // bottom: pocket near where the creature lives
        ];
        this.keySystem = new MazeKeySystem(this, keySpots);

        // ---- Control panel (only one key is real) ----
        this.panelSystem = new MazePanelSystem(this, this.panelObject, this.keySystem);

        // ---- Creature (starts deep in the maze, at the bottom spot) ----
        // Only Player 1's laptop runs it; Player 2's laptop copies it
        const creatureSpot = this.puzzleStations.find(spot => spot.name === 'Puzzle4');
        this.creatureSystem = new MazeCreatureSystem(this, [{
            x: creatureSpot.x + creatureSpot.width / 2,
            y: creatureSpot.y + creatureSpot.height
        }], this.playerRole === 'player1');

        // ---- Ending (the real-key player escapes in the elevator) ----
        this.endingSystem = new MazeEndingSystem(this);

        // ---- Keeps the keys, panel, elevator, creature and Game Over the same on both laptops ----
        // (the server decides, both laptops show it; same as the laboratory and the blood game)
        this.mazeSync = new MazeSyncSystem(this);

        // When the real key is used, only that player may enter the elevator
        // (removed again when the maze closes, so a restart doesn't add it twice)
        this.events.once('shutdown', () => {
            this.events.off('panelUnlocked');
        });

        this.events.on('panelUnlocked', (survivorName) => {
            this.blockOtherPlayer(survivorName);

            // The creature takes a break while the voice talks (and the other player reacts),
            // so nobody gets caught while reading
            this.creatureSystem.rest(15000);

            // The voice reveals the twist (both players see this)
            const twist = [
                {
                    speaker: 'UNKNOWN',
                    delay: 1200,
                    messages: [
                        'Congratulations. The door opens for one.',
                        'The other one stays with us.'
                    ]
                }
            ];

            // The player who did NOT get the right key reacts (only on their own screen)
            if (this.playerRole !== survivorName) {
                twist.push({
                    speaker: this.playerRole === 'player1' ? 'PLAYER 1' : 'PLAYER 2',
                    messages: [
                        'What...?',
                        'Only one of us gets out?',
                        'Were we played this whole time?'
                    ]
                });
            }

            this.queueDialogue(twist);
        });

        // Area in front of the elevator doors (used for the "ACCESS DENIED" message)
        const e = this.elevatorObject;
        this.elevatorFrontZone = this.add.zone(e.x + 48, e.y + 92, 90, 30);
        this.physics.add.existing(this.elevatorFrontZone, true);
        this.uiCamera.ignore(this.elevatorFrontZone);

        this.spawn = spawn;

        // Can't move until the fade-in is finished (same as the other rooms)
        this.isEntering = true;

        this.cameras.main.once(
            'camerafadeincomplete',
            () => {
                this.isEntering = false;
            }
        );

        // Fade into the maze
        this.cameras.main.fadeIn(
            1000,
            0,
            0,
            0
        );
    }
    stopDangerAudio() {
        this.heartbeat.stop();
        this.creatureGrowl.stop();
        this.chaseMusic.stop();
    }

    stopMazeAudio() {
        this.mazeAmbience.stop();
        this.footsteps.stop();
        this.metalEcho.stop();
        this.radioSound.stop();
        this.keyPickupSound.stop();
        this.puzzleCorrectSound.stop();
        this.doorSound.stop();
        this.stopDangerAudio();
    }

    updateMazeAudio(time) {
        // Footsteps
        const moving = this.localPlayer.body.velocity.length() > 0;

        if (moving && !this.footsteps.isPlaying) {
            this.footsteps.play();
        } else if (!moving && this.footsteps.isPlaying) {
            this.footsteps.stop();
        }

        // Creature proximity
        const creature = this.creatureSystem.creatures[0];

        if (this.lightsOut && this.creatureSystem.isActive && creature) {
            const distance = Phaser.Math.Distance.Between(
                this.localPlayer.x,
                this.localPlayer.y,
                creature.sprite.x,
                creature.sprite.y
            );

            const danger = Phaser.Math.Clamp(
                1 - distance / 400,
                0,
                1
            );

            if (!this.heartbeat.isPlaying) {
                this.heartbeat.play();
            }

            this.heartbeat.setRate(1 + danger * 0.6);
            AudioSystem.setVolume(this.heartbeat, 0.1 + danger * 0.15);

            if (danger > 0) {
                AudioSystem.setVolume(this.creatureGrowl, danger * 0.25);

                if (!this.creatureGrowl.isPlaying) {
                    this.creatureGrowl.play();
                }

                if (!this.chaseMusic.isPlaying) {
                    this.chaseMusic.play();
                }
            } else {
                this.creatureGrowl.stop();
                this.chaseMusic.stop();
            }
        } else {
            this.stopDangerAudio();
        }

        // Occasional metallic echoes
        if (time >= this.nextMetalEcho) {
            if (!this.lightsOut && !this.metalEcho.isPlaying) {
                this.metalEcho.play();
            }

            this.nextMetalEcho = time +
                Phaser.Math.Between(8000, 18000);
        }
    }

    // An invisible solid box (x, y = top-left corner, like in Tiled)
    addWallBox(x, y, width, height) {
        const box = this.add.zone(x + width / 2, y + height / 2, width, height);
        this.walls.add(box);
        return box;
    }

    // Elevator, control panel, entrance door and the walkie-talkie (+ saved spots for 4 puzzles)
    makeObjects(map) {
        const one = (layer) => map.getObjectLayer(layer).objects[0];

        // Animations for opening (closing = same frames backwards)
        if (!this.anims.exists('elevator-open')) {
            this.anims.create({ key: 'elevator-open', frames: this.anims.generateFrameNumbers('mazeElevatorDoors', { start: 0, end: 4 }), frameRate: 8 });
            this.anims.create({ key: 'elevator-close', frames: this.anims.generateFrameNumbers('mazeElevatorDoors', { start: 4, end: 0 }), frameRate: 8 });
        }
        if (!this.anims.exists('radio-blink')) {
            this.anims.create({ key: 'radio-blink', frames: this.anims.generateFrameNumbers('mazeRadio', { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
        }

        // ---- Elevator (floor under it is in the maze picture) ----
        const e = one('Elevator');
        this.elevatorObject = e;
        // Back layer: behind any player standing inside
        this.elevatorBack = this.add.image(e.x, e.y, 'mazeElevatorBack')
            .setOrigin(0, 0)
            .setDepth(e.y + 56);
        // Doors layer: in front of a player inside, so the closed doors hide them
        this.elevator = this.add.sprite(e.x, e.y, 'mazeElevatorDoors', 0)
            .setOrigin(0, 0)
            .setDepth(e.y + 80.5);
        this.addWallBox(e.x, e.y, 14, 80);              // left side of the frame
        this.addWallBox(e.x + 82, e.y, 14, 80);         // right side of the frame
        this.addWallBox(e.x + 14, e.y, 68, 56);         // back wall
        // Doors: a thin solid line at the front, so a player inside fits behind it
        this.elevatorDoor = this.addWallBox(e.x + 14, e.y + 74, 68, 6);
        this.elevatorOpen = false;

        // ---- Entrance door (same door as room 1) ----
        // Cut the door out of its picture so our maze floor shows around it
        this.makeCutDoor('mazeDoorLockedSrc', 'mazeDoorLocked');
        this.makeCutDoor('mazeDoorUnlockedSrc', 'mazeDoorUnlocked');
        this.makeCutDoor('mazeDoorOpenSrc', 'mazeDoorOpen');

        const g = one('Entrance');
        const doorX = g.x + g.width - 70;               // against the right edge
        const doorY = g.y + g.height / 2 - 80;          // centred on the corridor
        this.entranceDoor = this.add.image(doorX, doorY, 'mazeDoorLocked')
            .setOrigin(0, 0)
            .setDisplaySize(70, 160)
            .setDepth(2);
        this.doorBox = this.addWallBox(doorX + 10, doorY + 20, 60, 120);   // can't walk through the door
        this.doorState = 'locked';

        // ---- Control panel in the middle ----
        const c = one('Interactions');
        this.centralPuzzle = this.add.image(c.x, c.y, 'mazeConsole').setOrigin(0, 0).setDepth(c.y + 30);
        this.panelObject = c;
        this.addWallBox(c.x, c.y + 10, 56, 26);

        // ---- 4 puzzle spots (new puzzle pictures will go here later) ----
        this.puzzleStations = map.getObjectLayer('PuzzleStations').objects;

        // ---- Walkie-talkie clipped to the curved wall, next to the entrance ----
        // (press Z under it, like the TV in room 1)
        const r = one('Radio');
        const radioX = r.x - 36;                        // centre of the walkie-talkie
        const radioY = r.y - 17;
        this.radio = this.add.sprite(radioX, radioY, 'mazeRadio', 0)
            .setOrigin(0.5, 0.5)
            .setDisplaySize(7, 15)                      // small
            .setRotation(0.2)                           // slight tilt to follow the curve of the wall
            .setDepth(3);
        this.radio.play('radio-blink');

        // Invisible area on the floor under it: stand here to use it
        this.radioZone = this.add.zone(radioX - 4, radioY + 44, 60, 50);
        this.physics.add.existing(this.radioZone, true);
    }

    // Makes a copy of a door picture with only the door showing (the wall around it is cut away)
    makeCutDoor(sourceKey, newKey) {
        if (this.textures.exists(newKey)) return;      // already made (e.g. when the scene restarts)

        const source = this.textures.get(sourceKey).getSourceImage();
        const texture = this.textures.createCanvas(newKey, source.width, source.height);
        const ctx = texture.context;

        // Outline of the door (in pixels of the 140 x 320 door picture)
        const outline = [[18, 117], [25, 103], [122, 20], [140, 18], [140, 305], [80, 300], [30, 262], [18, 251]];

        ctx.beginPath();
        outline.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(source, 0, 0);
        texture.refresh();
    }

    // Entrance door: 'locked' (red lights), 'unlocked' (green lights) or 'open'
    setDoorState(state) {
        const pictures = { locked: 'mazeDoorLocked', unlocked: 'mazeDoorUnlocked', open: 'mazeDoorOpen' };
        this.doorState = state;
        this.entranceDoor.setTexture(pictures[state]).setDisplaySize(70, 160);
    }

    // Only the player with the real key can walk into the elevator.
    // An invisible barrier at the doors blocks the other player.
    blockOtherPlayer(survivorName) {
        const e = this.elevatorObject;

        this.otherPlayerName = survivorName === 'player1' ? 'player2' : 'player1';
        const otherPlayer = survivorName === 'player1' ? this.player2 : this.player1;

        this.rejectBarrier = this.add.zone(e.x + 48, e.y + 77, 68, 6);
        this.physics.add.existing(this.rejectBarrier, true);
        this.physics.add.collider(otherPlayer, this.rejectBarrier);
        this.uiCamera.ignore(this.rejectBarrier);
    }

    openElevator() {
        if (this.elevatorOpen) return;

        this.elevatorOpen = true;

        if (!this.mazeSync?.isRestoring) {
            this.doorSound.stop();
            this.doorSound.play();
        }

        this.elevator.play('elevator-open');
        this.elevatorDoor.body.enable = false;
    }

    closeElevator() {
        if (!this.elevatorOpen) return;
        this.elevatorOpen = false;
        this.doorSound.stop();
        this.doorSound.play();
        this.elevator.play('elevator-close');
        this.elevatorDoor.body.enable = true;
    }

    // Makes a dark layer that covers the whole screen.
    // Every frame we cut a soft, glowing hole around each player.
    makeDarkness() {
        const cam = this.cameras.main;

        // How dark the maze is (0 = no dark, 1 = pitch black)
        this.darkAmount = 0.93;

        // Size of the light circle around each player
        this.lightRadius = 190;

        // A canvas the size of the game screen that we draw the darkness on
        this.darkTexture = this.textures.createCanvas('mazeDarkness', cam.width, cam.height);

        // On top of everything, stuck to the screen
        this.darkness = this.add.image(cam.width / 2, cam.height / 2, 'mazeDarkness')
            .setScrollFactor(0)
            .setScale(1 / cam.zoom)
            .setDepth(1000000);

        // Remove the canvas when leaving the maze
        this.events.once('shutdown', () => {
            this.textures.remove('mazeDarkness');
        });
    }

    // Redraws the darkness with light holes at the players' positions
    drawDarkness() {
        const cam = this.cameras.main;
        const ctx = this.darkTexture.context;
        const w = cam.width;
        const h = cam.height;

        // 1. Fill the whole screen with darkness
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);

        // Ending: completely black, no light at all
        if (this.totalDarkness) {
            ctx.fillStyle = 'rgba(0, 0, 0, 1)';
            ctx.fillRect(0, 0, w, h);
            this.darkTexture.refresh();
            return;
        }

        // Blackout: pitch black, only a tiny light at the players' feet
        ctx.fillStyle = this.lightsOut ? 'rgba(0, 0, 0, 1)' : `rgba(0, 0, 0, ${this.darkAmount})`;
        ctx.fillRect(0, 0, w, h);

        // Light size: normal / smaller while flickering / tiny in a blackout
        let radius = this.lightRadius;

        if (this.lightsFlicker) {
            radius = this.lightRadius * 0.4;
        }

        if (this.lightsOut) {
            radius = this.lightRadius * 0.28;
        }

        // 2. Cut a soft round hole around each player
        ctx.globalCompositeOperation = 'destination-out';

        [this.player1, this.player2].forEach((player) => {
            const x = (player.x - cam.worldView.x) * cam.zoom;
            const y = (player.y - cam.worldView.y) * cam.zoom;

            const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
            glow.addColorStop(0, 'rgba(0, 0, 0, 1)');
            glow.addColorStop(0.5, 'rgba(0, 0, 0, 0.8)');
            glow.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalCompositeOperation = 'source-over';

        // 3. Send the new drawing to the game
        this.darkTexture.refresh();
    }

    // Walking animations (skips any the graveyard already made)
    makeWalkAnims(key) {
        const directions = {
            down: [1, 0, 1, 2],
            left: [4, 3, 4, 5],
            right: [7, 6, 7, 8],
            up: [10, 9, 10, 11]
        };

        Object.entries(directions).forEach(([dir, frames]) => {
            const animKey = `${key}-walk-${dir}`;
            if (this.anims.exists(animKey)) return;

            this.anims.create({
                key: animKey,
                frames: this.anims.generateFrameNumbers(key, { frames }),
                frameRate: 8,
                repeat: -1
            });
        });
    }

    // Move one player with its 4 keys
    movePlayer(player, keys, key) {
        const speed = 100;
        player.setVelocity(0);

        if (keys.left.isDown) {
            player.setVelocityX(-speed);
            player.play(`${key}-walk-left`, true);
        } else if (keys.right.isDown) {
            player.setVelocityX(speed);
            player.play(`${key}-walk-right`, true);
        } else if (keys.up.isDown) {
            player.setVelocityY(-speed);
            player.play(`${key}-walk-up`, true);
        } else if (keys.down.isDown) {
            player.setVelocityY(speed);
            player.play(`${key}-walk-down`, true);
        } else {
            player.anims.stop();
        }
    }

    // Find what this laptop's player is standing next to
    findNearbyInteraction() {
        // Only this laptop's player: the other player uses Z on their own laptop
        const players = [
            { sprite: this.localPlayer, name: this.playerRole }
        ];

        for (const p of players) {
            // Walkie-talkie
            if (this.physics.overlap(p.sprite, this.radioZone)) {
                return { type: 'radio', player: p.sprite, playerName: p.name, text: '[ Z ] Use walkie-talkie' };
            }

            // Control panel
            if (!this.panelSystem.isUnlocked && this.panelSystem.isNearby(p.sprite)) {
                if (this.keySystem.getHeldKey(p.name)) {
                    return { type: 'panel', player: p.sprite, playerName: p.name, text: '[ Z ] Insert key' };
                }

                return { type: 'info', player: p.sprite, playerName: p.name, text: 'You need a key' };
            }

            // Elevator: the player with the real key can open it with Z
            if (
                this.panelSystem.isUnlocked &&
                p.name === this.panelSystem.survivor &&
                !this.elevatorOpen &&
                this.physics.overlap(p.sprite, this.elevatorFrontZone)
            ) {
                return { type: 'elevator', player: p.sprite, playerName: p.name, text: '[ Z ] Open elevator' };
            }

            // Elevator: the player without the real key is refused
            if (
                this.panelSystem.isUnlocked &&
                p.name === this.otherPlayerName &&
                this.physics.overlap(p.sprite, this.elevatorFrontZone)
            ) {
                return { type: 'info', player: p.sprite, playerName: p.name, text: 'ACCESS DENIED: NOT AUTHORIZED' };
            }

            // Key on the floor
            const key = this.keySystem.getNearbyKey(p.sprite);

            if (key) {
                // Each player gets only one key: the other one is for the other player
                if (this.keySystem.hasUsedKey(p.name)) {
                    return { type: 'info', player: p.sprite, playerName: p.name, text: 'You already used your key' };
                }

                const text = this.keySystem.isHolding(p.name)
                    ? 'You already carry a key'
                    : '[ Z ] Pick up key';

                return { type: 'key', key: key, player: p.sprite, playerName: p.name, text: text };
            }
        }

        return null;
    }

    // Add dialogues to the line; they play one after another
    queueDialogue(dialogues) {
        this.dialogueQueue.push(...dialogues);

        // Nothing is being said right now: start straight away
        if (!this.dialogue.isActive && !this.dialogueWaiting) {
            this.startNextDialogue();
        }
    }

    // Start the next dialogue in line (after its delay, if it has one)
    startNextDialogue() {
        const nextDialogue = this.dialogueQueue.shift();
        this.dialogueWaiting = true;

        this.time.delayedCall(nextDialogue.delay || 0, () => {
            this.dialogueWaiting = false;

            // Something else is being said right now: wait until it's finished
            if (this.dialogue.isActive) {
                this.dialogueQueue.unshift({ ...nextDialogue, delay: 0 });
                return;
            }

            // Don't talk during the ending or after being caught
            if (this.isCaught || this.endingSystem.isPlaying) {
                return;
            }

            this.stopPlayers();
            this.interactionText.setVisible(false);
            this.dialogue.start(nextDialogue.messages, nextDialogue.speaker);
        });
    }

    // Stop both players
    stopPlayers() {
        this.player1.setVelocity(0);
        this.player2.setVelocity(0);
        this.player1.anims.stop();
        this.player2.anims.stop();
    }

    // The walkie-talkie voice (UNKNOWN), then the first time the players talk.
    // Called on BOTH laptops when the server says someone used the walkie-talkie.
    playRadio() {
        this.stopPlayers();
        this.radioSound.stop();
        this.radioSound.play();
        this.interactionText.setVisible(false);

        // One message at a time (same dialogue box as room 1)
        this.dialogue.start([
            'You made it this far. Well done.',
            'Two keys are hidden deep in this maze. Each of you must find one.',
            'Bring them to the panel by the elevator in the centre.',
            'Subject 017 lives in the dark down here.',
            'Every time the lights die, it gets closer. Don\'t let it reach you.'
        ], 'UNKNOWN');

        // The first time: the players talk after the voice is done
        if (!this.playersHaveTalked) {
            this.playersHaveTalked = true;

            this.dialogueQueue.push(
                {
                    speaker: 'PLAYER 1',
                    delay: 4000,         // players walk a bit first, then talk
                    messages: [
                        'That voice again... It\'s been watching us the whole time.',
                        'This place is a maze... We\'ll never find both keys if we stay together.'
                    ]
                },
                {
                    speaker: 'PLAYER 2',
                    messages: [
                        'Then we split up. You take one side, I\'ll take the other.',
                        'And if the lights go out... we keep moving.'
                    ]
                }
            );
        }
    }

    update(time) {
        // Darkness + light around the players (every frame, also while fading in)
        this.drawDarkness();

        // Player 1's laptop: send the creature, lights and real key to Player 2
        if (!this.isCaught && !this.endingSystem.isPlaying) {
            this.mazeSync.update(time);
        }

        if (this.isEntering) {
            this.footsteps.stop();
            return;
        }

        // Caught by the creature: nothing else happens (Game Over is coming)
        if (this.isCaught) {
            return;
        }

        // The ending is playing: it controls everything now
        if (this.endingSystem.isPlaying) {
            this.endingSystem.update();
            return;
        }

        if (this.pauseSystem.update()) {
            this.multiplayerSystem.update(time);
            this.interactionText.setVisible(false);
            this.creatureSystem.update();
            this.footsteps.stop();
            this.stopDangerAudio();
            this.metalEcho.stop();
            return;
        }

        // Lock movement during dialogue (same as room 1)
        if (this.dialogue.isActive) {
            this.player1.setVelocity(0);
            this.player1.anims.stop();
            this.player2.setVelocity(0);
            this.player2.anims.stop();
            this.footsteps.stop();
            this.stopDangerAudio();
            this.metalEcho.stop();

            this.interactionText.setVisible(false);

            // Z = next message
            if (Phaser.Input.Keyboard.JustDown(this.interact1)) {
                this.dialogue.next();

                // That dialogue is finished: start the next one in line (if there is one)
                if (!this.dialogue.isActive && this.dialogueQueue.length > 0 && !this.dialogueWaiting) {
                    this.startNextDialogue();
                }
            }

            return;
        }

        // Move only this laptop's player (arrows or WASD), same as the hallways
        const speed = 100;
        this.localPlayer.setVelocity(0);
        for (const [direction, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
            if (this.cursors[direction].isDown || this.wasd[direction].isDown) {
                this.localPlayer.setVelocity(x * speed, y * speed);
                this.localPlayer.anims.play(this.playerRole + '-walk-' + direction, true);
                break;
            }
        }
        if (!this.localPlayer.body.velocity.length()) this.localPlayer.anims.stop();

        // Send this player's position to the other laptop (and show theirs here)
        this.multiplayerSystem.update(time);

        // Whoever is lower on the screen is drawn in front (feet position)
        this.player1.setDepth(this.player1.y + 20);
        this.player2.setDepth(this.player2.y + 20);

        // ---- Interactions (either player can use Z, like the laboratory) ----
        const pressedZ = Phaser.Input.Keyboard.JustDown(this.interact1);
        const nearby = this.findNearbyInteraction();

        this.interactionText.setVisible(Boolean(nearby));

        if (nearby) {
            this.interactionText.setText(nearby.text);
            this.interactionText.setPosition(nearby.player.x, nearby.player.y - 30);
        }

        if (nearby && pressedZ) {
            // Walkie-talkie: tell the server, so it plays on BOTH laptops at the same time
            if (nearby.type === 'radio') {
                this.interactionText.setVisible(false);
                this.mazeSync.useRadio();
            }

            // Elevator: open it (only the survivor gets this option)
            // (the server checks it, then opens it on both laptops)
            if (nearby.type === 'elevator') {
                this.mazeSync.openElevator();
            }

            // Control panel: insert key
            // (the server decides if it's the real key and tells both laptops)
            if (nearby.type === 'panel') {
                this.mazeSync.insertKey();
            }

            // Key on the floor
            // (the server checks it, then both laptops show it)
            if (nearby.type === 'key') {
                this.mazeSync.pickUp(nearby.key.id);
            }
        }

        // Creature: draw order + catching players
        this.creatureSystem.update();
        this.updateMazeAudio(time);
        // Did the survivor walk into the open elevator? Then the ending starts
        this.endingSystem.checkForEscape();
    }
}