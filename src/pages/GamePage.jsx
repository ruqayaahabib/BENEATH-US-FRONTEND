import { useEffect, useRef, useState } from 'react'; import Phaser from 'phaser';
import GameChat from '../components/GameChat/GameChat'
import socket from '../services/socket'
import { useNavigate, useLocation } from 'react-router'
import PauseMenu from '../components/PauseMenu'

import GameScene from '../scenes/GameScene';
import Hallway01Scene from '../scenes/Hallway01Scene';
import LaboratoryScene from '../scenes/LaboratoryScene';
import BloodRoomAScene from '../scenes/BloodRoomAScene';
import BloodRoomBScene from '../scenes/BloodRoomBScene';
import MazeScene from '../scenes/MazeScene';
import GameOverScene from '../scenes/GameOverScene';
import Hallway02Scene from '../scenes/Hallway02Scene';
import Hallway03Scene from '../scenes/Hallway03Scene';

export default function GamePage({ user }) {
    const gameContainer = useRef(null);
    const [playerRole, setPlayerRole] = useState(null);
    const initialSession = useRef(null);
    const isNewGame = useRef(false);
    const gameRef = useRef(null);
    const pausedRef = useRef(false);
    const enteredRef = useRef(false);

    const navigate = useNavigate();

    const location = useLocation();

    const entryMode = new URLSearchParams(location.search).get('mode') === 'new' ? 'new' : 'continue';

    const [isPaused, setIsPaused] = useState(false);
    const [bothPaused, setBothPaused] = useState(false);
    const [timeExpired, setTimeExpired] = useState(false);

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.defaultPrevented) return;
            if (event.key === 'Escape' && !event.repeat) {
                event.preventDefault();

                if (timeExpired || !playerRole || !socket.connected) return;

                socket.emit('game:pause', {
                    paused: !pausedRef.current
                });
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [timeExpired, playerRole]);


    // Socket Connection
    useEffect(() => {
        function handleRoleAssigned(data) {
            if (enteredRef.current && data.session?.exited) {
                handleGameExited();
                return;
            }

            const mode = enteredRef.current ? 'continue' : entryMode;

            socket.timeout(10000).emit(
                'game:enter',
                { mode },
                (error, response) => {

                    if (error || !response?.success) {

                        navigate('/', {
                            replace: true,
                            state: {
                                gameError: response?.message ||
                                    'Unable to enter the game.'
                            }
                        });

                        return;
                    }
                    if (!enteredRef.current) {
                        isNewGame.current = mode === 'new';
                    }
                    enteredRef.current = true;

                    initialSession.current = response.session;

                    setPlayerRole(data.playerRole);

                    gameRef.current?.registry.set(
                        'session',
                        response.session
                    );

                    handleGameState(response.session);

                    if (mode === 'new') {
                        navigate('/game?mode=continue', {
                            replace: true
                        });
                    }

                    console.log('Assigned role:', data.playerRole);
                    console.log('Team ID:', data.teamId);
                }
            );
        }

        function handleGameState(data) {
            if (!enteredRef.current || !data) return;
            const paused = data.bothPaused === true;

            pausedRef.current = paused;

            setIsPaused(paused);
            setBothPaused(paused);

            gameRef.current?.registry.set('isPaused', paused);

            const expired =
                data.timer?.scene === data.scene &&
                data.timer?.expired === true;

            setTimeExpired(expired);
        }

        socket.on('game:state', handleGameState);

        socket.on('game:role-assigned', handleRoleAssigned);

        function handleGameExited() {
            enteredRef.current = false;
            pausedRef.current = false;

            setIsPaused(false);
            setBothPaused(false);

            navigate('/');
        }

        socket.on('game:exited', handleGameExited);

        socket.connect();

        return () => {
            socket.off('game:role-assigned', handleRoleAssigned);
            socket.off('game:state', handleGameState);
            socket.off('game:exited', handleGameExited);
            socket.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!playerRole) return;
        const config = {
            type: Phaser.AUTO,
            parent: gameContainer.current,
            width: 768,
            height: 512,
            pixelArt: false,
            antialias: true,
            backgroundColor: '#151515',

            scale: {
                mode: Phaser.Scale.FIT,
                autoCenter: Phaser.Scale.CENTER_BOTH
            },

            physics: {
                default: 'arcade',
                arcade: {
                    gravity: { x: 0, y: 0 },
                    debug: false
                }
            },

            callbacks: {
                preBoot: game => {
                    game.registry.set('playerRole', playerRole);
                    game.registry.set('session', initialSession.current);
                    game.registry.set('isPaused', pausedRef.current);
                    game.registry.set('isNewGame', isNewGame.current);
                }
            },
            scene: [
                GameScene,
                Hallway01Scene,
                LaboratoryScene,
                Hallway02Scene,
                BloodRoomAScene,
                BloodRoomBScene,
                Hallway03Scene,
                MazeScene,
                GameOverScene
            ]
        };

        const key = initialSession.current?.scene;
        const index = config.scene.findIndex(Scene => new Scene().sys.settings.key === key);
        if (index > 0) config.scene.unshift(config.scene.splice(index, 1)[0]);
        const game = new Phaser.Game(config);
        gameRef.current = game;
        game.registry.set('playerRole', playerRole);

        return () => {
            game.destroy(true);
            gameRef.current = null;
        };
    }, [playerRole]);


    function handleResume() {
        if (socket.connected) {
            socket.emit('game:pause', {
                paused: false
            });
        }
    }

    function handleExit() {
        if (socket.connected) {
            socket.emit('game:exit');
        }
    }

    return (
        <div
            style={{
                position: 'relative',
                width: '100%',
                height: '100dvh',
                overflow: 'hidden',
                backgroundColor: '#151515'
            }}>
            <div
                ref={gameContainer}
                style={{
                    width: '100%',
                    height: '100%'
                }}
            />

            <GameChat user={user} isPaused={isPaused} />
            {isPaused && !timeExpired && (
                <PauseMenu
                    onResume={handleResume}
                    onExit={handleExit}
                    bothPaused={bothPaused}
                />
            )}
        </div>
    )
}