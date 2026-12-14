export default class LaboratoryUI {

    constructor(scene) {
        this.scene = scene;
        this.isOpen = false;
        this.popup = null;
        this.overlay = null;
        this.closeText = null;
    }

    // Open popup
    open(imageKey) {

        if (this.isOpen) return;

        const camera = this.scene.cameras.main;
        const centerX = camera.midPoint.x;
        const centerY = camera.midPoint.y;

        this.isOpen = true;

        // Dark background
        this.overlay = this.scene.add.rectangle(
            centerX,
            centerY,
            camera.width / camera.zoom,
            camera.height / camera.zoom,
            0x000000,
            0.85
        ).setDepth(100);

        // Display popup image
        this.popup = this.scene.add.image(
            centerX,
            centerY,
            imageKey
        ).setDepth(101);

        // Resize image while preserving aspect ratio
        const maxWidth = (camera.width / camera.zoom) * 0.85;
        const maxHeight = (camera.height / camera.zoom) * 0.80;

        const scale = Math.min(
            maxWidth / this.popup.width,
            maxHeight / this.popup.height
        );

        this.popup.setScale(scale);

        // Close instruction
        this.closeText = this.scene.add.text(
            centerX,
            centerY + (camera.height / camera.zoom) * 0.45,
            '[ E ] CLOSE',
            {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffffff'
            }
        ).setOrigin(0.5).setDepth(102);
    }

    // Close popup
    close() {

        if (!this.isOpen) return;
        this.popup.destroy();
        this.overlay.destroy();
        this.closeText.destroy();

        this.popup = null;
        this.overlay = null;
        this.closeText = null;

        this.isOpen = false;
    }
}