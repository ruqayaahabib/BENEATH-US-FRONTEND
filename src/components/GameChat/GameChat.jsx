import { useState, useEffect, useRef } from 'react'
import './GameChat.css'
import socket from '../../services/socket'

export default function GameChat({ user }) {
    const [isOpen, setIsOpen] = useState(false)
    const [message, setMessage] = useState('')
    const [messages, setMessages] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)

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

    // Receive messages
    useEffect(() => {
        function handleReceiveMessage(newMessage) {
            setMessages(previous => [...previous, newMessage])
            if (!isOpen) {
                setUnreadCount(previous => previous + 1)
            }

        }
        socket.on('receive-message', handleReceiveMessage)
        return () => {
            socket.off('receive-message', handleReceiveMessage)
        }

    }, [isOpen])

    // Reset unread messages when chat opens
    useEffect(() => {

        if (isOpen) {
            setUnreadCount(0)
        }

    }, [isOpen])

    // Send message
    function handleSend(event) {
        event.preventDefault()
        
        if (!message.trim()) return
        if (!socket.connected) return

        socket.timeout(5000).emit('send-message', message.trim(), (err, response) => {
            if (err || !response?.success) {
                console.log('Message could not be sent')
                return
            }
            setMessage('')
        })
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
                            <span
                                className={
                                    item.senderId === user?._id
                                        ? 'game-chat-sender game-chat-self'
                                        : 'game-chat-sender game-chat-teammate'
                                }>
                                {item.senderId === user?._id ? 'You' : item.sender}:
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

                    {unreadCount > 0 && (
                        <span className="game-chat-unread">
                            {unreadCount} NEW
                        </span>
                    )}
                </div>
            )}

        </div>
    )
}