import { useState, useEffect, useRef } from 'react'
import './GameChat.css'
import socket from '../../services/socket'

export default function GameChat({ user }) {
    const [isOpen, setIsOpen] = useState(false)
    const [message, setMessage] = useState('')
    const [messages, setMessages] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [connectionStatus, setConnectionStatus] = useState('disconnected')
    const [error, setError] = useState('')
    const [isSending, setIsSending] = useState(false)
    const sendingRef = useRef(false)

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

    // Connection status
    useEffect(() => {
        function handleConnect() {
            setConnectionStatus('reconnecting')
        }

        function handleChatReady() {
            setConnectionStatus('connected')
        }

        function handleChatUnavailable() {
            setConnectionStatus('disconnected')
        }

        function handleDisconnect() {
            setConnectionStatus(
                socket.active ? 'reconnecting' : 'disconnected'
            )
        }

        function handleReconnect() {
            setConnectionStatus('reconnecting')
        }

        function handleConnectionError() {
            setConnectionStatus(
                socket.active ? 'reconnecting' : 'disconnected'
            )
        }

        function handleReconnectFailed() {
            setConnectionStatus('disconnected')
        }

        socket.on('connect', handleConnect)
        socket.on('chat-ready', handleChatReady)
        socket.on('chat-unavailable', handleChatUnavailable)
        socket.on('disconnect', handleDisconnect)
        socket.on('connect_error', handleConnectionError)

        socket.io.on('reconnect_attempt', handleReconnect)
        socket.io.on('reconnect_failed', handleReconnectFailed)

        return () => {
            socket.off('connect', handleConnect)
            socket.off('chat-ready', handleChatReady)
            socket.off('chat-unavailable', handleChatUnavailable)
            socket.off('disconnect', handleDisconnect)
            socket.off('connect_error', handleConnectionError)

            socket.io.off('reconnect_attempt', handleReconnect)
            socket.io.off('reconnect_failed', handleReconnectFailed)
        }
    }, [])

    // Send message
    function handleSend(event) {
        event.preventDefault()
        
        const text = message.trim()
        if (!text || sendingRef.current) return

        if (!socket.connected || connectionStatus !== 'connected'){
            setError('Chat is not available. Please try again.')
            return
        }
        sendingRef.current = true
        setIsSending(true)
        setError('')

        socket.timeout(5000).emit('send-message', text, (err, response) => {
            sendingRef.current = false
            setIsSending(false)

            if (err || !response?.success) {
                setError(response?.message || 'Message could not be confirmed.')
                return
            }
            setMessage(previous => previous.trim() === text ? '' : previous)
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

                    <div className={`game-chat-status ${connectionStatus}`}>
                        <span className="game-chat-status-dot" />
                        {connectionStatus.toUpperCase()}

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
                    {error && (
                        <div className="game-chat-error">
                            {error}
                        </div>
                    )}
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

                        <button
                            type="submit"
                            disabled={
                                isSending || connectionStatus !== 'connected' || !message.trim()
                            }>
                            {isSending ? 'SENDING...' : 'SEND'}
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