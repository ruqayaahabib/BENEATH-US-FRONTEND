import Phaser from 'phaser';
import HallwayDialogueSystem from '../systems/HallwayDialogueSystem';

export default class Hallway01Scene extends Phaser.Scene {
    constructor() {
        super('Hallway01Scene');
    }

    preload() {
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
        // Load dialogue trigger zones from Tiled
        const interactionLayer =
            tiledMap.getObjectLayer('Interactions');

        if (interactionLayer) {
            this.hallwayDialogue = new HallwayDialogueSystem(
                this,
                interactionLayer,
                this.mapScale
            );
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

    update() {
        if (this.isEntering) {
            return;
        }

        // Move Player 1
        this.movePlayer(
            this.player1,
            this.cursors,
            'player1'
        );

        // Move Player 2
        this.movePlayer(
            this.player2,
            this.wasd,
            'player2'
        );

        // Follow Player 1 horizontally
        this.cameras.main.scrollX =
            this.player1.x -
            this.cameras.main.width / 2;

        // Check automatic dialogue triggers
        if (this.hallwayDialogue) {
            this.hallwayDialogue.update(
                this.player1,
                this.player2
            );
        }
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