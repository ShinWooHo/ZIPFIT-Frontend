import assert from 'node:assert/strict'
import test from 'node:test'
import { formatManwon } from '../src/utils/formatManwon.js'

test('천만원과 억 경계 및 억 단위의 나머지를 표시한다', () => {
    assert.equal(formatManwon(0), '0원')
    assert.equal(formatManwon(999), '999만 원')
    assert.equal(formatManwon('1,000'), '1천만 원')
    assert.equal(formatManwon(9_999), '9,999만 원')
    assert.equal(formatManwon(10_000), '1억 원')
    assert.equal(formatManwon(10_001), '1억 1만 원')
    assert.equal(formatManwon('12,350'), '1억 2,350만 원')
    assert.equal(formatManwon(105_000), '10억 5천만 원')
    assert.equal(formatManwon(-12_350), '-1억 2,350만 원')
    assert.equal(formatManwon('9007199254740993'), '900,719,925,474억 993만 원')
})

test('빈 입력과 정수가 아닌 금액은 표시하지 않는다', () => {
    for (const value of ['', null, '1,00', '1e4', '1.5', 1.5, Number.MAX_SAFE_INTEGER + 1]) {
        assert.equal(formatManwon(value), '')
    }
})
