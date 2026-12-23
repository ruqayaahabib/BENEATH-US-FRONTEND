import React, { useState, useEffect } from 'react'
import '../styles/HowToPlay.css'
import '../styles/Settings.css'
import AudioSystem from '../systems/AudioSystem'

function Settings({ onClose }) {

    const [music, setMusic] = useState(
        Number(localStorage.getItem('musicVolume') ?? 70)
    )

    const [sound, setSound] = useState(
        Number(localStorage.getItem('soundVolume') ?? 85)
    )

    const [fullscreen, setFullscreen] = useState(
        Boolean(document.fullscreenElement)
    )

    useEffect(() => {
        localStorage.setItem('musicVolume', music)
        localStorage.setItem('soundVolume', sound)

        AudioSystem.updateVolumes()
    }, [music, sound])

    useEffect(() => {
        const handleFullscreenChange = () => {
            setFullscreen(Boolean(document.fullscreenElement))
        }

        document.addEventListener(
            'fullscreenchange',
            handleFullscreenChange
        )

        return () => {
            document.removeEventListener(
                'fullscreenchange',
                handleFullscreenChange
            )
        }
    }, [])

    const toggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen()
            } else {
                await document.exitFullscreen()
            }
        } catch (error) {
            console.error(error)
        }
    }

    const resetSettings = async () => {
        setMusic(70)
        setSound(85)

        if (document.fullscreenElement) {
            await toggleFullscreen()
        }
    }

    return (
        <div className="htp-overlay">

            <div className="htp-modal settings-modal">

                <button
                    className="htp-close"
                    onClick={onClose}
                >
                    ×
                </button>

                <h1 className="htp-title">SETTINGS</h1>

                <h3 className="htp-section-title">AUDIO</h3>

                <div className="settings-group">

                    <div className="settings-label">
                        <span>Music Volume</span>
                        <span>{music}%</span>
                    </div>

                    <input
                        type="range"
                        min="0"
                        max="100"
                        value={music}
                        aria-label="Music Volume"
                        onChange={(e) => setMusic(Number(e.target.value))}
                        className="settings-slider"
                        style={{ '--progress': `${music}%` }}
                    />

                </div>

                <div className="settings-group">

                    <div className="settings-label">
                        <span>Sound Effects</span>
                        <span>{sound}%</span>
                    </div>

                    <input
                        type="range"
                        min="0"
                        max="100"
                        value={sound}
                        aria-label="Sound Effects"
                        onChange={(e) => setSound(Number(e.target.value))}
                        className="settings-slider"
                        style={{ '--progress': `${sound}%` }}
                    />

                </div>

                <h3 className="htp-section-title">DISPLAY</h3>

                <div className="settings-display">

                    <span>Fullscreen</span>

                    <button
                        className={`settings-toggle ${fullscreen ? 'enabled' : ''}`}
                        onClick={toggleFullscreen}
                        aria-pressed={fullscreen}
                    >
                        {fullscreen ? 'ON' : 'OFF'}
                    </button>

                </div>

                <div className="settings-footer">

                    <button
                        className="settings-reset"
                        onClick={resetSettings}
                    >
                        RESET TO DEFAULT
                    </button>

                </div>

            </div>

        </div>
    )
}

export default Settings