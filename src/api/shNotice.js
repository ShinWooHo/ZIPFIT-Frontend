import client from './client' // 공통 Axios 클라이언트가 Bearer 토큰과 오류 응답을 처리

export function uploadShNotice({ file, title, detailUrl }) {
    const formData = new FormData() // 브라우저가 멀티파트 헤더와 경계값을 생성
    formData.append('file', file) // 관리자가 고른 PDF 원본
    formData.append('title', title) // 공고 제목
    formData.append('detailUrl', detailUrl) // 백엔드 파라미터와 동일한 대소문자로 전송
    return client.post('/admin/notices/upload', formData)
}

export function listShNotices(page) { // 현재 페이지의 등록 내역을 인증된 GET 요청으로 읽는다.
    return client.get('/admin/notices/sh', { params: { page } })
}
