import Phaser from 'phaser';
import DialogueSystem from '../systems/DialogueSystem';
import BloodGameUI from '../systems/BloodGameUI';
import { bloodGame } from '../systems/BloodGameSystem';
import LaboratoryUI from '../systems/LaboratoryUI';
import socket from '../services/socket';
import PauseSystem from '../systems/PauseSystem';
import AudioSystem from '../systems/AudioSystem';

export default class BloodRoomAScene extends Phaser.Scene {

    constructor() {
        super('BloodRoomAScene');
    }

    preload() {
        const audioAssets = {
            bloodAmbience: '/assets/audio/ambience/blood-room-ambience.mp3',
            heartbeat: '/assets/audio/sfx/heartbeat.mp3',
            bloodExtraction: '/assets/audio/sfx/blood-extraction.mp3',
            footsteps: '/assets/audio/sfx/footsteps.wav',
            doorOpenSound: '/assets/audio/sfx/door-open.wav',
            menuButtonClick: '/assets/audio/sfx/menu-button-click.wav'
        };

        for (const [key, path] of Object.entries(audioAssets)) {
            if (!this.cache.audio.exists(key)) {
                this.load.audio(key, path);
            }
        }
        this.load.image(
            'personalMessage',
            '/assets/puzzles/bloodRoomA/personal_message.png'
        );

        this.load.image(
            'bloodMonitor',
            '/assets/puzzles/bloodRoomA/blood_monitor.png'
        );

        this.load.image(
            'medicalReport',
            '/assets/puzzles/bloodRoomA/medical_report.png'
        );

        this.load.image(
            'bloodTerminal',
            '/assets/puzzles/bloodGame/blood_terminal.png'
        );

        this.load.image(
            'bloodTerminalContinue',
            '/assets/puzzles/bloodGame/blood_terminal_continue.png'
        );

        this.load.image(
            'bloodRoomA',
            '/assets/maps/BloodRoomA.png'
        );

        this.load.tilemapTiledJSON(
            'bloodRoomAMap',
            '/assets/maps/BloodRoomA.json'
        );

        if (!this.textures.exists('player1')) {
            this.load.spritesheet(
                'player1',
                '/assets/characters/player-1.png',
                {
                    frameWidth: 48,
                    frameHeight: 48
                }
            );
        }
    }


    create() {

        // Transition settings
        this.isTransitioning = false;
        this.isFadingOut = false;
        // Blood room ambience
        this.bloodAmbience = AudioSystem.add(this.sound, 'bloodAmbience', {
            loop: true,
            volume: 0.15
        });

        this.bloodAmbience.play();

        // Footsteps
        this.footsteps = AudioSystem.add(this.sound, 'footsteps', {
            loop: true,
            volume: 0.2
        });

        // Heartbeat
        this.heartbeat = AudioSystem.add(this.sound, 'heartbeat', {
            loop: true,
            volume: 0.15
        });

        // Blood extraction
        this.extractionSound = AudioSystem.add(this.sound, 'bloodExtraction', {
            volume: 0.25
        });

        // Door sound
        this.doorSound = AudioSystem.add(this.sound, 'doorOpenSound', {
            volume: 0.25
        });

        // Audio cleanup
        this.events.once('shutdown', () => {
            this.bloodAmbience.destroy();
            this.footsteps.destroy();
            this.heartbeat.destroy();
            this.extractionSound.destroy();
            this.doorSound.destroy();
        });

        // Map settings
        this.mapScale = 0.45;
        this.cameraZoom = 1.5;

        this.interactionZones = [];
        this.investigatedObjects = new Set();

        this.requiredObjects = [
            'TV',
            'MedicalReport',
            'BloodMonitor',
            'PersonalMessage',
            'Entrance',
            'ExitDoor'
        ];

        this.currentInteraction = null;

        const tiledMap = this.make.tilemap({
            key: 'bloodRoomAMap'
        });


        // Background
        const map = this.add.image(
            0,
            0,
            'bloodRoomA'
        )
            .setOrigin(0, 0)
            .setScale(this.mapScale);

        this.mapWidth = map.displayWidth;
        this.mapHeight = map.displayHeight;


        // Interaction layer
        const interactionLayer =
            tiledMap.getObjectLayer('Interactions');


        // Find entrance
        const entrance = interactionLayer.objects.find(
            object => object.name === 'Entrance'
        );


        // Spawn player
        this.player = this.physics.add.sprite(
            (entrance.x + entrance.width / 2) * this.mapScale,
            (entrance.y + entrance.height / 2) * this.mapScale,
            'player1',
            1
        );

        this.player.setSize(20, 16);
        this.player.setOffset(14, 28);
        this.player.setDepth(2);
        this.pauseSystem = new PauseSystem(this);


        // World boundaries
        this.physics.world.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        this.player.setCollideWorldBounds(true);


        // Collisions
        this.createCollisions(tiledMap);


        // Interaction zones
        this.createInteractionZones(interactionLayer);


        // Animations
        this.createPlayerAnimations();


        // Main camera
        this.cameras.main.setBackgroundColor('#000000');

        this.cameras.main.setBounds(
            0,
            0,
            this.mapWidth,
            this.mapHeight
        );

        this.cameras.main.setZoom(this.cameraZoom);

        this.cameras.main.startFollow(
            this.player,
            true,
            0.1,
            0.1
        );


        // Controls
        this.cursors =
            this.input.keyboard.createCursorKeys();

        this.wasd = this.input.keyboard.addKeys({
            up: 'W',
            down: 'S',
            left: 'A',
            right: 'D'
        });

        this.interactKey =
            this.input.keyboard.addKey('Z');


        // Interaction prompt
        this.interactionPrompt = this.add.text(
            0,
            0,
            '',
            {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffffff',
                backgroundColor: '#000000',
                padding: {
                    x: 6,
                    y: 4
                }
            }
        )
            .setOrigin(0.5)
            .setDepth(10)
            .setVisible(false);


        // Separate UI camera
        this.uiCamera = this.cameras.add(
            0,
            0,
            768,
            512
        );

        this.uiCamera.setZoom(1);


        // Ignore existing world objects in UI camera
        this.uiCamera.ignore([
            ...this.children.list
        ]);


        // Dialogue system
        this.dialogueSystem = new DialogueSystem(this);

        this.cameras.main.ignore(
            this.dialogueSystem.elements
        );


        // Blood game system
        this.bloodGame = bloodGame;

        this.bloodGameUI = new BloodGameUI(
            this,
            this.bloodGame,
            'player1'
        );


        // Popup system
        this.popupSystem = new LaboratoryUI(this, {
            closeKey: 'Z',
            uiCamera: this.uiCamera
        });


        // ========================================
        // MULTIPLAYER SCENE TRANSITION
        // ========================================

        const handleGameState = (session) => {

            if (!session) return;

            // Update the multiplayer session
            this.registry.set('session', session);

            // Only transition when the server confirms Hallway 03
            if (session.scene !== 'Hallway03Scene') {
                return;
            }

            // Prevent duplicate transitions
            if (this.isFadingOut) return;

            this.isFadingOut = true;
            this.isTransitioning = true;
            this.footsteps.stop();
this.heartbeat.stop();
this.extractionSound.stop();
this.doorSound.play();

            // Stop player movement
            this.player.setVelocity(0);
            this.player.anims.stop();

            // Hide interaction prompt
            this.interactionPrompt.setVisible(false);

            // Start Hallway 03 after fade-out
            this.cameras.main.once(
                'camerafadeoutcomplete',
                () => {
                    this.scene.start('Hallway03Scene');
                }
            );

            // Fade both cameras to black
            this.uiCamera.fadeOut(
                1000,
                0,
                0,
                0
            );

            this.cameras.main.fadeOut(
                1000,
                0,
                0,
                0
            );
        };


        // Listen for server scene updates
        socket.on(
            'game:state',
            handleGameState
        );


        // Handle reconnection
        const handleRoleAssigned = (data) => {
            handleGameState(data.session);
        };

        socket.on(
            'game:role-assigned',
            handleRoleAssigned
        );


        // Remove listeners when leaving the scene
        this.events.once('shutdown', () => {

            socket.off(
                'game:state',
                handleGameState
            );

            socket.off(
                'game:role-assigned',
                handleRoleAssigned
            );
        });


        // Fade into Blood Room A
        this.cameras.main.fadeIn(
            1000,
            0,
            0,
            0
        );


        // Check the current server state
        if (socket.connected) {
            socket.timeout(5000).emit(
                'game:get-state',
                (error, session) => {
                    if (!error && (this.sys.isActive() || this.scene.isPaused())) {
                        handleGameState(session);
                    }
                }
            );
        }
    }


    update() {

        // Prevent movement during transition
        if (
            this.isTransitioning ||
            this.popupSystem.isOpen ||
            this.bloodGameUI?.isActive ||
            this.dialogueSystem.isActive
        ) {
            this.footsteps.stop();
        }

        if (this.isTransitioning) return;

        if (this.pauseSystem.update()) {
            return;
        }

        // Prevent movement while examining clues
        if (this.popupSystem.isOpen) {

            this.player.setVelocity(0);
            this.player.anims.stop();

            this.interactionPrompt.setVisible(false);

            if (
                Phaser.Input.Keyboard.JustDown(
                    this.interactKey
                )
            ) {
                this.popupSystem.close();

                this.showClueDialogue(
                    this.currentInteraction
                );
            }

            return;
        }


        // Prevent movement during blood trial
        if (this.bloodGameUI?.isActive) {

            this.player.setVelocity(0);
            this.player.anims.stop();

            this.interactionPrompt.setVisible(false);

            return;
        }


        // Prevent movement during dialogue
        if (this.dialogueSystem.isActive) {

            this.player.setVelocity(0);
            this.player.anims.stop();

            this.interactionPrompt.setVisible(false);

            if (
                Phaser.Input.Keyboard.JustDown(
                    this.interactKey
                )
            ) {
                this.dialogueSystem.next();


                // Register investigation after dialogue closes
                if (!this.dialogueSystem.isActive) {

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
            }

            return;
        }


        this.movePlayer();

        const isMoving = this.player.body.velocity.length() > 0;

        if (isMoving && !this.footsteps.isPlaying) {
            this.footsteps.play();
        } else if (!isMoving && this.footsteps.isPlaying) {
            this.footsteps.stop();
        }

        this.checkInteractions();
    }


    // ========================================
    // COLLISIONS
    // ========================================

    createCollisions(tiledMap) {

        const collisionLayer =
            tiledMap.getObjectLayer('Collision');

        if (!collisionLayer) {
            console.warn('Collision layer not found');
            return;
        }

        collisionLayer.objects.forEach(object => {

            const wall = this.add.rectangle(
                (object.x + object.width / 2)
                * this.mapScale,

                (object.y + object.height / 2)
                * this.mapScale,

                object.width * this.mapScale,

                object.height * this.mapScale
            );

            this.physics.add.existing(
                wall,
                true
            );

            this.physics.add.collider(
                this.player,
                wall
            );
        });

        console.log(
            'Collision objects:',
            collisionLayer.objects.length
        );
    }


    // ========================================
    // INTERACTION ZONES
    // ========================================

    createInteractionZones(interactionLayer) {

        interactionLayer.objects.forEach(object => {

            const zone = this.add.zone(
                (object.x + object.width / 2)
                * this.mapScale,

                (object.y + object.height / 2)
                * this.mapScale,

                object.width * this.mapScale,

                object.height * this.mapScale
            );

            this.physics.add.existing(
                zone,
                true
            );

            this.interactionZones.push({
                name: object.name,
                zone
            });

            console.log(
                'Interaction loaded:',
                object.name
            );
        });
    }


    // ========================================
    // CHECK INTERACTIONS
    // ========================================

    checkInteractions() {

        const nearby = this.interactionZones.find(
            interaction =>
                this.physics.overlap(
                    this.player,
                    interaction.zone
                )
        );

        const pressed =
            Phaser.Input.Keyboard.JustDown(
                this.interactKey
            );

        if (!nearby) {

            this.interactionPrompt.setVisible(false);

            return;
        }

        this.interactionPrompt
            .setText('[Z] Interact')
            .setPosition(
                this.player.x,
                this.player.y - 30
            )
            .setVisible(true);

        if (pressed) {
            this.handleInteraction(nearby.name);
        }
    }


    // ========================================
    // BLOOD TRIAL STATUS
    // ========================================

    isBloodTrialComplete() {
        return this.bloodGame.state.status === 'won';
    }


    // ========================================
    // CLUE DIALOGUES
    // ========================================

    showClueDialogue(name) {

        switch (name) {

            case 'MedicalReport':

                this.dialogueSystem.start([
                    "Sixty units... That's the maximum either of us can survive.",
                    "We need to extract a hundred units between us.",
                    "If either of us exceeds sixty, we could die."
                ], 'PLAYER 1');

                break;


            case 'BloodMonitor':

                this.dialogueSystem.start([
                    "Subject 01 and Subject 02... That's us.",
                    "We're connected to the same extraction system.",
                    "But how does the machine decide how much to take from each of us?"
                ], 'PLAYER 1');

                break;


            case 'PersonalMessage':

                this.dialogueSystem.start([
                    "What does he mean? What haven't I been told?",
                    "He's trying to make me doubt my friend.",
                    "But why did he separate us in the first place?"
                ], 'PLAYER 1');

                break;
        }
    }


    // ========================================
    // HANDLE INTERACTIONS
    // ========================================

    handleInteraction(name) {

        this.currentInteraction = name;

        switch (name) {

            case 'TV':

                this.dialogueSystem.start([
                    "Friendship is a beautiful thing when it costs you nothing.",
                    "Tonight, I ask you to put a price on yours.",
                    "You have been separated, but your lives remain connected.",
                    "You may bear the burden yourself, or place it upon your companion.",
                    "Choose carefully. Neither of you has been told the whole truth."
                ], 'UNKNOWN');

                break;


            case 'MedicalReport':

                this.popupSystem.open(
                    'medicalReport'
                );

                break;


            case 'BloodMonitor':

                this.popupSystem.open(
                    'bloodMonitor'
                );

                break;


            case 'PersonalMessage':

                this.popupSystem.open(
                    'personalMessage'
                );

                break;


            case 'BloodChair':

                // Blood trial already completed
                if (this.isBloodTrialComplete()) {

                    this.dialogueSystem.start([
                        'The extraction is complete. I need to get out of here.'
                    ], 'PLAYER 1');

                    break;
                }


                // Check investigation progress
                if (!this.canActivateBloodChair()) {

                    this.dialogueSystem.start([
                        'I should investigate the rest of the room before activating this thing.'
                    ], 'PLAYER 1');

                    break;
                }


                this.currentInteraction = null;

                this.player.setVelocity(0);
                this.player.anims.stop();

                this.interactionPrompt.setVisible(false);

                this.bloodGameUI.open();

                break;


            case 'Entrance':

                this.dialogueSystem.start([
                    "It's sealed shut. There's no going back."
                ], 'PLAYER 1');

                break;


            case 'ExitDoor':

                // Transition after winning the blood trial
                if (this.isBloodTrialComplete()) {

                    this.transitionToHallway();

                } else {

                    this.dialogueSystem.start([
                        "It's locked. There must be a way to open it."
                    ], 'PLAYER 1');
                }

                break;
        }
    }


    // ========================================
    // BLOOD CHAIR ACTIVATION
    // ========================================

    canActivateBloodChair() {

        return this.requiredObjects.every(
            object =>
                this.investigatedObjects.has(object)
        );
    }


    // ========================================
    // TRANSITION TO HALLWAY 03
    // ========================================

    transitionToHallway() {

        // Prevent duplicate requests
        if (this.isTransitioning) return;

        // Make sure the socket is connected
        if (!socket.connected) {
            console.error('Socket is disconnected');
            return;
        }

        this.isTransitioning = true;

        // Stop player movement
        this.player.setVelocity(0);
        this.player.anims.stop();

        // Hide interaction prompt
        this.interactionPrompt.setVisible(false);


        // Request transition from the server
        socket.timeout(5000).emit(
            'blood:exit',
            {},
            (error, response) => {

                if (!this.sys.isActive() && !this.scene.isPaused()) return;

                // Do not interrupt an active fade-out
                if (this.isFadingOut) return;

                if (error || !response?.success) {

                    this.isTransitioning = false;

                    console.error(
                        'Hallway 03 transition failed',
                        error || response
                    );
                }
            }
        );
    }


    // ========================================
    // PLAYER MOVEMENT
    // ========================================

    movePlayer() {

        const speed = 100;

        this.player.setVelocity(0);


        if (
            this.cursors.left.isDown ||
            this.wasd.left.isDown
        ) {

            this.player.setVelocityX(-speed);

            this.player.anims.play(
                'player1-walk-left',
                true
            );


        } else if (
            this.cursors.right.isDown ||
            this.wasd.right.isDown
        ) {

            this.player.setVelocityX(speed);

            this.player.anims.play(
                'player1-walk-right',
                true
            );


        } else if (
            this.cursors.up.isDown ||
            this.wasd.up.isDown
        ) {

            this.player.setVelocityY(-speed);

            this.player.anims.play(
                'player1-walk-up',
                true
            );


        } else if (
            this.cursors.down.isDown ||
            this.wasd.down.isDown
        ) {

            this.player.setVelocityY(speed);

            this.player.anims.play(
                'player1-walk-down',
                true
            );


        } else {

            this.player.anims.stop();
        }
    }


    // ========================================
    // PLAYER ANIMATIONS
    // ========================================

    createPlayerAnimations() {

        const directions = {
            down: [1, 0, 1, 2],
            left: [4, 3, 4, 5],
            right: [7, 6, 7, 8],
            up: [10, 9, 10, 11]
        };

        Object.entries(directions).forEach(
            ([direction, frames]) => {

                const animationKey =
                    `player1-walk-${direction}`;

                if (this.anims.exists(animationKey)) {
                    return;
                }

                this.anims.create({
                    key: animationKey,

                    frames: this.anims.generateFrameNumbers(
                        'player1',
                        { frames }
                    ),

                    frameRate: 8,
                    repeat: -1
                });
            }
        );
    }
}