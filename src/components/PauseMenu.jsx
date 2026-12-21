import { useState } from 'react'
import HowToPlay from './HowToPlay'
import Settings from './Settings'
import '../styles/PauseMenu.css'

function PauseMenu({ onResume, onExit }) {

    const [activeMenu, setActiveMenu] = useState(null)

    return (
        <div className="pause-overlay">

            <div className="pause-modal">

                <h1 className="pause-title">
                    GAME PAUSED
                </h1>

                <p className="pause-status">
                    Both players are paused.
                </p>

                <div className="pause-menu">

                    <button className="pause-btn" onClick={onResume}>
                        Resume Game
                    </button>

                    <button
                        className="pause-btn"
                        onClick={() => setActiveMenu('settings')}
                    >
                        Settings
                    </button>

                    <button
                        className="pause-btn"
                        onClick={() => setActiveMenu('instructions')}
                    >
                        How to Play
                    </button>

                    <button
                        className="pause-btn pause-exit-btn"
                        onClick={() => setActiveMenu('exit')}>
                        Exit Game
                    </button>

                </div>

                <p className="pause-hint">
                    [ ESC ] Resume Game
                </p>

            </div>

            {activeMenu === 'settings' && (
                <Settings
                    onClose={() => setActiveMenu(null)}
                />
            )}

            {activeMenu === 'instructions' && (
                <HowToPlay
                    onClose={() => setActiveMenu(null)}
                />
            )}

            {activeMenu === 'exit' && (
                <div className="pause-confirm-overlay">

                    <div className="pause-confirm-modal">
                        <h2>EXIT GAME?</h2>
                        <p>
                            Are you sure you want to exit?
                            Both players will return to the main menu.
                        </p>

                        <div className="pause-confirm-actions">
                            <button
                                className="pause-btn"
                                onClick={() => setActiveMenu(null)}
                            >
                                Cancel
                            </button>

                            <button
                                className="pause-btn pause-exit-btn"
                                onClick={onExit}
                            >
                                Exit Game
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    )
}

export default PauseMenu