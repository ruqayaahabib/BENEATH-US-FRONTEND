import {
    BLOOD_GAME_CONFIG,
    createBloodGameState
} from './BloodGameState.js';

export default class BloodGameSystem {
    constructor() {
        this.config = BLOOD_GAME_CONFIG;
        this.state = createBloodGameState();

        this.timer = null;
        this.deadline = null;
        this.listeners = new Set();
    }

    // Subscribe to game state changes
    subscribe(listener) {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    notify() {
        this.listeners.forEach(listener => {
            listener();
        });
    }

    // Register player readiness
    setPlayerReady(playerId) {
        const player = this.state.players[playerId];

        if (!player || this.state.status !== 'waiting') {
            return false;
        }

        player.ready = true;

        const bothReady =
            this.state.players.player1.ready &&
            this.state.players.player2.ready;

        if (bothReady) {
            this.startRound();
        } else {
            this.notify();
        }

        return true;
    }

    // Get current round configuration
    getCurrentRound() {
        return this.config.rounds[
            this.state.currentRound
        ];
    }

    // Start the current round
    startRound() {
        const allowedStatuses = [
            'waiting',
            'roundComplete',
            'retry'
        ];

        if (
            !allowedStatuses.includes(this.state.status) ||
            !this.state.players.player1.ready ||
            !this.state.players.player2.ready
        ) {
            return false;
        }

        this.stopTimer();

        const round = this.getCurrentRound();

        this.state.status = 'active';

        this.state.players.player1.decision = null;
        this.state.players.player2.decision = null;

        this.state.timeRemaining = round.duration;

        this.startTimer();
        this.notify();

        return true;
    }

    // Start countdown
    startTimer() {
        this.stopTimer();

        this.deadline =
            Date.now() +
            this.state.timeRemaining * 1000;

        this.timer = setInterval(() => {
            this.state.timeRemaining = Math.max(
                0,
                Math.ceil(
                    (this.deadline - Date.now()) / 1000
                )
            );

            if (this.state.timeRemaining === 0) {
                this.failGame('TIME EXPIRED');
                return;
            }

            this.notify();
        }, 250);
    }

    // Stop countdown
    stopTimer() {
        if (this.timer !== null) {
            clearInterval(this.timer);
            this.timer = null;
        }

        this.deadline = null;
    }

    // Submit an irreversible decision
    submitDecision(playerId, decision) {
        if (this.state.status !== 'active') {
            return false;
        }

        if (!['donate', 'transfer'].includes(decision)) {
            return false;
        }

        const player = this.state.players[playerId];

        if (!player || player.decision !== null) {
            return false;
        }

        // Prevent submissions after the deadline
        if (Date.now() >= this.deadline) {
            this.state.timeRemaining = 0;
            this.failGame('TIME EXPIRED');

            return false;
        }

        player.decision = decision;

        const bothSubmitted =
            this.state.players.player1.decision !== null &&
            this.state.players.player2.decision !== null;

        if (bothSubmitted) {
            this.resolveRound();
        } else {
            this.notify();
        }

        return true;
    }

    // Calculate the result of both decisions
    resolveRound() {
        if (this.state.status !== 'active') {
            return;
        }

        const player1 = this.state.players.player1;
        const player2 = this.state.players.player2;

        if (
            player1.decision === null ||
            player2.decision === null
        ) {
            return;
        }

        this.stopTimer();

        const requiredUnits =
            this.getCurrentRound().units;

        let contribution1 = 0;
        let contribution2 = 0;

        // Both donate
        if (
            player1.decision === 'donate' &&
            player2.decision === 'donate'
        ) {
            contribution1 = requiredUnits / 2;
            contribution2 = requiredUnits / 2;
        }

        // Player 1 donates, Player 2 transfers
        else if (
            player1.decision === 'donate' &&
            player2.decision === 'transfer'
        ) {
            contribution1 = requiredUnits;
        }

        // Player 1 transfers, Player 2 donates
        else if (
            player1.decision === 'transfer' &&
            player2.decision === 'donate'
        ) {
            contribution2 = requiredUnits;
        }

        // Record individual contributions
        player1.contribution += contribution1;
        player2.contribution += contribution2;

        // Record collective contribution
        this.state.collectiveContribution +=
            contribution1 + contribution2;

        // Store decisions for the later story reveal
        this.state.history.push({
            round: this.state.currentRound + 1,

            player1Decision: player1.decision,
            player2Decision: player2.decision,

            player1Contribution: contribution1,
            player2Contribution: contribution2,

            collectiveContribution:
                this.state.collectiveContribution
        });

        // Check individual extraction limits
        if (
            player1.contribution >
                this.config.individualLimit ||
            player2.contribution >
                this.config.individualLimit
        ) {
            this.failGame(
                'CRITICAL EXTRACTION LIMIT EXCEEDED'
            );

            return;
        }

        // Both selected transfer
        if (
            contribution1 === 0 &&
            contribution2 === 0
        ) {
            this.state.status = 'retry';

            this.notify();
            return;
        }

        // Check victory
        if (
            this.state.collectiveContribution >=
            this.config.requiredContribution
        ) {
            this.winGame();
            return;
        }

        // Prepare for the next round
        this.state.status = 'roundComplete';

        this.notify();
    }

    // Continue or repeat the current round
    nextRound() {
        if (this.state.status === 'retry') {
            return this.startRound();
        }

        if (this.state.status !== 'roundComplete') {
            return false;
        }

        if (
            this.state.currentRound + 1 >=
            this.config.rounds.length
        ) {
            return false;
        }

        this.state.currentRound++;

        return this.startRound();
    }

    // Successful completion
    winGame() {
        this.stopTimer();

        this.state.status = 'won';

        this.notify();
    }

    // Failed challenge
    failGame(reason) {
        this.stopTimer();

        this.state.status = 'lost';
        this.state.failureReason = reason;

        this.notify();
    }

    // Return only information visible to this player
    getPlayerView(playerId) {
        const player = this.state.players[playerId];

        if (!player) {
            return null;
        }

        const companionId =
            playerId === 'player1'
                ? 'player2'
                : 'player1';

        const companion =
            this.state.players[companionId];

        return {
            status: this.state.status,

            round: this.state.currentRound + 1,
            totalRounds: this.config.rounds.length,

            roundRequirement:
                this.getCurrentRound().units,

            collectiveContribution:
                this.state.collectiveContribution,

            requiredContribution:
                this.config.requiredContribution,

            timeRemaining:
                this.state.timeRemaining,

            personalContribution:
                player.contribution,

            personalDecision:
                player.decision,

            ready: player.ready,

            companionReady:
                companion.ready,

            companionSubmitted:
                companion.decision !== null,

            failureReason:
                this.state.failureReason
        };
    }

    // Reset the entire challenge
    reset() {
        this.stopTimer();

        this.state = createBloodGameState();

        this.notify();
    }

    // Clean up when leaving the game
    destroy() {
        this.stopTimer();
        this.listeners.clear();
    }
}

export const bloodGame = new BloodGameSystem();