const menuMusic = new Audio('/assets/audio/music/menu-theme.mp3')
menuMusic.loop = true
menuMusic.volume = 0.15

const buttonClick = new Audio('/assets/audio/sfx/menu-button-click.wav')
buttonClick.volume = 0.6

const AudioSystem = {
    playMenuMusic() {
        if (!menuMusic.paused) return

        menuMusic.play().catch(() => {
            // Browser may require user interaction first
        })
    },

    stopMenuMusic() {
        menuMusic.pause()
        menuMusic.currentTime = 0
    },

    playButtonClick() {
        buttonClick.currentTime = 0
        buttonClick.play().catch(() => {})
    }
}

export default AudioSystem