const menuMusic = new Audio('/assets/audio/music/menu-theme.mp3')
menuMusic.loop = true

const buttonClick = new Audio('/assets/audio/sfx/menu-button-click.wav')
const gameSounds = new Map()

const musicKeys = [
    'graveyardAmbience',
    'hallwayAmbience',
    'labAmbience',
    'bloodAmbience',
    'mazeAmbience',
    'chaseMusic'
]

const AudioSystem = {

    updateVolumes() {
        const music = Number(localStorage.getItem('musicVolume') ?? 70)
        const sound = Number(localStorage.getItem('soundVolume') ?? 85)

        menuMusic.volume = 0.15 * (music / 100)
        buttonClick.volume = 0.6 * (sound / 100)
        for (const [gameSound, baseVolume] of gameSounds) {
            const level = musicKeys.includes(gameSound.key) ? music / 100 : sound / 100

            gameSound.setVolume(baseVolume * level)
            gameSound.setMute(level === 0)
        }
    },


    add(manager, key, config) {
        const music = Number(localStorage.getItem('musicVolume') ?? 70)
        const sound = Number(localStorage.getItem('soundVolume') ?? 85)

        const baseVolume = config.volume ?? 1

        const level = musicKeys.includes(key)
            ? music / 100
            : sound / 100

        const gameSound = manager.add(key, {
            ...config,
            volume: baseVolume * level
        })

        gameSounds.set(gameSound, baseVolume)
        gameSound.setMute(level === 0)

        gameSound.once('destroy', () => {
            gameSounds.delete(gameSound)
        })

        return gameSound
    },

    setVolume(gameSound, baseVolume) {
        if (!gameSounds.has(gameSound)) return

        gameSounds.set(gameSound, baseVolume)

        const music = Number(localStorage.getItem('musicVolume') ?? 70)
        const sound = Number(localStorage.getItem('soundVolume') ?? 85)

        const level = musicKeys.includes(gameSound.key)
            ? music / 100
            : sound / 100

        gameSound.setVolume(baseVolume * level)
        gameSound.setMute(level === 0)
    },

    play(manager, key, config) {
        const gameSound = this.add(manager, key, config)

        gameSound.once('complete', () => {
            gameSound.destroy()
        })

        return gameSound.play()
    },

    playMenuMusic() {
        this.updateVolumes()

        if (!menuMusic.paused) return

        menuMusic.play().catch(() => { })
    },

    stopMenuMusic() {
        menuMusic.pause()
        menuMusic.currentTime = 0
    },

    playButtonClick() {
        this.updateVolumes()

        buttonClick.currentTime = 0
        buttonClick.play().catch(() => { })
    }
}

export default AudioSystem