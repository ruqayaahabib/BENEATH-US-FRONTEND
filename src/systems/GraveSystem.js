import Phaser from 'phaser';

export default class GraveSystem {
    constructor(scene, interactionLayer) {
        this.scene = scene;
        this.isActive = false;
        this.activeGrave = null;
        this.graves = [];
        this.elements = [];

        this.closeKey = scene.input.keyboard.addKey('z');

        // Create interaction zones
        for (let i = 1; i <= 4; i++) {
            const object = interactionLayer.objects.find(
                obj => obj.name === `Grave${i}`
            );

            if (!object) {
                console.warn(`Grave${i} not found`);
                continue;
            }

            const zone = scene.add.zone(
                object.x + object.width / 2,
                object.y + object.height / 2,
                object.width,
                object.height
            );

            scene.physics.add.existing(zone, true);
            scene.uiCamera.ignore(zone);

            this.graves.push({
                id: i,
                zone: zone,
                texture: `grave${i}`
            });
        }

        this.createOverlay();
    }

    createOverlay() {
        const scene = this.scene;
        const width = scene.scale.width;
        const height = scene.scale.height;

        // Darken the background
        this.background = scene.add.rectangle(
            width / 2,
            height / 2,
            width,
            height,
            0x000000,
            0.85
        );

        // Grave close-up
        this.graveImage = scene.add.image(
            width / 2,
            height / 2,
            'grave1'
        );

        // Closing instruction
        this.closeText = scene.add.text(
            width / 2,
            height - 30,
            '[ z ] Close inspection',
            {
                fontFamily: 'monospace',
                fontSize: '16px',
                color: '#b8aaa0'
            }
        ).setOrigin(0.5);

        this.elements = [
            this.background,
            this.graveImage,
            this.closeText
        ];

        this.elements.forEach(element => {
            element.setDepth(100);
            element.setVisible(false);
        });

        // Display overlay through UI camera only
        scene.cameras.main.ignore(this.elements);
    }

    getNearbyGrave(player) {
        return this.graves.find(grave =>
            this.scene.physics.overlap(player, grave.zone)
        );
    }

    open(grave) {
        if (this.isActive) return;

        this.isActive = true;
        this.activeGrave = grave;

        this.graveImage.setTexture(grave.texture);

        // Fit the image inside the screen
        const scale = Math.min(
            this.scene.scale.width * 0.85 /
                this.graveImage.width,
            this.scene.scale.height * 0.75 /
                this.graveImage.height
        );

        this.graveImage.setScale(scale);

        this.elements.forEach(element => {
            element.setVisible(true);
            element.setAlpha(0);
        });

        // Smooth fade-in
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
        this.activeGrave = null;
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