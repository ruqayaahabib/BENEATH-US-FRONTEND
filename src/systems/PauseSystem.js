export default class PauseSystem {

    constructor(scene) {
        this.scene = scene;
        this.pausedBySystem = false;

        this.onPauseChanged = () => {
            this.syncPause();
        };

        this.scene.registry.events.on(
            'changedata-isPaused',
            this.onPauseChanged
        );

        this.scene.events.once('shutdown', () => {
            this.scene.registry.events.off(
                'changedata-isPaused',
                this.onPauseChanged
            );
        });

        this.syncPause();
    }

    isPaused() {
        return this.scene.registry.get('isPaused') === true;
    }

    syncPause() {

        if (this.isPaused()) {

            if ( this.pausedBySystem || this.scene.scene.isPaused()) return;

            const player = this.scene.localPlayer || this.scene.player;

            player?.setVelocity(0);

            this.pausedBySystem = true;

            this.scene.scene.pause();

        } 
        else if (this.pausedBySystem) {
            this.pausedBySystem = false;
            this.scene.scene.resume();
        }
    }

    update() {
        return this.isPaused();
    }
}