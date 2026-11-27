import client from './client'

export function getNotices(params = {}) {
    return client.get('/notices', { params })
}

export function getNotice(noticeId) {
    return client.get(`/notices/${noticeId}`)
}

export async function getExtraQuestions(noticeId) {
    const { data } = await client.get(`/notices/${noticeId}/extra-questions`)
    return data
}
