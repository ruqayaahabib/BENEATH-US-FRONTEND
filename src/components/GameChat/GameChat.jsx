import { useState, useEffect, useRef } from 'react'
import './GameChat.css'
import socket from '../../services/socket'

export default function GameChat({ user, isPaused }) {
    const [isOpen, setIsOpen] = useState(false)
    const [message, setMessage] = useState('')
    const [messages, setMessages] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [connectionStatus, setConnectionStatus] = useState('disconnected')
    const [error, setError] = useState('')
    const [isSending, setIsSending] = useState(false)
    const [isChatBlocked, setIsChatBlocked] = useState(true)
    const sendingRef = useRef(false)
    const pendingMessage = useRef(null)
    const receivedIds = useRef(new Set())
    const messagesEnd = useRef(null)
    const historyVersion = useRef(0)

    useEffect(() => {
        if (isPaused) {
            setIsOpen(false)
        }
    }, [isPaused])

    // Detect Blood Trial and block chat
    useEffect(() => {
        function handleGameState(state) {
            if (!state?.scene) return
            const blocked =
                state.scene === 'BloodRoomAScene' ||
                state.scene === 'BloodRoomBScene'

            setIsChatBlocked(blocked)

            if (blocked) {
                setIsOpen(false)
            }
        }
        function handleRoleAssigned(data) {
            handleGameState(data.session)
        }

        // Request the current game state
        function requestGameState() {
            socket.timeout(5000).emit('game:get-state', (err, state) => {
                if (err || !state) return

                handleGameState(state)
            })
        }

        socket.on('game:state', handleGameState)
        socket.on('game:role-assigned', handleRoleAssigned)

        if (socket.connected) {
            requestGameState()
        }

        return () => {
            socket.off('game:state', handleGameState)
            socket.off('game:role-assigned', handleRoleAssigned)
        }
    }, [])

    // Open and close chat
    useEffect(() => {
        function handleKeyDown(event) {
            if (isChatBlocked || isPaused) return

            if (event.key === 'Escape') {
                if (isOpen) {
                    event.preventDefault()
                    event.stopPropagation()
                    setIsOpen(false)
                }

                return
            }

            if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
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
    }, [isChatBlocked, isOpen, isPaused])

    // Automatically scroll to the latest message
    useEffect(() => {
        messagesEnd.current?.scrollIntoView({
            block: 'nearest'
        })
    }, [messages, isOpen, isPaused])

    // Receive messages
    useEffect(() => {
        function handleReceiveMessage(newMessage) {
            if (isChatBlocked) return
            if (receivedIds.current.has(newMessage.id)) return
            receivedIds.current.add(newMessage.id)
            // Prevent duplicate messages
            setMessages(previous => {
                const exists = previous.some(item => item.id === newMessage.id)

                if (exists) return previous

                return [...previous, newMessage]
            })
            if (!isOpen) {
                setUnreadCount(previous => previous + 1)
            }

        }
        socket.on('receive-message', handleReceiveMessage)
        return () => {
            socket.off('receive-message', handleReceiveMessage)
        }

    }, [isOpen, isChatBlocked])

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
        // Clear chat history
        function handleChatCleared() {
            historyVersion.current += 1
            sendingRef.current = false
            setIsSending(false)
            setMessages([])
            setUnreadCount(0)
            receivedIds.current.clear()
            pendingMessage.current = null
            setMessage('')
            setError('')
        }
        function handleDisconnect() {
            historyVersion.current += 1
            setMessages([])
            setUnreadCount(0)
            receivedIds.current.clear()
            sendingRef.current = false
            setIsSending(false)
            setIsChatBlocked(true)
            setIsOpen(false)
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
        socket.on('chat-cleared', handleChatCleared)
        socket.on('disconnect', handleDisconnect)
        socket.on('connect_error', handleConnectionError)

        socket.io.on('reconnect_attempt', handleReconnect)
        socket.io.on('reconnect_failed', handleReconnectFailed)

        return () => {
            socket.off('connect', handleConnect)
            socket.off('chat-ready', handleChatReady)
            socket.off('chat-unavailable', handleChatUnavailable)
            socket.off('chat-cleared', handleChatCleared)
            socket.off('disconnect', handleDisconnect)
            socket.off('connect_error', handleConnectionError)

            socket.io.off('reconnect_attempt', handleReconnect)
            socket.io.off('reconnect_failed', handleReconnectFailed)
        }
    }, [])

    useEffect(() => {
        if (
            isChatBlocked ||
            !socket.connected ||
            connectionStatus !== 'connected'
        ) return

        let cancelled = false
        const version = historyVersion.current

        socket.timeout(5000).emit(
            'get-chat-history',
            (err, history) => {

                if (
                    cancelled ||
                    version !== historyVersion.current
                ) return

                if (err || !Array.isArray(history)) {
                    setError('Could not load chat history.')
                    return
                }

                history.forEach(item =>
                    receivedIds.current.add(item.id)
                )

                setMessages(previous => {
                    const merged = new Map()

                    history.forEach(item =>
                        merged.set(item.id, item)
                    )

                    previous.forEach(item =>
                        merged.set(item.id, item)
                    )

                    return Array.from(merged.values())
                })
            }
        )

        return () => {
            cancelled = true
        }

    }, [connectionStatus, isChatBlocked])

    // Send message
    function handleSend(event) {
        event.preventDefault()

        const text = message.trim()
        if (!text || sendingRef.current) return

        if (!socket.connected || connectionStatus !== 'connected') {
            setError('Chat is not available. Please try again.')
            return
        }
        sendingRef.current = true
        setIsSending(true)
        setError('')
        // Keep the same message ID when retrying
        if (!pendingMessage.current || pendingMessage.current.text !== text) {
            pendingMessage.current = {
                id: crypto.randomUUID(),
                text: text
            }
        }
        const messageId = pendingMessage.current.id
        const version = historyVersion.current
        socket.timeout(5000).emit('send-message', {
            id: messageId,
            text: text
        }, (err, response) => {
            if (version !== historyVersion.current) return
            sendingRef.current = false
            setIsSending(false)

            if (err || !response?.success) {
                setError(response?.message || 'Message could not be confirmed.')
                return
            }
            // Clear pending message after successful delivery
            pendingMessage.current = null
            setMessage(previous => previous.trim() === text ? '' : previous)
        })
    }
    // Hide chat during Blood Trial
    if (isChatBlocked || isPaused) return null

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
                        {messages.map(item => (
                            <p key={item.id}>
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
                            autoComplete="off" />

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