const numberFormat = new Intl.NumberFormat('ko-KR')
const manwonPerEok = 10_000n
const manwonPerCheonman = 1_000n

/**
 * 만원 단위 정수를 한국어 금액으로 표시한다. 예를 들어 12350은 '1억 2,350만 원'이다.
 * 입력 중인 빈 값이나 잘못된 입력에는 표시할 금액이 없으므로 빈 문자열을 반환한다.
 * 정밀도가 필요한 큰 값은 문자열로 받고, 억과 만원으로 나눌 때 BigInt를 사용한다.
 */
export function formatManwon(value) {
    if (typeof value !== 'string' && !Number.isSafeInteger(value)) return ''

    const input = String(value).trim()
    if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(input)) return ''

    const amount = BigInt(input.replaceAll(',', ''))
    if (amount === 0n) return '0원'

    const sign = amount < 0n ? '-' : ''
    const absoluteAmount = amount < 0n ? -amount : amount
    const eok = absoluteAmount / manwonPerEok
    const remainingManwon = absoluteAmount % manwonPerEok
    const parts = []

    if (eok > 0n) parts.push(`${numberFormat.format(eok)}억`)
    if (remainingManwon > 0n) {
        // 천만원으로 딱 떨어지면 '5천만', 나머지가 있으면 '2,350만'처럼 표시한다.
        const manwon = remainingManwon % manwonPerCheonman === 0n
            ? `${remainingManwon / manwonPerCheonman}천만`
            : `${numberFormat.format(remainingManwon)}만`
        parts.push(manwon)
    }

    return `${sign}${parts.join(' ')} 원`
}
