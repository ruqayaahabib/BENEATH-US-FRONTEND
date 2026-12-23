import AudioSystem from './AudioSystem';
export default class DoorSystem {
    constructor(scene, interactionLayer) {
        this.scene = scene;
        this.state = 'locked';
        this.zone = null;

        console.log(
            'Available objects:',
            interactionLayer.objects.map(obj => obj.name)
        );

        const object = interactionLayer.objects.find(
            obj => obj.name.trim().toLowerCase().replace(/\s+/g, '') === 'exitdoor'
        );

        if (!object) {
            console.warn('ExitDoor not found');
            return;
        }
        console.log('Exit object found:', object);

        // Create exit detection zone
        this.zone = scene.add.zone(
            object.x + object.width / 2,
            object.y + object.height / 2,
            object.width + 60,
            object.height + 60
        );

        scene.physics.add.existing(this.zone, true);
        scene.uiCamera.ignore(this.zone);

        // Listen for successful terminal submission
        scene.events.on(
            'terminalSolved',
            this.unlock,
            this
        );

        // Clean up event listener
        scene.events.once('shutdown', () => {
            scene.events.off(
                'terminalSolved',
                this.unlock,
                this
            );
        });
    }

    unlock() {
        if (this.state === 'unlocked') return;

        this.state = 'unlocked';

        AudioSystem.play(this.scene.sound, 'doorOpenSound', {
            volume: 0.25
        });
    }

    isLocked() {
        return this.state === 'locked';
    }

    isNearby(player) {
        if (!this.zone) return false;

        return this.scene.physics.overlap(
            player,
            this.zone
        );
    }

    canExit(player1, player2) {
        const unlocked = !this.isLocked();
        const player1Nearby = this.isNearby(player1);
        const player2Nearby = this.isNearby(player2);

        if (player1Nearby || player2Nearby) {
            console.log({
                unlocked,
                player1Nearby,
                player2Nearby
            });
        }

        return (
            unlocked &&
            player1Nearby &&
            player2Nearby
        );
    }
}