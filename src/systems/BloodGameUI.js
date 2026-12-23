import AudioSystem from './AudioSystem';
export default class BloodGameUI {
    constructor(scene, gameSystem, playerId) {
        this.scene = scene;
        this.gameSystem = gameSystem;
        this.playerId = playerId;

        this.isActive = false;
        this.defeatTriggered = false;
        this.elements = [];
        this.progressSegments = [];

        this.createInterface();

        this.unsubscribe = this.gameSystem.subscribe(() => {
            if (this.gameSystem.state.status === 'lost') this.triggerDefeat();
            if (this.isActive) {
                this.render();
            }
        });

        this.scene.events.once('shutdown', () => {
            this.destroy();
        });
    }

    createInterface() {
        // Terminal artwork
        this.panel = this.scene.add.image(
            384,
            256,
            'bloodTerminal'
        ).setDisplaySize(768, 512);

        this.elements.push(this.panel);

        // Subject identifier
        this.subjectText = this.createText(
            384,
            138,
            this.playerId === 'player1'
                ? 'SUBJECT 01 // CONNECTED'
                : 'SUBJECT 02 // CONNECTED',
            15
        );

        // Round number
        this.roundText = this.createText(
            329,
            212,
            '01 / 04',
            23
        );

        // Countdown
        this.timerText = this.createText(
            500,
            219,
            '01:00',
            30
        );

        // Collective contribution
        this.collectiveText = this.createText(
            560,
            254,
            '0 / 100',
            17
        ).setOrigin(1, 0.5);

        // Segmented progress bar
        this.createProgressBar();

        // Personal contribution
        this.personalText = this.createText(
            414,
            300,
            '0 UNITS',
            13
        ).setOrigin(0, 0.5);

        // Required contribution this round
        this.requirementText = this.createText(
            414,
            317,
            '10 UNITS',
            13
        ).setOrigin(0, 0.5);

        // Companion status
        this.companionText = this.createText(
            365,
            341,
            'NOT READY',
            13
        ).setOrigin(0, 0.5);

        // System message
        this.statusText = this.createText(
            384,
            365,
            'AWAITING SECOND SUBJECT...',
            12
        );

        // Donate button
        this.donateButton = this.createButton(
            278,
            428,
            180,
            37,
            0xff4933,
            () => {
                this.gameSystem.submitDecision(
                    this.playerId,
                    'donate'
                );
            }
        );

        // Transfer button
        this.transferButton = this.createButton(
            491,
            428,
            180,
            37,
            0x9cdd45,
            () => {
                this.gameSystem.submitDecision(
                    this.playerId,
                    'transfer'
                );
            }
        );

        // Continue button
        this.continueButton = this.createButton(
            384,
            428,
            380,
            42,
            0x9cdd45,
            () => {
                const view = this.gameSystem.getPlayerView(
                    this.playerId
                );

                if (view.status === 'won') {
                    this.close();
                } else {
                    this.gameSystem.nextRound();
                }
            }
        );

        this.continueText = this.createText(
            384,
            428,
            'NEXT ROUND',
            18
        );

        // Display through the UI camera only
        this.scene.cameras.main.ignore(
            this.elements
        );

        // Initially hide everything
        this.elements.forEach(element => {
            element.setDepth(200);
            element.setVisible(false);
        });

        this.setButtonEnabled(
            this.donateButton,
            false
        );

        this.setButtonEnabled(
            this.transferButton,
            false
        );

        this.setButtonEnabled(
            this.continueButton,
            false
        );
    }

    // Green CRT-style text
    createText(x, y, content, size) {
        const text = this.scene.add.text(
            x,
            y,
            content,
            {
                fontFamily: 'monospace',
                fontSize: `${size}px`,
                fontStyle: 'bold',
                color: '#a4d66b',
                align: 'center'
            }
        ).setOrigin(0.5);

        text.setShadow(
            0,
            0,
            '#76b83e',
            3,
            false,
            true
        );

        this.elements.push(text);

        return text;
    }

    // Twenty segments, each representing five units
    createProgressBar() {
        const startX = 208;
        const totalWidth = 353;
        const segmentCount = 20;
        const segmentWidth =
            totalWidth / segmentCount;

        for (let i = 0; i < segmentCount; i++) {
            const segment = this.scene.add.rectangle(
                startX + i * segmentWidth + 2,
                275,
                segmentWidth - 4,
                11,
                0x91ce4e,
                0.85
            ).setOrigin(0, 0.5);

            this.progressSegments.push(segment);
            this.elements.push(segment);
        }
    }

    updateProgressBar(current, maximum) {
        const percentage = current / maximum;

        const filledSegments = Math.floor(
            percentage * this.progressSegments.length
        );

        this.progressSegments.forEach(
            (segment, index) => {
                segment.setVisible(
                    this.isActive &&
                    index < filledSegments
                );
            }
        );
    }

    // Interactive overlay for an existing artwork button
    createButton(x, y, width, height, color, callback) {
        const overlay = this.scene.add.rectangle(
            x,
            y,
            width,
            height,
            color,
            0
        );

        const button = {
            overlay,
            color,
            enabled: false
        };

        overlay.on('pointerover', () => {
            if (button.enabled) {
                overlay.setFillStyle(
                    button.color,
                    0.18
                );
            }
        });

        overlay.on('pointerout', () => {
            this.updateButtonAppearance(button);
        });

        overlay.on('pointerdown', () => {
            if (this.scene.registry.get('isPaused') === true) {
                return;
            }

            if (!button.enabled || !this.isActive) {
                return;
            }
            AudioSystem.play(this.scene.sound, 'menuButtonClick', {
                volume: 0.25
            });
            callback();
        });

        this.elements.push(overlay);

        return button;
    }

    updateButtonAppearance(button) {
        if (button.enabled) {
            button.overlay.setFillStyle(
                button.color,
                0
            );
        } else {
            button.overlay.setFillStyle(
                0x000000,
                0.55
            );
        }
    }

    setButtonEnabled(button, enabled) {
        button.enabled = enabled;

        if (enabled) {
            button.overlay.setInteractive({
                useHandCursor: true
            });
        } else {
            button.overlay.disableInteractive();
        }

        this.updateButtonAppearance(button);
    }

    showContinueButton(label) {
        this.panel.setTexture('bloodTerminalContinue');
        this.panel.setDisplaySize(768, 512);

        this.continueButton.overlay.setVisible(true);
        this.continueText.setVisible(true);

        this.continueText.setText(label);

        this.setButtonEnabled(this.continueButton, true);
        this.setButtonEnabled(this.donateButton, false);
        this.setButtonEnabled(this.transferButton, false);

        this.donateButton.overlay.setVisible(false);
        this.transferButton.overlay.setVisible(false);
    }


    hideContinueButton() {
        this.panel.setTexture('bloodTerminal');
        this.panel.setDisplaySize(768, 512);

        this.continueButton.overlay.setVisible(false);
        this.continueText.setVisible(false);

        this.setButtonEnabled(this.continueButton, false);

        this.donateButton.overlay.setVisible(true);
        this.transferButton.overlay.setVisible(true);
    }

    // Open the blood terminal
    open() {
        if (this.isActive) {
            return;
        }

        this.isActive = true;
        this.scene.footsteps.stop();

        this.scene.heartbeat.setRate(1);
        AudioSystem.setVolume(this.scene.heartbeat, 0.15);

        if (!this.scene.heartbeat.isPlaying) {
            this.scene.heartbeat.play();
        }

        this.lastContribution = null;

        this.elements.forEach(element => {
            element.setVisible(true);
        });

        this.gameSystem.setPlayerReady(
            this.playerId
        );

        this.render();
    }

    // Close the terminal
    close() {
        this.isActive = false;
        this.scene.heartbeat.stop();
        this.scene.extractionSound.stop();

        this.elements.forEach(element => {
            element.setVisible(false);
        });

        this.setButtonEnabled(
            this.donateButton,
            false
        );

        this.setButtonEnabled(
            this.transferButton,
            false
        );

        this.setButtonEnabled(
            this.continueButton,
            false
        );
    }

    // Update dynamic terminal information
    render() {
        if (!this.isActive) {
            return;
        }

        const view = this.gameSystem.getPlayerView(
            this.playerId
        );

        if (!view) {
            return;
        }
        // Increase heartbeat intensity with personal blood loss
        const intensity = Math.min(
            1,
            Math.max(0, view.personalContribution / 60)
        );

        this.scene.heartbeat.setRate(
            1 + intensity * 0.6
        );

        AudioSystem.setVolume(
            this.scene.heartbeat,
            0.15 + intensity * 0.15
        );

        // Play extraction sound when blood is collected
        if (
            this.lastContribution !== null &&
            view.personalContribution > this.lastContribution
        ) {
            this.scene.extractionSound.stop();
            this.scene.extractionSound.play();
        }

        this.lastContribution = view.personalContribution;

        // Stop heartbeat when the trial ends
        if (view.status === 'won' || view.status === 'lost') {
            this.scene.heartbeat.stop();
        }

        // Round number
        this.roundText.setText(
            `${String(view.round).padStart(2, '0')} / ` +
            `${String(view.totalRounds).padStart(2, '0')}`
        );

        // Countdown
        const minutes = Math.floor(
            view.timeRemaining / 60
        );

        const seconds = view.timeRemaining % 60;

        this.timerText.setText(
            `${String(minutes).padStart(2, '0')}:` +
            `${String(seconds).padStart(2, '0')}`
        );

        this.timerText.setColor(
            view.timeRemaining <= 10
                ? '#ff4933'
                : '#a4d66b'
        );

        // Collective contribution
        this.collectiveText.setText(
            `${view.collectiveContribution} / ` +
            `${view.requiredContribution}`
        );

        this.updateProgressBar(
            view.collectiveContribution,
            view.requiredContribution
        );

        // Personal contribution
        this.personalText.setText(
            `${view.personalContribution} UNITS`
        );

        // Required units
        this.requirementText.setText(
            `${view.roundRequirement} UNITS`
        );

        // Companion status
        if (!view.companionReady) {
            this.companionText.setText(
                'NOT READY'
            );
        } else if (view.companionSubmitted) {
            this.companionText.setText(
                'SUBMITTED'
            );
        } else {
            this.companionText.setText(
                'CONNECTED'
            );
        }

        // Default button state
        this.hideContinueButton();

        this.setButtonEnabled(
            this.donateButton,
            false
        );

        this.setButtonEnabled(
            this.transferButton,
            false
        );

        this.statusText.setColor('#a4d66b');

        // Current challenge status
        switch (view.status) {

            case 'waiting':
                this.statusText.setText(
                    'AWAITING SECOND SUBJECT...'
                );
                break;

            case 'active':
                const canChoose =
                    view.personalDecision === null && !view.blocked;

                this.setButtonEnabled(
                    this.donateButton,
                    canChoose
                );

                this.setButtonEnabled(
                    this.transferButton,
                    canChoose
                );

                if (canChoose) {
                    this.statusText.setText(
                        'AWAITING YOUR DECISION...'
                    );
                } else {
                    this.statusText.setText(
                        view.personalDecision ? `LOCKED: ${view.personalDecision.toUpperCase()}` : 'AWAITING SERVER...'
                    );
                }

                break;

            case 'roundComplete':
                this.statusText.setText(
                    'EXTRACTION COMPLETE'
                );

                this.showContinueButton(
                    view.continued ? 'WAITING FOR COMPANION' : 'NEXT ROUND'
                );
                this.setButtonEnabled(this.continueButton, !view.continued && !view.blocked);

                break;

            case 'retry':
                this.statusText.setColor('#d9b64c');

                this.statusText.setText(
                    'NO CONTRIBUTION RECORDED'
                );

                this.showContinueButton(
                    view.continued ? 'WAITING FOR COMPANION' : 'RETRY ROUND'
                );
                this.setButtonEnabled(this.continueButton, !view.continued && !view.blocked);

                break;

            case 'won':
                this.statusText.setText(
                    'TRIAL COMPLETE'
                );

                this.companionText.setText(
                    'SURVIVED'
                );

                this.showContinueButton(
                    'CONTINUE'
                );

                break;

            case 'lost':
                this.statusText.setColor('#ff4933');

                this.statusText.setText(
                    view.failureReason === 'TIME EXPIRED'
                        ? 'TIME EXPIRED'
                        : 'EXTRACTION LIMIT EXCEEDED'
                );

                this.companionText.setText(
                    'TERMINATED'
                );
                this.triggerDefeat();
                break;
        }
    }

    triggerDefeat() {
        if (this.defeatTriggered) {
            return;
        }

        this.defeatTriggered = true;
        this.scene.heartbeat.stop();
        this.scene.footsteps.stop();

        this.scene.time.delayedCall(5000, () => {
            this.scene.cameras.cameras.forEach(camera => {
                camera.fadeOut(1500, 0, 0, 0);
            });

            this.scene.time.delayedCall(1500, () => {
                this.scene.scene.start('GameOverScene', {
                    message: 'NEITHER OF YOU MADE IT.'
                });
            });
        });
    }
    destroy() {
        this.isActive = false;

        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }

        this.elements.forEach(element => {
            element.destroy();
        });

        this.elements = [];
        this.progressSegments = [];
    }
}