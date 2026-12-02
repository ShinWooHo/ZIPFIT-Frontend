<template>
  <div class="page">
    <div class="container">
      <div class="page-head">
        <div>
          <h1 class="page-title">챗봇</h1>
          <p class="page-desc">주택 공고의 조건과 추가 정보 입력 방법을 물어보세요.</p>
        </div>
      </div>

      <div class="chat-wrap">
        <section class="card chat" aria-label="챗봇 대화">
          <div class="chat__head">
            <div class="tabs" role="group" aria-label="질문 종류">
              <button v-for="t in CHAT_TABS" :key="t.key" type="button" class="tabs__b"
                      :class="{ 'is-on': tab === t.key }" :aria-pressed="tab === t.key"
                      :disabled="!!pendingConsent" @click="tab = t.key">{{ t.label }}</button>
            </div>
            <span class="mute chat__desc">{{ currentTab.desc }}</span>
          </div>

          <div v-if="tab === 'NOTICE'" class="chat__ctx">
            <AppIcon name="file" />
            <label class="sr-only" for="chat-notice">공고 고르기</label>
            <select id="chat-notice" v-model.number="noticeId" class="select"
                    :disabled="busy || !!pendingConsent || !notices.length">
              <option :value="null" disabled>공고를 선택해 주세요</option>
              <option v-for="n in notices" :key="n.noticeId" :value="n.noticeId">{{ n.title }}</option>
            </select>
            <button v-if="noticeError || page < totalPages" class="btn btn--soft btn--sm" type="button"
                    :disabled="loadingNotices || !!pendingConsent" @click="loadNotices">
              {{ noticeError ? '다시 불러오기' : loadingNotices ? '불러오는 중' : '공고 더 보기' }}
            </button>
            <button v-else-if="!page" class="btn btn--soft btn--sm" type="button"
                    :disabled="loadingNotices || !!pendingConsent" @click="loadNotices">공고 목록 불러오기</button>
          </div>

          <div v-if="tab === 'NOTICE' && noticeId !== null" class="chat__application" aria-live="polite">
            <span v-if="loadingApplication">신청 정보를 불러오는 중이에요.</span>
            <template v-else-if="application">
              <span><b>신청 방법</b> {{ application.applyMethod || (applicationUrl ? '공고 원문에서 확인해 주세요.' : '등록된 정보가 없어요.') }}</span>
              <a v-if="applicationUrl" class="btn btn--soft btn--sm" :href="applicationUrl"
                 target="_blank" rel="noopener noreferrer">공고 원문 보기<AppIcon name="external" /></a>
            </template>
            <button v-else class="btn btn--soft btn--sm" type="button"
                    @click="loadApplication(noticeId)">신청 정보 다시 불러오기</button>
          </div>

          <details v-if="tab === 'NOTICE' && conversation && (conversation.fields.length || conversation.fieldError)"
                   class="chat__answers">
            <summary>공고별 추가 정보 입력 (선택)</summary>
            <button v-if="conversation.fieldError" class="btn btn--soft btn--sm" type="button"
                    @click="loadFields(noticeId, conversation)">추가 질문 다시 불러오기</button>
            <fieldset v-for="field in conversation.fields" :key="field.inputCode" :disabled="busy || !!pendingConsent">
              <legend>{{ field.question || field.label }}{{ field.unit ? ` (${field.unit})` : '' }}</legend>
              <div v-if="field.inputType === 'MULTI'" class="chips">
                <label v-for="option in field.choiceOptions" :key="option.value" class="chip">
                  <input v-model="conversation.answers[field.inputCode]" type="checkbox" :value="option.value">
                  {{ option.label }}
                </label>
              </div>
              <select v-else-if="field.inputType === 'SELECT'" v-model="conversation.answers[field.inputCode]" class="select"
                      :aria-label="field.label">
                <option value="">선택 안 함</option>
                <option v-for="option in field.choiceOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
                            <!-- 거주 지역은 글자로 받아요 (공고 상세와 같은 칸, 100자까지) -->
              <input v-else-if="field.inputType === 'REGION'" v-model="conversation.answers[field.inputCode]" class="input" type="text"
                     maxlength="100" placeholder="예: 부산광역시 수영구 광안동" :aria-label="field.label">
              <input v-else v-model="conversation.answers[field.inputCode]" class="input" :aria-label="field.label"
                     :type="field.inputType === 'DATE' ? 'date' : 'number'" step="any">
            </fieldset>
          </details>

          <div ref="msgBox" class="chat__msgs" aria-live="polite">
            <p v-if="!conversation" class="mute">{{ noticeHint }}</p>
            <div v-for="(m, i) in conversation?.messages" :key="i" class="msg"
                 :class="{ 'msg--me': m.who === 'me', 'msg--err': m.error }">
              <span v-if="m.who === 'bot'" class="msg__av"><AppIcon name="bot" /></span>
              <div class="msg__b">
                <span v-if="m.typing" class="typing" aria-label="답변을 쓰는 중"><i></i><i></i><i></i></span>
                <div v-else class="msg__text">
                  <template v-for="(part, partIndex) in messageParts(m.text)" :key="partIndex">
                    <a v-if="part.href" class="msg__url" :href="part.href" target="_blank" rel="noopener noreferrer">
                      {{ part.text }}
                    </a>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </div>
                <a v-for="link in m.guideLinks" :key="link.url" class="btn btn--soft btn--sm msg__link"
                   :href="link.url" target="_blank" rel="noopener noreferrer">
                  {{ link.label }}<AppIcon name="external" />
                </a>
              </div>
            </div>
          </div>

          <div v-if="pendingConsent" class="consent" aria-label="챗봇 이용 동의">
            <h2>챗봇을 쓰려면 동의가 필요해요</h2>
            <p>질문은 답변을 만드는 데 쓰이고 대화 기록에 저장돼요. 주민등록번호나 계좌번호 같은 개인정보는 적지 말아 주세요.</p>
            <div class="consent__act">
              <button class="btn btn--ghost" type="button" @click="cancelConsent">취소</button>
              <button class="btn btn--primary" type="button" @click="confirmConsent">동의하고 질문 보내기</button>
            </div>
          </div>

          <div class="sugg">
            <button v-for="s in CHAT_SUGGESTIONS[tab]" :key="s" type="button" class="chip-btn chip-btn--sm"
                    :disabled="!canSend" @click="send(s)">{{ s }}</button>
          </div>

          <div class="composer">
            <form @submit.prevent="send(question)">
              <label class="sr-only" for="chat-q">질문</label>
              <input id="chat-q" v-model="question" class="input" placeholder="궁금한 점을 적어 주세요"
                     autocomplete="off" maxlength="2000" :disabled="!!pendingConsent">
              <button class="btn btn--primary" type="submit" aria-label="보내기" :disabled="!canSend || !question.trim()">
                <AppIcon name="send" />
              </button>
            </form>
            <p>답변은 참고용이에요. 주민등록번호나 계좌번호는 적지 말아 주세요.</p>
          </div>
        </section>

        <aside class="stack">
          <!-- 이전 대화 (19~21번): 누르면 불러와서 이어서 묻기, 새 대화, 지우기 -->
          <ChatHistory :sessions="sessions" :active-id="conversation?.sessionId ?? null"
                       :loading="sessionsLoading" :error="sessionsError" :disabled="busy || !!pendingConsent"
                       @open="openSession" @remove="removeSession" @new="newChat" @reload="loadSessions" />
          <div class="card">
            <div class="card__body">
              <h2 class="card__title" style="margin-bottom:14px">이렇게 답해요</h2>
              <ul class="side-list">
                <li><AppIcon name="file" /><span>공고 조건과 판정 근거를 확인해 답해요.</span></li>
                <li><AppIcon name="check" /><span>답변 아래에서 관련 안내 사이트를 열 수 있어요.</span></li>
              </ul>
            </div>
          </div>
          <div class="card">
            <div class="card__body">
              <h2 class="card__title" style="margin-bottom:14px">알아 두세요</h2>
              <ul class="side-list side-list--warn">
                <li><AppIcon name="alert" /><span>챗봇은 판정 결과를 바꾸지 않아요. 판정은 정해진 규칙이 해요.</span></li>
                <li><AppIcon name="alert" /><span>최종 자격은 공급 기관의 심사로 정해져요.</span></li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import ChatHistory from '../../components/chatbot/ChatHistory.vue'
import { sendChatMessage, getChatSessions, getChatMessages, deleteChatSession } from '../../api/chatbot'
import { getNotice, getNotices, getExtraQuestions } from '../../api/notice'
import { CHAT_SUGGESTIONS, CHAT_TABS } from '../../constants/chatbot'
import { useUiStore } from '../../stores/ui'

const route = useRoute()
const ui = useUiStore()
const HELP_WELCOME = CHAT_TABS.find((item) => item.key === 'HELP').welcome

function messageParts(text = '') {
  const parts = []
  const urlPattern = /https?:\/\/[^\s<>"'`]+/gi
  let offset = 0

  for (const match of text.matchAll(urlPattern)) {
    const punctuation = match[0].match(/[.,!?;:)\]}»”’]+$/u)?.[0] ?? ''
    const candidate = match[0].slice(0, match[0].length - punctuation.length)
    let href = ''
    try {
      const parsed = new URL(candidate)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') href = parsed.href
    } catch {
      // 유효하지 않은 URL은 링크로 만들지 않고 원문 텍스트로 유지한다.
    }
    if (!href) continue

    if (match.index > offset) parts.push({ text: text.slice(offset, match.index) })
    parts.push({ text: candidate, href })
    if (punctuation) parts.push({ text: punctuation })
    offset = match.index + match[0].length
  }

  if (offset < text.length) parts.push({ text: text.slice(offset) })
  return parts
}

// 이전 대화 목록 (19번)
const sessions = ref([])
const sessionsLoading = ref(false)
const sessionsError = ref('')
const tab = ref(route.query.notice ? 'NOTICE' : 'HELP')
const noticeOptions = reactive(new Map())
const noticeDetails = reactive(new Map())
const loadingApplications = reactive(new Set())
const notices = computed(() => [...noticeOptions.values()])
const noticeId = ref(null)
const page = ref(0)
const totalPages = ref(0)
const loadingNotices = ref(false)
const noticeError = ref(false)
const loadingLinkedNotice = ref(false)
const linkedNoticeError = ref('')
const question = ref('')
const busy = ref(false)
const pendingConsent = shallowRef(null)
const msgBox = ref(null)

function createConversation(welcome) {
  return reactive({ sessionId: null, messages: [{ who: 'bot', text: welcome }], fields: [], answers: {}, fieldError: false })
}

const help = createConversation(HELP_WELCOME)
const noticeChats = reactive(new Map())
const currentTab = computed(() => CHAT_TABS.find((item) => item.key === tab.value))
const conversation = computed(() => tab.value === 'HELP' ? help : noticeChats.get(noticeId.value))
const application = computed(() => noticeDetails.get(noticeId.value))
const loadingApplication = computed(() => loadingApplications.has(noticeId.value))
const applicationUrl = computed(() => {
  const url = application.value?.detailUrl?.trim()
  return /^https?:\/\//i.test(url ?? '') ? url : ''
})
const canSend = computed(() => !!conversation.value && !busy.value && !pendingConsent.value)
const noticeHint = computed(() => {
  if (loadingNotices.value || loadingLinkedNotice.value) return '공고를 불러오는 중이에요.'
  if (linkedNoticeError.value) return linkedNoticeError.value
  if (noticeError.value) return '공고를 불러오지 못했어요.'
  if (page.value && !notices.value.length) return '질문할 수 있는 공고가 없어요.'
  return '질문할 공고를 골라 주세요.'
})

async function selectLinkedNotice(value, _, onCleanup) {
  let current = true
  onCleanup(() => { current = false })
  linkedNoticeError.value = ''
  loadingLinkedNotice.value = false
  noticeId.value = null
  if (value == null) return
  tab.value = 'NOTICE'
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    linkedNoticeError.value = '공고 번호가 올바르지 않아요.'
    return
  }
  loadingLinkedNotice.value = true
  try {
    const { data } = await getNotice(value)
    if (!current) return
    noticeOptions.set(data.noticeId, data)
    noticeDetails.set(data.noticeId, data)
    noticeId.value = data.noticeId
  } catch (error) {
    if (current) linkedNoticeError.value = error.message || '연결된 공고를 불러오지 못했어요.'
  } finally {
    if (current) loadingLinkedNotice.value = false
  }
}

async function loadNotices() {
  if (loadingNotices.value) return
  loadingNotices.value = true
  noticeError.value = false
  try {
    const { data } = await getNotices({ page: page.value + 1 })
    for (const notice of data.notices) noticeOptions.set(notice.noticeId, notice)
    page.value = data.page
    totalPages.value = data.totalPages
  } catch {
    noticeError.value = true
  } finally {
    loadingNotices.value = false
  }
}

async function scrollDown() {
  await nextTick()
  if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight
}

async function loadApplication(id) {
  if (noticeDetails.has(id) || loadingApplications.has(id)) return
  loadingApplications.add(id)
  try {
    const { data } = await getNotice(id)
    noticeDetails.set(id, data)
  } catch {
    // 신청 정보만 다시 조회할 수 있게 대화와 공고 선택은 유지한다.
  } finally {
    loadingApplications.delete(id)
  }
}

async function loadFields(id, active) {
  active.fieldError = false
  try {
    active.fields = await getExtraQuestions(id)
    active.answers = Object.fromEntries(active.fields.map((field) => [
      field.inputCode, field.inputType === 'MULTI' ? [] : '',
    ]))
  } catch {
    active.fieldError = true
  }
}

function send(text) {
  const message = text.trim()
  if (!message || !canSend.value) return
  const active = conversation.value
  const request = { message }
  if (tab.value === 'NOTICE') {
    request.noticeId = noticeId.value
    const answers = Object.entries(active.answers)
      .filter(([, value]) => value !== '' && (!Array.isArray(value) || value.length))
      .map(([key, value]) => [key, Array.isArray(value) ? [...value] : value])
    if (answers.length) request.answers = Object.fromEntries(answers)
  }
  if (active.sessionId !== null) request.sessionId = active.sessionId
  const index = active.messages.push({ who: 'me', text: message })
  question.value = ''
  deliver({ active, request, index })
}

async function deliver(turn, consent = false) {
  const { active, request, index } = turn
  active.messages[index] = { who: 'bot', typing: true }
  busy.value = true
  scrollDown()
  try {
    const { data } = await sendChatMessage(consent ? { ...request, consent: true } : request)
    active.sessionId = data.sessionId
    active.messages[index] = {
      who: 'bot',
      text: data.answer,
      guideLinks: (data.guideLinks ?? []).filter((link) => /^https?:\/\//i.test(link.url)),
    }
    loadSessions() // 새 대화가 생기거나 마지막 메시지가 바뀌었으니 목록을 다시 받아요
  } catch (error) {
    if (error.code === 'CHAT_CONSENT_REQUIRED' && !consent) {
      active.messages.splice(index, 1)
      pendingConsent.value = turn
    } else {
      active.messages[index] = { who: 'bot', error: true, text: error.message || '답변을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.' }
    }
  } finally {
    busy.value = false
    scrollDown()
  }
}

function confirmConsent() {
  const turn = pendingConsent.value
  pendingConsent.value = null
  deliver(turn, true)
}

function cancelConsent() {
  const { active, request, index } = pendingConsent.value
  active.messages.splice(index - 1, 1)
  question.value = request.message
  pendingConsent.value = null
}

// ---- 이전 대화 (19 목록 · 20 내역 · 21 삭제) ----

// 목록 받기. 실패해도 지금 대화는 그대로 쓸 수 있어요
async function loadSessions() {
  sessionsLoading.value = !sessions.value.length // 처음에만 '불러오는 중' (다시 받을 땐 목록을 그대로 둬요)
  sessionsError.value = ''
  try {
    const { data } = await getChatSessions()
    sessions.value = data ?? []
  } catch (error) {
    sessionsError.value = error.message || '대화 목록을 불러오지 못했어요.'
  } finally {
    sessionsLoading.value = false
  }
}

// 저장된 메시지 → 말풍선 (링크 버튼은 저장되지 않아서 글만 보여요)
const toBubbles = (messages) => messages.map((m) => ({ who: m.role === 'user' ? 'me' : 'bot', text: m.content }))

// 대화 하나를 열어요. sessionId를 같이 들고 있어서 다음 질문은 그 대화로 이어져요 (18번에 sessionId)
async function openSession(s) {
  if (busy.value || pendingConsent.value) return
  busy.value = true
  try {
    const { data } = await getChatMessages(s.sessionId)
    if (data.conversationType === 'NOTICE' && data.noticeId != null) {
      const title = data.noticeTitle || `공고 ${data.noticeId}`
      if (!noticeOptions.has(data.noticeId)) noticeOptions.set(data.noticeId, { noticeId: data.noticeId, title })
      const active = createConversation(`“${title}” 공고에 대해 물어보세요.`)
      active.sessionId = data.sessionId
      active.messages.push(...toBubbles(data.messages))
      noticeChats.set(data.noticeId, active) // 같은 공고의 열린 대화가 있으면 이걸로 바꿔요
      tab.value = 'NOTICE'
      noticeId.value = data.noticeId
      loadFields(data.noticeId, active)
    } else {
      help.sessionId = data.sessionId
      help.messages = [{ who: 'bot', text: HELP_WELCOME }, ...toBubbles(data.messages)]
      tab.value = 'HELP'
    }
    question.value = ''
    scrollDown()
  } catch (error) {
    ui.toast(error.message || '대화를 불러오지 못했어요', 'error')
  } finally {
    busy.value = false
  }
}

// 새 대화: 지금 탭의 대화만 처음으로 (sessionId를 비우면 18번이 새 대화를 만들어요)
function newChat() {
  if (busy.value || pendingConsent.value) return
  if (tab.value === 'HELP') {
    help.sessionId = null
    help.messages = [{ who: 'bot', text: HELP_WELCOME }]
  } else if (noticeId.value != null) {
    const title = noticeOptions.get(noticeId.value)?.title
    const active = createConversation(`“${title}” 공고에 대해 물어보세요.`)
    noticeChats.set(noticeId.value, active)
    loadFields(noticeId.value, active)
  }
  question.value = ''
}

// 지우기: 확인창 → 21번. 지금 열려 있는 대화면 그 대화도 처음으로
function removeSession(s) {
  ui.openModal({
    title: '이 대화를 지울까요?',
    body: '지운 대화는 다시 볼 수 없어요.',
    ok: '지우기',
    danger: true,
    onOk: async () => {
      try {
        await deleteChatSession(s.sessionId)
        if (help.sessionId === s.sessionId) {
          help.sessionId = null
          help.messages = [{ who: 'bot', text: HELP_WELCOME }]
        }
        for (const [id, chat] of noticeChats) {
          if (chat.sessionId === s.sessionId) noticeChats.delete(id)
        }
        if (tab.value === 'NOTICE' && noticeId.value != null && !noticeChats.has(noticeId.value)) {
          const title = noticeOptions.get(noticeId.value)?.title
          const active = createConversation(`“${title}” 공고에 대해 물어보세요.`)
          noticeChats.set(noticeId.value, active)
          loadFields(noticeId.value, active)
        }
        sessions.value = sessions.value.filter((x) => x.sessionId !== s.sessionId)
        ui.toast('대화를 지웠어요')
      } catch (error) {
        ui.toast(error.message || '대화를 지우지 못했어요', 'error')
      }
    },
  })
}

loadSessions()

watch(noticeId, (id) => {
  const notice = notices.value.find((item) => item.noticeId === id)
  if (notice) loadApplication(id)
  if (notice && !noticeChats.has(id)) {
    const active = createConversation(`“${notice.title}” 공고에 대해 물어보세요.`)
    noticeChats.set(id, active)
    loadFields(id, active)
  }
})
watch(conversation, scrollDown)
watch(() => route.query.notice, selectLinkedNotice, { immediate: true })
</script>

<style scoped>
.chat__application {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 8px 20px;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
}

.chat__answers {
  max-height: 180px;
  overflow: auto;
  padding: 10px 20px;
  border-bottom: 1px solid var(--line);
}

.chat__answers summary {
  cursor: pointer;
}

.chat__answers fieldset {
  margin-top: 8px;
  padding: 6px;
  border: 1px solid var(--line);
}

.msg__b {
  min-width: 0;
}

.msg__text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.msg__url {
  color: var(--brand);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.msg__url:hover {
  color: var(--brand-hover);
}

.msg__link {
  height: auto;
  white-space: normal;
}

.consent {
  margin: 0;
  padding: 16px 20px;
}
</style>
