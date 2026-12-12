import Phaser from 'phaser';

export default class MazeScene extends Phaser.Scene {
    constructor() {
        // The name other rooms use to send players here
        super('MazeScene');
    }

    preload() {
        // The maze map exported from Tiled
        this.load.tilemapTiledJSON(
            'mazeMap',
            '/assets/maps/maze.json'
        );

        // The picture the maze tiles come from
        this.load.image(
            'mazeTiles',
            '/assets/tilesets/maze_tiles.png'
        );

        // The two characters (same as the graveyard room)
        // Each picture is a sheet of 48x48 frames for walking
        this.load.spritesheet('player1', '/assets/characters/player-1.png', {
            frameWidth: 48,
            frameHeight: 48
        });

        this.load.spritesheet('player2', '/assets/characters/player-2.png', {
            frameWidth: 48,
            frameHeight: 48
        });
    }

    create() {
        // Keep the maze pixels sharp instead of blurry
        // (only affects the maze picture, not other rooms)
        this.textures
            .get('mazeTiles')
            .setFilter(Phaser.Textures.FilterMode.NEAREST);

        // Build the map from maze.json
        const map = this.make.tilemap({ key: 'mazeMap' });

        // Connect the tileset inside maze.json to our picture
        const tileset = map.addTilesetImage(
            map.tilesets[0].name,
            'mazeTiles'
        );

        // Draw every tile layer from Tiled, in the same order,
        // and save them by name (we'll need door1 and door2 later)
        this.layers = {};

        map.layers.forEach((layerData) => {
            this.layers[layerData.name] = map.createLayer(
                layerData.name,
                tileset,
                0,
                0
            );
        });

        // Shows the layer names in the browser console (F12)
        console.log('Maze layers:', Object.keys(this.layers));

        // Find the spawn point from Tiled ("Entrance")
        const spawnLayer = map.getObjectLayer('Player Spawn');

        const spawn = spawnLayer.objects.find(
            (obj) => obj.name === 'Entrance'
        );

        // Create the players near the entrance,
        // one a little above the other
        this.player1 = this.physics.add.sprite(
            spawn.x - 30, spawn.y - 30, 'player1', 1
        );
        this.player2 = this.physics.add.sprite(
            spawn.x - 30, spawn.y + 30, 'player2', 1
        );

        // Small hitbox at the feet, same numbers as the graveyard room
        this.player1.setSize(20, 16);
        this.player1.setOffset(14, 28);

        this.player2.setSize(20, 16);
        this.player2.setOffset(14, 28);

        // Draw the players above all the map layers
        this.player1.setDepth(10);
        this.player2.setDepth(10);

        // Walking animations (only made if they don't exist yet)
        this.makeWalkAnims('player1');
        this.makeWalkAnims('player2');

        // Keyboard controls
        // Player 1 = arrow keys, Player 2 = W A S D (same as graveyard)
        this.cursors = this.input.keyboard.createCursorKeys();

        this.wasd = this.input.keyboard.addKeys({
            up: 'W',
            down: 'S',
            left: 'A',
            right: 'D'
        });

        // Keep players inside the map
        this.physics.world.setBounds(
            0, 0, map.widthInPixels, map.heightInPixels
        );

        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        // Camera setup
        this.cameras.main.setBounds(
            0, 0, map.widthInPixels, map.heightInPixels
        );

        // 1.5 = less stretched, less blurry. Try 2 if you want bigger.
        this.cameras.main.setZoom(2);
        this.cameras.main.roundPixels = true;

        // Camera follows Player 1 (same as graveyard)
        this.cameras.main.startFollow(this.player1);

        // Stop the browser from blurring the game when it stretches
        // it to fit the screen. Pixels stay sharp and square.
        this.game.canvas.style.imageRendering = 'pixelated';

        // When players leave the maze, put it back to normal
        // so the other rooms look exactly like before.
        this.events.once('shutdown', () => {
            this.game.canvas.style.imageRendering = '';
        });

        // Save these for the next steps
        this.map = map;
        this.spawn = spawn;
    }

    // Makes the 4 walking animations for one player,
    // using the same frames as the graveyard room
    makeWalkAnims(key) {
        const directions = {
            down: [1, 0, 1, 2],
            left: [4, 3, 4, 5],
            right: [7, 6, 7, 8],
            up: [10, 9, 10, 11]
        };

        Object.entries(directions).forEach(([dir, frames]) => {
            const animKey = `${key}-walk-${dir}`;

            // Skip if this animation was already made by another room
            if (this.anims.exists(animKey)) return;

            this.anims.create({
                key: animKey,
                frames: this.anims.generateFrameNumbers(key, { frames }),
                frameRate: 8,
                repeat: -1
            });
        });
    }

    // Moves one player based on its 4 keys
    movePlayer(player, keys, key) {
        const speed = 100; // same speed as graveyard

        player.setVelocity(0);

        if (keys.left.isDown) {
            player.setVelocityX(-speed);
            player.play(`${key}-walk-left`, true);

        } else if (keys.right.isDown) {
            player.setVelocityX(speed);
            player.play(`${key}-walk-right`, true);

        } else if (keys.up.isDown) {
            player.setVelocityY(-speed);
            player.play(`${key}-walk-up`, true);

        } else if (keys.down.isDown) {
            player.setVelocityY(speed);
            player.play(`${key}-walk-down`, true);

        } else {
            player.anims.stop();
        }
    }

    // Runs every frame
    update() {
        this.movePlayer(this.player1, this.cursors, 'player1');
        this.movePlayer(this.player2, this.wasd, 'player2');
    }
}