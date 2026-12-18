import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_BACK_END_SERVER_URL, {
    autoConnect: false,

    auth: (callback) => {
        callback({
            token: localStorage.getItem('token')
        })
    }
})

export default socket