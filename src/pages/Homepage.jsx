import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router'
import api from '../services/api'
import HowToPlay from '../components/HowToPlay'
import '../styles/Homepage.css'
import Settings from '../components/Settings'
import socket from '../services/socket'

function Homepage({ user }) {
    const [showHowToPlay, setShowHowToPlay] = useState(false)
    const [showSettings, setShowSettings] = useState(false)

    const navigate = useNavigate()
    const location = useLocation()

    const [loading, setLoading] = useState(false)
    const [isFading, setIsFading] = useState(false)
    const [error, setError] = useState(location.state?.gameError || '')

    useEffect(() => {
        if (!user || !localStorage.getItem('token')) return;

        function handleGameState(session) {
            if (session?.gameActive && !session.exited) {
                navigate('/game?mode=continue');
            }
        }

        function handleRoleAssigned(data) {
            console.log('Homepage Team:', data.teamId);
            handleGameState(data.session);
        }

        socket.on('game:state', handleGameState);
        socket.on('game:role-assigned', handleRoleAssigned);

        socket.connect();

        return () => {
            socket.off('game:state', handleGameState);
            socket.off('game:role-assigned', handleRoleAssigned);
            socket.disconnect();
        };

    }, [navigate, user]);

    async function handleGameEntry(mode) {
        setError('')

        if (!localStorage.getItem('token')) {
            navigate('/sign-in')
            return
        }

        try {
            setLoading(true)

            const response = await api.get('/teams/my-team')
            const team = response.data

            if (team.members.length < (team.max_members ?? 2)) {
                setError('Waiting for a second player.')
                return
            }

            if (mode === 'new') {
                setIsFading(true)

                await new Promise(resolve => setTimeout(resolve, 1000))
            }

            navigate(`/game?mode=${mode}`)

        } catch (err) {

            if (err.response?.status === 404) {

                if (mode === 'new') {
                    navigate('/create-team')
                } else {
                    setError('You need a team to continue.')
                }

            } else if (err.response?.status === 401) {
                navigate('/sign-in')
            } else {
                setError('Unable to load your team.')
            }

        } finally {
            setLoading(false)
        }
    }




    return (
        <div className="homepage">
            <div
                className={`game-fade-overlay ${isFading ? 'active' : ''}`}
            />

            <div className="home-menu">

                <button
                    className="home-btn"
                    disabled={loading || isFading}
                    onClick={() => handleGameEntry('new')}
                >
                    Start Game
                </button>

                <button
                    className="home-btn"
                    disabled={loading}
                    onClick={() => handleGameEntry('continue')}
                >
                    Continue Game
                </button>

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

            {error && (
                <div className="home-notification" role="alert">
                    <span>{error}</span>

                    <button onClick={() => setError('')} aria-label="Close">
                        ×
                    </button>
                </div>
            )}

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