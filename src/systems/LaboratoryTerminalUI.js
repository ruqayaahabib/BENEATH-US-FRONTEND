export default class LaboratoryTerminalUI {

    constructor(scene, puzzleSystem) {
        this.scene = scene
        this.puzzleSystem = puzzleSystem

        this.isActive = false
        this.elements = []
        this.buttons = []
        this.slots = []

        this.password = ''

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

    // Convert artwork coordinates
    getImagePosition(x, y) {
        const bounds = this.panel.getBounds()
        return {
            x: bounds.x + (x / 1536) * bounds.width,
            y: bounds.y + (y / 1024) * bounds.height
        }
    }

    // Create terminal interface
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

        // Terminal artwork
        this.panel = this.registerElement(
            scene.add.image(
                width / 2,
                height / 2,
                'labExit'
            ), 101
        )

        const scale = Math.min(
            width * 0.95 / this.panel.width,
            height * 0.90 / this.panel.height
        )

        this.panel.setScale(scale)

        this.createLetterButtons()
        this.createPasswordSlots()

        // Delete button
        this.createButton(
            518, 785, 230, 75,
            () => this.deleteLetter()
        )

        // Reset button
        this.createButton(
            768, 785, 220, 75,
            () => this.resetPassword()
        )

        // Unlock button
        this.createButton(
            1018, 785, 230, 75,
            () => this.submitPassword()
        )

        // Status display
        const statusPosition = this.getImagePosition(768, 293)

        const imageScale = this.panel.displayWidth / 1536

        this.registerElement(
            scene.add.rectangle(
                statusPosition.x,
                statusPosition.y,
                510 * imageScale,
                48 * imageScale,
                0x0b1807
            ),
            102
        )

        this.statusText = this.createText(
            768, 293, 'ENTER PASSWORD', 36
        )

        // Close instruction
        this.registerElement(
            scene.add.text(
                width / 2,
                height - 20,
                '[ Z ] CLOSE',
                {
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    color: '#79d65a'
                }
            ).setOrigin(0.5),
            105
        )
    }

    // Create dynamic text
    createText(x, y, content, fontSize) {
        const position = this.getImagePosition(x, y)

        const scale = this.panel.displayWidth / 1536

        const text = this.scene.add.text(
            position.x,
            position.y,
            content,
            {
                fontFamily: 'monospace',
                fontSize: `${Math.round(fontSize * scale)}px`,
                fontStyle: 'bold',
                color: '#a4d66b'
            }
        ).setOrigin(0.5)

        text.setShadow(
            0, 0, '#79ff36', 4, false, true
        )

        return this.registerElement(text, 103)
    }

    // Create interactive button
    createButton(x, y, width, height, callback) {
        const position = this.getImagePosition(x, y)

        const scale = this.panel.displayWidth / 1536

        const button = this.scene.add.rectangle(
            position.x,
            position.y,
            width * scale,
            height * scale,
            0xffffff,
            0
        )

        button.on('pointerover', () => {
            if (!this.isActive) return
            button.setFillStyle(0xffffff, 0.18)
        })

        button.on('pointerout', () => {
            button.setFillStyle(0xffffff, 0)
        })

        button.on('pointerdown', () => {
            if (!this.isActive) return
            if (this.puzzleSystem.isSolved) return
            callback()
        })
        this.buttons.push(button)
        return this.registerElement(button, 104)
    }

    // Create alphabet keyboard
    createLetterButtons() {
        const firstRow = 'ABCDEFGHIKLM'
        const secondRow = 'NOPQRSTUVXYZ'

        const firstRowPositions = [
            417, 487, 554, 621,
            687, 752, 817, 881,
            946, 1010, 1073, 1137
        ]

        const secondRowPositions = [
            410, 479, 547, 616,
            685, 753, 820, 886,
            952, 1018, 1081, 1143
        ]

        firstRow.split('').forEach((letter, index) => {
            this.createButton(
                firstRowPositions[index],
                582, 60, 72, () => this.addLetter(letter)
            )
        })

        secondRow.split('').forEach((letter, index) => {
            this.createButton(
                secondRowPositions[index],
                668, 60, 72, () => this.addLetter(letter)
            )
        })
    }

    // Create five password slots
    createPasswordSlots() {
        const positions = [529, 648, 768, 889, 1010]

        positions.forEach(x => {
            const slot = this.createText(
                x, 426, '', 75
            )

            this.slots.push(slot)
        })
    }

    // Add letter
    addLetter(letter) {
        if (this.password.length >= 5) {
            this.setStatus(
                'PASSWORD FULL',
                '#e4bd65'
            )
            return
        }

        this.password += letter
        this.updateSlots()
        this.setStatus('ENTER PASSWORD')
    }

    // Delete last letter
    deleteLetter() {
        this.password = this.password.slice(0, -1)
        this.updateSlots()
        this.setStatus('ENTER PASSWORD')
    }

    // Reset password
    resetPassword() {
        this.password = ''
        this.updateSlots()
        this.setStatus('ENTER PASSWORD')
    }

    // Update password slots
    updateSlots() {
        this.slots.forEach((slot, index) => {
            slot.setText(
                this.password[index] ?? ''
            )
            slot.setColor('#a4d66b')
        })
    }

    // Update status
    setStatus(message, color = '#a4d66b') {
        this.statusText.setText(message)
        this.statusText.setColor(color)

        this.statusText.setShadow(
            0,
            0,
            color,
            4,
            false,
            true
        )
    }

    // Validate password
    async submitPassword() {

        if (!this.puzzleSystem.isComplete) {
            this.setStatus(
                'EXPERIMENT INCOMPLETE',
                '#ff4141'
            )
            return
        }

        if (this.password.length !== 5) {
            this.setStatus(
                'INCOMPLETE PASSWORD',
                '#e4bd65'
            )
            return
        }

        const result = await this.puzzleSystem.validatePassword(this.password)

        if (result.success) {
            this.accessGranted()

        } 
        else {
            this.accessDenied()
        }
    }

    // Correct password
    accessGranted() {
        this.setStatus(
            'ACCESS GRANTED',
            '#79ff36'
        )

        this.slots.forEach(slot => {
            slot.setColor('#79ff36')
        })

        this.buttons.forEach(button => {
            button.disableInteractive()
        })

        this.flashStatus()

        // Notify scene that the terminal is solved
        this.scene.events.emit('terminalSolved')
    }

    // Incorrect password
    accessDenied() {
        this.setStatus(
            'ACCESS DENIED',
            '#ff4141'
        )
        this.slots.forEach(slot => {

            slot.setColor('#ff4141')
        })
        this.flashStatus()
    }

    // Flash status message
    flashStatus() {
        this.scene.tweens.killTweensOf(
            this.statusText
        )
        this.statusText.setAlpha(1)

        this.scene.tweens.add({
            targets: this.statusText,
            alpha: 0.25,
            duration: 150,
            yoyo: true,
            repeat: 2,

            onComplete: () => {
                this.statusText.setAlpha(1)
            }
        })
    }

    // Open terminal
    open() {
        if (this.isActive) return
        this.isActive = true

        this.elements.forEach(element => {
            element.setVisible(true)
        })

        if (this.puzzleSystem.isSolved) {
            this.setStatus(
                'ACCESS GRANTED',
                '#79ff36'
            )
        } 
        else {
            this.buttons.forEach(button => {
                button.setInteractive({
                    useHandCursor: true
                })
            })
            this.setStatus('ENTER PASSWORD')
        }
    }

    // Close terminal
    close() {

        this.isActive = false

        this.buttons.forEach(button => {
            button.disableInteractive()
            button.setFillStyle(0xffffff, 0)
        })

        this.elements.forEach(element => {
            element.setVisible(false)
        })
    }
}