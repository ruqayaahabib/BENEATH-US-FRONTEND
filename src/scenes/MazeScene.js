import Phaser from 'phaser';

export default class MazeScene extends Phaser.Scene {
    constructor() {
        super('MazeScene');
    }

    preload() {
        // Map data: spawn point and walls (collision)
        this.load.tilemapTiledJSON('mazeMap', '/assets/maps/maze.json');

        // The pixel-art maze picture (floor + walls only)
        this.load.image('mazeHD', '/assets/tilesets/maze_tiles.png');

        // Characters (same as graveyard)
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
        const map = this.make.tilemap({ key: 'mazeMap' });

        // Keep the maze pixel art crisp (no blurry smoothing)
        this.textures.get('mazeHD').setFilter(Phaser.Textures.FilterMode.NEAREST);

        // Show the maze picture at the map's size
        this.add.image(0, 0, 'mazeHD')
            .setOrigin(0, 0)
            .setDisplaySize(map.widthInPixels, map.heightInPixels)
            .setDepth(0);

        // ---- Spawn point (from Tiled) ----
        const spawn = map.getObjectLayer('PlayerSpawns').objects
            .find((obj) => obj.name === 'Entrance');

        // ---- Players ----
        this.player1 = this.physics.add.sprite(spawn.x, spawn.y - 20, 'player1', 1);
        this.player2 = this.physics.add.sprite(spawn.x - 60, spawn.y - 20, 'player2', 1);

        // Small feet hitbox (same as graveyard)
        this.player1.setSize(20, 16).setOffset(14, 28);
        this.player2.setSize(20, 16).setOffset(14, 28);

        this.makeWalkAnims('player1');
        this.makeWalkAnims('player2');

        // ---- Walls: invisible boxes from the "Collision" layer ----
        this.walls = this.physics.add.staticGroup();

        map.getObjectLayer('Collision').objects.forEach((obj) => {
            this.addWallBox(obj.x, obj.y, obj.width, obj.height);
        });

        // Players can't walk through walls
        this.physics.add.collider(this.player1, this.walls);
        this.physics.add.collider(this.player2, this.walls);

        // ---- Controls: arrows = Player 1, WASD = Player 2 ----
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' });

        // ---- Keep players and camera inside the map ----
        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.player1.setCollideWorldBounds(true);
        this.player2.setCollideWorldBounds(true);

        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

        // Zoom 2 = every pixel exactly 2x2 on screen = crisp
        this.cameras.main.setZoom(2);
        this.cameras.main.roundPixels = true;
        this.cameras.main.startFollow(this.player1, true);

        // Stop the browser blurring the game when it stretches it.
        // Put it back to normal when leaving the maze so other rooms don't change.
        this.game.canvas.style.imageRendering = 'pixelated';
        this.events.once('shutdown', () => {
            this.game.canvas.style.imageRendering = '';
        });

        // ---- Darkness + light around each character ----
        this.makeDarkness();

        this.map = map;
        this.spawn = spawn;
    }

    // An invisible solid box (x, y = top-left corner, like in Tiled)
    addWallBox(x, y, width, height) {
        const box = this.add.zone(x + width / 2, y + height / 2, width, height);
        this.walls.add(box);
        return box;
    }

    // Makes a dark layer that covers the whole screen.
    // Every frame we cut a soft, glowing hole around each player.
    makeDarkness() {
        const cam = this.cameras.main;

        // How dark the maze is (0 = no dark, 1 = pitch black)
        this.darkAmount = 0.93;

        // Size of the light circle around each player
        this.lightRadius = 190;

        // A canvas the size of the game screen that we draw the darkness on
        this.darkTexture = this.textures.createCanvas('mazeDarkness', cam.width, cam.height);

        // On top of everything, stuck to the screen
        this.darkness = this.add.image(cam.width / 2, cam.height / 2, 'mazeDarkness')
            .setScrollFactor(0)
            .setScale(1 / cam.zoom)
            .setDepth(1000000);

        // Remove the canvas when leaving the maze
        this.events.once('shutdown', () => {
            this.textures.remove('mazeDarkness');
        });
    }

    // Redraws the darkness with light holes at the players' positions
    drawDarkness() {
        const cam = this.cameras.main;
        const ctx = this.darkTexture.context;
        const w = cam.width;
        const h = cam.height;

        // 1. Fill the whole screen with darkness
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = `rgba(0, 0, 0, ${this.darkAmount})`;
        ctx.fillRect(0, 0, w, h);

        // 2. Cut a soft round hole around each player
        ctx.globalCompositeOperation = 'destination-out';

        [this.player1, this.player2].forEach((player) => {
            const x = (player.x - cam.worldView.x) * cam.zoom;
            const y = (player.y - cam.worldView.y) * cam.zoom;

            const glow = ctx.createRadialGradient(x, y, 0, x, y, this.lightRadius);
            glow.addColorStop(0, 'rgba(0, 0, 0, 1)');
            glow.addColorStop(0.5, 'rgba(0, 0, 0, 0.8)');
            glow.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(x, y, this.lightRadius, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalCompositeOperation = 'source-over';

        // 3. Send the new drawing to the game
        this.darkTexture.refresh();
    }

    // Walking animations (skips any the graveyard already made)
    makeWalkAnims(key) {
        const directions = {
            down: [1, 0, 1, 2],
            left: [4, 3, 4, 5],
            right: [7, 6, 7, 8],
            up: [10, 9, 10, 11]
        };

        Object.entries(directions).forEach(([dir, frames]) => {
            const animKey = `${key}-walk-${dir}`;
            if (this.anims.exists(animKey)) return;

            this.anims.create({
                key: animKey,
                frames: this.anims.generateFrameNumbers(key, { frames }),
                frameRate: 8,
                repeat: -1
            });
        });
    }

    // Move one player with its 4 keys
    movePlayer(player, keys, key) {
        const speed = 100;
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

    update() {
        this.movePlayer(this.player1, this.cursors, 'player1');
        this.movePlayer(this.player2, this.wasd, 'player2');

        // Whoever is lower on the screen is drawn in front (feet position)
        this.player1.setDepth(this.player1.y + 20);
        this.player2.setDepth(this.player2.y + 20);

        // Light follows the players
        this.drawDarkness();
    }
}