import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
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

export default function GamePage({ user }) {
    const gameContainer = useRef(null);

    // Socket Connection
    useEffect(() => {

        socket.connect()

        return () => {
            socket.disconnect()
        }

    }, [])

    useEffect(() => {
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

            scene: [
                GameScene,
                Hallway01Scene,
                LaboratoryScene,
                Hallway02Scene,
                BloodRoomAScene,
                BloodRoomBScene,
                MazeScene,
                GameOverScene
            ]
        };

        const game = new Phaser.Game(config);

        return () => {
            game.destroy(true);
        };
    }, []);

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