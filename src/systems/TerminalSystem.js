import Phaser from 'phaser';

export default class TerminalSystem {
    constructor(scene, interactionLayer) {
        this.scene = scene;
        this.isActive = false;
        this.elements = [];
        this.zone = null;

        this.closeKey = scene.input.keyboard.addKey('Z');

        // Find terminal object in Tiled
        const object = interactionLayer.objects.find(
            obj => obj.name === 'Terminal'
        );

        if (!object) {
            console.warn('Terminal not found');
            return;
        }

        // Create terminal interaction zone
        this.zone = scene.add.zone(
            object.x + object.width / 2,
            object.y + object.height / 2,
            object.width,
            object.height
        );

        scene.physics.add.existing(this.zone, true);
        scene.uiCamera.ignore(this.zone);

        this.createOverlay();
    }

    createOverlay() {
        const scene = this.scene;
        const width = scene.scale.width;
        const height = scene.scale.height;

        // Dark background
        this.background = scene.add.rectangle(
            width / 2,
            height / 2,
            width,
            height,
            0x000000,
            0.85
        );

        // Terminal image
        this.terminalImage = scene.add.image(
            width / 2,
            height / 2,
            'terminalPanel'
        );

        // Scale terminal to fit screen
        const scale = Math.min(
            width * 0.90 / this.terminalImage.width,
            height * 0.85 / this.terminalImage.height
        );

        this.terminalImage.setScale(scale);

        // Closing instructions
        this.closeText = scene.add.text(
            width / 2,
            height - 25,
            '[ Z ] Close terminal',
            {
                fontFamily: 'monospace',
                fontSize: '16px',
                color: '#b8aaa0'
            }
        ).setOrigin(0.5);

        this.elements = [
            this.background,
            this.terminalImage,
            this.closeText
        ];

        this.elements.forEach(element => {
            element.setDepth(100);
            element.setVisible(false);
        });

        scene.cameras.main.ignore(this.elements);
    }

    isNearby(player) {
        if (!this.zone) return false;

        return this.scene.physics.overlap(
            player,
            this.zone
        );
    }

    open() {
        if (this.isActive || !this.zone) return;

        this.isActive = true;

        this.elements.forEach(element => {
            element.setVisible(true);
            element.setAlpha(0);
        });

        this.scene.tweens.add({
            targets: this.elements,
            alpha: 1,
            duration: 350,
            ease: 'Power2'
        });
    }

    close() {
        this.scene.tweens.killTweensOf(this.elements);

        this.elements.forEach(element => {
            element.setVisible(false);
        });

        this.isActive = false;
    }

    update() {
        if (
            this.isActive &&
            Phaser.Input.Keyboard.JustDown(this.closeKey)
        ) {
            this.close();
        }
    }
}