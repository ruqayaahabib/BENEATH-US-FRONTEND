export const BLOOD_GAME_CONFIG = {
    requiredContribution: 100,
    individualLimit: 60,

    rounds: [
        { units: 10, duration: 60 },
        { units: 20, duration: 45 },
        { units: 30, duration: 30 },
        { units: 40, duration: 20 }
    ]
};

export function createBloodGameState() {
    return {
        status: 'waiting',

        currentRound: 0,
        collectiveContribution: 0,
        timeRemaining: 60,

        players: {
            player1: {
                ready: false,
                contribution: 0,
                decision: null
            },

            player2: {
                ready: false,
                contribution: 0,
                decision: null
            }
        },

        history: [],
        failureReason: null
    };
}