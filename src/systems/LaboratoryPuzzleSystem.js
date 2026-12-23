import socket from '../services/socket';
import AudioSystem from './AudioSystem';

export default class LaboratoryPuzzleSystem {

    constructor(scene) {

        // Compound values
        this.compounds = {
            1: 3,
            2: 6,
            3: 9,
            4: 4,
            5: 8,
            6: 11
        }

        // Reaction configuration
        this.reactions = [
            { target: 8, letter: 'S' },
            { target: 5, letter: 'B' },
            { target: 7, letter: 'T' },
            { target: 6, letter: 'E' },
            { target: 4, letter: 'A' }
        ]

        // Puzzle state
        this.currentReaction = 0
        this.selectedCompounds = []
        this.revealedLetters = []

        this.isComplete = false
        this.isSolved = false

        this.pending = false;
        this.applyState = (state, playSound = true) => {
            if (!state) return;

            const previousReaction = this.currentReaction;
            const previouslySolved = this.isSolved;

            this.currentReaction = state.reaction || 0;

            this.revealedLetters = this.reactions
                .slice(0, this.currentReaction)
                .map(r => r.letter);

            this.isComplete = this.currentReaction === 5;
            this.isSolved = !!state.laboratory;

            // Correct reaction sound
            if (playSound && this.currentReaction > previousReaction) {
                AudioSystem.play(scene.sound, 'puzzleCorrect', {
                    volume: 0.25
                });
            }

            // Door unlocking sound
            if (playSound && !previouslySolved && this.isSolved) {
                AudioSystem.play(scene.sound, 'doorOpenSound', {
                    volume: 0.25
                });
            }

            scene.analyzerUI?.render();
        };
        this.applyState(scene.registry.get('session'), false);

        this.onRole = a => this.applyState(a.session, false);
        socket.on('game:state', this.applyState); socket.on('game:role-assigned', this.onRole);
        scene.events.once('shutdown', () => { socket.off('game:state', this.applyState); socket.off('game:role-assigned', this.onRole); });
    }

    // Get current reaction
    getCurrentReaction() {
        return this.reactions[this.currentReaction]
    }

    // Select or deselect a compound
    selectCompound(compoundId) {

        if (this.isComplete) return false
        if (!this.compounds[compoundId]) return false

        const index = this.selectedCompounds.indexOf(compoundId)

        if (index !== -1) {
            this.selectedCompounds.splice(index, 1)
            return true
        }

        if (this.selectedCompounds.length >= 2) {
            return false
        }
        this.selectedCompounds.push(compoundId)
        return true
    }

    // Clear selected compounds
    clearSelection() {
        this.selectedCompounds = []
    }

    // Analyze selected compounds
    async analyze() {
        if (this.pending || this.selectedCompounds.length !== 2) return { success: false, message: 'SELECT TWO COMPOUNDS' };
        this.pending = true;
        try { const result = await socket.timeout(5000).emitWithAck('lab:reaction', { index: this.currentReaction, ids: [...this.selectedCompounds] }); this.clearSelection(); return result; } catch { return { success: false, message: 'CONNECTION ERROR' }; } finally { this.pending = false; }
    }

    // Validate terminal password
    async validatePassword(password) { try { return await socket.timeout(5000).emitWithAck('lab:password', password); } catch { return { success: false }; } }
}
