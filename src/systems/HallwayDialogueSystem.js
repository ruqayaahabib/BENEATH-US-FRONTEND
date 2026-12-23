export default class HallwayDialogueSystem {
    constructor(scene, interactionLayer, mapScale, conversations = null) {
        this.scene = scene;
        this.zones = [];
        this.queue = [];
        this.isActive = false;

        // Use custom conversations or default Hallway 01 dialogue
        this.conversations = conversations ?? {
            Dialogue1: [
                {
                    speaker: 'Player 1',
                    text: 'Where the hell are we?'
                },
                {
                    speaker: 'Player 2',
                    text: 'I don’t know. Just keep moving.'
                }
            ],

            Dialogue2: [
                {
                    speaker: 'Player 1',
                    text: 'Do you remember how we got here?'
                },
                {
                    speaker: 'Player 2',
                    text: 'Nothing. Everything is blank.'
                }
            ],

            Dialogue3: [
                {
                    speaker: 'Player 2',
                    text: 'There’s another door ahead.'
                },
                {
                    speaker: 'Player 1',
                    text: 'Something tells me this isn’t over.'
                }
            ]
        };

        // Create dialogue trigger zones
        interactionLayer.objects.forEach(object => {
            if (!this.conversations[object.name]) {
                return;
            }

            const zone = scene.add.zone(
                (object.x + object.width / 2) * mapScale,
                (object.y + object.height / 2) * mapScale,
                object.width * mapScale,
                object.height * mapScale
            );

            scene.physics.add.existing(zone, true);

            this.zones.push({
                name: object.name,
                zone: zone,
                triggered: false
            });
        });

        // Dialogue background
        this.background = scene.add.rectangle(
            scene.scale.width / 2,
            scene.scale.height - 65,
            scene.scale.width - 80,
            90,
            0x080808,
            0.9
        );

        this.background.setStrokeStyle(1, 0x713333);
        this.background.setScrollFactor(0);
        this.background.setDepth(100);
        this.background.setVisible(false);

        // Speaker name
        this.speakerText = scene.add.text(
            60,
            scene.scale.height - 100,
            '',
            {
                fontSize: '14px',
                color: '#d46a6a',
                fontStyle: 'bold'
            }
        );

        this.speakerText.setScrollFactor(0);
        this.speakerText.setDepth(101);
        this.speakerText.setVisible(false);

        // Dialogue text
        this.dialogueText = scene.add.text(
            60,
            scene.scale.height - 75,
            '',
            {
                fontSize: '16px',
                color: '#eeeeee',
                wordWrap: {
                    width: scene.scale.width - 120
                }
            }
        );

        this.dialogueText.setScrollFactor(0);
        this.dialogueText.setDepth(101);
        this.dialogueText.setVisible(false);
    }

    update(player1, player2) {
        this.zones.forEach(trigger => {
            if (trigger.triggered) {
                return;
            }

            const player1Nearby = this.scene.physics.overlap(
                player1,
                trigger.zone
            );

            const player2Nearby = this.scene.physics.overlap(
                player2,
                trigger.zone
            );

            if (player1Nearby || player2Nearby) {
                trigger.triggered = true;

                this.queue.push(
                    ...this.conversations[trigger.name]
                );

                console.log(
                    'Dialogue triggered:',
                    trigger.name
                );
            }
        });

        if (!this.isActive && this.queue.length > 0) {
            this.showNextLine();
        }
    }

    showNextLine() {
        if (this.queue.length === 0) {
            this.isActive = false;
            this.lineDuration = 3500;

            this.background.setVisible(false);
            this.speakerText.setVisible(false);
            this.dialogueText.setVisible(false);

            return;
        }

        this.isActive = true;

        const line = this.queue.shift();

        this.background.setVisible(true);

        this.speakerText
            .setText(line.speaker)
            .setVisible(true);

        this.dialogueText
            .setText(line.text)
            .setVisible(true);

        // Automatically advance dialogue
        this.scene.time.delayedCall(this.lineDuration, () => {
            this.showNextLine();
        });
    }
}