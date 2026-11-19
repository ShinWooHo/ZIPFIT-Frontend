<template>
  <div class="page">
    <div class="container">
      <div class="page-head">
        <div>
          <h1 class="page-title">챗봇</h1>
          <p class="page-desc">나에게 맞는 공고 추천부터 공고 조건, 입력 방법까지 물어보세요. 근거와 함께 답해 드려요.</p>
        </div>
      </div>

      <div class="chat-wrap">
        <section class="card chat" aria-label="챗봇 대화">
          <!-- 불러오는 중 -->
          <p v-if="!loaded" class="mute chat__loading">불러오는 중이에요...</p>

          <!-- 처음 쓸 때 한 번 동의 (DB의 chat_consent_at, 지금은 예시) -->
          <div v-else-if="!agreed" class="consent">
            <span class="tip__ic"><AppIcon name="bot" /></span>
            <h2>챗봇을 쓰려면 동의가 필요해요</h2>
            <p>적어 주신 질문은 답변을 만드는 데 써요. 주민등록번호나 계좌번호 같은 개인정보는 적지 말아 주세요.</p>
            <div class="consent__act">
              <RouterLink class="btn btn--ghost" to="/notices">나중에 할게요</RouterLink>
              <button type="button" class="btn btn--primary" :disabled="agreeing" @click="agree">동의하고 시작하기</button>
            </div>
          </div>

          <!-- 대화 -->
          <template v-else>
            <div class="chat__head">
              <div class="tabs" role="group" aria-label="질문 종류">
                <button v-for="t in CHAT_TABS" :key="t.key" type="button" class="tabs__b" :class="{ 'is-on': tab === t.key }"
                        :aria-pressed="tab === t.key" @click="tab = t.key">{{ t.label }}</button>
              </div>
              <span class="mute chat__desc">{{ currentTab.desc }}</span>
            </div>

            <!-- 공고 질문: 어느 공고에 대해 물을지 골라요 -->
            <div v-if="tab === 'NOTICE'" class="chat__ctx">
              <AppIcon name="file" />
              <label class="sr-only" for="chat-notice">공고 고르기</label>
              <select id="chat-notice" v-model.number="noticeId" class="select" :disabled="busy" @change="startNoticeChat">
                <option v-for="n in notices" :key="n.noticeId" :value="n.noticeId">{{ n.title }}</option>
              </select>
            </div>

            <!-- 말풍선 -->
            <div ref="msgBox" class="chat__msgs" aria-live="polite">
              <div v-for="(m, i) in messages[tab]" :key="i" class="msg" :class="{ 'msg--me': m.who === 'me', 'msg--err': m.error }">
                <span v-if="m.who === 'bot'" class="msg__av"><AppIcon name="bot" /></span>
                <div class="msg__b">
                  <span v-if="m.typing" class="typing" aria-label="답변을 쓰는 중"><i></i><i></i><i></i></span>
                  <template v-else>{{ m.text }}</template>

                  <!-- 공고 추천: 누르면 공고 상세로 -->
                  <ul v-if="m.items?.length" class="msg__recs">
                    <li v-for="it in m.items" :key="it.noticeId">
                      <RouterLink :to="`/notices/${it.noticeId}`">
                        <span v-if="JUDGMENT_STATUS[it.status]" class="badge" :class="JUDGMENT_STATUS[it.status].badge">{{ JUDGMENT_STATUS[it.status].label }}</span>
                        <span class="msg__rt"><b>{{ it.title }}</b><small>{{ it.place }} · {{ it.supplyType }}</small></span>
                        <DdayBadge :end="it.applyEndDate" />
                      </RouterLink>
                    </li>
                  </ul>

                  <!-- 이동 버튼: 우리 화면(to) 또는 바깥 확인 사이트(href) -->
                  <RouterLink v-if="m.link?.to" class="btn btn--soft btn--sm msg__link" :to="m.link.to">
                    {{ m.link.label }}<AppIcon name="arrow-right" />
                  </RouterLink>
                  <a v-else-if="m.link?.href" class="btn btn--soft btn--sm msg__link" :href="m.link.href" target="_blank" rel="noopener noreferrer">
                    {{ m.link.label }}<AppIcon name="external" />
                  </a>

                  <!-- 근거 -->
                  <div v-if="m.source" class="msg__src"><AppIcon name="file" />근거: {{ m.source }}</div>
                </div>
              </div>
            </div>

            <!-- 눌러서 바로 묻기 -->
            <div class="sugg">
              <button v-for="s in CHAT_SUGGESTIONS[tab]" :key="s" type="button" class="chip-btn chip-btn--sm" :disabled="busy" @click="send(s)">{{ s }}</button>
            </div>

            <!-- 직접 묻기 -->
            <div class="composer">
              <form @submit.prevent="send(question)">
                <label class="sr-only" for="chat-q">질문</label>
                <input id="chat-q" v-model="question" class="input" placeholder="궁금한 점을 적어 주세요" autocomplete="off" maxlength="300">
                <button class="btn btn--primary" type="submit" aria-label="보내기" :disabled="busy || !question.trim()"><AppIcon name="send" /></button>
              </form>
              <p>챗봇은 판정 결과를 바꾸지 않아요. 답변은 참고용이에요.</p>
            </div>
          </template>
        </section>

        <!-- 옆 칸 안내 -->
        <aside class="stack">
          <div class="card">
            <div class="card__body">
              <h2 class="card__title" style="margin-bottom:14px">이렇게 답해요</h2>
              <ul class="side-list">
                <li><AppIcon name="list-check" /><span>추천은 내 판정 결과(신청 가능·확인 필요)로만 골라요.</span></li>
                <li><AppIcon name="file" /><span>공고문에 있는 문장을 근거로 답해요.</span></li>
                <li><AppIcon name="check" /><span>답변 아래에 출처를 함께 보여 드려요.</span></li>
                <li><AppIcon name="search" /><span>근거를 못 찾으면 못 찾았다고 말해요.</span></li>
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
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import DdayBadge from '../../components/notice/DdayBadge.vue'
import { agreeChatConsent, getChatConsent, sendChatMessage } from '../../api/chatbot'
import { getNotices } from '../../api/notice'
import { CHAT_SUGGESTIONS, CHAT_TABS } from '../../constants/chatbot'
import { JUDGMENT_STATUS } from '../../constants/judgment'

const route = useRoute()

const loaded = ref(false)     // 동의 여부·공고 목록을 다 불러왔는지
const agreed = ref(false)     // 챗봇 이용에 동의했는지
const agreeing = ref(false)
const tab = ref('RECOMMEND')  // 지금 탭 (RECOMMEND / NOTICE / HELP)
const notices = ref([])       // 공고 질문 탭에서 고를 공고 (지금은 예시 데이터)
const noticeId = ref(null)    // 공고 질문 탭에서 고른 공고 번호
const question = ref('')      // 입력칸 글자
const busy = ref(false)       // 답을 기다리는 중인지 (그동안은 또 못 보내요)
const msgBox = ref(null)      // 말풍선 영역 (맨 아래로 스크롤하려고)

// 탭마다 대화를 따로 둬요 (탭을 바꿔도 이전 대화가 남아요)
// 말풍선 하나: { who: 'me' | 'bot', text, source, items, link, typing, error }
const messages = ref({ RECOMMEND: [], NOTICE: [], HELP: [] })

const currentTab = computed(() => CHAT_TABS.find((t) => t.key === tab.value))

// 공고 질문 탭: 공고를 고르면 그 공고로 대화를 새로 시작해요
function startNoticeChat() {
  const n = notices.value.find((x) => x.noticeId === noticeId.value)
  messages.value.NOTICE = n ? [{ who: 'bot', text: `“${n.title}” 공고문을 기준으로 답해 드릴게요.` }] : []
}

// 말풍선 영역을 맨 아래로 (화면이 다 그려진 뒤에)
async function scrollDown() {
  await nextTick()
  if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight
}

// 질문 보내기: 내 말풍선 → '쓰는 중' 표시 → 답이 오면 그 자리를 답으로 바꿔요
async function send(text) {
  const message = text.trim()
  if (!message || busy.value) return
  const type = tab.value                    // 기다리는 동안 탭을 바꿔도 답은 보낸 탭에 붙여요
  const list = messages.value[type]
  const waiting = { who: 'bot', typing: true }
  list.push({ who: 'me', text: message }, waiting)
  question.value = ''
  busy.value = true
  scrollDown()
  try {
    const res = await sendChatMessage({ type, noticeId: type === 'NOTICE' ? noticeId.value : null, message })
    const { answer, source, items, link } = res.data
    list.splice(list.indexOf(waiting), 1, { who: 'bot', text: answer, source, items, link })
  } catch (err) {
    list.splice(list.indexOf(waiting), 1, { who: 'bot', error: true, text: err.message || '답변을 가져오지 못했어요. 잠시 뒤 다시 물어봐 주세요.' })
  } finally {
    busy.value = false
    scrollDown()
  }
}

// 동의하고 시작하기
async function agree() {
  agreeing.value = true
  try {
    await agreeChatConsent()
    agreed.value = true
    scrollDown()
  } finally {
    agreeing.value = false
  }
}

// 탭을 바꾸면 그 탭 대화의 맨 아래를 보여 줘요
watch(tab, scrollDown)

onMounted(async () => {
  try {
    const [consent, res] = await Promise.all([getChatConsent(), getNotices()]) // 둘 다 지금은 예시
    agreed.value = consent.data.agreed
    notices.value = res.data
  } catch {
    notices.value = []
  }

  // 공고 상세의 '챗봇에게 묻기'로 오면 (/chatbot?notice=203) 그 공고의 공고 질문 탭으로 열어요
  const fromNotice = notices.value.find((n) => n.noticeId === Number(route.query.notice))
  noticeId.value = (fromNotice ?? notices.value[0])?.noticeId ?? null
  if (fromNotice) tab.value = 'NOTICE'

  // 탭마다 첫 인사
  for (const t of CHAT_TABS) {
    if (t.welcome) messages.value[t.key] = [{ who: 'bot', text: t.welcome }]
  }
  startNoticeChat()
  loaded.value = true
})
</script>