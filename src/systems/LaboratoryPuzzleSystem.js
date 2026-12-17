export default class LaboratoryPuzzleSystem {

    constructor() {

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

        this.correctPassword = 'BEAST'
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

        if (this.selectedCompounds.length >= 2){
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
    analyze() {
        if (this.isComplete) {
            return {
                success: false,
                message: 'ALL REACTIONS COMPLETE'
            }
        }

        if (this.selectedCompounds.length !== 2){

            return {
                success: false,
                message: 'SELECT TWO COMPOUNDS'
            }
        }

        const first = this.compounds[this.selectedCompounds[0]]

        const second = this.compounds[this.selectedCompounds[1]]

        // Calculate the absolute difference
        const difference = Math.abs(first - second)
        const reaction = this.getCurrentReaction()

        // Incorrect reaction
        if (difference !== reaction.target) {

            this.clearSelection()

            return {
                success: false,
                message: 'REACTION FAILED'
            }
        }

        // Successful reaction
        this.revealedLetters.push(reaction.letter)

        this.currentReaction++

        this.clearSelection()

        // Check puzzle completion
        if (this.currentReaction === this.reactions.length) {
            this.isComplete = true
        }

        return {
            success: true,
            letter: reaction.letter,
            message: this.isComplete ? 'ALL REACTIONS COMPLETE' : 'REACTION SUCCESSFUL'
        }
    }

    // Validate terminal password
    validatePassword(password) {

        if (!this.isComplete){

            return {
                success: false,
                message: 'EXPERIMENT INCOMPLETE'
            }
        }

        if (password.trim().toUpperCase() !== this.correctPassword){
            return {
                success: false,
                message: 'ACCESS DENIED'
            }
        }

        this.isSolved = true

        return {
            success: true,
            message: 'ACCESS GRANTED'
        }
    }
}