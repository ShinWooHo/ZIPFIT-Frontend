import { computed, ref } from 'vue'
import { getNotices, getNoticeRanks } from '../api/notice'
import { daysLeft, monthDay } from '../utils/format'

// 추천 TOP 3 고르기 (홈 · 공고 목록이 같이 써요. 기준이 한 곳에만 있어서 두 화면 결과가 같아요)
// ① 신청 가능(판정 API 15의 ELIGIBLE) + 마감 전 공고만 → ② 내 순위 높은 순 → ③ 마감 가까운 순
// 판정 · 순위는 백엔드 코드 규칙 결과를 그대로 쓰고, 여기서는 줄만 세워요

const RANK_CHECK_LIMIT = 8                  // 순위는 공고마다 따로 불러서, 마감이 가까운 신청 가능 공고 8개까지만 계산해요
const INPUT_KEY = 'zipfit.recommendInput'   // 거주지 · 청약 횟수를 기억하는 곳 (sessionStorage, 창을 닫으면 지워져요)

// 공고 목록 화면에서 넣은 거주지 · 청약 횟수 (홈에서도 같은 값으로 순위를 계산해요)
export function readRecommendInput() {
  try {
    return JSON.parse(sessionStorage.getItem(INPUT_KEY)) ?? {}
  } catch {
    return {}
  }
}

export function saveRecommendInput(input) {
  sessionStorage.setItem(INPUT_KEY, JSON.stringify(input))
}

// 로그아웃할 때 지워요 (같은 창에서 다른 사람이 로그인해도 거주지 · 청약 횟수가 안 보이게)
export function clearRecommendInput() {
  sessionStorage.removeItem(INPUT_KEY)
}

const order = (v) => (v == null ? Number.MAX_SAFE_INTEGER : v)
const endTime = (n) => (n.applyEndDate ? new Date(n.applyEndDate).getTime() : null)

// 추천 이유 배지. kind: 'ok' 조건 충족 / 'rank' 순위 · 선착순 / 'date' 접수 일정
function reasonsOf(c) {
  const reasons = [{ kind: 'ok', text: '조건 모두 충족', badge: 'badge--ok' }]
  if (c.rankNo != null) reasons.push({ kind: 'rank', text: `내 순위 ${c.rankNo}순위`, badge: c.rankNo === 1 ? 'badge--ok' : 'badge--neutral' })
  else if (c.firstCome) reasons.push({ kind: 'rank', text: '선착순 공고', badge: 'badge--neutral' })
  const n = c.notice
  if (n.applyStartDate && daysLeft(n.applyStartDate) > 0) {
    reasons.push({ kind: 'date', text: `접수 예정 ${monthDay(n.applyStartDate)}`, badge: 'badge--neutral' })
  } else if (n.applyEndDate) {
    const left = daysLeft(n.applyEndDate)
    reasons.push({ kind: 'date', text: left === 0 ? '오늘 마감' : `마감 D-${left}`, badge: left <= 3 ? 'badge--chk' : 'badge--neutral' })
  }
  return reasons
}

// 공고 하나의 내 순위 (가장 높은 순위). 순위를 아직 안 뽑은 공고(SH 포함) · 입력이 없어 모르는 공고는 null
async function rankOf(noticeId, body) {
  const { data } = await getNoticeRanks(noticeId, body)
  const ranked = (data.units ?? []).filter((u) => u.status === 'RANKED' && u.rankNo != null)
  return {
    rankNo: ranked.length ? Math.min(...ranked.map((u) => u.rankNo)) : null,
    firstCome: data.selection === 'FIRST_COME',
  }
}

export function useRecommend() {
  const candidates = ref([])  // [{ notice, rankNo, firstCome }] 신청 가능 + 마감 전 공고
  const inputError = ref('')  // 거주지 형식이 잘못됐을 때 백엔드 안내 문구

  // 위 3개 + 추천 이유
  const top = computed(() => [...candidates.value]
    .sort((a, b) => order(a.rankNo) - order(b.rankNo) || order(endTime(a.notice)) - order(endTime(b.notice)))
    .slice(0, 3)
    .map((c) => ({ notice: c.notice, reasons: reasonsOf(c) })))

  // judgments: 공고 번호 → 판정 상태 (API 15). 공고 목록 API는 마감 공고를 이미 빼고 줘요
  async function loadCandidates(judgments) {
    const rows = []
    for (let p = 1, total = 1; p <= total; p++) {
      const { data } = await getNotices({ page: p, size: 50 })
      rows.push(...data.notices)
      total = data.totalPages
    }
    candidates.value = rows
      .filter((n) => judgments[n.noticeId] === 'ELIGIBLE')
      .map((n) => ({
        notice: { ...n, applyStartDate: n.applyStartDate?.slice(0, 10), applyEndDate: n.applyEndDate?.slice(0, 10) },
        rankNo: null,
        firstCome: false,
      }))
  }

  // 마감이 가까운 공고부터 순위를 계산해요. 거주지 형식이 잘못되면 안내하고 순위 없이 보여 줘요
  async function applyRanks({ residence, subscriptionCount } = {}) {
    inputError.value = ''
    const body = {}
    if (residence?.trim()) body.residence = residence.trim()
    if (subscriptionCount !== '' && subscriptionCount != null) body.subscriptionCount = subscriptionCount
    const targets = [...candidates.value]
      .sort((a, b) => order(endTime(a.notice)) - order(endTime(b.notice)))
      .slice(0, RANK_CHECK_LIMIT)
    await Promise.all(targets.map(async (c) => {
      try {
        Object.assign(c, await rankOf(c.notice.noticeId, body))
      } catch (e) {
        c.rankNo = null
        if (e.code === 'INVALID_RANK_RESIDENCE') inputError.value = e.message
      }
    }))
    candidates.value = [...candidates.value] // 배열을 새로 넣어 줄 세우기를 다시 해요
  }

  return { top, inputError, loadCandidates, applyRanks }
}