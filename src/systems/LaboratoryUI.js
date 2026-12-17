export default class LaboratoryUI {

    constructor(scene, options = {}) {
        this.scene = scene;
        this.isOpen = false;
        this.popup = null;
        this.overlay = null;
        this.closeText = null;

        this.closeKey = options.closeKey ?? 'Z';
        this.uiCamera = options.uiCamera ?? null;
    }

    // Open popup
    open(imageKey) {

        if (this.isOpen) return;

        const camera = this.uiCamera ?? this.scene.cameras.main;

        const width = camera.width / camera.zoom;
        const height = camera.height / camera.zoom;

        const centerX = this.uiCamera
            ? width / 2
            : camera.midPoint.x;

        const centerY = this.uiCamera
            ? height / 2
            : camera.midPoint.y;

        this.isOpen = true;

        // Dark background
        this.overlay = this.scene.add.rectangle(
            centerX,
            centerY,
            width,
            height,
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
        const maxWidth = width * 0.90;
        const maxHeight = height * 0.85;

        const scale = Math.min(
            maxWidth / this.popup.width,
            maxHeight / this.popup.height
        );

        this.popup.setScale(scale);

        // Close instruction
        this.closeText = this.scene.add.text(
            centerX,
            centerY + height * 0.46,
            `[ ${this.closeKey} ] CLOSE`,
            {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffffff'
            }
        ).setOrigin(0.5).setDepth(102);

        // Display through the UI camera only
        if (this.uiCamera) {
            this.scene.cameras.main.ignore([
                this.overlay,
                this.popup,
                this.closeText
            ]);
        }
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