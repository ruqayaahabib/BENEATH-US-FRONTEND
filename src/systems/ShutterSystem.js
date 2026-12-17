export default class ShutterSystem {
    constructor(scene, shutterObject, mapScale) {
        this.scene = scene;
        this.isClosed = false;
        this.isClosing = false;

        // Convert Tiled coordinates into game coordinates
        this.x = (
            shutterObject.x + shutterObject.width / 2
        ) * mapScale;

        this.y = (
            shutterObject.y + shutterObject.height / 2
        ) * mapScale;

        this.width = shutterObject.width * mapScale * 1.25;
        this.height = shutterObject.height * mapScale;

        // Shutter frame
        this.frame = scene.add.image(
            this.x,
            this.y,
            'shutterFrame'
        )
            .setDisplaySize(this.width, this.height)
            .setDepth(30);

        // Moving shutter panel
        this.panel = scene.add.image(
            this.x,
            this.y,
            'containmentShutter'
        )
            .setDisplaySize(this.width, this.height)
            .setDepth(20)
            .setVisible(false);

        // Collision body created when shutter closes
        this.collision = null;
    }
    close(players) {
    if (this.isClosed || this.isClosing) {
        return;
    }

    this.isClosing = true;

    // Reveal the shutter in its retracted position
    this.panel
        .setVisible(true)
        .setDisplaySize(this.width, 1);

    // Animate the shutter closing
    this.scene.tweens.add({
        targets: this.panel,
        displayHeight: this.height,
        duration: 1200,
        ease: 'Cubic.easeIn',

        onComplete: () => {
            this.isClosing = false;
            this.isClosed = true;

            // Create invisible collision rectangle
            this.collision = this.scene.add.rectangle(
                this.x,
                this.y,
                this.width,
                this.height
            );

            // Create static physics body
            this.scene.physics.add.existing(
                this.collision,
                true
            );

            // Block both players
            players.forEach(player => {
                this.scene.physics.add.collider(
                    player,
                    this.collision
                );
            });

            console.log('Containment shutter closed');
        }
    });
}
}