<template>
    <div class="upload-page">
        <header class="page-heading">
            <p class="section-label">관리자 / 공고 관리</p>
            <h1>SH 공고문 등록</h1>
            <p class="sub">SH 공식 공고문 PDF와 원문 링크를 등록하세요.</p>
        </header>

        <!-- 화면에서도 로그인과 관리자 여부를 안내하고 실제 권한은 서버에서 확인한다. -->
        <section v-if="!auth.isLoggedIn" class="card access-card">
            <h2>관리자 로그인이 필요합니다</h2>
            <RouterLink class="btn btn--primary" :to="{ path: '/login', query: { redirect: route.path } }">
                로그인
            </RouterLink>
        </section>
        <section v-else-if="!isAdmin" class="card access-card">
            <h2>관리자 계정으로 접근해 주세요</h2>
            <p class="sub">상단에서 로그아웃한 뒤 관리자 계정으로 로그인하면 등록할 수 있습니다.</p>
        </section>

        <div v-else class="upload-layout">
            <form class="card upload-card" @submit.prevent="submit">
                <h2>공고 정보</h2>
                <fieldset :disabled="submitting" class="fields">
                    <div class="field">
                        <label for="notice-title">공고 제목</label>
                        <input id="notice-title" v-model.trim="title" type="text" maxlength="300"
                            placeholder="예: 2026년 하반기 신혼·신생아 매입임대주택 모집공고"
                            required :aria-invalid="fieldError('title') ? true : undefined"
                            aria-describedby="title-error" @input="clearFeedback" />
                        <p id="title-error" class="text-error">{{ fieldError('title') }}</p>
                    </div>
                    <div class="field">
                        <label for="notice-url">SH 공고 원문 주소</label>
                        <input id="notice-url" v-model.trim="detailUrl" type="text" inputmode="url"
                            placeholder="https://www.i-sh.co.kr/..." required
                            :aria-invalid="fieldError('detailUrl') ? true : undefined"
                            aria-describedby="url-hint url-error" @input="clearFeedback" />
                        <p id="url-hint" class="field-hint">새 탭에서 열리는 SH 게시글 링크 또는 PDF 미리보기 링크를 붙여 넣으세요.</p>
                        <p id="url-error" class="text-error">{{ fieldError('detailUrl') }}</p>
                    </div>
                    <div class="field">
                        <label for="notice-pdf">공고문 PDF</label>
                        <div class="file-box">
                            <input id="notice-pdf" ref="pdfInput" type="file" accept=".pdf,application/pdf" required
                                :aria-invalid="fieldError('file') ? true : undefined"
                                aria-describedby="file-hint file-error" @change="selectFile" />
                            <p id="file-hint" class="field-hint">
                                {{ file ? `선택한 파일 · ${formatFileSize(file.size)}` : 'PDF 한 개 · 최대 20MB' }}
                            </p>
                        </div>
                        <p id="file-error" class="text-error">{{ fieldError('file') }}</p>
                    </div>
                </fieldset>

                <!-- 화면 읽기 도구에도 요청 결과가 전달되도록 상태 영역을 유지한다. -->
                <div aria-live="polite">
                    <div v-if="registeredNotice" class="feedback success">
                        <strong>공고문을 등록했습니다</strong>
                        <span>공고 번호 {{ registeredNotice.id }} · {{ registeredNotice.title }}</span>
                        <span>AI가 조건을 추출하고 있어요 (1~3분). 끝나면 공고 검수 목록에 떠요.</span>
                    </div>
                    <div v-if="error && !error.field" class="feedback failure">{{ error.message }}</div>
                </div>
                <div class="form-footer">
                    <button type="reset" class="btn btn--secondary" :disabled="submitting" @click.prevent="resetForm">
                        초기화
                    </button>
                    <button type="submit" class="btn btn--primary" :disabled="submitting">
                        {{ submitting ? '등록 중…' : '공고문 등록' }}
                    </button>
                </div>
            </form>

            <aside class="card guide-card" aria-labelledby="upload-guide-title">
                <h2 id="upload-guide-title">등록 순서</h2>
                <ol>
                    <li>SH 공고 상세 페이지를 엽니다.</li>
                    <li>첨부된 입주자 모집공고문 PDF를 내려받습니다.</li>
                    <li>공고 제목, SH 원문 링크, PDF를 입력하고 등록합니다.</li>
                </ol>
                <a href="https://www.i-sh.co.kr/main/lay2/program/S1T294C297/www/brd/m_247/list.do?multi_itm_seq=2"
                    target="_blank" rel="noopener noreferrer">SH 주택임대 공고 열기 ↗</a>
            </aside>
        </div>

        <!-- 서버에서 조회한 결과를 표시하므로 화면을 새로 열어도 등록 내역을 확인할 수 있다. -->
        <section v-if="isAdmin" class="card history-card" aria-labelledby="sh-history-title">
            <header class="history-heading">
                <div>
                    <h2 id="sh-history-title">등록한 SH 공고</h2>
                    <p class="field-hint">등록 번호, PDF 파일명, SH 원문을 확인할 수 있습니다.</p>
                </div>
                <button type="button" class="btn btn--secondary" :disabled="historyLoading" @click="loadHistory(0)">새로고침</button>
            </header>

            <p v-if="historyLoading" class="history-message" role="status">등록 내역을 불러오는 중입니다…</p>
            <p v-else-if="historyError" class="history-message text-error" role="alert">{{ historyError }}</p>
            <p v-else-if="!history.length" class="history-message sub">등록한 SH 공고가 없습니다.</p>
            <ul v-else class="history-list">
                <li v-for="notice in history" :key="notice.noticeId" class="history-row">
                    <div class="history-info">
                        <p class="history-meta">
                            공고 번호 {{ notice.noticeId }} · {{ formatRegisteredAt(notice.registeredAt) }}
                        <span class="badge" :class="SH_STATUS[notice.extractStatus]?.badge">{{ SH_STATUS[notice.extractStatus]?.label ?? notice.extractStatus }}</span>
                        </p>
                        <strong>{{ notice.title }}</strong>
                        <p class="field-hint">PDF · {{ notice.fileName }}</p>
                    </div>
                    <a v-if="notice.detailUrl" :href="notice.detailUrl" target="_blank" rel="noopener noreferrer">
                        {{ notice.detailUrl.includes('/main/skin/doc.html?') ? 'SH PDF 미리보기 ↗' : 'SH 원문 ↗' }}
                    </a>
                </li>
            </ul>

            <nav v-if="historyPage > 0 || historyHasNext" aria-label="SH 등록 내역 페이지" class="history-pagination">
                <button type="button" class="btn btn--secondary" :disabled="historyLoading || historyPage === 0"
                    @click="loadHistory(historyPage - 1)">이전</button>
                <span>{{ historyPage + 1 }} 페이지</span>
                <button type="button" class="btn btn--secondary" :disabled="historyLoading || !historyHasNext"
                    @click="loadHistory(historyPage + 1)">다음</button>
            </nav>
        </section>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue' // 폼 값과 로그인 상태에 따라 화면을 갱신한다.
import { watch } from 'vue' // 관리자 권한이 확인되면 등록 내역을 읽는다.
import { useRoute } from 'vue-router' // 로그인 후 이 화면으로 돌아올 주소를 가져온다.
import { uploadShNotice } from '../../api/shNotice' // SH 등록 API에 폼을 전송한다.
import { listShNotices } from '../../api/shNotice' // DB에 저장된 SH 등록 내역을 읽는다.
import { useAuthStore } from '../../stores/auth' // 기존 로그인 상태와 토큰을 읽는다.
import { hasAdminRole } from '../../utils/adminRole' // 관리자 화면의 표시 여부를 판단한다.

const route = useRoute() // 로그인 링크에 현재 화면 주소를 넘긴다.
const auth = useAuthStore() // 현재 로그인한 계정의 토큰을 확인한다.
const isAdmin = computed(() => hasAdminRole(auth.accessToken)) // 토큰이 갱신되면 관리자 여부를 다시 확인한다.
const title = ref('') // 공고 제목 입력값
const detailUrl = ref('') // SH 공고 상세 페이지 주소 입력값
const file = ref(null) // 사용자가 선택한 PDF 파일
const pdfInput = ref(null) // 등록이나 초기화 뒤 파일 선택도 지운다.
const submitting = ref(false) // 요청 중에는 추가 제출을 막는다.
const registeredNotice = ref(null) // 성공 응답의 공고 번호와 제목을 표시한다.
// 등록 내역의 추출 · 검수 상태 (47번 extractStatus). 등록 → AI 추출 중 → 검수 필요 → 공개
const SH_STATUS = {
    PENDING: { label: 'AI 추출 중', badge: 'badge--neutral' },
    REVIEW_REQUIRED: { label: '검수 필요', badge: 'badge--chk' },
    APPROVED: { label: '공개', badge: 'badge--ok' },
}
const error = ref(null) // 입력 항목별 또는 전체 오류를 표시한다.
const history = ref([]) // 서버에서 읽은 등록 공고 목록
const historyPage = ref(0) // 현재 표시하는 페이지 번호
const historyHasNext = ref(false) // 다음 페이지 버튼을 활성화할지 판단
const historyLoading = ref(false) // 목록 조회 중이면 추가 요청을 막음
const historyError = ref('') // 목록 조회 오류는 등록 폼의 오류와 따로 표시
let latestHistoryRequest = 0 // 늦게 도착한 이전 조회가 화면을 덮지 않도록 구분

watch(isAdmin, (admin) => { // 관리자 세션의 시작과 종료에 맞춰 목록을 갱신한다.
    if (admin) {
        void loadHistory(0) // 화면을 열면 가장 최근 등록 내역부터 읽는다.
    } else {
        latestHistoryRequest++ // 이전 관리자 세션의 조회 결과를 무시한다.
        history.value = [] // 관리자 권한이 없어지면 기존 목록을 지운다.
        historyLoading.value = false // 종료된 세션의 요청 상태를 초기화한다.
    }
}, { immediate: true })

const errorFields = { // 백엔드 오류 코드가 가리키는 입력 항목을 연결한다.
    NOTICE_PDF_REQUIRED: 'file', // 파일 누락
    INVALID_NOTICE_PDF: 'file', // PDF 헤더 오류
    INVALID_NOTICE_FILENAME: 'file', // 파일 이름 오류
    DUPLICATE_SH_NOTICE_PDF: 'file', // 같은 PDF가 이미 등록된 경우
    UPLOAD_TOO_LARGE: 'file', // 멀티파트 한도 초과
    INVALID_NOTICE_TITLE: 'title', // 공고 제목 오류
    INVALID_NOTICE_URL: 'detailUrl', // 공고 주소 오류
}

function fieldError(field) {
    return error.value?.field === field ? error.value.message : '' // 해당 입력 항목에만 메시지를 표시한다.
}

function clearFeedback() {
    error.value = null // 새 입력이 들어오면 이전 오류를 지운다.
    registeredNotice.value = null // 새 공고를 입력하는 동안 이전 성공 결과를 지운다.
}

function selectFile(event) {
    file.value = event.target.files[0] ?? null // 파일 선택 또는 취소를 상태에 반영한다.
    clearFeedback()
}

function formatFileSize(bytes) {
    return bytes < 1024 * 1024
        ? `${Math.ceil(bytes / 1024)} KB`
        : `${(bytes / (1024 * 1024)).toFixed(2)} MB` // 서버와 같은 1024 단위로 크기를 표시한다.
}

function resetFields() {
    title.value = '' // 제목 입력을 비운다.
    detailUrl.value = '' // 원문 주소 입력을 비운다.
    file.value = null // 선택된 파일 상태를 비운다.
    if (pdfInput.value) pdfInput.value.value = '' // 브라우저 파일 입력도 초기화한다.
}

function resetForm() {
    resetFields() // 작성 중인 공고 정보를 비운다.
    clearFeedback() // 이전 요청 결과도 지운다.
}

function formatRegisteredAt(registeredAt) {
    return registeredAt?.slice(0, 16).replace('T', ' ') ?? '등록 시각 없음' // 서버 등록 시각을 분 단위로 표시한다.
}

async function loadHistory(page) {
    const request = ++latestHistoryRequest // 가장 최근에 시작한 조회를 식별한다.
    historyLoading.value = true // 목록에 조회 중 상태를 표시한다.
    historyError.value = '' // 이전 오류를 지우고 서버에 다시 요청한다.
    try {
        const response = await listShNotices(page) // 기존 인증 토큰으로 등록 내역을 읽는다.
        if (request !== latestHistoryRequest) return // 이전 요청의 결과는 반영하지 않는다.
        history.value = response.data.items // 해당 페이지에서 반환된 공고를 표시한다.
        historyPage.value = page // 성공한 페이지 번호를 표시한다.
        historyHasNext.value = response.data.hasNext // 다음 페이지가 있는지 기록한다.
    } catch (requestError) {
        if (request === latestHistoryRequest) {
            historyError.value = requestError.message || '등록 내역을 불러오지 못했습니다.' // 최신 조회의 오류만 표시한다.
        }
    } finally {
        if (request === latestHistoryRequest) historyLoading.value = false // 최신 조회가 끝나면 이동 버튼을 다시 활성화한다.
    }
}

async function submit() {
    if (submitting.value) return // 이미 보낸 요청이 끝날 때까지 다음 등록을 막는다.
    clearFeedback()
    if (!file.value) { // 브라우저 검사 외에도 파일 누락을 확인한다.
        error.value = { field: 'file', message: '등록할 공고문 PDF를 선택해 주세요.' }
        return
    }
    if (file.value.size > 20 * 1024 * 1024) { // 서버로 보내기 전에 20MB 파일 한도를 확인한다.
        error.value = { field: 'file', message: '공고문 PDF는 20MB 이하로 올려 주세요.' }
        return
    }
    submitting.value = true // 저장 중에는 입력과 버튼을 잠근다.
    try {
        const response = await uploadShNotice({ file: file.value, title: title.value, detailUrl: detailUrl.value })
        registeredNotice.value = { id: response.data.noticeId, title: title.value } // 서버가 발급한 공고 번호를 보여 준다.
        resetFields() // 같은 공고가 실수로 다시 제출되지 않도록 입력값을 비운다.
        if (isAdmin.value) void loadHistory(0) // 등록 성공 직후 가장 최근 목록에서 새 공고를 확인한다.
    } catch (requestError) {
        error.value = {
            field: errorFields[requestError.code], // 입력 오류는 해당 필드 바로 아래에 표시한다.
            message: requestError.message || '공고문 등록 중 오류가 발생했습니다.',
        }
    } finally {
        submitting.value = false // 성공과 실패 모두에서 입력을 다시 활성화한다.
    }
}
</script>

<style scoped>
.upload-page { max-width: 1040px; margin: 0 auto; padding: 44px 24px 64px; }
.page-heading { margin-bottom: 26px; }
.section-label { margin-bottom: 8px; color: var(--brand-hover); font-size: 13px; font-weight: 700; }
h1 { margin-bottom: 6px; font-size: clamp(28px, 5vw, 40px); line-height: 1.2; letter-spacing: -.035em; }
h2 { font-size: 18px; line-height: 1.4; }
.upload-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(235px, .45fr); gap: 20px; align-items: start; }
.upload-card { padding: 28px; }
.access-card, .guide-card, .history-card { padding: 24px; } /* 지금 디자인의 .card는 안쪽 여백이 없어서 카드마다 여백을 줘요 */
.fields { display: grid; gap: 20px; min-width: 0; margin: 22px 0; border: 0; }
.field { display: grid; gap: 6px; min-width: 0; }
.field label { font-size: 14px; font-weight: 700; }
.field input[type="text"] { width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; color: var(--ink); }
.field input:focus-visible, .btn:focus-visible, .guide-card a:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
.field input[aria-invalid="true"] { border-color: var(--no); }
.field p:empty { display: none; }
.field-hint { color: var(--sub); font-size: 13px; }
.file-box { min-width: 0; padding: 16px; border: 1px dashed #a6bacf; border-radius: 10px; background: #f7faff; }
.file-box input { width: 100%; max-width: 100%; margin-bottom: 8px; color: var(--sub); font-size: 14px; }
.file-box input::file-selector-button { margin-right: 10px; padding: 6px 10px; border: 1px solid var(--line); border-radius: 6px; background: #fff; color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
.form-footer { display: flex; justify-content: flex-end; gap: 8px; padding-top: 16px; border-top: 1px solid var(--line); }
.feedback { display: grid; gap: 2px; margin: 0 0 16px; padding: 12px 14px; border-radius: 8px; overflow-wrap: anywhere; }
.success { color: var(--ok); background: var(--ok-bg); }
.failure { color: var(--no); background: var(--no-bg); }
.guide-card ol { display: grid; gap: 9px; margin: 14px 0 18px; padding-left: 20px; color: var(--sub); font-size: 14px; }
.guide-card a { font-size: 14px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.access-card { display: grid; gap: 10px; justify-items: start; }
.history-card { margin-top: 20px; }
.history-heading { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; }
.history-heading .btn, .history-pagination .btn { padding: 5px 12px; font-size: 14px; }
.history-card .btn:disabled { opacity: .5; cursor: default; }
.history-list { list-style: none; }
.history-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px 20px; padding: 14px 0; border-top: 1px solid var(--line); }
.history-info { flex: 1 1 240px; min-width: 0; overflow-wrap: anywhere; }
.history-meta { color: var(--sub); font-size: 13px; }
.history-row a { font-size: 14px; font-weight: 700; text-decoration: underline; }
.history-message { padding: 14px 0; border-top: 1px solid var(--line); }
.history-pagination { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-top: 8px; font-size: 14px; }
@media (max-width: 720px) {
    .upload-page { padding: 28px 16px; }
    .upload-layout { grid-template-columns: minmax(0, 1fr); }
    .upload-card { padding: 20px; }
}
</style>
