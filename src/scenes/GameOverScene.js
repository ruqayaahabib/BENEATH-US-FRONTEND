import Phaser from 'phaser';

export default class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }
    init(data) {
    this.failureMessage =
        data?.message || 'YOU DID NOT SURVIVE.';
}
    create() {
        this.cameras.main.setBackgroundColor('#080808');

        this.cameras.main.fadeIn(1500, 0, 0, 0);

        const title = this.add.text(
            384,
            210,
            'GAME OVER',
            {
                fontFamily: 'monospace',
                fontSize: '52px',
                fontStyle: 'bold',
                color: '#9e2424'
            }
        ).setOrigin(0.5).setAlpha(0);

        const subtitle = this.add.text(
            384,
            280,
            this.failureMessage,
            {
                fontFamily: 'monospace',
                fontSize: '16px',
                color: '#777777'
            }
        ).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: title,
            alpha: 1,
            duration: 2000,
            delay: 500
        });

        this.tweens.add({
            targets: subtitle,
            alpha: 1,
            duration: 1500,
            delay: 2500
        });
    }
}