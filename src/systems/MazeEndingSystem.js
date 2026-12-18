import Phaser from 'phaser';

// The ending of the maze.
// When the player with the real key walks into the open elevator:
// 1. the doors close with them inside,
// 2. the elevator goes up (green light, arrow, floor B1 -> G), the lights die for good,
// 3. in the dark, the creature takes the player left behind,
// 4. the walkie-talkie confirms one survivor,
// 5. the ending screen shows who escaped.
// It also has the maze's Game Over screen (caught by the creature), with try again.
export default class MazeEndingSystem {
    constructor(scene) {
        this.scene = scene;
        this.isPlaying = false;         // true while the ending is running
        this.waitingForDialogue = false;

        // Inside the elevator: stand here to escape
        const e = scene.elevatorObject;
        this.insideZone = scene.add.zone(e.x + 48, e.y + 66, 60, 16);
        scene.physics.add.existing(this.insideZone, true);
        scene.uiCamera.ignore(this.insideZone);

        // Lights drawn on top of the elevator's floor display and button (used when it goes up)
        this.elevatorLights = scene.add.graphics().setDepth(e.y + 81);
        scene.uiCamera.ignore(this.elevatorLights);
    }

    // Tiny pixel letters for the elevator's floor display (3 x 5 pixels each)
    static get letters() {
        return {
            B: ['##.', '#.#', '##.', '#.#', '##.'],
            1: ['.#.', '##.', '.#.', '.#.', '###'],
            G: ['.##', '#..', '#.#', '#.#', '.##']
        };
    }

    // Draw the elevator display: floor + up arrow, and the green button
    // (positions are pixels on the 96 x 88 elevator picture)
    drawElevatorDisplay(floor, showArrow) {
        const e = this.scene.elevatorObject;
        const g = this.elevatorLights;
        const green = 0x3cff5a;

        g.clear();

        // Cover the old red numbers
        g.fillStyle(0x0a0606, 1);
        g.fillRect(e.x + 37, e.y + 5, 22, 7);

        // Floor letters, in green
        g.fillStyle(green, 1);
        [...floor].forEach((letter, index) => {
            const startX = floor.length === 1 ? 43 : 40 + index * 6;

            MazeEndingSystem.letters[letter].forEach((row, y) => {
                [...row].forEach((pixel, x) => {
                    if (pixel === '#') {
                        g.fillRect(e.x + startX + x, e.y + 6 + y, 1, 1);
                    }
                });
            });
        });

        // Up arrow
        if (showArrow) {
            ['..#..', '.###.', '#####'].forEach((row, y) => {
                [...row].forEach((pixel, x) => {
                    if (pixel === '#') {
                        g.fillRect(e.x + 52 + x, e.y + 7 + y, 1, 1);
                    }
                });
            });
        }

        // The call button next to the doors turns green
        g.fillRect(e.x + 87, e.y + 41, 3, 3);
    }

    // The elevator goes up: green light, blinking arrow, rumble, B1 -> G
    goUp() {
        const scene = this.scene;
        let arrowOn = true;

        this.drawElevatorDisplay('B1', true);

        // Blinking arrow
        this.arrowBlink = scene.time.addEvent({
            delay: 250,
            loop: true,
            callback: () => {
                arrowOn = !arrowOn;
                this.drawElevatorDisplay(this.currentFloor, arrowOn);
            }
        });
        this.currentFloor = 'B1';

        // Low rumble while it moves
        scene.cameras.main.shake(1400, 0.002);

        // Arrived at the ground floor
        scene.time.delayedCall(900, () => {
            this.currentFloor = 'G';
            this.drawElevatorDisplay('G', true);
        });

        scene.time.delayedCall(1500, () => {
            this.arrowBlink.remove();
            this.drawElevatorDisplay('G', false);
        });
    }

    // Call every frame (before the ending): is the survivor inside the elevator?
    checkForEscape() {
        const scene = this.scene;
        const survivorName = scene.panelSystem.survivor;

        if (this.isPlaying || !survivorName || !scene.elevatorOpen) {
            return;
        }

        const survivor = scene[survivorName];

        if (scene.physics.overlap(survivor, this.insideZone)) {
            this.start(survivorName);
        }
    }

    // Start the ending
    start(survivorName) {
        const scene = this.scene;

        this.isPlaying = true;
        this.survivorName = survivorName;
        this.leftBehindName = survivorName === 'player1' ? 'player2' : 'player1';

        // Nobody moves any more, and the creature stops hunting
        scene.stopPlayers();
        scene.interactionText.setVisible(false);
        scene.creatureSystem.isActive = false;
        scene.creatureSystem.blackoutTimer?.remove();
        scene.lightsFlicker = false;
        scene.lightsOut = false;

        // 1. The survivor steps all the way into the elevator,
        //    then the doors close in front of them (they disappear behind the doors)
        const e = scene.elevatorObject;
        const survivor = scene[survivorName];

        survivor.play(`${survivorName}-walk-up`, true);
        scene.tweens.add({
            targets: survivor,
            x: e.x + 48,
            y: e.y + 44,
            duration: 450,
            onComplete: () => {
                survivor.anims.stop();
                survivor.setFrame(1);                   // facing the camera
                survivor.setDepth(e.y + 66);            // behind the doors, in front of the back wall
            }
        });

        scene.time.delayedCall(700, () => {
            scene.closeElevator();
        });

        // 2. The elevator goes up with the survivor...
        scene.time.delayedCall(1500, () => {
            this.goUp();
        });

        // ...then the lights die for good
        scene.time.delayedCall(3500, () => {
            this.lightsDead = true;
        });

        // 3. In the dark, the creature takes the player left behind
        scene.time.delayedCall(4500, () => {
            const leftBehind = scene[this.leftBehindName];

            scene.cameras.main.shake(500, 0.012);
            scene.cameras.main.flash(250, 120, 0, 0);
            leftBehind.setVisible(false);
        });

        // 4. The voice confirms one survivor
        scene.time.delayedCall(6100, () => {
            scene.dialogue.start([
                'Elevator sealed.',
                'One survivor confirmed.',
                'The other signal... is gone.'
            ], 'UNKNOWN');

            this.waitingForDialogue = true;
        });
    }

    // Call every frame while the ending is running
    update() {
        const scene = this.scene;

        // Keep the lights dead (completely black)
        if (this.lightsDead) {
            scene.totalDarkness = true;
        }

        // Z = next message (same as everywhere else)
        if (scene.dialogue.isActive && Phaser.Input.Keyboard.JustDown(scene.interact1)) {
            scene.dialogue.next();
        }

        // The walkie-talkie finished talking: show the ending screen
        if (this.waitingForDialogue && !scene.dialogue.isActive) {
            this.waitingForDialogue = false;
            this.showEndingScreen();
        }
    }

    // 5. The ending screen (drawn on the UI camera, above everything)
    showEndingScreen() {
        const scene = this.scene;
        const width = scene.scale.width;
        const height = scene.scale.height;

        const survivorNumber = this.survivorName === 'player1' ? 1 : 2;
        const leftBehindNumber = survivorNumber === 1 ? 2 : 1;

        const background = scene.add.rectangle(width / 2, height / 2, width, height, 0x080808);

        const title = scene.add.text(width / 2, height / 2 - 70, 'ONE SURVIVOR', {
            fontFamily: 'monospace',
            fontSize: '52px',
            fontStyle: 'bold',
            color: '#9e2424'
        }).setOrigin(0.5);

        const escaped = scene.add.text(width / 2, height / 2 + 10, `PLAYER ${survivorNumber} ESCAPED.`, {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#d7c6b4'
        }).setOrigin(0.5);

        const lost = scene.add.text(width / 2, height / 2 + 45, `PLAYER ${leftBehindNumber} WAS NEVER FOUND.`, {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#777777'
        }).setOrigin(0.5);

        const elements = [background, title, escaped, lost];

        elements.forEach((element, index) => {
            element.setDepth(2000 + index);
            element.setAlpha(0);
        });

        // Only the UI camera draws the ending screen
        scene.cameras.main.ignore(elements);

        // Fade in one by one
        scene.tweens.add({ targets: background, alpha: 1, duration: 1500 });
        scene.tweens.add({ targets: title, alpha: 1, duration: 2000, delay: 1000 });
        scene.tweens.add({ targets: escaped, alpha: 1, duration: 1500, delay: 2800 });
        scene.tweens.add({ targets: lost, alpha: 1, duration: 1500, delay: 4000 });
    }

    // Game Over (looks the same as the team's GameOverScene) + [ Z ] TRY AGAIN.
    // Drawn on the UI camera, above everything. Try again starts the maze again.
    showGameOver(message) {
        const scene = this.scene;
        const width = scene.scale.width;
        const height = scene.scale.height;

        const background = scene.add.rectangle(width / 2, height / 2, width, height, 0x080808);

        const title = scene.add.text(width / 2, 210, 'GAME OVER', {
            fontFamily: 'monospace',
            fontSize: '52px',
            fontStyle: 'bold',
            color: '#9e2424'
        }).setOrigin(0.5);

        const subtitle = scene.add.text(width / 2, 280, message, {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#777777'
        }).setOrigin(0.5);

        const retryText = scene.add.text(width / 2, 360, '[ Z ] TRY AGAIN', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#b34b3e'
        }).setOrigin(0.5);

        const elements = [background, title, subtitle, retryText];

        elements.forEach((element, index) => {
            element.setDepth(3000 + index);
            element.setAlpha(0);
        });

        // Only the UI camera draws the Game Over screen
        scene.cameras.main.ignore(elements);

        // Fade in (same timing as the team's Game Over)
        scene.tweens.add({ targets: background, alpha: 1, duration: 1500 });
        scene.tweens.add({ targets: title, alpha: 1, duration: 2000, delay: 500 });
        scene.tweens.add({ targets: subtitle, alpha: 1, duration: 1500, delay: 2500 });

        // Try again appears last, then blinks (same as [ Z ] CONTINUE)
        let canRetry = false;

        scene.tweens.add({
            targets: retryText,
            alpha: 1,
            duration: 1000,
            delay: 4000,
            onComplete: () => {
                canRetry = true;

                scene.tweens.add({
                    targets: retryText,
                    alpha: 0.2,
                    duration: 600,
                    yoyo: true,
                    repeat: -1
                });
            }
        });

        // Z = start the maze again
        const tryAgain = () => {
            if (!canRetry) {
                return;
            }

            canRetry = false;
            scene.input.keyboard.off('keydown-Z', tryAgain);
            scene.scene.restart();
        };

        scene.input.keyboard.on('keydown-Z', tryAgain);

        scene.events.once('shutdown', () => {
            scene.input.keyboard.off('keydown-Z', tryAgain);
        });
    }
}