import { MOCK_NOTICES } from './notices'
import { MOCK_NOTICE_RULES } from './noticeDetails'
import { PROFILE_GUIDE } from '../constants/profileGuide'
import { period } from '../utils/format'

// 챗봇 예시 답 (챗봇 API 17번이 생기기 전까지 화면에 띄우는 용도)
// 진짜 챗봇은 AI가 저장된 공고 조건 안에서 답을 만들어요. 여기선 질문 속 낱말을 보고 정해 둔 답을 골라요
// 답 모양: { answer: 답 글, source: 근거(없으면 null), items: 추천 공고, link: 이동 버튼(없으면 null) }
// 챗봇 API가 생기면 이 파일은 지우고 api/chatbot.js만 바꿔요

// 추천에 쓰는 예시 판정 (실제로는 판정 API 결과로 골라요)
const MOCK_STATUS = { 512: 'ELIGIBLE', 305: 'ELIGIBLE', 203: 'NEEDS_REVIEW', 411: 'NEEDS_REVIEW', 618: 'NEEDS_REVIEW', 720: 'INELIGIBLE', 821: 'INELIGIBLE' }

const answer = (text, extra = {}) => ({ answer: text, source: null, items: [], link: null, ...extra })

// 끝 글자에 받침이 있으면 '이에요', 없으면 '예요' (예: '…인 분'이에요, '…이하'예요)
const ieyo = (word) => {
    const code = word.charCodeAt(word.length - 1) - 0xac00
    return code >= 0 && code < 11172 && code % 28 !== 0 ? '이에요' : '예요'
}
const byEnd = (a, b) => a.applyEndDate.localeCompare(b.applyEndDate)

// 공고 하나를 추천 목록 한 줄로 (추가 정보가 없으면 판정은 빼요)
const toItem = (n, withStatus) => ({
    noticeId: n.noticeId,
    title: n.title,
    supplyType: n.supplyType,
    applyEndDate: n.applyEndDate,
    place: n.area.startsWith(n.region) ? n.area : `${n.region} ${n.area}`,
    status: withStatus ? MOCK_STATUS[n.noticeId] : null,
})

// 질문에 나온 지역·공급 유형으로 공고를 좁혀요 (예: '서울 공고만 보여 줘')
function filterByWords(message) {
    const regions = [...new Set(MOCK_NOTICES.map((n) => n.region))].filter((r) => message.includes(r))
    const types = [...new Set(MOCK_NOTICES.map((n) => n.supplyType.replace(/\(.*\)/, '')))].filter((t) => message.includes(t))
    const list = MOCK_NOTICES.filter((n) => (!regions.length || regions.includes(n.region))
        && (!types.length || types.some((t) => n.supplyType.startsWith(t))))
    const where = [...regions, ...types].join('·')
    return { list, pre: where ? `${where} 공고 중 ` : '' }
}

// 공고 추천: 내 판정이 '신청 가능'·'확인 필요'인 공고를 골라요
function recommendAnswer(message, hasProfile) {
    const { list, pre } = filterByWords(message)
    // 마감 순서는 판정 없이도 알려 줄 수 있어요
    if (/마감|급해|급한/.test(message)) {
        const soon = [...list].sort(byEnd).slice(0, 3)
        return soon.length
            ? answer(`${pre}마감이 가까운 순서로 ${soon.length}개 골랐어요.`, { source: '공고 기본 정보', items: soon.map((n) => toItem(n, hasProfile)) })
            : answer(`${pre}지금 모집 중인 공고가 없어요.`)
    }
    if (!hasProfile) {
        return answer('추천하려면 추가 정보가 필요해요. my에서 8가지를 넣으면 판정 결과로 맞는 공고를 골라 드려요.',
            { link: { to: '/my?go=me-profile', label: 'my에서 추가 정보 입력하기' } })
    }
    const rank = { ELIGIBLE: 0, NEEDS_REVIEW: 1 }
    const fit = list.filter((n) => MOCK_STATUS[n.noticeId] in rank)
        .sort((a, b) => rank[MOCK_STATUS[a.noticeId]] - rank[MOCK_STATUS[b.noticeId]] || byEnd(a, b))
    if (!fit.length) return answer(`${pre}지금 신청할 수 있는 공고가 없어요. 지역이나 유형을 바꿔서 물어봐 주세요.`, { source: '내 판정 결과' })
    const ok = fit.filter((n) => MOCK_STATUS[n.noticeId] === 'ELIGIBLE').length
    const found = [ok && `신청할 수 있는 공고 ${ok}개`, fit.length - ok && `확인이 필요한 공고 ${fit.length - ok}개`].filter(Boolean).join(', ')
    return answer(`${pre}${found}를 찾았어요. 신청 가능한 공고부터 마감이 가까운 순서로 보여 드려요.`, {
        source: '내 판정 결과',
        items: fit.slice(0, 4).map((n) => toItem(n, true)),
        link: fit.length > 4 ? { to: '/notices', label: `${fit.length}개 모두 공고 찾기에서 보기` } : null,
    })
}

// 공고 질문: 고른 공고의 조건 문장(원문 근거)으로만 답해요
const CONDITION_WORDS = [
    { re: /소득|월급/, label: '소득' },
    { re: /자산|재산/, label: '총자산' },
    { re: /자동차|차량/, label: '자동차' },
    { re: /나이|몇 ?살/, label: '나이' },
    { re: /혼인|결혼|신혼|미혼/, label: '혼인' },
    { re: /무주택/, label: '무주택' },
]

function noticeAnswer(noticeId, message) {
    const n = MOCK_NOTICES.find((x) => x.noticeId === noticeId)
    if (!n) return answer('먼저 위에서 물어볼 공고를 골라 주세요.')
    const detail = { link: { to: `/notices/${noticeId}`, label: '공고 상세 보기' } }
    const rules = MOCK_NOTICE_RULES[noticeId] ?? []
    const word = CONDITION_WORDS.find((w) => w.re.test(message))
    if (word) {
        const rule = rules.find((r) => r.label === word.label)
        if (rule) return answer(`이 공고의 ${word.label} 기준은 “${rule.quote}”${ieyo(rule.quote)}.`, { source: `공고문 ${rule.quotePage}쪽` })
        if (!rules.length) return answer('아직 이 공고의 조건을 정리하는 중이에요. 정리가 끝나면 공고문 문장으로 답해 드릴게요. 그동안은 공고 원문을 확인해 주세요.', detail)
        return answer(`이 공고문에서는 ${word.label} 기준 문장을 찾지 못했어요. 공고 원문을 확인해 주세요.`, detail)
    }
    if (/신청|어디|언제|기간|방법/.test(message)) {
        const site = n.source === 'SH' ? 'SH 인터넷청약' : 'LH청약플러스'
        return answer(`신청 기간은 ${period(n.applyStartDate, n.applyEndDate)}이고, ${n.applyChannels.join('·')}으로 신청해요. 온라인 신청은 ${site}에서 해요.`, { source: '공고 기본 정보' })
    }
    if (/정정|바뀌|바뀐|변경/.test(message)) {
        return n.isCorrection
            ? answer('이 공고는 정정공고예요. 무엇이 바뀌었는지는 공고 원문에서 확인해 주세요.', { source: '공고 기본 정보' })
            : answer('이 공고는 정정공고가 아니에요.', { source: '공고 기본 정보' })
    }
    return answer('공고문에서 근거 문장을 찾지 못했어요. 근거 없이는 답하지 않으니, 공고 원문을 확인해 주세요.', detail)
}

// 입력 도움: my 추가 정보의 도움말(constants/profileGuide.js)로 답하고, 확인 사이트로 보내요
const HELP_WORDS = [
    { re: /가구원 ?수|몇 ?명|나도 세/, code: 'HOUSEHOLD_SIZE', label: '가구원 수' },
    { re: /세전|세후|소득|월급/, code: 'MONTHLY_INCOME', label: '본인 월소득' },
    { re: /자동차|차량|중고차/, code: 'CAR_VALUE', label: '자동차 가액' },
    { re: /자산|예금|적금|주식/, code: 'TOTAL_ASSETS', label: '총자산' },
    { re: /분양권|입주권|무주택/, code: 'HOMELESS_SELF', label: '본인 무주택 여부' },
    { re: /가구원|세대원|누구까지/, code: 'HOMELESS_HOUSEHOLD', label: '가구원 무주택 여부' },
    { re: /학업|직업|대학생|취업|취준|사회초년생/, code: 'OCCUPATION_GROUPS', label: '학업·직업 상태' },
    { re: /생년월일|생일|나이/, code: 'BIRTH_DATE', label: '생년월일' },
]

function helpAnswer(message) {
    const word = HELP_WORDS.find((w) => w.re.test(message))
    if (!word) {
        return answer('이 질문은 아직 답을 준비하지 못했어요. my의 추가 정보 도움말과 확인 사이트 링크를 먼저 봐 주세요.',
            { link: { to: '/my?go=me-profile', label: 'my 추가 정보 보기' } })
    }
    const guide = PROFILE_GUIDE[word.code]
    return answer(guide.a, {
        source: `추가 정보 도움말 · ${word.label}`,
        link: guide.link ? { href: guide.link.url, label: guide.link.text } : null,
    })
}

// type: RECOMMEND(공고 추천) / NOTICE(공고 질문) / HELP(입력 도움)
export function mockAnswer({ type, noticeId, message, hasProfile }) {
    if (type === 'RECOMMEND') return recommendAnswer(message, hasProfile)
    if (type === 'NOTICE') return noticeAnswer(noticeId, message)
    return helpAnswer(message)
}