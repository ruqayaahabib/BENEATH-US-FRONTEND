import { useEffect, useRef, useState } from 'react';import Phaser from 'phaser';
import GameChat from '../components/GameChat/GameChat'
import socket from '../services/socket'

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

   // Socket Connection
useEffect(() => {
    function handleRoleAssigned(data) {
        initialSession.current = data.session;
        setPlayerRole(data.playerRole);

        console.log('Assigned role:', data.playerRole);
        console.log('Team ID:', data.teamId);
    }

    socket.on('game:role-assigned', handleRoleAssigned);

    socket.connect();

    return () => {
        socket.off('game:role-assigned', handleRoleAssigned);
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

            callbacks: { preBoot: game => { game.registry.set('playerRole', playerRole); game.registry.set('session', initialSession.current); } },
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
        if (index > 0) config.scene.unshift(config.scene.splice(index,1)[0]);
        const game = new Phaser.Game(config);
        game.registry.set('playerRole', playerRole);

        return () => {
            game.destroy(true);
        };
    }, [playerRole]);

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

            <GameChat user={user} />
        </div>
    )
}