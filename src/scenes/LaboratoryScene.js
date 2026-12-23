import MultiplayerSystem from '../systems/MultiplayerSystem';
import Phaser from 'phaser';
import LaboratoryUI from '../systems/LaboratoryUI';
import DialogueSystem from '../systems/DialogueSystem';
import RoomTimerSystem from '../systems/RoomTimerSystem';
import LaboratoryPuzzleSystem from '../systems/LaboratoryPuzzleSystem'
import LaboratoryAnalyzerUI from '../systems/LaboratoryAnalyzerUI'
import LaboratoryTerminalUI from '../systems/LaboratoryTerminalUI'
import PauseSystem from '../systems/PauseSystem'
import AudioSystem from '../systems/AudioSystem';

export default class LaboratoryScene extends Phaser.Scene {

    constructor() {
        super('LaboratoryScene');
    }

    preload() {
        // Laboratory audio
        this.load.audio(
            'labAmbience',
            '/assets/audio/ambience/lab-ambience.mp3'
        );

        this.load.audio(
            'puzzleCorrect',
            '/assets/audio/sfx/puzzle-correct.wav'
        );

        if (!this.cache.audio.exists('footsteps')) {
            this.load.audio(
                'footsteps',
                '/assets/audio/sfx/footsteps.wav'
            );
        }

        if (!this.cache.audio.exists('doorOpenSound')) {
            this.load.audio(
                'doorOpenSound',
                '/assets/audio/sfx/door-open.wav'
            );
        }
        // Laboratory background
        this.load.image(
            'laboratoryHD',
            '/assets/maps/Laboratory.png'
        );

        // Laboratory tileset
        this.load.image(
            'laboratoryTiles',
            '/assets/tilesets/laboratory_tiles.png'
        );

        // Laboratory map
        this.load.tilemapTiledJSON(
            'laboratoryMap',
            '/assets/maps/laboratory.json'
        );
        // Laboratory puzzle assets
        this.load.image('labTag', '/assets/puzzles/room02/tag.png');
        this.load.image('labBoard', '/assets/puzzles/room02/board.png');
        this.load.image('labDiary', '/assets/puzzles/room02/diary.png');
        this.load.image('labAnalyzer', '/assets/puzzles/room02/analyzer.png');
        this.load.image('labExit', '/assets/puzzles/room02/exit.png');

        this.load.image('labDoorLocked', '/assets/puzzles/room02/door/door_locked_lab.png')


        // Player 1 spritesheet
        this.load.spritesheet(
            'player1',
            '/assets/characters/player-1.png',
            {
                frameWidth: 48,
                frameHeight: 48
            }
        );

        // Player 2 spritesheet
        this.load.spritesheet(
            'player2',
            '/assets/characters/player-2.png',
            {
                frameWidth: 48,
                frameHeight: 48
            }
        );
    }


    create() {
        this.labAmbience = AudioSystem.add(this.sound, 'labAmbience', {
            loop: true,
            volume: 0.15
        });

        this.labAmbience.play();

        this.footsteps = AudioSystem.add(this.sound, 'footsteps', {
            loop: true,
            volume: 0.2
        });

        this.events.once('shutdown', () => {
            this.labAmbience.destroy();
            this.footsteps.destroy();
        });

        const map = this.make.tilemap({
            key: 'laboratoryMap'
        });

        const tileset = map.addTilesetImage(
            'Laboratory',
            'laboratoryTiles'
        );

        this.textures.get('laboratoryHD')
            .setFilter(Phaser.Textures.FilterMode.NEAREST);

        this.add.image(0, 0, 'laboratoryHD')
            .setOrigin(0, 0)
            .setDisplaySize(
                map.widthInPixels,
                map.heightInPixels
            );


        // ------------------------------------
        // PLAYER SPAWN POINTS
        const spawnLayer = map.getObjectLayer('Player Spawn');
        const spawn1 = spawnLayer?.objects.find(
            object => object.name === 'Player 1'
        );
        const spawn2 = spawnLayer?.objects.find(
            object => object.name === 'Player 2'
        );


        // Create Player 1
        this.player1 = this.physics.add.sprite(
            spawn1?.x ?? 250,
            spawn1?.y ?? 450,
            'player1',
            1
        );

        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);
        this.player1.setScale(2);

        // Create Player 2
        this.player2 = this.physics.add.sprite(
            spawn2?.x ?? 350,
            spawn2?.y ?? 450,
            'player2',
            1
        );

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);
        this.player2.setScale(2);

        // ------------------------------------
        // COLLISIONS
        const collisionLayer = map.getObjectLayer('Collision');

        this.walls = this.physics.add.staticGroup();

        if (collisionLayer) {
            collisionLayer.objects.forEach((object) => {
                if (
                    object.width > 0 &&
                    object.height > 0 &&
                    !object.polygon &&
                    !object.polyline &&
                    !object.ellipse
                ) {
                    const wall = this.add.rectangle(
                        object.x + object.width / 2,
                        object.y + object.height / 2,
                        object.width,
                        object.height
                    );
                    this.walls.add(wall);
                }
            });
        }

        // Player 1 collisions
        this.physics.add.collider(
            this.player1,
            this.walls
        );

        // Player 2 collisions
        this.physics.add.collider(
            this.player2,
            this.walls
        );


        // ------------------------------------
        // PLAYER ANIMATIONS
        for (let i = 1; i <= 2; i++) {

            const player = `player${i}`;

            const directions = {
                down: [1, 0, 1, 2],
                left: [4, 3, 4, 5],
                right: [7, 6, 7, 8],
                up: [10, 9, 10, 11]
            };

            for (const direction in directions) {
                const key = `${player}-walk-${direction}`;
                if (!this.anims.exists(key)) {
                    this.anims.create({
                        key: key,
                        frames: this.anims.generateFrameNumbers(
                            player,
                            {
                                frames: directions[direction]
                            }
                        ),
                        frameRate: 8,
                        repeat: -1
                    });
                }
            }
        }


        // ------------------------------------
        // KEYBOARD CONTROLS

        // Player 1 - Arrow keys
        this.cursors = this.input.keyboard.createCursorKeys();

        // Player 2 - WASD
        this.wasd = this.input.keyboard.addKeys({
            up: 'W',
            down: 'S',
            left: 'A',
            right: 'D'
        });


        // ------------------------------------
        // WORLD BOUNDARIES
        this.physics.world.setBounds(
            0, 0, map.widthInPixels, map.heightInPixels);

        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);


        // ------------------------------------
        // CAMERA
        this.cameras.main.setZoom(1)

        this.playerRole = this.registry.get('playerRole');
        this.localPlayer = this[this.playerRole];
        this.remotePlayer = this[this.playerRole === 'player1' ? 'player2' : 'player1'];
        this.cameras.main.startFollow(this.localPlayer);

        this.cameras.main.setBounds(
            0,
            0,
            map.widthInPixels,
            map.heightInPixels
        );


        // ------------------------------------
        // PLAYER DEPTH
        this.player1.setDepth(2);
        this.player2.setDepth(2);


        // ------------------------------------
        // INTERACTION ZONES
        const interactionLayer = map.getObjectLayer('Interactions');
        this.interactions = interactionLayer?.objects ?? [];

        // Laboratory exit door
        const exitDoor = this.interactions.find(
            object => object.name === 'Exit'
        )

        this.exitDoorSprite = this.add.image(
            exitDoor.x + exitDoor.width / 2,
            exitDoor.y + exitDoor.height / 2,
            'labDoorLocked'
        )

        this.exitDoorSprite.setDisplaySize(
            exitDoor.width,
            exitDoor.height
        )

        this.exitDoorSprite.setDepth(1)

        // Map interaction names to popup images
        this.popupImages = {
            body: 'labTag',
            board: 'labBoard',
            Desk: 'labAnalyzer',
            Exit: 'labExit'
        };

        // Z - Interact with objects and exit
        this.inspectKey = this.input.keyboard.addKey('Z');

        // ------------------------------------
        // INTERACTION PROMPTS

        // Player 1 prompt
        this.prompt1 = this.add.text(0, 0, '', {
            fontSize: '15px',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setDepth(10).setVisible(false)

        // Player 2 prompt
        this.prompt2 = this.add.text(0, 0, '', {
            fontSize: '15px',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setDepth(10).setVisible(false)

        // UI camera
        this.uiCamera = this.cameras.add(
            0, 0, this.scale.width, this.scale.height
        )

        this.uiCamera.setZoom(1)
        this.uiCamera.ignore(this.children.list)

        // Dialogue system
        this.dialogue = new DialogueSystem(this)
        this.cameras.main.ignore(this.dialogue.elements)

        // Room timer (5 minutes): starts after the 3 clues have been read
        // (the body tag, the research board and the doctor's log)
        this.roomTimer = new RoomTimerSystem(this, [
            'You have five minutes.',
            'Time starts... now.'
        ])

        // Laboratory popup system
        this.laboratoryUI = new LaboratoryUI(this, {
            closeKey: 'Z',
            uiCamera: this.uiCamera
        })

        // Laboratory puzzle system
        // After a restart (TRY AGAIN), forget the old analyzer so the puzzle doesn't draw on it
        this.analyzerUI = null
        this.puzzleSystem = new LaboratoryPuzzleSystem(this)

        // Compound analyzer interface
        this.analyzerUI = new LaboratoryAnalyzerUI(
            this,
            this.puzzleSystem
        )
        // Laboratory security terminal
        this.terminalUI = new LaboratoryTerminalUI(
            this,
            this.puzzleSystem
        )

        // Scene transition state
        this.isTransitioning = false
        this.exitWarningUntil = 0

        // Move to the next hallway after solving the puzzle
        this.multiplayerSystem = new MultiplayerSystem(this);
        this.pauseSystem = new PauseSystem(this)
        this.events.on('terminalSolved', () => { this.multiplayerSystem.setReady(true); });

        // Experiment completion dialogue
        this.events.once('experimentComplete', () => {

            this.localPlayer.setVelocity(0);

            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false)
            this.prompt2.setVisible(false)

            this.dialogue.start([
                "Five letters... but they're not in the right order.",
                "They must form a word.",
                "Maybe that's the password to the security terminal."

            ], 'PLAYER 1')
        })

    }


    // ------------------------------------
    // FIND NEARBY INTERACTION
    getNearbyInteraction(player) {
        for (const object of this.interactions) {
            if (!this.popupImages[object.name] && object.name !== 'table') continue;
            // Add extra interaction distance
            const area = new Phaser.Geom.Rectangle(
                object.x - 32,
                object.y - 32,
                object.width + 64,
                object.height + 64
            );

            // Check if the player is near the object
            if (
                area.contains(
                    player.body.center.x,
                    player.body.center.y
                )
            ) {
                return object;
            }
        }

        return null;
    }


    // ------------------------------------
    // UPDATE INTERACTION PROMPT
    updateInteractionPrompt(player, prompt, nearby) {
        if (nearby) {

            if (nearby.name === 'Exit') {

                if (this.time.now < this.exitWarningUntil) {
                    prompt.setText('Both players must be here')
                }
                else {
                    prompt.setText('[ Z ] Access terminal')
                }

            }
            else {
                prompt.setText('[ Z ] Interact')
            }

            prompt.setPosition(player.x, player.y - 30)
            prompt.setVisible(true)
        }
        else {
            prompt.setVisible(false)
        }
    }

    animateDoorOpening() {
        const door = this.exitDoorSprite
        const width = door.displayWidth
        const height = door.displayHeight

        door.setTexture('labDoorOpen')
        door.setDisplaySize(width, height)

        this.isDoorOpening = false
        this.doorUnlocked = true
    }

    // Check if both players reached the exit
    checkExit() {
        if (!this.doorUnlocked) return

        if (this.isTransitioning) return

        const exit = this.interactions.find(
            object => object.name === 'Exit'
        )

        if (!exit) return
        const exitArea = new Phaser.Geom.Rectangle(
            exit.x - 40,
            exit.y - 40,
            exit.width + 80,
            exit.height + 80
        )

        const player1Nearby = exitArea.contains(
            this.player1.body.center.x,
            this.player1.body.center.y
        )

        const player2Nearby = exitArea.contains(
            this.player2.body.center.x,
            this.player2.body.center.y
        )

        if (player1Nearby && player2Nearby && Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
            this.isTransitioning = true
            this.localPlayer.setVelocity(0);

            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false)
            this.prompt2.setVisible(false)

            // Fade out
            this.cameras.main.fadeOut(
                1000, 0, 0, 0
            )

            // Start next hallway
            this.time.delayedCall(1000, () => {
                this.scene.start('Hallway02Scene')
            })
        }
    }


    update(time) {
        this.multiplayerSystem.update(time);
        if (this.pauseSystem.update()) {
            this.footsteps.stop();
            return;
        }

        if (
            this.isTransitioning ||
            this.puzzleSystem.isSolved ||
            this.terminalUI.isActive ||
            this.analyzerUI.isActive ||
            this.dialogue.isActive ||
            this.laboratoryUI.isOpen
        ) {
            this.footsteps.stop();
        }
        if (this.puzzleSystem.isSolved) { this.multiplayerSystem.setReady(true); return; }
        const speed = 200;
        // Reset player velocities
        this.localPlayer.setVelocity(0);

        // Prevent movement during scene transition
        if (this.isTransitioning) return

        // Security terminal is active
        if (this.terminalUI.isActive) {

            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false)
            this.prompt2.setVisible(false)

            if (Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
                this.terminalUI.close()
            }

            return
        }
        // Compound analyzer is active
        if (this.analyzerUI.isActive) {
            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false)
            this.prompt2.setVisible(false)

            if (!this.analyzerUI.isCompleting && Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
                this.analyzerUI.close()
            }
            return
        }


        // Dialogue is active
        if (this.dialogue.isActive) {

            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false);
            this.prompt2.setVisible(false);

            if (Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
                this.dialogue.next();
            }

            return;
        }

        // Pause player movement while a popup is open
        if (this.laboratoryUI.isOpen) {

            this.localPlayer.anims.stop();

            this.prompt1.setVisible(false);
            this.prompt2.setVisible(false);

            // Z - Close popup
            if (Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
                this.laboratoryUI.close();
            }

            return;
        }

        // ------------------------------------
        this.localPlayer.setVelocity(0);
        for (const [direction, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
            if (this.cursors[direction].isDown || this.wasd[direction].isDown) {
                this.localPlayer.setVelocity(x * speed, y * speed);
                this.localPlayer.anims.play(this.playerRole + '-walk-' + direction, true);
                break;
            }
        }
        if (!this.localPlayer.body.velocity.length()) this.localPlayer.anims.stop();
        const isMoving =
            this.localPlayer.body.velocity.length() > 0;

        if (isMoving && !this.footsteps.isPlaying) {
            this.footsteps.play();
        } else if (!isMoving && this.footsteps.isPlaying) {
            this.footsteps.stop();
        }

        if (this.isTransitioning) return

        // ------------------------------------
        // CHECK NEARBY INTERACTIONS
        const nearby1 = this.getNearbyInteraction(this.player1);
        const nearby2 = this.getNearbyInteraction(this.player2);

        // ------------------------------------
        // DISPLAY INTERACTION PROMPTS
        this.updateInteractionPrompt(
            this.player1,
            this.prompt1,
            nearby1
        );

        this.updateInteractionPrompt(
            this.player2,
            this.prompt2,
            nearby2
        );

        // Z - ALL INTERACTIONS
        if (Phaser.Input.Keyboard.JustDown(this.inspectKey)) {
            const nearby = this.playerRole === 'player1' ? nearby1 : nearby2
            if (nearby) {
                if (nearby.name === 'table') {
                    this.dialogue.start([
                        'My research was never intended to cure humanity. It was intended to change it.',
                        'Six compounds. Five successful reactions. That was all it took.',
                        'The secret lies not in their sum, but in the difference between their values.',
                        'The research board contains everything needed to reconstruct my experiment.',
                        'Subject 017 was my greatest achievement... and my greatest mistake.'

                    ], "DOCTOR'S LOG")

                    // Tell the timer this clue was read (by either player)
                    this.roomTimer.hintSeen('table')
                    return;
                }
                // Open interactive compound analyzer
                if (nearby.name === 'Desk') {
                    this.localPlayer.setVelocity(0);

                    this.analyzerUI.open()
                    return
                }
                // Open security terminal
                if (nearby.name === 'Exit') {
                    if (nearby1?.name !== 'Exit' || nearby2?.name !== 'Exit') {
                        this.exitWarningUntil = this.time.now + 2000
                        return
                    }

                    this.localPlayer.setVelocity(0);

                    this.terminalUI.open()
                    return
                }

                const imageKey = this.popupImages[nearby.name]

                if (imageKey) {
                    this.laboratoryUI.open(imageKey)

                    // The body tag and the research board are clues for the timer
                    this.roomTimer.hintSeen(nearby.name)
                }
            }
        }

    }
}