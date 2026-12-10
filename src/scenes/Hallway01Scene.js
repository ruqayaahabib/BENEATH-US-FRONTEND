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

        this.load.spritesheet(
            'player1',
            '/assets/characters/player-1.png',
            {
                frameWidth: 48,
                frameHeight: 48
            }
        );
    }

    create() {
        const map = this.add.image(0, 0, 'hallway01')
            .setOrigin(0, 0)
            .setScale(0.8);

        this.player1 = this.physics.add.sprite(
            150, 400, 'player1', 1
        );

        this.physics.world.setBounds(
            0, 0, map.displayWidth,
            map.displayHeight
        );

        this.player1.setCollideWorldBounds(true);

        this.cameras.main.setBounds(
            0, 0, map.displayWidth,
            map.displayHeight
        );
        this.cameras.main.scrollY =
            (map.height - this.cameras.main.height) / 2;
        this.cursors = this.input.keyboard.createCursorKeys();
    }

    update() {
        const speed = 160;

        this.player1.setVelocity(0);

        if (this.cursors.left.isDown) {
            this.player1.setVelocityX(-speed);
        } else if (this.cursors.right.isDown) {
            this.player1.setVelocityX(speed);
        }

        if (this.cursors.up.isDown) {
            this.player1.setVelocityY(-speed);
        } else if (this.cursors.down.isDown) {
            this.player1.setVelocityY(speed);
        }

        this.player1.body.velocity
            .normalize()
            .scale(speed);
        this.cameras.main.scrollX =
            this.player1.x - this.cameras.main.width / 2;
    }
}