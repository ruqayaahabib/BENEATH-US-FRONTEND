import { useState, useEffect, useRef } from 'react'
import './GameChat.css'

export default function GameChat() {
    const [isOpen, setIsOpen] = useState(false)
    const [message, setMessage] = useState('')
    const [messages, setMessages] = useState([])

    const messagesEnd = useRef(null)

    // Open and close chat
    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setIsOpen(false)
                return
            }

            if(event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
                event.stopPropagation()
                return
            }
            if (event.repeat) return

            if (event.key.toLowerCase() === 'c') {
                setIsOpen(previous => !previous)
            }
        }

        window.addEventListener('keydown', handleKeyDown, true)

        return () => {
            window.removeEventListener('keydown', handleKeyDown, true)
        }
    }, [])

    // Automatically scroll to the latest message
    useEffect(() => {
        messagesEnd.current?.scrollIntoView({
            block: 'nearest'
        })
    }, [messages, isOpen])

    // Send message
    function handleSend(event) {
        event.preventDefault()
        
        if (!message.trim()) return

        const newMessage = {
            sender: 'You',
            text: message.trim()
        }

        setMessages(previous => [...previous, newMessage])
        setMessage('')
    }

    return (
        <div className="game-chat">
            {isOpen ? (
                <div className="game-chat-panel">

                    <div className="game-chat-header">
                        <span>COMMUNICATION CHANNEL</span>

                        <span className="game-chat-close" onClick={() => setIsOpen(false)}>
                            [ C ] CLOSE
                        </span>
                    </div>

                    <div className="game-chat-messages">
                        <p className="game-chat-system">
                            Communication channel established.
                        </p>
                        {messages.map((item, index) => (
                            <p key={index}>
                                <span className="game-chat-sender">
                                    {item.sender}:
                                </span>
                                {' '}{item.text}
                            </p>
                        ))}

                        <div ref={messagesEnd} />

                    </div>
                    <form
                        className="game-chat-input"
                        onSubmit={handleSend}
                    >
                        <input
                            type="text"
                            placeholder="Type a message..."
                            value={message}
                            onChange={event => setMessage(event.target.value)}
                            maxLength={200}
                            autoComplete="off"/>

                        <button type="submit">
                            SEND
                        </button>

                    </form>

                </div>
            ) : (
                <div
                    className="game-chat-trigger"
                    onClick={() => setIsOpen(true)}>
                    [ C ] OPEN CHAT
                </div>
            )}

        </div>
    )
}