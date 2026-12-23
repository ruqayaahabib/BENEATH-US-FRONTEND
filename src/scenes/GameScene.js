import Phaser from 'phaser';
import DialogueSystem from '../systems/DialogueSystem';
import RoomTimerSystem from '../systems/RoomTimerSystem';
import GraveSystem from '../systems/GraveSystem';
import TerminalSystem from '../systems/TerminalSystem';
import DoorSystem from '../systems/DoorSystem';
import MultiplayerSystem from '../systems/MultiplayerSystem';
import PauseSystem from '../systems/PauseSystem';
import HallwayDialogueSystem from '../systems/HallwayDialogueSystem';
import socket from '../services/socket';
import AudioSystem from '../systems/AudioSystem';


export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        this.load.audio(
            'doorOpenSound',
            '/assets/audio/sfx/door-open.wav'
        );
        this.load.audio(
            'footsteps',
            '/assets/audio/sfx/footsteps.wav'
        );
        this.load.audio(
            'graveyardAmbience',
            '/assets/audio/ambience/graveyard-ambience.mp3'
        );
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
        this.footsteps = AudioSystem.add(this.sound, 'footsteps', {
            loop: true,
            volume: 0.2
        });
        this.isTransitioning = false;
        
        this.graveyardAmbience = AudioSystem.add(this.sound, 'graveyardAmbience', {
            loop: true,
            volume: 0.15
        });
        this.events.once('shutdown', () => {
            this.graveyardAmbience.stop();
            this.graveyardAmbience.destroy();

            this.footsteps.stop();
            this.footsteps.destroy();
        });

        this.graveyardAmbience.play();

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
            200,
            250,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setDepth(2);

        this.player2 = this.physics.add.sprite(
            150,
            250,
            'player2',
            1
        );

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);
        this.player2.setDepth(2);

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

        this.physics.world.setBounds(
            0,
            0,
            map.widthInPixels,
            map.heightInPixels
        );

        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        this.playerRole = this.registry.get('playerRole');

        this.localPlayer = this.playerRole === 'player1'
            ? this.player1
            : this.player2;

        this.remotePlayer = this.playerRole === 'player1'
            ? this.player2
            : this.player1;

        this.cameras.main.setZoom(2);

        this.cameras.main.startFollow(
            this.localPlayer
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

        // Room timer (3 minutes): starts after the TV and all 4 graves have been seen (by either player)
        this.roomTimer = new RoomTimerSystem(this, [
            'Tick... tock.',
            "Three minutes. That's all you get.",
            'Time starts... now.'
        ]);

        this.graveSystem = new GraveSystem(
            this,
            interactionLayer
        );

        this.terminalSystem = new TerminalSystem(
            this,
            interactionLayer
        );

        this.doorSystem = new DoorSystem(
            this,
            collisionLayer
        );

        this.multiplayerSystem = new MultiplayerSystem(this);
        this.pauseSystem = new PauseSystem(this);
        // Opening sequence
        const opening = this.registry.get('session')?.opening;

        this.isOpening = Boolean(
            opening && (!opening.player1 || !opening.player2)
        );

        this.openingStarted = false;
        this.openingReported = false;

        if (this.isOpening && !opening[this.playerRole]) {

            this.openingDialogue = new HallwayDialogueSystem(
                this,
                { objects: [] },
                1,
                {}
            );
            this.openingDialogue.lineDuration = 2000;

            this.cameras.main.ignore([
                this.openingDialogue.background,
                this.openingDialogue.speakerText,
                this.openingDialogue.dialogueText
            ]);

            this.cameras.main.fadeIn(2000, 0, 0, 0);

            this.cameras.main.once(
                'camerafadeincomplete',
                () => {
                    this.openingDialogue.queue.push(
                        {
                            speaker: 'Player 1',
                            text: 'Ugh... my head.'
                        },
                        {
                            speaker: 'Player 2',
                            text: 'Hey! Are you okay?'
                        },
                        {
                            speaker: 'Player 1',
                            text: 'Where the hell are we?'
                        },
                        {
                            speaker: 'Player 2',
                            text: 'I don’t know. I just woke up here.'
                        },
                        {
                            speaker: 'Player 1',
                            text: 'What’s the last thing you remember?'
                        },
                        {
                            speaker: 'Player 2',
                            text: 'Someone was behind us... then everything went black.'
                        },
                        {
                            speaker: 'Player 1',
                            text: 'Shit. We need to get out of here.'
                        },
                        {
                            speaker: 'Player 2',
                            text: 'Wait... look at that TV.'
                        }
                    );

                    this.openingDialogue.showNextLine();
                    this.openingStarted = true;
                }
            );
        }
    }

    update(time) {
        // Prevent movement during scene transition
        if (this.isTransitioning) {
            this.footsteps.stop();
            return;
        }
        this.multiplayerSystem.update(time);

        if (this.pauseSystem.update()) {
            this.footsteps.stop();
            return;
        }

        if (this.isOpening) {
            this.stopPlayers();
            this.footsteps.stop();
            this.interactionText.setVisible(false);

            const opening = this.registry.get('session')?.opening;

            if (
                this.openingStarted &&
                !this.openingDialogue?.isActive &&
                !this.openingReported &&
                socket.connected
            ) {
                this.openingReported = true;

                socket.timeout(5000).emit(
                    'opening:done',
                    {},
                    (error, response) => {
                        if (error || !response?.success) {
                            this.openingReported = false;
                        }
                    }
                );
            }

            if (
                opening?.player1 &&
                opening?.player2
            ) {
                this.isOpening = false;
            }

            return;
        }

        if (this.terminalSystem.isActive) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.terminalSystem.update();

            return;
        }

        // Grave inspection is active
        if (this.graveSystem.isActive) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.graveSystem.update();

            return;
        }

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
            }

            return;
        }

        const speed = 100;

        // Local player movement
        this.localPlayer.setVelocity(0);

        if (
            this.cursors.left.isDown ||
            this.wasd.left.isDown
        ) {
            this.localPlayer.setVelocityX(-speed);

            this.localPlayer.anims.play(
                `${this.playerRole}-walk-left`,
                true
            );

        } else if (
            this.cursors.right.isDown ||
            this.wasd.right.isDown
        ) {
            this.localPlayer.setVelocityX(speed);

            this.localPlayer.anims.play(
                `${this.playerRole}-walk-right`,
                true
            );

        } else if (
            this.cursors.up.isDown ||
            this.wasd.up.isDown
        ) {
            this.localPlayer.setVelocityY(-speed);

            this.localPlayer.anims.play(
                `${this.playerRole}-walk-up`,
                true
            );

        } else if (
            this.cursors.down.isDown ||
            this.wasd.down.isDown
        ) {
            this.localPlayer.setVelocityY(speed);

            this.localPlayer.anims.play(
                `${this.playerRole}-walk-down`,
                true
            );

        } else {
            this.localPlayer.anims.stop();
        }
        const isMoving =
            this.localPlayer.body.velocity.x !== 0 ||
            this.localPlayer.body.velocity.y !== 0;

        if (isMoving && !this.footsteps.isPlaying) {
            this.footsteps.play();
        } else if (!isMoving && this.footsteps.isPlaying) {
            this.footsteps.stop();
        }
        this.multiplayerSystem.setReady(
            !this.doorSystem.isLocked() && this.doorSystem.isNearby(this.localPlayer));

        // Detect nearby interaction objects
        const nearTV = this.physics.overlap(
            this.localPlayer,
            this.tvZone
        );

        const pressedZ =
            Phaser.Input.Keyboard.JustDown(
                this.interact1
            );

        const nearbyGrave =
            this.graveSystem.getNearbyGrave(
                this.localPlayer
            );

        const nearTerminal =
            this.terminalSystem.isNearby(
                this.localPlayer
            );

        // Display interaction prompt
        this.interactionText.setVisible(
            nearTV ||
            Boolean(nearbyGrave) ||
            nearTerminal
        );

        this.interactionText.setPosition(
            this.localPlayer.x,
            this.localPlayer.y - 30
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
        if (nearTerminal && pressedZ) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.terminalSystem.open();

            return;
        }

        // Open grave inspection
        if (nearbyGrave && pressedZ) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.graveSystem.open(nearbyGrave);

            // Tell the timer this grave was read (by either player)
            this.roomTimer.hintSeen(`Grave${nearbyGrave.id}`);

            return;
        }

        if (nearTV && pressedZ) {
            this.stopPlayers();

            this.interactionText.setVisible(false);

            this.dialogue.start([
                'You were not brought here by accident.',
                'Every room has a purpose.',
                'Every choice has a consequence.',
                'Find your way out... together.'
            ], 'UNKNOWN');

            // The TV counts as a hint for the timer
            this.roomTimer.hintSeen('TV');
        }
    }

    stopPlayers() {
        this.localPlayer.setVelocity(0);
        this.localPlayer.anims.stop();

        this.footsteps.stop();
    }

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

        this.cameras.main.once(
            'camerafadeoutcomplete',
            () => {
                this.scene.start('Hallway01Scene');
            }
        );

        this.cameras.main.fadeOut(
            1000,
            0,
            0,
            0
        );
    }
}