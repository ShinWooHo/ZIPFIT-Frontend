// 날짜 표시 도우미 (화면 여러 곳에서 같이 써요)

// 'YYYY-MM-DD' 글자를 날짜로 (시간은 0시)
export function toDate(s) {
    const [y, m, d] = s.split('-').map(Number)
    return new Date(y, m - 1, d)
}

// 오늘 0시
function today() {
    const t = new Date()
    return new Date(t.getFullYear(), t.getMonth(), t.getDate())
}

// 마감까지 남은 날 (오늘 마감이면 0, 지났으면 음수)
export function daysLeft(end) {
    return Math.round((toDate(end) - today()) / 86400000)
}

// '2026-11-20' → '11.20'
export function monthDay(s) {
    return s.slice(5).replace('-', '.')
}

// 신청 기간: '11.20 – 11.22'
export function period(start, end) {
    return `${monthDay(start)} – ${monthDay(end)}`
}

// 오늘부터 n일 뒤 날짜를 'YYYY-MM-DD'로 (예시 데이터용)
export function daysFromToday(n) {
    const t = today()
    t.setDate(t.getDate() + n)
    const pad = (v) => String(v).padStart(2, '0')
    return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}