import Phaser from 'phaser';

// Control panel in front of the elevator.
// Players insert the keys they found. Only ONE key is real (picked at random
// each game). The real key opens the elevator; the fake key is rejected.
export default class MazePanelSystem {
    constructor(scene, panelObject, keySystem) {
        this.scene = scene;
        this.keySystem = keySystem;
        this.isUnlocked = false;
        this.survivor = null;          // the player who inserted the real key

        // Pick the real key at random (key 1 or key 2)
        this.realKeyId = Phaser.Math.Between(1, 2);

        // Invisible area in front of the panel: stand here to use it
        this.zone = scene.add.zone(
            panelObject.x + 28,
            panelObject.y + 48,
            70,
            30
        );

        scene.physics.add.existing(this.zone, true);

        // Status text shown above the panel
        this.statusText = scene.add.text(
            panelObject.x + 28,
            panelObject.y - 6,
            'INSERT KEY',
            {
                fontFamily: 'monospace',
                fontSize: '8px',
                color: '#e07a3c',
                backgroundColor: '#0c0506',
                padding: { x: 3, y: 2 }
            }
        )
            .setOrigin(0.5)
            .setResolution(4)
            .setDepth(panelObject.y + 31);

        // World objects are drawn by the main camera only
        scene.uiCamera.ignore([this.zone, this.statusText]);

        console.log(`Real key is key ${this.realKeyId}`);
    }

    // Is this player standing at the panel?
    isNearby(player) {
        return this.scene.physics.overlap(player, this.zone);
    }

    // Insert the key this player is carrying
    insertKey(playerName) {
        if (this.isUnlocked) {
            return;
        }

        const key = this.keySystem.getHeldKey(playerName);

        if (!key) {
            return;
        }

        // The key is used up either way
        this.keySystem.useKey(key);

        if (key.id === this.realKeyId) {
            this.accessGranted(playerName);
        } else {
            this.keyRejected();
        }
    }

    // Real key
    accessGranted(playerName) {
        this.isUnlocked = true;
        this.survivor = playerName;
        if (!this.scene.mazeSync?.isRestoring) {
            this.scene.puzzleCorrectSound.play();
        }

        this.setStatus('ACCESS GRANTED', '#79ff36');

        console.log(`${playerName} inserted the real key`);

        // The elevator stays closed: the survivor opens it with Z (in MazeScene)

        // Let MazeScene know (used later for the ending)
        this.scene.events.emit('panelUnlocked', playerName);
    }

    // Fake key
    keyRejected() {
        this.setStatus('KEY REJECTED', '#ff4141');

        console.log('Fake key rejected');

        // Go back to "INSERT KEY" after a moment
        this.scene.time.delayedCall(1800, () => {
            if (!this.isUnlocked) {
                this.setStatus('INSERT KEY', '#e07a3c');
            }
        });
    }

    // Change the status text with a short flicker (like the room 1 terminal)
    setStatus(text, color) {
        this.statusText.setText(text).setColor(color);

        this.scene.tweens.killTweensOf(this.statusText);
        this.statusText.setAlpha(1);

        this.scene.tweens.add({
            targets: this.statusText,
            alpha: 0.25,
            duration: 120,
            yoyo: true,
            repeat: 2,

            onComplete: () => {
                this.statusText.setAlpha(1);
            }
        });
    }
}