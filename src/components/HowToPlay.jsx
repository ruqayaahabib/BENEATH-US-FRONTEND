import React from 'react'
import '../styles/HowToPlay.css'

function HowToPlay({ onClose }) {
    return (
        <div className="htp-overlay">
            <div className="htp-modal">

                <button className="htp-close" onClick={onClose}>
                    x
                </button>

                <h1 className="htp-title">HOW TO PLAY</h1>

                <div className="htp-intro">
                    <h2>TWO PLAYERS. ONE WAY OUT.</h2>
                    <p>
                        Work together, explore the underground facility,
                        solve puzzles, and find your way out.
                    </p>
                </div>

                <h3 className="htp-section-title">CONTROLS</h3>

                <div className="htp-controls">

                    <div className="htp-control">
                        <div className="htp-arrows">
                            <div className="htp-arrow-row">
                                <span className="htp-key">↑</span>
                            </div>

                            <div className="htp-arrow-row">
                                <span className="htp-key">←</span>
                                <span className="htp-key">↓</span>
                                <span className="htp-key">→</span>
                            </div>
                        </div>

                        <span>Move your character</span>
                    </div>

                    <div className="htp-control">
                        <div className="htp-key-area">
                            <span className="htp-key">Z</span>
                        </div>

                        <span>Inspect objects and clues</span>
                    </div>

                    <div className="htp-control">
                        <div className="htp-key-area">
                            <span className="htp-key htp-esc">ESC</span>
                        </div>

                        <span>Pause the game</span>
                    </div>

                </div>

                <h3 className="htp-section-title">SURVIVAL RULES</h3>

                <ul className="htp-rules">
                    <li>Communicate with your teammate.</li>
                    <li>Inspect your surroundings carefully.</li>
                    <li>Solve puzzles to unlock the next room.</li>
                </ul>

            </div>
        </div>
    )
}

export default HowToPlay