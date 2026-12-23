import MultiplayerSystem from '../systems/MultiplayerSystem';
import Phaser from 'phaser';
import HallwayDialogueSystem from '../systems/HallwayDialogueSystem';
import ShutterSystem from '../systems/ShutterSystem';
import GasSystem from '../systems/GasSystem';
import PauseSystem from '../systems/PauseSystem';
import AudioSystem from '../systems/AudioSystem';

export default class Hallway02Scene extends Phaser.Scene {
    constructor() {
        super('Hallway02Scene');
    }

    preload() {
        // Hallway 02 audio
        const audioAssets = {
            hallwayAmbience: '/assets/audio/ambience/hallway-ambience.mp3',
            footsteps: '/assets/audio/sfx/footsteps.wav',
            doorOpenSound: '/assets/audio/sfx/door-open.wav',
            metalEcho: '/assets/audio/sfx/metal-echo.wav',
            gasLeak: '/assets/audio/sfx/gas-leak.mp3'
        };

        for (const [key, path] of Object.entries(audioAssets)) {
            if (!this.cache.audio.exists(key)) {
                this.load.audio(key, path);
            }
        }
        this.load.image(
            'gasParticle',
            '/assets/effects/gas_particle.png'
        );
        // Containment shutter assets
        this.load.image(
            'shutterFrame',
            '/assets/doors/shutter_frame.png'
        );

        this.load.image(
            'containmentShutter',
            '/assets/doors/containment_shutter.png'
        );

        // Hallway background
        this.load.image(
            'hallway02',
            '/assets/maps/Hallway02.png'
        );

        // Tiled map
        this.load.tilemapTiledJSON(
            'hallway02Map',
            '/assets/maps/Hallway02.json'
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
        this.playerSpeed = 100;

        // Reset cinematic state
        this.gasSequenceStarted = false;
        this.gasTriggerZone = null;
        this.shutterSystem = null;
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

        // Shutter sound
        this.shutterSound = AudioSystem.add(this.sound, 'doorOpenSound', {
            volume: 0.25
        });

        // Metallic echoes
        this.metalEcho = AudioSystem.add(this.sound, 'metalEcho', {
            volume: 0.1
        });

        this.nextMetalEcho = this.time.now +
            Phaser.Math.Between(8000, 18000);

        // Gas leaking
        this.gasSound = AudioSystem.add(this.sound, 'gasLeak', {
            loop: true,
            volume: 0.2
        });

        // Audio cleanup
        this.events.once('shutdown', () => {
            this.hallwayAmbience.destroy();
            this.footsteps.destroy();
            this.shutterSound.destroy();
            this.metalEcho.destroy();
            this.gasSound.destroy();
        });

        // Load Tiled map
        const tiledMap = this.make.tilemap({
            key: 'hallway02Map'
        });

        // Display hallway background
        const map = this.add.image(
            0,
            0,
            'hallway02'
        )
            .setOrigin(0, 0)
            .setScale(this.mapScale)
            .setDepth(0);

        this.mapWidth = map.displayWidth;
        this.mapHeight = map.displayHeight;

        // Load interaction objects
        const interactionLayer =
            tiledMap.getObjectLayer('Interactions');

        this.interactionObjects =
            interactionLayer?.objects || [];

        // Initialize gas system
        this.gasSystem = new GasSystem(
            this,
            this.interactionObjects,
            this.mapScale
        );
        // Find entrance object
        const entrance = this.interactionObjects.find(
            object => object.name === 'Entrance'
        );

        // Calculate spawn position
        const spawnX = entrance
            ? (entrance.x + entrance.width / 2)
            * this.mapScale
            : this.mapWidth / 2;

        const spawnY = entrance
            ? (entrance.y + entrance.height / 2)
            * this.mapScale
            : 150;

        if (!entrance) {
            console.warn('Hallway 02 Entrance not found');
        }

        // Player 1
        this.player1 = this.physics.add.sprite(
            spawnX - 25,
            spawnY,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setDepth(10);

        // Player 2
        this.player2 = this.physics.add.sprite(
            spawnX + 25,
            spawnY,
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

        // Load collisions
        this.createHallwayCollisions(tiledMap);

        // Find shutter position from Tiled
        const shutterObject = this.interactionObjects.find(
            object => object.name === 'Shutter'
        );

        if (shutterObject) {
            this.shutterSystem = new ShutterSystem(
                this,
                shutterObject,
                this.mapScale
            );
        } else {
            console.warn('Shutter object not found');
        }

        // Find gas trigger from Tiled
        const gasTriggerObject = this.interactionObjects.find(
            object => object.name === 'GasTrigger'
        );

        if (gasTriggerObject) {
            this.gasTriggerZone = this.add.zone(
                (gasTriggerObject.x + gasTriggerObject.width / 2)
                * this.mapScale,

                (gasTriggerObject.y + gasTriggerObject.height / 2)
                * this.mapScale,

                gasTriggerObject.width * this.mapScale * 1.5,

                gasTriggerObject.height * this.mapScale * 2
            );

            this.physics.add.existing(
                this.gasTriggerZone,
                true
            );

            console.log('GasTrigger zone created');
        } else {
            console.warn('GasTrigger object not found');
        }

        // Hallway 02 conversations
        const conversations = {
            Dialogue1: [
                {
                    speaker: 'Player 1',
                    text: 'What the hell were they doing in that laboratory?'
                },
                {
                    speaker: 'Player 2',
                    text: 'Those weren’t ordinary experiments.'
                },
                {
                    speaker: 'Player 1',
                    text: 'Do you think whoever brought us here was involved?'
                },
                {
                    speaker: 'Player 2',
                    text: 'I don’t know. But I don’t want to end up like those subjects.'
                }
            ],

            Dialogue2: [
                {
                    speaker: 'Player 2',
                    text: 'That record we found... Subject 017.'
                },
                {
                    speaker: 'Player 1',
                    text: 'They said the transformation was complete.'
                },
                {
                    speaker: 'Player 2',
                    text: 'What kind of transformation were they talking about?'
                },
                {
                    speaker: 'Player 1',
                    text: 'I have a feeling we’re going to find out.'
                }
            ],

            Dialogue3: [
                {
                    speaker: 'Player 2',
                    text: 'Wait. Do you hear that?'
                },
                {
                    speaker: 'Player 1',
                    text: 'Something’s coming from the vents.'
                },
                {
                    speaker: 'Player 2',
                    text: 'I don’t like this. We should hurry.'
                }
            ]
        };

        // Initialize automatic dialogue system
        if (interactionLayer) {
            this.hallwayDialogue = new HallwayDialogueSystem(
                this,
                interactionLayer,
                this.mapScale,
                conversations
            );
        } else {
            console.warn('Interactions layer not found');
        }

        // Camera boundaries
        this.cameras.main.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        // Center camera at the entrance
        this.cameras.main.centerOn(
            this.mapWidth / 2,
            spawnY
        );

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
        if (!this.gasSequenceStarted && time >= this.nextMetalEcho) {
            if (!this.metalEcho.isPlaying) {
                this.metalEcho.play();
            }

            this.nextMetalEcho = time +
                Phaser.Math.Between(8000, 18000);
        }

        this.multiplayerSystem.update(time);
        // Follow Player 1 vertically
        this.cameras.main.centerOn(
            this.mapWidth / 2,
            this.localPlayer.y
        );

        // Check automatic dialogue triggers
        if (this.hallwayDialogue) {
            this.hallwayDialogue.update(
                this.player1,
                this.player2
            );
        }

        // Check cinematic trigger
        this.checkGasTrigger();
    }

    // Check whether both players have reached the gas area
    checkGasTrigger() {
        if (
            this.gasSequenceStarted ||
            !this.gasTriggerZone ||
            !this.shutterSystem
        ) {
            return;
        }

        // Wait until hallway conversations finish
        if (
            this.hallwayDialogue?.isActive ||
            this.hallwayDialogue?.queue.length > 0
        ) {
            return;
        }

        const players = [
            this.player1,
            this.player2
        ];

        // Calculate the bottom edge of the shutter
        const shutterBottom =
            this.shutterSystem.y +
            this.shutterSystem.height / 2;

        // Both players must be inside the trigger zone
        // and completely past the shutter
        const bothInside = players.every(player =>
            this.physics.overlap(
                player,
                this.gasTriggerZone
            ) &&
            player.body.top >= shutterBottom
        );

        if (!bothInside) {
            return;
        }

        this.gasSequenceStarted = true;

        // Stop random metallic echoes
        this.metalEcho.stop();

        // Close shutter with sound
        this.shutterSound.play();
        this.shutterSystem.close(players);

        this.time.delayedCall(1300, () => {
            this.gasSystem.start();

            // Start gas leaking sound
            this.gasSound.play();

            this.time.delayedCall(5000, () => {
                this.startBlackout();
            });
        });

        console.log('Gas sequence initiated');


    }
    startBlackout() {
        this.isEntering = true;
        this.footsteps.stop();
        this.metalEcho.stop();

        // Fade audio as the players lose consciousness
        const fade = { progress: 1 };

        this.tweens.add({
            targets: fade,
            progress: 0,
            duration: 2000,

            onUpdate: () => {
                AudioSystem.setVolume(
                    this.hallwayAmbience,
                    0.15 * fade.progress
                );

                AudioSystem.setVolume(
                    this.gasSound,
                    0.2 * fade.progress
                );
            }
        });

        this.player1.setVelocity(0);
        this.player2.setVelocity(0);

        this.player1.anims.stop();
        this.player2.anims.stop();

        this.cameras.main.once(
            'camerafadeoutcomplete',
            () => {
                this.gasSystem.stop();
                this.gasSound.stop();
                this.hallwayAmbience.stop();

                this.multiplayerSystem.setReady(true);
            }
        );

        this.cameras.main.fadeOut(2000, 0, 0, 0);
    }
    // Create collisions from Tiled
    createHallwayCollisions(tiledMap) {
        const collisionLayer =
            tiledMap.getObjectLayer('Collision');

        if (!collisionLayer) {
            console.warn(
                'Hallway 02 Collision layer not found'
            );

            return;
        }

        console.log(
            'Hallway 02 collision objects:',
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

    // Reusable player movement
    movePlayer(player, controls, playerKey) {
        const speed = this.playerSpeed;

        player.setVelocity(0);

        if (controls.left.isDown) {
            player.setVelocityX(-speed);

            player.anims.play(
                `${playerKey}-walk-left`,
                true
            );

        } else if (controls.right.isDown) {
            player.setVelocityX(speed);

            player.anims.play(
                `${playerKey}-walk-right`,
                true
            );

        } else if (controls.up.isDown) {
            player.setVelocityY(-speed);

            player.anims.play(
                `${playerKey}-walk-up`,
                true
            );

        } else if (controls.down.isDown) {
            player.setVelocityY(speed);

            player.anims.play(
                `${playerKey}-walk-down`,
                true
            );

        } else {
            player.anims.stop();
        }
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