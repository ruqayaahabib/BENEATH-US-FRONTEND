export default class GasSystem {
    constructor(scene, interactionObjects, mapScale) {
        this.scene = scene;
        this.emitters = [];
        this.isActive = false;

        this.vents = interactionObjects.filter(
            object => /^GasVent[1-6]$/.test(object.name)
        );

        this.vents.forEach(vent => {
            const x = (
                vent.x + vent.width / 2
            ) * mapScale;

            const y = (
                vent.y + vent.height / 2
            ) * mapScale;

            const isLeft = x < scene.mapWidth / 2;

            const emitter = scene.add.particles(
                x,
                y,
                'gasParticle',
                {
    emitting: false,

    lifespan: {
        min: 3000,
        max: 4000
    },

    speedX: isLeft
        ? { min: 25, max: 55 }
        : { min: -55, max: -25 },

    speedY: {
        min: -15,
        max: 15
    },

    scale: {
        start: 0.12,
        end: 0.45
    },

    alpha: {
        start: 0.32,
        end: 0
    },

    frequency: 400,
    quantity: 1,

    maxAliveParticles: 10
}
            );

            emitter.setDepth(40);

            this.emitters.push(emitter);
        });

        console.log(
            'Gas vents detected:',
            this.vents.length
        );
    }

    start() {
        if (this.isActive) {
            return;
        }

        this.isActive = true;

        this.emitters.forEach(emitter => {
            emitter.start();
        });

        console.log('Gas release started');
    }

    stop() {
        this.isActive = false;

        this.emitters.forEach(emitter => {
            emitter.stop();
        });
    }

    destroy() {
        this.emitters.forEach(emitter => {
            emitter.destroy();
        });

        this.emitters = [];
        this.isActive = false;
    }
}