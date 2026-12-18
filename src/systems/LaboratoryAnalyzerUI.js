export default class LaboratoryAnalyzerUI {

    constructor(scene, puzzleSystem) {
        this.scene = scene
        this.puzzleSystem = puzzleSystem

        this.isActive = false
        this.elements = []
        this.bottleButtons = []
        this.selectedSlots = []
        this.letterSlots = []
        this.isCompleting = false
        this.createInterface()
    }

    // Register UI elements
    registerElement(element, depth = 100) {
        element.setDepth(depth)
        element.setVisible(false)

        this.elements.push(element)
        this.scene.cameras.main.ignore(element)
        return element
    }

    // Convert artwork coordinates to screen coordinates
    getImagePosition(x, y) {
        const bounds = this.panel.getBounds()
        return {
            x: bounds.x + (x / 1536) * bounds.width,
            y: bounds.y + (y / 1024) * bounds.height
        }
    }

    // Create analyzer interface
    createInterface() {
        const scene = this.scene
        const width = scene.scale.width
        const height = scene.scale.height

        // Dark background
        this.registerElement(
            scene.add.rectangle(
                width / 2,
                height / 2,
                width,
                height,
                0x000000,
                0.85
            )
        )

        // Analyzer artwork
        this.panel = this.registerElement(
            scene.add.image(
                width / 2,
                height / 2,
                'labAnalyzer'
            ), 101
        )

        const scale = Math.min(
            width * 0.95 / this.panel.width,
            height * 0.95 / this.panel.height
        )
        this.panel.setScale(scale)
        // Bottle buttons
        this.createBottleButtons()

        // Current reaction
        this.reactionText = this.createDisplay(
            1152, 298, 270, 48,
            'REACTION 1 / 5', 32
        )

        // Target value
        this.targetText = this.createDisplay(
            1152, 437, 220, 100,
            '08', 85
        )

        // Selected compound slots
        this.selectedSlots.push(
            this.createDisplay(
                428, 586, 130, 80,
                '', 60
            )
        )

        this.selectedSlots.push(
            this.createDisplay(
                746, 586, 130, 80,
                '', 60
            )
        )

        // Recovered letter slots
        const letterPositions = [
            524, 647, 770, 893, 1015
        ]

        letterPositions.forEach(x => {
            const slot = this.createDisplay(
                x, 770, 72, 60,
                '?', 52
            )
            this.letterSlots.push(slot)
        })

        // Analyze button
        this.analyzeButton = this.createButton(
            1077, 587, 310, 75,
            () => { 
                this.analyze()
            }
        )

        // Reaction status
        this.statusText = this.createDisplay(
            768, 655, 700, 24, '', 23
        )
    }

    // Create dynamic text over the artwork
    createDisplay(x, y, width, height, content, fontSize) {
        const position = this.getImagePosition(x, y)
        const scale = this.panel.displayWidth / 1536

        // Cover original static text
        this.registerElement(
            this.scene.add.rectangle(
                position.x,
                position.y,
                width * scale,
                height * scale,
                0x071207
            ), 102
        )

        const text = this.scene.add.text(
            position.x, position.y,
            content,
            {
                fontFamily: 'monospace',
                fontSize: `${Math.round(fontSize * scale)}px`,
                fontStyle: 'bold',
                color: '#79d65a'
            }
        ).setOrigin(0.5)

        text.setShadow(
            0, 0, '#65c94b', 4, false, true
        )
        return this.registerElement(text, 103)
    }

    // Create interactive artwork button
    createButton(x, y, width, height, callback) {
        const position = this.getImagePosition(x, y)
        const scale = this.panel.displayWidth / 1536
        const button = this.scene.add.rectangle(
            position.x,
            position.y,
            width * scale,
            height * scale,
            0x79d65a, 0
        )
        button.setInteractive({
            useHandCursor: true
        })

        button.on('pointerover', () => {
            if (!this.isActive) return
            button.setFillStyle(0x79d65a, 0.15)
        })

        button.on('pointerout', () => {
            button.setFillStyle(0x79d65a, 0)
            this.updateBottleHighlights()
        })

        button.on('pointerdown', () => {
            if (!this.isActive) return
            callback()
        })
        return this.registerElement(button, 104)
    }

    // Create six clickable bottles
    createBottleButtons() {
        const bottlePositions = [
            320, 437, 554, 670, 786, 902
        ]
        bottlePositions.forEach((x, index) => {
            const compoundId = index + 1
            const button = this.createButton(
                x, 389, 100, 200,
                () => {
                    this.puzzleSystem.selectCompound(
                        compoundId
                    )
                    this.render()
                }
            )
            this.bottleButtons.push({
                id: compoundId,
                button: button
            })
        })
    }

    // Highlight selected bottles
    updateBottleHighlights() {
        this.bottleButtons.forEach(bottle => {
            const selected =
                this.puzzleSystem.selectedCompounds.includes(
                    bottle.id
                )
            bottle.button.setFillStyle(
                0x79d65a,
                selected ? 0.25 : 0
            )
            bottle.button.setStrokeStyle(
                selected ? 2 : 0,
                0x79d65a
            )
        })
    }

    // Analyze selected compounds
    async analyze() {

        if (this.puzzleSystem.isComplete) return
        if (this.puzzleSystem.pending) return;
        const result = await this.puzzleSystem.analyze()
        this.statusText.setText(result.message)

        this.statusText.setColor(
            result.success ? '#79d65a' : '#ff4141'
        )
        this.render()

        // Check experiment completion
        if (this.puzzleSystem.isComplete) {
            this.completeExperiment()
        }
    }

    // Experiment completion effect
    completeExperiment() {
        this.isCompleting = true
        this.statusText.setText('EXPERIMENT COMPLETE')
        this.statusText.setColor('#9cff57')

        // Disable analyzer button
        this.analyzeButton.disableInteractive()

        // Disable bottle buttons
        this.bottleButtons.forEach(bottle => {
            bottle.button.disableInteractive()
        })

        // Highlight recovered letters
        this.letterSlots.forEach(slot => {
            slot.setColor('#9cff57')
            slot.setShadow(
                0, 0, '#79ff36', 8, false, true
            )
        })

        // Flash recovered letters
        this.scene.tweens.add({
            targets: this.letterSlots,
            alpha: 0.2,
            duration: 250,
            yoyo: true,
            repeat: 2
        })

        // Close analyzer after completion
        this.scene.time.delayedCall(2000, () => {
            this.isCompleting = false
            this.close()
            this.scene.events.emit('experimentComplete')
        })
    }

    // Update dynamic interface
    render() {
        const puzzle = this.puzzleSystem
        // Update reaction and target
        if (puzzle.isComplete) {
            this.reactionText.setText('COMPLETE 5 / 5')
            this.targetText.setText('--')

        } 
        else {
            const reaction = puzzle.getCurrentReaction()

            this.reactionText.setText(
                `REACTION ${puzzle.currentReaction + 1} / 5`
            )

            this.targetText.setText(
                String(reaction.target).padStart(2, '0')
            )
        }

        // Update selected compounds
        this.selectedSlots.forEach((slot, index) => {
            const compound =
                puzzle.selectedCompounds[index]

            slot.setText(
                compound ? String(compound).padStart(2, '0') : '--'
            )
        })

        // Update recovered letters
        this.letterSlots.forEach((slot, index) => {
            slot.setText(
                puzzle.revealedLetters[index] ?? '?'
            )
        })
        this.updateBottleHighlights()
    }

    // Open analyzer
    open() {
        if (this.isActive) return
        this.isActive = true
        this.elements.forEach(element => {
            element.setVisible(true)
        })

        if (this.puzzleSystem.isComplete) {
            this.statusText.setText('EXPERIMENT COMPLETE')
            this.statusText.setColor('#9cff57')

        } 
        else {
            this.statusText.setText('')
        }
        this.render()
    }

    // Close analyzer
    close() {
        this.isActive = false
        this.elements.forEach(element => {
            element.setVisible(false)
        })
    }
}