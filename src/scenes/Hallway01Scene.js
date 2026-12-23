import MultiplayerSystem from '../systems/MultiplayerSystem';
import Phaser from 'phaser';
import HallwayDialogueSystem from '../systems/HallwayDialogueSystem';
import PauseSystem from '../systems/PauseSystem';
import AudioSystem from '../systems/AudioSystem';

export default class Hallway01Scene extends Phaser.Scene {
    constructor() {
        super('Hallway01Scene');
    }

    preload() {
        // Hallway audio
        this.load.audio(
            'hallwayAmbience',
            '/assets/audio/ambience/hallway-ambience.mp3'
        );

        if (!this.cache.audio.exists('footsteps')) {
            this.load.audio(
                'footsteps',
                '/assets/audio/sfx/footsteps.wav'
            );
        }

        if (!this.cache.audio.exists('doorOpenSound')) {
            this.load.audio(
                'doorOpenSound',
                '/assets/audio/sfx/door-open.wav'
            );
        }

        this.load.audio(
            'metalEcho',
            '/assets/audio/sfx/metal-echo.wav'
        );
        // Hallway background
        this.load.image(
            'hallway01',
            '/assets/maps/Hallway01.png'
        );

        // Tiled map
        this.load.tilemapTiledJSON(
            'hallway01Map',
            '/assets/maps/hallway01.json'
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

        // Distant metallic sound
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
            key: 'hallway01Map'
        });

        // Display hallway background
        const map = this.add.image(
            0,
            0,
            'hallway01'
        )
            .setOrigin(0, 0)
            .setScale(this.mapScale);

        this.mapWidth = map.displayWidth;
        this.mapHeight = map.displayHeight;

        const centerY = this.mapHeight / 2;

        // Player 1
        this.player1 = this.physics.add.sprite(
            150,
            centerY - 25,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setDepth(2);

        // Player 2
        this.player2 = this.physics.add.sprite(
            150,
            centerY + 25,
            'player2',
            1
        );

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);
        this.player2.setDepth(2);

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

        // Load interaction objects from Tiled
        const interactionLayer =
            tiledMap.getObjectLayer('Interactions');

        if (interactionLayer) {
            // Initialize automatic dialogue
            this.hallwayDialogue = new HallwayDialogueSystem(
                this,
                interactionLayer,
                this.mapScale
            );

            // Find the exit door
            const exitObject = interactionLayer.objects.find(
                object => object.name === 'ExitDoor'
            );

            if (exitObject) {
                this.createExitZone(exitObject);
            } else {
                console.warn('Hallway 01 ExitDoor not found');
            }

        } else {
            console.warn('Hallway Interactions layer not found');
        }

        // Camera boundaries
        this.cameras.main.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        // Keep camera vertically centered
        this.cameras.main.scrollY =
            (this.mapHeight -
                this.cameras.main.height) / 2;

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
            if (this.footsteps.isPlaying) {
                this.footsteps.stop();
            }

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

        // Random environmental sounds
        if (time >= this.nextMetalEcho) {
            if (!this.metalEcho.isPlaying) {
                this.metalEcho.play();
            }

            this.nextMetalEcho = time +
                Phaser.Math.Between(8000, 18000);
        }

        this.multiplayerSystem.update(time);
        // Follow Player 1 horizontally
        this.cameras.main.scrollX = this.localPlayer.x - this.cameras.main.width / 2;

        // Check automatic dialogue triggers
        if (this.hallwayDialogue) {
            this.hallwayDialogue.update(
                this.player1,
                this.player2
            );
        }

        // Check whether both players reached the exit
        this.checkExitTransition();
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

        console.log('Hallway 01 exit zone created');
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

        this.multiplayerSystem.setReady(this.physics.overlap(this.localPlayer, this.exitZone));
    }

    // Transition to Room 2
    transitionToLaboratory() {
        if (this.isTransitioning) {
            return;
        }

        this.isTransitioning = true;

        // Stop both players
        this.player1.setVelocity(0);
        this.player2.setVelocity(0);

        this.player1.anims.stop();
        this.player2.anims.stop();

        console.log('Transitioning to Laboratory');

        // Start LaboratoryScene after fade completes
        this.cameras.main.once(
            'camerafadeoutcomplete',
            () => {
                this.scene.start('LaboratoryScene');
            }
        );

        // Fade to black
        this.cameras.main.fadeOut(
            1000,
            0,
            0,
            0
        );
    }

    // Create collisions from Tiled object layer
    createHallwayCollisions(tiledMap) {
        const collisionLayer =
            tiledMap.getObjectLayer('Collision');

        if (!collisionLayer) {
            console.warn(
                'Hallway Collision layer not found'
            );

            return;
        }

        console.log(
            'Hallway collision objects:',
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
        const speed = 100;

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