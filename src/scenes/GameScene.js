import Phaser from 'phaser';
import DialogueSystem from '../systems/DialogueSystem';
import GraveSystem from '../systems/GraveSystem';
import TerminalSystem from '../systems/TerminalSystem';
import DoorSystem from '../systems/DoorSystem';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        // Grave inspection images
        for (let i = 1; i <= 4; i++) {
            this.load.image(
                `grave${i}`,
                `/assets/puzzles/room01/graves/grave${i}_closeup.png`
            );
        }

        // Security terminal
        this.load.image(
            'terminalPanel',
            '/assets/puzzles/room01/terminal/terminal_panel.png'
        );

        // Room background
        this.load.image(
            'graveyardHD',
            '/assets/maps/Graveyard_High_Resolution.png'
        );

        // Player spritesheets
        this.load.spritesheet(
            'player1',
            '/assets/characters/player-1.png',
            {
                frameWidth: 48,
                frameHeight: 48
            }
        );

        this.load.spritesheet(
            'player2',
            '/assets/characters/player-2.png',
            {
                frameWidth: 48,
                frameHeight: 48
            }
        );

        // Tilemap
        this.load.image(
            'graveyardTiles',
            '/assets/tilesets/room_tiles.png'
        );

        this.load.tilemapTiledJSON(
            'graveyardMap',
            '/assets/maps/graveyard-v2.json'
        );
    }

    create() {
        this.isTransitioning = false;
        // Mandatory exploration
        this.investigatedObjects = new Set();

        this.requiredObjects = [
            'TV',
            'Grave1',
            'Grave2',
            'Grave3',
            'Grave4'
        ];

        this.currentInteraction = null;

        // Create tilemap
        const map = this.make.tilemap({
            key: 'graveyardMap'
        });

        map.addTilesetImage(
            'Graveyard',
            'graveyardTiles'
        );

        // Display room background
        this.add.image(0, 0, 'graveyardHD')
            .setOrigin(0, 0)
            .setDisplaySize(
                map.widthInPixels,
                map.heightInPixels
            );

        // Create Player 1
        this.player1 = this.physics.add.sprite(
            350,
            300,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setDepth(2);

        // Create Player 2
        this.player2 = this.physics.add.sprite(
            450,
            300,
            'player2',
            1
        );

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);
        this.player2.setDepth(2);

        // Player 1 animations
        this.anims.create({
            key: 'player1-walk-down',
            frames: this.anims.generateFrameNumbers(
                'player1',
                { frames: [1, 0, 1, 2] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player1-walk-left',
            frames: this.anims.generateFrameNumbers(
                'player1',
                { frames: [4, 3, 4, 5] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player1-walk-right',
            frames: this.anims.generateFrameNumbers(
                'player1',
                { frames: [7, 6, 7, 8] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player1-walk-up',
            frames: this.anims.generateFrameNumbers(
                'player1',
                { frames: [10, 9, 10, 11] }
            ),
            frameRate: 8,
            repeat: -1
        });

        // Player 2 animations
        this.anims.create({
            key: 'player2-walk-down',
            frames: this.anims.generateFrameNumbers(
                'player2',
                { frames: [1, 0, 1, 2] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player2-walk-left',
            frames: this.anims.generateFrameNumbers(
                'player2',
                { frames: [4, 3, 4, 5] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player2-walk-right',
            frames: this.anims.generateFrameNumbers(
                'player2',
                { frames: [7, 6, 7, 8] }
            ),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'player2-walk-up',
            frames: this.anims.generateFrameNumbers(
                'player2',
                { frames: [10, 9, 10, 11] }
            ),
            frameRate: 8,
            repeat: -1
        });

        // Keyboard controls
        this.cursors =
            this.input.keyboard.createCursorKeys();

        this.wasd = this.input.keyboard.addKeys({
            up: 'W',
            down: 'S',
            left: 'A',
            right: 'D'
        });

        this.interact1 =
            this.input.keyboard.addKey('Z');

        // World boundaries
        this.physics.world.setBounds(
            0,
            0,
            map.widthInPixels,
            map.heightInPixels
        );

        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        // Main camera
        this.cameras.main.setZoom(2);

        this.cameras.main.startFollow(
            this.player1
        );

        this.cameras.main.setBounds(
            0,
            0,
            map.widthInPixels,
            map.heightInPixels
        );

        // Map collisions
        const collisionLayer = map.getObjectLayer(
            'Collision (approximate)'
        );

        console.log(
            'Total collisions:',
            collisionLayer.objects.length
        );

        collisionLayer.objects.forEach(object => {
            const wall = this.add.rectangle(
                object.x + object.width / 2,
                object.y + object.height / 2,
                object.width,
                object.height
            );

            this.physics.add.existing(wall, true);

            this.physics.add.collider(
                this.player1,
                wall
            );

            this.physics.add.collider(
                this.player2,
                wall
            );
        });

        // Interaction objects
        const interactionLayer =
            map.getObjectLayer('Interactions');

        console.log(
            'Interaction objects:',
            interactionLayer.objects.map(
                object => object.name
            )
        );

        // TV interaction zone
        const tv = interactionLayer.objects.find(
            object => object.name === 'TV'
        );

        this.tvZone = this.add.zone(
            tv.x + tv.width / 2,
            tv.y + tv.height / 2,
            tv.width + 30,
            tv.height + 30
        );

        this.physics.add.existing(
            this.tvZone,
            true
        );

        // Interaction prompt
        this.interactionText = this.add.text(
            0,
            0,
            'Press Z to interact',
            {
                fontSize: '10px',
                color: '#ffffff',
                backgroundColor: '#000000',
                padding: {
                    x: 5,
                    y: 3
                }
            }
        );

        this.interactionText.setOrigin(0.5);
        this.interactionText.setDepth(10);
        this.interactionText.setVisible(false);

        // UI camera
        this.uiCamera = this.cameras.add(
            0,
            0,
            this.scale.width,
            this.scale.height
        );

        this.uiCamera.setZoom(1);
        this.uiCamera.ignore(this.children.list);

        // Dialogue system
        this.dialogue = new DialogueSystem(this);

        this.cameras.main.ignore(
            this.dialogue.elements
        );

        // Grave inspection system
        this.graveSystem = new GraveSystem(
            this,
            interactionLayer
        );

        // Security terminal system
        this.terminalSystem = new TerminalSystem(
            this,
            interactionLayer
        );

        // Exit detection system
        this.doorSystem = new DoorSystem(
            this,
            collisionLayer
        );
    }

    update() {
        // Prevent movement during scene transition
        if (this.isTransitioning) {
            return;
        }

        // Terminal is active
        if (this.terminalSystem.isActive) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.terminalSystem.update();

            return;
        }

        // Grave inspection is active
        // Grave inspection is active
        if (this.graveSystem.isActive) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.graveSystem.update();

            // Register investigation when inspection closes
            if (!this.graveSystem.isActive) {
                this.completeInvestigation();
            }

            return;
        }

        // Dialogue is active
        // Dialogue is active
        if (this.dialogue.isActive) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            if (
                Phaser.Input.Keyboard.JustDown(
                    this.interact1
                )
            ) {
                this.dialogue.next();

                if (!this.dialogue.isActive) {
                    this.completeInvestigation();
                }
            }

            return;
        }

        const speed = 100;

        this.player1.setVelocity(0);
        this.player2.setVelocity(0);

        // Player 1 movement
        if (this.cursors.left.isDown) {
            this.player1.setVelocityX(-speed);

            this.player1.anims.play(
                'player1-walk-left',
                true
            );

        } else if (this.cursors.right.isDown) {
            this.player1.setVelocityX(speed);

            this.player1.anims.play(
                'player1-walk-right',
                true
            );

        } else if (this.cursors.up.isDown) {
            this.player1.setVelocityY(-speed);

            this.player1.anims.play(
                'player1-walk-up',
                true
            );

        } else if (this.cursors.down.isDown) {
            this.player1.setVelocityY(speed);

            this.player1.anims.play(
                'player1-walk-down',
                true
            );

        } else {
            this.player1.anims.stop();
        }

        // Player 2 movement
        if (this.wasd.left.isDown) {
            this.player2.setVelocityX(-speed);

            this.player2.anims.play(
                'player2-walk-left',
                true
            );

        } else if (this.wasd.right.isDown) {
            this.player2.setVelocityX(speed);

            this.player2.anims.play(
                'player2-walk-right',
                true
            );

        } else if (this.wasd.up.isDown) {
            this.player2.setVelocityY(-speed);

            this.player2.anims.play(
                'player2-walk-up',
                true
            );

        } else if (this.wasd.down.isDown) {
            this.player2.setVelocityY(speed);

            this.player2.anims.play(
                'player2-walk-down',
                true
            );

        } else {
            this.player2.anims.stop();
        }

        // Automatically transition when both players
        // reach the unlocked exit
        if (
            this.doorSystem.canExit(
                this.player1,
                this.player2
            )
        ) {
            this.transitionToHallway();

            return;
        }

        // Detect nearby interaction objects
        const nearTV = this.physics.overlap(
            this.player1,
            this.tvZone
        );

        const pressedZ =
            Phaser.Input.Keyboard.JustDown(
                this.interact1
            );

        const nearbyGrave =
            this.graveSystem.getNearbyGrave(
                this.player1
            );

        const nearTerminal =
            this.terminalSystem.isNearby(
                this.player1
            );

        // Display interaction prompt
        this.interactionText.setVisible(
            nearTV ||
            Boolean(nearbyGrave) ||
            nearTerminal
        );

        this.interactionText.setPosition(
            this.player1.x,
            this.player1.y - 30
        );

        if (nearTerminal) {
            this.interactionText.setText(
                '[ Z ] Access terminal'
            );

        } else if (nearbyGrave) {
            this.interactionText.setText(
                '[ Z ] Inspect grave'
            );

        } else {
            this.interactionText.setText(
                '[ Z ] Interact'
            );
        }

        // Open terminal
        // Open terminal
        if (nearTerminal && pressedZ) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            if (!this.canAccessTerminal()) {
                this.currentInteraction = null;

                this.dialogue.start([
                    "We should investigate the room first.",
                    "There might be something we're missing."
                ], 'PLAYER 1');

                return;
            }

            this.terminalSystem.open();

            return;
        }

        // Open grave inspection
        // Open grave inspection
if (nearbyGrave && pressedZ) {
    this.stopPlayers();

    this.interactionText.setVisible(false);

    // Track the current grave
    this.currentInteraction = `Grave${nearbyGrave.id}`;

    this.graveSystem.open(nearbyGrave);

    return;
}

        // Start TV dialogue
        if (nearTV && pressedZ) {
            this.stopPlayers();

            this.interactionText.setVisible(false);
            this.currentInteraction = 'TV';
            this.dialogue.start([
                'You were not brought here by accident.',
                'Every room has a purpose.',
                'Every choice has a consequence.',
                'Find your way out... together.'
            ], 'UNKNOWN');
        }
    }
    // Register completed investigation
    completeInvestigation() {
        if (
            this.requiredObjects.includes(
                this.currentInteraction
            )
        ) {
            this.investigatedObjects.add(
                this.currentInteraction
            );

            console.log(
                `Investigation progress: ${this.investigatedObjects.size}/${this.requiredObjects.length}`
            );
        }

        this.currentInteraction = null;
    }

    // Check terminal eligibility
    canAccessTerminal() {
        return this.requiredObjects.every(
            object => this.investigatedObjects.has(object)
        );
    }
    // Stop both players
    stopPlayers() {
        this.player1.setVelocity(0);
        this.player2.setVelocity(0);

        this.player1.anims.stop();
        this.player2.anims.stop();
    }

    // Transition from Room 01 to Hallway 01
    transitionToHallway() {
        if (this.isTransitioning) {
            return;
        }

        this.isTransitioning = true;

        this.stopPlayers();

        this.interactionText.setVisible(false);

        console.log(
            'Both players reached the exit'
        );

        // Load hallway when fade finishes
        this.cameras.main.once(
            'camerafadeoutcomplete',
            () => {
                this.scene.start('Hallway01Scene');
            }
        );

        // Fade to black
        this.cameras.main.fadeOut(
            1000,
            0,
            0,
            0
        );
    }
}