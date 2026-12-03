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

// '2026-12-04T16:00:00' → '12.04 16:00' (인터넷 접수 마감 일시)
export function monthDayTime(s) {
    return `${monthDay(s.slice(0, 10))} ${s.slice(11, 16)}`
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

// 원 단위 금액을 읽기 쉬운 말로 (금액 단위는 원, 11-25 결정)
// 3000000 → '300만원', 254000000 → '2억 5,400만원', 1500 → '1,500원'
export function formatWon(value) {
    const n = Math.floor(Number(value))
    if (!Number.isFinite(n)) return ''
    if (n < 10000) return n.toLocaleString('ko-KR') + '원'
    const eok = Math.floor(n / 100000000)          // 억
    const man = Math.floor((n % 100000000) / 10000) // 만
    const rest = n % 10000                          // 만 아래
    const parts = []
    if (eok) parts.push(eok.toLocaleString('ko-KR') + '억')
    if (man) parts.push(man.toLocaleString('ko-KR') + '만')
    if (rest) parts.push(rest.toLocaleString('ko-KR'))
    return parts.join(' ') + '원'
}

// 숫자만 든 글자에 천 단위 쉼표: '3000000' → '3,000,000' (입력칸에 보여 줄 때)
export function withComma(digits) {
    return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''
}