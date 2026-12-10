import Phaser from 'phaser';

export default class TerminalSystem {
    constructor(scene, interactionLayer) {
        this.scene = scene;
        this.isActive = false;
        this.elements = [];
        this.zone = null;

        // Puzzle state
        this.selectedSymbols = [];
        this.maxSymbols = 6;
        this.selectedButton = 0;
        this.buttons = [];
        this.slotTexts = [];
        this.isSolved = false;

        // Correct puzzle solution
        this.correctSequence = [
            'cross',
            'skull',
            'circleCross',
            'triangle',
            'crescent',
            'diamond'
        ];

        // Button definitions
        this.buttonDefinitions = [
            {
                id: 'skull',
                symbol: '☠',
                x: 474,
                y: 594,
                width: 176,
                height: 108
            },
            {
                id: 'crescent',
                symbol: '☾',
                x: 671,
                y: 594,
                width: 176,
                height: 108
            },
            {
                id: 'triangle',
                symbol: '△',
                x: 865,
                y: 594,
                width: 176,
                height: 108
            },
            {
                id: 'cross',
                symbol: '✕',
                x: 1065,
                y: 594,
                width: 176,
                height: 108
            },
            {
                id: 'diamond',
                symbol: '◇',
                x: 474,
                y: 720,
                width: 176,
                height: 112
            },
            {
                id: 'circleCross',
                symbol: '⊕',
                x: 671,
                y: 720,
                width: 176,
                height: 112
            },
            {
                id: 'sun',
                symbol: '☀',
                x: 865,
                y: 720,
                width: 176,
                height: 112
            },
            {
                id: 'crucifix',
                symbol: '†',
                x: 1065,
                y: 720,
                width: 176,
                height: 112
            },
            {
                id: 'delete',
                x: 492,
                y: 850,
                width: 254,
                height: 94
            },
            {
                id: 'reset',
                x: 768,
                y: 850,
                width: 254,
                height: 94
            },
            {
                id: 'submit',
                x: 1042,
                y: 850,
                width: 254,
                height: 94
            }
        ];

        // Keyboard controls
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

    // Create terminal interface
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

        // Store overlay elements
        this.elements = [
            this.background,
            this.terminalImage,
            this.closeText
        ];

        this.elements.forEach(element => {
            element.setDepth(100);
            element.setVisible(false);
        });

        // Prevent main camera from displaying UI
        scene.cameras.main.ignore(this.elements);

        // Create individual terminal buttons
        this.createButtons();
    }

    // Extract and create interactive buttons
    createButtons() {
        const scene = this.scene;

        const texture = scene.textures.get(
            'terminalPanel'
        );

        const scale = this.terminalImage.scaleX;
        const bounds = this.terminalImage.getBounds();

        this.buttonDefinitions.forEach(
            (definition, index) => {

                const frameName =
                    `terminal-button-${definition.id}`;

                // Extract button from original artwork
                if (!texture.has(frameName)) {
                    texture.add(
                        frameName,
                        0,
                        definition.x - definition.width / 2,
                        definition.y - definition.height / 2,
                        definition.width,
                        definition.height
                    );
                }

                // Calculate button position
                const x =
                    bounds.x + definition.x * scale;

                const y =
                    bounds.y + definition.y * scale;

                // Create button sprite
                const button = scene.add.image(
                    x,
                    y,
                    'terminalPanel',
                    frameName
                );

                button.setScale(scale);
                button.setDepth(101);
                button.setVisible(false);

                // Enable mouse interaction
                button.setInteractive({
                    useHandCursor: true
                });

                // Hover effect
                button.on('pointerover', () => {
                    if (!this.isActive) return;

                    button.setTint(0xffddbb);

                    this.selectedButton = index;
                });

                // Remove hover effect
                button.on('pointerout', () => {
                    button.clearTint();
                });

                // Mouse click
                button.on('pointerdown', () => {
                    if (!this.isActive) return;

                    this.animateButton(index);
                });

                // Store button information
                this.buttons.push({
                    ...definition,
                    sprite: button,
                    originalX: x,
                    originalY: y,
                    originalScale: scale
                });

                // Include button in terminal overlay
                this.elements.push(button);

                // Only display through UI camera
                scene.cameras.main.ignore(button);
            }
        );
    }

    // Physical button press animation
    animateButton(index) {
        const button = this.buttons[index];

        if (!button) return;

        const sprite = button.sprite;

        // Stop previous animations
        this.scene.tweens.killTweensOf(sprite);

        // Restore original position
        sprite.setPosition(
            button.originalX,
            button.originalY
        );

        sprite.setScale(button.originalScale);

        // Press and release animation
        this.scene.tweens.add({
            targets: sprite,

            scaleX: button.originalScale * 0.95,
            scaleY: button.originalScale * 0.95,

            y: button.originalY + 2,

            duration: 80,
            yoyo: true,
            ease: 'Quad.easeInOut',

            onComplete: () => {
                sprite.setPosition(
                    button.originalX,
                    button.originalY
                );

                sprite.setScale(
                    button.originalScale
                );
            }
        });

        // Temporary testing output
        console.log('Button pressed:', button.id);
    }

    // Detect player proximity
    isNearby(player) {
        if (!this.zone) return false;

        return this.scene.physics.overlap(
            player,
            this.zone
        );
    }

    // Open terminal
    open() {
        if (this.isActive || !this.zone) return;

        this.isActive = true;

        this.elements.forEach(element => {
            element.setVisible(true);
            element.setAlpha(0);
        });

        // Fade-in animation
        this.scene.tweens.add({
            targets: this.elements,
            alpha: 1,
            duration: 350,
            ease: 'Power2'
        });
    }

    // Close terminal
    close() {
        this.scene.tweens.killTweensOf(this.elements);

        // Reset button appearance
        this.buttons.forEach(button => {
            button.sprite.clearTint();

            button.sprite.setPosition(
                button.originalX,
                button.originalY
            );

            button.sprite.setScale(
                button.originalScale
            );
        });

        // Hide all terminal elements
        this.elements.forEach(element => {
            element.setVisible(false);
        });

        this.isActive = false;
    }

    // Handle keyboard input
    update() {
        if (!this.isActive) return;

        if (
            Phaser.Input.Keyboard.JustDown(
                this.closeKey
            )
        ) {
            this.close();
        }
    }
}