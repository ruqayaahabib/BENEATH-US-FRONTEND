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

        // Keyboard navigation layout
        this.buttonRows = [
            [0, 1, 2, 3],
            [4, 5, 6, 7],
            [8, 9, 10]
        ];

        // Keyboard controls
        this.keys = scene.input.keyboard.addKeys({
            up: 'UP',
            down: 'DOWN',
            left: 'LEFT',
            right: 'RIGHT',

            enter: 'ENTER',
            space: 'SPACE',

            close: 'Z',
            escape: 'ESC',

            delete: 'BACKSPACE',
            reset: 'R',
            submit: 'S',

            one: 'ONE',
            two: 'TWO',
            three: 'THREE',
            four: 'FOUR',
            five: 'FIVE',
            six: 'SIX',
            seven: 'SEVEN',
            eight: 'EIGHT'
        });

        this.closeKey = this.keys.close;

        this.numberKeys = [
            this.keys.one,
            this.keys.two,
            this.keys.three,
            this.keys.four,
            this.keys.five,
            this.keys.six,
            this.keys.seven,
            this.keys.eight
        ];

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

        // Keyboard instructions
        this.controlsText = scene.add.text(
            width / 2,
            height - 43,
            '[ Arrows ] Navigate   [ Enter / Space ] Select',
            {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#b8aaa0'
            }
        ).setOrigin(0.5);

        // Closing instructions
        this.closeText = scene.add.text(
            width / 2,
            height - 22,
            '[ Z / ESC ] Close terminal',
            {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#b8aaa0'
            }
        ).setOrigin(0.5);

        // Store overlay elements
        this.elements = [
            this.background,
            this.terminalImage,
            this.controlsText,
            this.closeText
        ];

        this.elements.forEach(element => {
            element.setDepth(100);
            element.setVisible(false);
        });

        // Prevent main camera from displaying UI
        scene.cameras.main.ignore(this.elements);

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

                // Mouse hover
                button.on('pointerover', () => {
                    if (!this.isActive) return;

                    this.selectButton(index);
                });

                // Mouse click
                button.on('pointerdown', () => {
                    if (!this.isActive) return;

                    this.pressButton(index);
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

    // Highlight selected button
    selectButton(index) {
        if (!this.buttons[index]) return;

        this.selectedButton = index;

        this.buttons.forEach((button, buttonIndex) => {

            if (buttonIndex === index) {
                button.sprite.setTint(0xffddbb);
            } else {
                button.sprite.clearTint();
            }

        });
    }

    // Navigate between buttons
    navigate(direction) {
        let currentRow = 0;
        let currentColumn = 0;

        // Find selected button's row and column
        this.buttonRows.forEach((row, rowIndex) => {
            const column = row.indexOf(
                this.selectedButton
            );

            if (column !== -1) {
                currentRow = rowIndex;
                currentColumn = column;
            }
        });

        // Navigate horizontally
        if (direction === 'left') {
            currentColumn--;
        }

        if (direction === 'right') {
            currentColumn++;
        }

        // Horizontal wrap-around
        if (
            direction === 'left' ||
            direction === 'right'
        ) {
            const row = this.buttonRows[currentRow];

            currentColumn =
                (currentColumn + row.length) %
                row.length;

            this.selectButton(row[currentColumn]);
            return;
        }

        // Navigate vertically
        let targetRow = currentRow;

        if (direction === 'up') {
            targetRow--;
        }

        if (direction === 'down') {
            targetRow++;
        }

        // Vertical wrap-around
        targetRow =
            (targetRow + this.buttonRows.length) %
            this.buttonRows.length;

        // Find the closest horizontal button
        const currentX =
            this.buttons[this.selectedButton].x;

        const targetButtons =
            this.buttonRows[targetRow];

        let closestButton = targetButtons[0];
        let closestDistance = Infinity;

        targetButtons.forEach(index => {
            const distance = Math.abs(
                this.buttons[index].x - currentX
            );

            if (distance < closestDistance) {
                closestDistance = distance;
                closestButton = index;
            }
        });

        this.selectButton(closestButton);
    }

    // Shared mouse and keyboard button action
    pressButton(index) {
        if (!this.isActive) return;
        if (!this.buttons[index]) return;

        this.selectButton(index);
        this.animateButton(index);

        const button = this.buttons[index];

        // Temporary testing output
        console.log('Button pressed:', button.id);

        // Puzzle functionality will be added here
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
        sprite.setAlpha(1);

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

        // Select first button by default
        this.selectButton(0);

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

        // Hide terminal elements
        this.elements.forEach(element => {
            element.setVisible(false);
        });

        this.isActive = false;
    }

    // Handle keyboard input
    update() {
        if (!this.isActive) return;

        const justDown =
            Phaser.Input.Keyboard.JustDown;

        // Close terminal
        if (
            justDown(this.keys.close) ||
            justDown(this.keys.escape)
        ) {
            this.close();
            return;
        }

        // Arrow key navigation
        if (justDown(this.keys.left)) {
            this.navigate('left');
        }

        if (justDown(this.keys.right)) {
            this.navigate('right');
        }

        if (justDown(this.keys.up)) {
            this.navigate('up');
        }

        if (justDown(this.keys.down)) {
            this.navigate('down');
        }

        // Press selected button
        if (
            justDown(this.keys.enter) ||
            justDown(this.keys.space)
        ) {
            this.pressButton(this.selectedButton);
        }

        // Number key shortcuts
        this.numberKeys.forEach((key, index) => {
            if (justDown(key)) {
                this.pressButton(index);
            }
        });

        // DELETE shortcut
        if (justDown(this.keys.delete)) {
            this.pressButton(8);
        }

        // RESET shortcut
        if (justDown(this.keys.reset)) {
            this.pressButton(9);
        }

        // SUBMIT shortcut
        if (justDown(this.keys.submit)) {
            this.pressButton(10);
        }
    }
}