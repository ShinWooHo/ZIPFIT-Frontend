import client from './client'

export function sendChatMessage(request) {
    return client.post('/chatbot/messages', request)
}
