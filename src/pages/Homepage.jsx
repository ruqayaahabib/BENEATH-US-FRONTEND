import React, { useState } from 'react'
import { Link } from 'react-router'
import HowToPlay from '../components/HowToPlay'
import '../styles/Homepage.css'
import Settings from '../components/Settings'

function Homepage() {

    const [showHowToPlay, setShowHowToPlay] = useState(false)
    const [showSettings, setShowSettings] = useState(false)

    return (
        <div className="homepage">

            <div className="home-menu">

                <Link to="/create-team" className="home-btn">
                    Start Game
                </Link>

                <Link to="/teams" className="home-btn">
                    Join Team
                </Link>

                <button
                    className="home-btn"
                    onClick={() => setShowHowToPlay(true)}
                >
                    How to Play
                </button>

                <button
                    className="home-btn"
                    onClick={() => setShowSettings(true)}>
                    Settings
                </button>

            </div>

            {showHowToPlay && (
                <HowToPlay
                    onClose={() => setShowHowToPlay(false)}
                />
            )}

            {showSettings && (
                <Settings
                    onClose={() => setShowSettings(false)}
                />
            )}

        </div>
    )
}

export default Homepage