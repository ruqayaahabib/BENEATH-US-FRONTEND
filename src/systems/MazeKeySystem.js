import Phaser from 'phaser';

// Two keys hidden in the maze. Each player can carry one key.
// The control panel decides which key is real (only one works).
export default class MazeKeySystem {
    constructor(scene, keySpots) {
        this.scene = scene;
        this.keys = [];

        // Create a key at each spot from Tiled
        keySpots.forEach((spot, index) => {
            const x = spot.x + spot.width / 2;
            const y = spot.y + spot.height / 2;

            // Key picture (lying on the floor)
            const sprite = scene.add.image(
                x,
                y,
                'mazeKey'
            )
                .setDisplaySize(16, 10)
                .setDepth(y);

            // Gentle floating so players notice it in the dark
            scene.tweens.add({
                targets: sprite,
                y: y - 3,
                duration: 900,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            // Invisible area around the key: stand here to pick it up
            const zone = scene.add.zone(
                x,
                y + 8,
                40,
                40
            );

            scene.physics.add.existing(zone, true);

            // World objects are drawn by the main camera only
            scene.uiCamera.ignore([sprite, zone]);

            this.keys.push({
                id: index + 1,
                sprite: sprite,
                zone: zone,
                holder: null        // 'player1' or 'player2' once picked up
            });
        });

        this.createInventory();
    }

    // Small inventory box for each player in the top-left corner of the screen
    createInventory() {
        const scene = this.scene;
        this.inventory = {};
        this.inventoryElements = [];

        ['player1', 'player2'].forEach((playerName, index) => {
            const x = 16 + index * 96;
            const y = 16;

            // Label: P1 / P2
            const label = scene.add.text(
                x,
                y + 10,
                index === 0 ? 'P1' : 'P2',
                {
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    color: '#e8d6d0'
                }
            );

            // Box (dark with a red border, like the dialogue box)
            const box = scene.add.rectangle(
                x + 30,
                y,
                40,
                36,
                0x0c0506,
                0.9
            )
                .setOrigin(0, 0)
                .setStrokeStyle(2, 0x8a1c1c);

            // Key picture inside the box (hidden until picked up)
            const keyIcon = scene.add.image(
                x + 50,
                y + 18,
                'mazeKey'
            )
                .setDisplaySize(28, 18)
                .setVisible(false);

            this.inventory[playerName] = keyIcon;
            this.inventoryElements.push(label, box, keyIcon);
        });

        this.inventoryElements.forEach(element => {
            element.setDepth(100);
        });

        // Display through the UI camera only
        scene.cameras.main.ignore(this.inventoryElements);
    }

    // Find a key on the floor near this player
    getNearbyKey(player) {
        return this.keys.find(key =>
            key.holder === null &&
            this.scene.physics.overlap(player, key.zone)
        );
    }

    // Is this player already carrying a key?
    isHolding(playerName) {
        return this.keys.some(key => key.holder === playerName && !key.used);
    }

    // Has this player already put a key into the panel? (each player gets only one)
    hasUsedKey(playerName) {
        return this.keys.some(key => key.holder === playerName && key.used);
    }

    // Pick up a key
    pickUp(key, playerName) {
        if (key.holder !== null || this.isHolding(playerName) || this.hasUsedKey(playerName)) {
            return false;
        }

        key.holder = playerName;
        if (
            playerName === this.scene.playerRole &&
            !this.scene.mazeSync?.isRestoring
        ) {
            this.scene.keyPickupSound.play();
        }

        // Show the key in this player's inventory box
        this.inventory[playerName].setVisible(true);

        // Small "picked up" animation, then remove the key from the floor
        this.scene.tweens.killTweensOf(key.sprite);

        this.scene.tweens.add({
            targets: key.sprite,
            y: key.sprite.y - 12,
            alpha: 0,
            duration: 400,
            ease: 'Power2',

            onComplete: () => {
                key.sprite.destroy();
            }
        });

        console.log(`${playerName} picked up key ${key.id}`);

        return true;
    }

    // The key this player is carrying (or undefined)
    getHeldKey(playerName) {
        return this.keys.find(key =>
            key.holder === playerName && !key.used
        );
    }

    // A key was put into the control panel: remove it from the inventory box
    useKey(key) {
        key.used = true;
        this.inventory[key.holder].setVisible(false);
    }

    // How many keys have been picked up
    countHeld() {
        return this.keys.filter(key => key.holder !== null).length;
    }
}