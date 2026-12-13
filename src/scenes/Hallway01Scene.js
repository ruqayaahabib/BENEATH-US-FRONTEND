import Phaser from 'phaser';

export default class Hallway01Scene extends Phaser.Scene {
    constructor() {
        super('Hallway01Scene');
    }

    preload() {
        this.load.image(
            'hallway01',
            '/assets/maps/Hallway01.png'
        );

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
        // Hallway background
        const map = this.add.image(
            0,
            0,
            'hallway01'
        )
            .setOrigin(0, 0)
            .setScale(0.8);

        this.mapWidth = map.displayWidth;
        this.mapHeight = map.displayHeight;

        // Hallway center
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

        // Create walking animations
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

        // Camera boundaries
        this.cameras.main.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        // Keep camera vertically centered
        this.cameras.main.scrollY =
            (this.mapHeight - this.cameras.main.height) / 2;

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

        // Fade in when entering hallway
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

        // Move both players
        this.movePlayer(
            this.player1,
            this.cursors,
            'player1'
        );

        this.movePlayer(
            this.player2,
            this.wasd,
            'player2'
        );

        // Follow Player 1 horizontally
        this.cameras.main.scrollX =
            this.player1.x -
            this.cameras.main.width / 2;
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

    // Reusable animation creation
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

                // Avoid recreating existing animations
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