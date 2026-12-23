import Phaser from 'phaser';
import socket from '../services/socket';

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

        this.isSubmitting = false;
        this.isDestroyed = false;

        // Button definitions
        this.buttonDefinitions = [
            { id: 'triangle', symbol: '△', x: 474, y: 594, width: 176, height: 108 },
            { id: 'sun', symbol: '☀', x: 671, y: 594, width: 176, height: 108 },
            { id: 'crucifix', symbol: '†', x: 865, y: 594, width: 176, height: 108 },
            { id: 'diamond', symbol: '◇', x: 1065, y: 594, width: 176, height: 108 },

            { id: 'circleCross', symbol: '⊕', x: 474, y: 720, width: 176, height: 112 },
            { id: 'cross', symbol: '✕', x: 671, y: 720, width: 176, height: 112 },
            { id: 'skull', symbol: '☠', x: 865, y: 720, width: 176, height: 112 },
            { id: 'crescent', symbol: '☾', x: 1065, y: 720, width: 176, height: 112 },

            { id: 'delete', x: 492, y: 850, width: 254, height: 94 },
            { id: 'reset', x: 768, y: 850, width: 254, height: 94 },
            { id: 'submit', x: 1042, y: 850, width: 254, height: 94 }
        ];

        // Slot positions relative to terminal artwork
        this.slotPositions = [
            { x: 444, y: 442 },
            { x: 574, y: 442 },
            { x: 704, y: 442 },
            { x: 834, y: 442 },
            { x: 964, y: 442 },
            { x: 1093, y: 442 }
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

        // Create interaction zone
        this.zone = scene.add.zone(
            object.x + object.width / 2,
            object.y + object.height / 2,
            object.width,
            object.height
        );

        scene.physics.add.existing(this.zone, true);
        scene.uiCamera.ignore(this.zone);

        this.createOverlay();
        // Listen for shared puzzle completion
        this.handlePuzzleSolved = () => {
            if (!this.isSolved && !this.isDestroyed) {
                this.accessGranted();
            }
        };

        socket.on(
            'graveyard:solved',
            this.handlePuzzleSolved
        );

        // Retrieve existing puzzle progress
        socket.timeout(5000).emit(
            'graveyard:get-state',
            (error, data) => {
                if (!error && data?.isSolved) {
                    this.handlePuzzleSolved();
                }
            }
        );

        // Clean up when leaving the room
        scene.events.once('shutdown', () => {
            this.isDestroyed = true;

            socket.off(
                'graveyard:solved',
                this.handlePuzzleSolved
            );
        });
    }

    // Convert artwork coordinates to screen coordinates
    getImagePosition(x, y) {
        const bounds = this.terminalImage.getBounds();
        const scale = this.terminalImage.scaleX;

        return {
            x: bounds.x + x * scale,
            y: bounds.y + y * scale
        };
    }

    // Register terminal UI elements
    registerElement(element, depth = 100) {
        element.setDepth(depth);
        element.setVisible(false);

        this.elements.push(element);

        this.scene.cameras.main.ignore(element);

        return element;
    }

    // Create terminal interface
    createOverlay() {
        const scene = this.scene;
        const width = scene.scale.width;
        const height = scene.scale.height;

        // Dark background
        this.background = this.registerElement(
            scene.add.rectangle(
                width / 2,
                height / 2,
                width,
                height,
                0x000000,
                0.85
            )
        );

        // Terminal artwork
        this.terminalImage = this.registerElement(
            scene.add.image(
                width / 2,
                height / 2,
                'terminalPanel',
                '__BASE' // the whole panel (not a button frame)
            )
        );

        const scale = Math.min(
            width * 0.90 / this.terminalImage.width,
            height * 0.85 / this.terminalImage.height
        );

        this.terminalImage.setScale(scale);

        // Keyboard instructions
        this.controlsText = this.registerElement(
            scene.add.text(
                width / 2,
                height - 43,
                '[ Arrows ] Navigate   [ Enter / Space ] Select',
                {
                    fontFamily: 'monospace',
                    fontSize: '13px',
                    color: '#b8aaa0'
                }
            ).setOrigin(0.5)
        );

        // Closing instructions
        this.closeText = this.registerElement(
            scene.add.text(
                width / 2,
                height - 22,
                '[ Z / ESC ] Close terminal',
                {
                    fontFamily: 'monospace',
                    fontSize: '13px',
                    color: '#b8aaa0'
                }
            ).setOrigin(0.5)
        );

        this.createButtons();
        this.createSlots();
        this.createStatusDisplay();
    }

    // Create interactive buttons
    createButtons() {
        const scene = this.scene;
        const texture = scene.textures.get('terminalPanel');
        const scale = this.terminalImage.scaleX;

        this.buttonDefinitions.forEach((definition, index) => {
            const frameName = `terminal-button-${definition.id}`;

            // Extract button texture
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

            const position = this.getImagePosition(
                definition.x,
                definition.y
            );

            const button = scene.add.image(
                position.x,
                position.y,
                'terminalPanel',
                frameName
            );

            button.setScale(scale);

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

            this.buttons.push({
                ...definition,
                sprite: button,
                originalX: position.x,
                originalY: position.y,
                originalScale: scale
            });

            this.registerElement(button, 101);
        });
    }

    // Create six symbol display slots
    createSlots() {
        const scene = this.scene;
        const scale = this.terminalImage.scaleX;

        this.slotPositions.forEach(position => {
            const screenPosition = this.getImagePosition(
                position.x,
                position.y
            );

            const slotText = scene.add.text(
                screenPosition.x,
                screenPosition.y,
                '',
                {
                    fontFamily: 'Arial, sans-serif',
                    fontSize: `${Math.round(78 * scale)}px`,
                    color: '#a8e66c',
                    fontStyle: 'bold'
                }
            ).setOrigin(0.5);

            // Green illuminated effect
            slotText.setShadow(
                0,
                0,
                '#79ff36',
                8,
                false,
                true
            );

            this.slotTexts.push(slotText);

            this.registerElement(slotText, 103);
        });
    }

    // Create terminal status display
    createStatusDisplay() {
        const scene = this.scene;
        const scale = this.terminalImage.scaleX;

        const position = this.getImagePosition(768, 288);

        // Cover the original static status message
        this.statusBackground = this.registerElement(
            scene.add.rectangle(
                position.x,
                position.y,
                540 * scale,
                48 * scale,
                0x10190d
            ),
            102
        );

        this.statusText = scene.add.text(
            position.x,
            position.y,
            'ENTER SYMBOL SEQUENCE',
            {
                fontFamily: 'monospace',
                fontSize: `${Math.round(30 * scale)}px`,
                color: '#a8e66c',
                fontStyle: 'bold'
            }
        ).setOrigin(0.5);

        this.statusText.setShadow(
            0,
            0,
            '#79ff36',
            5,
            false,
            true
        );

        this.registerElement(this.statusText, 103);
    }

    // Update terminal status message
    setStatus(message, color = '#a8e66c') {
        this.statusText.setText(message);
        this.statusText.setColor(color);

        this.statusText.setShadow(
            0,
            0,
            color,
            5,
            false,
            true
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

        this.buttonRows.forEach((row, rowIndex) => {
            const column = row.indexOf(this.selectedButton);

            if (column !== -1) {
                currentRow = rowIndex;
                currentColumn = column;
            }
        });

        // Horizontal navigation
        if (direction === 'left') {
            currentColumn--;
        }

        if (direction === 'right') {
            currentColumn++;
        }

        if (
            direction === 'left' ||
            direction === 'right'
        ) {
            const row = this.buttonRows[currentRow];

            currentColumn =
                (currentColumn + row.length) % row.length;

            this.selectButton(row[currentColumn]);
            return;
        }

        // Vertical navigation
        let targetRow = currentRow;

        if (direction === 'up') {
            targetRow--;
        }

        if (direction === 'down') {
            targetRow++;
        }

        targetRow =
            (targetRow + this.buttonRows.length) %
            this.buttonRows.length;

        const currentX = this.buttons[this.selectedButton].x;

        const targetButtons = this.buttonRows[targetRow];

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

    // Shared mouse and keyboard action
    pressButton(index) {
        if (!this.isActive) return;
        if (!this.buttons[index]) return;

        // Lock puzzle after successful submission
        if (this.isSolved || this.isSubmitting) return;
        this.selectButton(index);
        this.animateButton(index);

        const button = this.buttons[index];

        switch (button.id) {
            case 'delete':
                this.deleteSymbol();
                break;

            case 'reset':
                this.resetSequence();
                break;

            case 'submit':
                this.submitSequence();
                break;

            default:
                this.addSymbol(button.id);
                break;
        }
    }

    // Add symbol to sequence
    addSymbol(symbolId) {
        if (this.selectedSymbols.length >= this.maxSymbols) {
            this.setStatus(
                'SEQUENCE FULL',
                '#e4bd65'
            );

            return;
        }

        this.selectedSymbols.push(symbolId);

        this.updateSlots();

        this.setStatus(
            `SYMBOLS ENTERED: ${this.selectedSymbols.length}/6`
        );
    }

    // Delete last symbol
    deleteSymbol() {
        this.selectedSymbols.pop();

        this.updateSlots();

        this.setStatus(
            `SYMBOLS ENTERED: ${this.selectedSymbols.length}/6`
        );
    }

    // Reset all symbols
    resetSequence() {
        this.selectedSymbols = [];

        this.updateSlots();

        this.setStatus('ENTER SYMBOL SEQUENCE');
    }

    // Display selected symbols
    updateSlots() {
        this.slotTexts.forEach((slotText, index) => {
            const symbolId = this.selectedSymbols[index];

            const definition = this.buttonDefinitions.find(
                button => button.id === symbolId
            );

            slotText.setText(
                definition ? definition.symbol : ''
            );

            slotText.setColor('#a8e66c');
        });
    }

    // Validate submitted sequence
    submitSequence() {
        if (this.isSolved || this.isSubmitting) {
            return;
        }

        // Require all six symbols
        if (this.selectedSymbols.length !== this.maxSymbols) {
            this.setStatus(
                'INCOMPLETE SEQUENCE',
                '#e4bd65'
            );

            this.flashStatus();

            return;
        }

        if (!socket.connected) {
            this.setStatus(
                'CONNECTION LOST',
                '#ff4141'
            );

            return;
        }

        this.isSubmitting = true;

        this.setStatus(
            'VALIDATING SEQUENCE...',
            '#e4bd65'
        );

        // Submit sequence to the backend
        socket.timeout(5000).emit(
            'graveyard:submit',
            [...this.selectedSymbols],
            (error, response) => {
                this.isSubmitting = false;

                if (this.isDestroyed || this.isSolved) {
                    return;
                }

                if (error) {
                    this.setStatus(
                        'CONNECTION ERROR',
                        '#ff4141'
                    );

                    return;
                }

                if (response?.success) {
                    this.handlePuzzleSolved();
                } else {
                    this.accessDenied();
                }
            }
        );
    }

    // Correct answer
    accessGranted() {
        this.isSolved = true;

        this.setStatus(
            'ACCESS GRANTED',
            '#79ff36'
        );

        this.slotTexts.forEach(slot => {
            slot.setColor('#79ff36');
        });

        this.flashStatus();

        console.log('Terminal puzzle solved');

        // Notify GameScene for future door unlocking
        this.scene.events.emit('terminalSolved');
    }

    // Incorrect answer
    accessDenied() {
        this.setStatus(
            'ACCESS DENIED',
            '#ff4141'
        );

        this.slotTexts.forEach(slot => {
            slot.setColor('#ff4141');
        });

        this.flashStatus();

        console.log('Incorrect terminal sequence');
    }

    // Flickering status feedback
    flashStatus() {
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

    // Physical button press animation
    animateButton(index) {
        const button = this.buttons[index];

        if (!button) return;

        const sprite = button.sprite;

        this.scene.tweens.killTweensOf(sprite);

        sprite.setPosition(
            button.originalX,
            button.originalY
        );

        sprite.setScale(button.originalScale);
        sprite.setAlpha(1);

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

                sprite.setScale(button.originalScale);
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

        this.selectButton(0);

        // Preserve existing puzzle progress
        if (this.isSolved) {
            this.setStatus(
                'ACCESS GRANTED',
                '#79ff36'
            );
        }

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

        this.buttons.forEach(button => {
            button.sprite.clearTint();

            button.sprite.setPosition(
                button.originalX,
                button.originalY
            );

            button.sprite.setScale(button.originalScale);
        });

        this.elements.forEach(element => {
            element.setVisible(false);
        });

        this.isActive = false;
    }

    // Handle keyboard input
    update() {
        if (!this.isActive) return;

        const justDown = Phaser.Input.Keyboard.JustDown;

        // Close terminal
        if (
            justDown(this.keys.close) ||
            justDown(this.keys.escape)
        ) {
            this.close();
            return;
        }

        // Arrow navigation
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

        // Number shortcuts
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