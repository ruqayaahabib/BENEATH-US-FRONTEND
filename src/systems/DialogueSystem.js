
export default class DialogueSystem {
    constructor(scene) {
        this.scene = scene;

        // Dialogue states
        this.isActive = false;
        this.isTyping = false;

        // Typewriter variables
        this.fullMessage = '';
        this.currentIndex = 0;
        this.typingEvent = null;

        // Dialogue pages
        this.messages = [];
        this.pageIndex = 0;

        // Dialogue background
        this.box = scene.add.rectangle(
            384, 420,
            700, 150,
            0x100b0a
        );

        this.box.setStrokeStyle(2, 0x6e2926);

        // Decorative red corners
        this.corners = scene.add.graphics();

        this.corners.lineStyle(4, 0xb34b3e);

        // Top left
        this.corners.lineBetween(34, 345, 64, 345);
        this.corners.lineBetween(34, 345, 34, 375);

        // Top right
        this.corners.lineBetween(704, 345, 734, 345);
        this.corners.lineBetween(734, 345, 734, 375);

        // Bottom left
        this.corners.lineBetween(34, 495, 64, 495);
        this.corners.lineBetween(34, 465, 34, 495);

        // Bottom right
        this.corners.lineBetween(704, 495, 734, 495);
        this.corners.lineBetween(734, 465, 734, 495);

        // Portrait background
        this.portraitBox = scene.add.rectangle(
            105, 420,
            110, 120,
            0x201817
        );

        this.portraitBox.setStrokeStyle(1, 0x6e2926);

        // Temporary portrait placeholder
        this.portrait = scene.add.text(105, 420, '?', {
            fontFamily: 'monospace',
            fontSize: '60px',
            color: '#6e2926'
        });

        this.portrait.setOrigin(0.5);

        // Speaker name
        this.speakerName = scene.add.text(
            180, 360,
            'UNKNOWN',
            {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#b34b3e',
                fontStyle: 'bold'
            }
        );

        // Separator
        this.separator = scene.add.rectangle(
            450, 383,
            540, 1,
            0x6e2926
        );

        // Main dialogue text
        this.text = scene.add.text(180, 395, '', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#d7c6b4',
            lineSpacing: 6,
            wordWrap: { width: 530 }
        });

        // Continue indicator
        this.continueText = scene.add.text(
            715, 478,
            '[ Z ] CONTINUE',
            {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#b34b3e'
            }
        );

        this.continueText.setOrigin(1, 0.5);

        // Group all dialogue elements
        this.elements = [
            this.box,
            this.corners,
            this.portraitBox,
            this.portrait,
            this.speakerName,
            this.separator,
            this.text,
            this.continueText
        ];

        // Set depth and hide initially
        this.elements.forEach((element, index) => {
            element.setDepth(100 + index);
            element.setVisible(false);
        });

        // Blinking continue indicator
        this.blinkTween = scene.tweens.add({
            targets: this.continueText,
            alpha: 0.2,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
    }

    // Start dialogue sequence
    start(messages, speaker = 'UNKNOWN') {
        if (messages.length === 0) {
            return;
        }

        this.messages = messages;
        this.pageIndex = 0;

        this.speakerName.setText(speaker);

        this.show(this.messages[this.pageIndex]);
    }

    // Display dialogue page
    show(message) {
        if (this.typingEvent) {
            this.typingEvent.remove();
            this.typingEvent = null;
        }

        this.isActive = true;
        this.isTyping = message.length > 0;

        this.fullMessage = message;
        this.currentIndex = 0;

        // Show dialogue elements
        this.elements.forEach(element => {
            element.setVisible(true);
        });

        this.continueText.setVisible(false);
        this.text.setText('');

        if (!this.isTyping) {
            this.continueText.setVisible(true);
            return;
        }

        // Typewriter effect
        this.typingEvent = this.scene.time.addEvent({
            delay: 35,
            repeat: message.length - 1,

            callback: () => {
                this.currentIndex++;

                this.text.setText(
                    message.substring(0, this.currentIndex)
                );

                if (this.currentIndex === message.length) {
                    this.isTyping = false;
                    this.typingEvent = null;

                    this.continueText.setVisible(true);
                }
            }
        });
    }

    // Advance dialogue
    next() {
        if (!this.isActive) {
            return;
        }

        if (this.isTyping) {
            this.finishTyping();
            return;
        }

        this.pageIndex++;

        if (this.pageIndex < this.messages.length) {
            this.show(this.messages[this.pageIndex]);
        } else {
            this.hide();
        }
    }

    // Skip typing animation
    finishTyping() {
        if (this.typingEvent) {
            this.typingEvent.remove();
            this.typingEvent = null;
        }

        this.currentIndex = this.fullMessage.length;
        this.text.setText(this.fullMessage);

        this.isTyping = false;

        this.continueText.setVisible(true);
    }

    // Close dialogue
    hide() {
        if (this.typingEvent) {
            this.typingEvent.remove();
            this.typingEvent = null;
        }

        this.isActive = false;
        this.isTyping = false;

        this.elements.forEach(element => {
            element.setVisible(false);
        });
    }
}
