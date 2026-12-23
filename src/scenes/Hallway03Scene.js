import MultiplayerSystem from '../systems/MultiplayerSystem';
import Phaser from 'phaser';
import HallwayDialogueSystem from '../systems/HallwayDialogueSystem';
import PauseSystem from '../systems/PauseSystem';
import AudioSystem from '../systems/AudioSystem';

// Hallway 03: Blood Rooms -> Maze
// Player 1 comes in from Blood Room A (top-left door),
// Player 2 comes in from Blood Room B (top-right door).
// The two corridors meet in the middle, then one corridor
// goes down, curves to the left and ends at the maze door.
export default class Hallway03Scene extends Phaser.Scene {
    constructor() {
        super('Hallway03Scene');
    }

    preload() {
        // Hallway 03 audio
        const audioAssets = {
            hallwayAmbience: '/assets/audio/ambience/hallway-ambience.mp3',
            footsteps: '/assets/audio/sfx/footsteps.wav',
            doorOpenSound: '/assets/audio/sfx/door-open.wav',
            metalEcho: '/assets/audio/sfx/metal-echo.wav'
        };

        for (const [key, path] of Object.entries(audioAssets)) {
            if (!this.cache.audio.exists(key)) {
                this.load.audio(key, path);
            }
        }
        // Hallway background
        this.load.image(
            'hallway03',
            '/assets/maps/Hallway03.png'
        );

        // Tiled map
        this.load.tilemapTiledJSON(
            'hallway03Map',
            '/assets/maps/Hallway03.json'
        );

        // Player 1 spritesheet
        if (!this.textures.exists('player1')) {
            this.load.spritesheet(
                'player1',
                '/assets/characters/player-1.png',
                {
                    frameWidth: 48,
                    frameHeight: 48
                }
            );
        }

        // Player 2 spritesheet
        if (!this.textures.exists('player2')) {
            this.load.spritesheet(
                'player2',
                '/assets/characters/player-2.png',
                {
                    frameWidth: 48,
                    frameHeight: 48
                }
            );
        }
    }

    create() {
        this.mapScale = 0.8;

        // Reset transition state
        this.isTransitioning = false;
        this.exitZone = null;
        this.hallwayDialogue = null;
        // Background ambience
        this.hallwayAmbience = AudioSystem.add(this.sound, 'hallwayAmbience', {
            loop: true,
            volume: 0.15
        });

        this.hallwayAmbience.play();

        // Footsteps
        this.footsteps = AudioSystem.add(this.sound, 'footsteps', {
            loop: true,
            volume: 0.2
        });

        // Door sound
        this.doorSound = AudioSystem.add(this.sound, 'doorOpenSound', {
            volume: 0.25
        });

        this.doorSoundPlayed = false;

        // Random metallic echoes
        this.metalEcho = AudioSystem.add(this.sound, 'metalEcho', {
            volume: 0.1
        });

        this.nextMetalEcho = this.time.now +
            Phaser.Math.Between(8000, 18000);

        // Audio cleanup
        this.events.once('shutdown', () => {
            this.hallwayAmbience.destroy();
            this.footsteps.destroy();
            this.doorSound.destroy();
            this.metalEcho.destroy();
        });

        // Load Tiled map data
        const tiledMap = this.make.tilemap({
            key: 'hallway03Map'
        });

        // Display hallway background
        const map = this.add.image(
            0,
            0,
            'hallway03'
        )
            .setOrigin(0, 0)
            .setScale(this.mapScale)
            .setDepth(0);

        this.mapWidth = map.displayWidth;
        this.mapHeight = map.displayHeight;

        // Load interaction objects from Tiled
        const interactionLayer =
            tiledMap.getObjectLayer('Interactions');

        this.interactionObjects =
            interactionLayer?.objects || [];

        // Each player starts under their own door
        const spawnA = this.getSpawnPoint('EntranceA');
        const spawnB = this.getSpawnPoint('EntranceB');

        // Player 1 (from Blood Room A)
        this.player1 = this.physics.add.sprite(
            spawnA.x,
            spawnA.y,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setDepth(10);

        // Player 2 (from Blood Room B)
        this.player2 = this.physics.add.sprite(
            spawnB.x,
            spawnB.y,
            'player2',
            1
        );

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);
        this.player2.setDepth(10);

        // Walking animations
        this.createPlayerAnimations('player1');
        this.createPlayerAnimations('player2');

        // World boundaries
        this.physics.world.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        // Load collisions from Tiled
        this.createHallwayCollisions(tiledMap);

        // Hallway 03 conversation: the players meet again
        const conversations = {
            Dialogue1: [
                {
                    speaker: 'Player 1',
                    text: 'You made it out. I thought I lost you.'
                },
                {
                    speaker: 'Player 2',
                    text: 'That machine... it was taking our blood.'
                },
                {
                    speaker: 'Player 1',
                    text: 'Whoever is doing this wants us apart.'
                },
                {
                    speaker: 'Player 2',
                    text: 'Then we stay together. Let’s keep moving.'
                }
            ]
        };

        if (interactionLayer) {
            // Initialize automatic dialogue
            this.hallwayDialogue = new HallwayDialogueSystem(
                this,
                interactionLayer,
                this.mapScale,
                conversations
            );

            // Find the exit door (to the maze)
            const exitObject = interactionLayer.objects.find(
                object => object.name === 'ExitDoor'
            );

            if (exitObject) {
                this.createExitZone(exitObject);
            } else {
                console.warn('Hallway 03 ExitDoor not found');
            }

        } else {
            console.warn('Hallway 03 Interactions layer not found');
        }

        // Player 1 controls
        this.cursors =
            this.input.keyboard.createCursorKeys();

        // Player 2 controls
        this.wasd = this.input.keyboard.addKeys({
            up: 'W',
            down: 'S',
            left: 'A',
            right: 'D'
        });

        this.playerRole = this.registry.get('playerRole');
        this.localPlayer = this[this.playerRole];
        this.remotePlayer = this[this.playerRole === 'player1' ? 'player2' : 'player1'];
        this.multiplayerSystem = new MultiplayerSystem(this);
        this.pauseSystem = new PauseSystem(this);

        // Camera boundaries.
        // A little extra room on the left and right, so the camera can keep
        // each player in the middle of the screen, even in the side corridors
        const sideRoom = 200;

        this.cameras.main.setBounds(
            -sideRoom,
            0,
            this.mapWidth + sideRoom * 2,
            this.mapHeight
        );

        // The extra room is pure black, same as the empty parts of the map
        this.cameras.main.setBackgroundColor('#000000');
        // Zoom in a bit so the players look bigger
        this.cameras.main.setZoom(1.3);

        // The zoom would also make the dialogue box bigger and push it off the screen,
        // so a second camera (no zoom) shows only the dialogue box
        if (this.hallwayDialogue) {
            const dialogueParts = [
                this.hallwayDialogue.background,
                this.hallwayDialogue.speakerText,
                this.hallwayDialogue.dialogueText
            ];

            this.uiCamera = this.cameras.add(
                0,
                0,
                this.scale.width,
                this.scale.height
            );

            // UI camera: only the dialogue box
            this.uiCamera.ignore(
                this.children.list.filter(object => !dialogueParts.includes(object))
            );

            // Main camera: everything except the dialogue box
            this.cameras.main.ignore(dialogueParts);
        }
        // Start the camera on this player's own door
        this.cameras.main.centerOn(
            this.localPlayer.x,
            this.localPlayer.y
        );

        // Prevent movement during fade-in
        this.isEntering = true;

        this.cameras.main.once(
            'camerafadeincomplete',
            () => {
                this.isEntering = false;
            }
        );

        // Fade into hallway
        this.cameras.main.fadeIn(
            1000,
            0,
            0,
            0
        );
    }

    update(time) {
        if (this.isEntering || this.isTransitioning) {
            this.footsteps.stop();

            if (this.isTransitioning && !this.doorSoundPlayed) {
                this.doorSoundPlayed = true;
                this.metalEcho.stop();
                this.doorSound.play();
            }

            return;
        }

        if (this.pauseSystem.update()) {
            this.footsteps.stop();
            this.metalEcho.stop();
            this.multiplayerSystem.update(time);
            return;
        }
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
        // Footstep audio
        const isMoving =
            this.localPlayer.body.velocity.length() > 0;

        if (isMoving && !this.footsteps.isPlaying) {
            this.footsteps.play();
        } else if (!isMoving && this.footsteps.isPlaying) {
            this.footsteps.stop();
        }

        // Random metallic echoes
        if (time >= this.nextMetalEcho) {
            if (
                !this.metalEcho.isPlaying &&
                !this.hallwayDialogue?.isActive
            ) {
                this.metalEcho.play();
            }

            this.nextMetalEcho = time +
                Phaser.Math.Between(8000, 18000);
        }

        this.multiplayerSystem.update(time);

        // This hallway goes down and left, so follow the player both ways
        this.cameras.main.centerOn(
            this.localPlayer.x,
            this.localPlayer.y
        );

        // The meeting talk only starts once both players are close together
        if (this.hallwayDialogue && this.playersAreTogether()) {
            this.hallwayDialogue.update(
                this.player1,
                this.player2
            );
        }

        // Check whether both players reached the exit
        this.checkExitTransition();
    }

    // Spawn point from an Entrance object in Tiled
    getSpawnPoint(name) {
        const entrance = this.interactionObjects.find(
            object => object.name === name
        );

        if (!entrance) {
            console.warn(`Hallway 03 ${name} not found`);

            return {
                x: this.mapWidth / 2,
                y: 250
            };
        }

        return {
            x: (entrance.x + entrance.width / 2) * this.mapScale,
            y: (entrance.y + entrance.height / 2) * this.mapScale
        };
    }

    // True when the two players are standing near each other
    playersAreTogether() {
        return Phaser.Math.Distance.Between(
            this.player1.x,
            this.player1.y,
            this.player2.x,
            this.player2.y
        ) < 120;
    }

    // Create an invisible exit trigger
    createExitZone(exitObject) {
        const x =
            (exitObject.x + exitObject.width / 2)
            * this.mapScale;

        const y =
            (exitObject.y + exitObject.height / 2)
            * this.mapScale;

        const width =
            exitObject.width * this.mapScale + 20;

        const height =
            exitObject.height * this.mapScale + 20;

        this.exitZone = this.add.zone(
            x,
            y,
            width,
            height
        );

        // Give the zone a static physics body
        this.physics.add.existing(
            this.exitZone,
            true
        );

        console.log('Hallway 03 exit zone created');
    }

    // Check whether both players are at the exit
    checkExitTransition() {
        if (
            this.isTransitioning ||
            !this.exitZone
        ) {
            return;
        }

        // Wait until all conversations finish
        if (
            this.hallwayDialogue?.isActive ||
            this.hallwayDialogue?.queue?.length > 0
        ) {
            return;
        }

        // The server moves both players to the maze when both are ready
        this.multiplayerSystem.setReady(this.physics.overlap(this.localPlayer, this.exitZone));
    }

    // Create collisions from Tiled object layer
    createHallwayCollisions(tiledMap) {
        const collisionLayer =
            tiledMap.getObjectLayer('Collision');

        if (!collisionLayer) {
            console.warn(
                'Hallway 03 Collision layer not found'
            );

            return;
        }

        console.log(
            'Hallway 03 collision objects:',
            collisionLayer.objects.length
        );

        collisionLayer.objects.forEach(object => {
            const wall = this.add.rectangle(
                (object.x + object.width / 2)
                * this.mapScale,

                (object.y + object.height / 2)
                * this.mapScale,

                object.width * this.mapScale,

                object.height * this.mapScale
            );

            // Create static physics body
            this.physics.add.existing(wall, true);

            // Player 1 collision
            this.physics.add.collider(
                this.player1,
                wall
            );

            // Player 2 collision
            this.physics.add.collider(
                this.player2,
                wall
            );
        });
    }

    // Reusable walking animations
    createPlayerAnimations(playerKey) {
        const directions = {
            down: [1, 0, 1, 2],
            left: [4, 3, 4, 5],
            right: [7, 6, 7, 8],
            up: [10, 9, 10, 11]
        };

        Object.entries(directions).forEach(
            ([direction, frames]) => {
                const animationKey =
                    `${playerKey}-walk-${direction}`;

                if (this.anims.exists(animationKey)) {
                    return;
                }

                this.anims.create({
                    key: animationKey,

                    frames: this.anims.generateFrameNumbers(
                        playerKey,
                        { frames }
                    ),

                    frameRate: 8,
                    repeat: -1
                });
            }
        );
    }
}