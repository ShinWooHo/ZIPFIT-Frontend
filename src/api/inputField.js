import client from './client'

// 기본 입력 항목 조회 (GET /input-fields, 명세서 12번)
// my 추가 정보 8개의 이름·입력 형식·선택지·단위를 서버에서 받아요
// 응답 data: [{ inputCode, label, inputType, choiceOptions: [{ value, label }], unit, subFields: [{ key, label }] }]
export function getInputFields() {
    return client.get('/input-fields')
}