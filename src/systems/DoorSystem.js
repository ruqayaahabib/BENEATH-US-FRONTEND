export default class DoorSystem {
    constructor(scene, interactionLayer, map) {
        this.scene = scene;
        this.state = 'locked';
        this.zone = null;
        this.sprite = null;

        // Find exit door in Tiled
        const object = interactionLayer.objects.find(
            obj => obj.name === 'ExitDoor'
        );

        if (!object) {
            console.warn('ExitDoor not found');
            return;
        }

        // Create interaction zone
        this.zone = scene.add.zone(
            object.x + object.width / 2,
            object.y + object.height / 2,
            object.width + 30,
            object.height + 30
        );

        scene.physics.add.existing(this.zone, true);
        scene.uiCamera.ignore(this.zone);

        // Calculate door position relative to map size
        const scaleX = map.widthInPixels / 2048;
        const scaleY = map.heightInPixels / 1365;

        // Create door sprite
        this.sprite = scene.add.image(
            1870 * scaleX,
            510 * scaleY,
            'doorLocked'
        );

        this.sprite.setOrigin(0, 0);

        this.sprite.setDisplaySize(
            140 * scaleX,
            320 * scaleY
        );

        this.sprite.setDepth(1);

        // Prevent UI camera from displaying door
        scene.uiCamera.ignore(this.sprite);

        // Listen for successful terminal submission
        scene.events.on(
            'terminalSolved',
            this.unlock,
            this
        );

        // Remove listener when scene shuts down
        scene.events.once('shutdown', () => {
            scene.events.off(
                'terminalSolved',
                this.unlock,
                this
            );
        });
    }

    // Check whether player is near door
    isNearby(player) {
        if (!this.zone) return false;

        return this.scene.physics.overlap(
            player,
            this.zone
        );
    }

    // Unlock door after solving terminal
    unlock() {
        if (this.state !== 'locked') return;
        if (!this.sprite) return;

        this.state = 'unlocked';

        this.sprite.setTexture('doorUnlocked');

        console.log('Exit door unlocked');
    }

    // Open unlocked door
    open() {
        if (this.state !== 'unlocked') return false;
        if (!this.sprite) return false;

        this.state = 'open';

        this.sprite.setTexture('doorOpen');

        console.log('Exit door opened');

        return true;
    }

    // Check whether door is locked
    isLocked() {
        return this.state === 'locked';
    }

    // Check whether door is open
    isOpen() {
        return this.state === 'open';
    }

    // Return appropriate interaction prompt
    getPrompt() {
        switch (this.state) {
            case 'locked':
                return '[ Z ] Inspect door';

            case 'unlocked':
                return '[ Z ] Open door';

            case 'open':
                return '[ Z ] Enter hallway';

            default:
                return '';
        }
    }
}