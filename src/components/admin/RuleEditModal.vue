<template>
  <!-- 조건 고치기 창 (API 25 PUT /admin/rules/{ruleId}). body 맨 끝에 그려서 다른 화면 요소에 안 가려요 -->
  <Teleport to="body">
    <div class="modal" @click.self="emit('close')">
      <div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="rule-edit-title">
        <h2 id="rule-edit-title">조건 고치기 · {{ rule.label }}</h2>
        <p>{{ notice.title }} · {{ notice.extractStatus === 'APPROVED' ? '승인된 공고라 저장하면 사용자 판정에 바로 반영돼요.' : '저장하면 수정 이력에 남아요.' }}</p>

        <form class="mform" novalidate @submit.prevent="save">
          <!-- 값 상태는 '기준 있음 / 기준 없음'만 (11-26 결정). '미확인'은 AI 추출 결과로만 생겨요 -->
          <div class="field">
            <span class="field__label">값 상태</span>
            <div class="segmented">
              <label><input v-model="form.valueState" type="radio" name="valueState" value="VALUE"><span>기준 있음</span></label>
              <label><input v-model="form.valueState" type="radio" name="valueState" value="NONE"><span>기준 없음</span></label>
            </div>
            <p class="field__hint">
              <template v-if="rule.valueState === 'NOT_STATED'">지금은 AI가 기준을 못 찾은 ‘미확인’이에요. </template>
              공고문에 기준이 있으면 ‘기준 있음’, 이 조건이 아예 없으면 ‘기준 없음’을 골라요.
            </p>
          </div>

          <div class="mform__row">
            <div class="field">
              <label class="field__label" for="m-seg">대상 계층</label>
              <select id="m-seg" v-model="form.segment" class="select select--lg">
                <option v-for="s in segments" :key="s">{{ s }}</option>
              </select>
            </div>
            <div class="field">
              <label class="field__label" for="m-page">쪽수</label>
              <input id="m-page" v-model="form.quotePage" class="input" type="number" min="1" :max="notice.pageCount || undefined" inputmode="numeric">
            </div>
          </div>

          <div class="field">
            <label class="field__label" for="m-val">기준 값</label>
            <input id="m-val" ref="valInput" v-model.trim="form.criterion" class="input" placeholder="예: 3억 4,500만원 이하"
                   autocomplete="off" :disabled="form.valueState !== 'VALUE'">
            <p class="field__hint">금액은 원 단위로 적어요. 공고문이 천원 단위면 바꿔서 적어요. 예: 345,000천원 → 3억 4,500만원</p>
          </div>

          <div class="field">
            <label class="field__label" for="m-quote">원문 근거 문장</label>
            <textarea id="m-quote" ref="quoteInput" v-model.trim="form.quote" class="input textarea" rows="3"
                      placeholder="공고문에 있는 문장을 그대로 옮겨 적어요"></textarea>
          </div>

          <!-- 고친 이유: review_log에 칸이 아직 없어요 (docs/07 관리자 목업 7번) -->
          <div class="field">
            <label class="field__label" for="m-memo">고친 이유 <span class="opt">선택</span></label>
            <input id="m-memo" v-model.trim="form.memo" class="input" placeholder="예: 6쪽 표의 값으로 고침" autocomplete="off">
          </div>

          <p v-if="message" class="field__msg is-error" role="alert">{{ message }}</p>
          <div class="modal__act">
            <button type="button" class="btn btn--ghost" @click="emit('close')">취소</button>
            <button type="submit" class="btn btn--primary" :disabled="saving">{{ saving ? '저장 중...' : '저장하기' }}</button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { updateRule } from '../../api/admin'
import { SEGMENTS } from '../../constants/admin'

// notice: 공고 (제목 · 상태 · 쪽수), rule: 고칠 조건
const props = defineProps({
  notice: { type: Object, required: true },
  rule: { type: Object, required: true },
})
const emit = defineEmits(['close', 'saved'])

// 입력 칸 처음 값. 미확인(NOT_STATED)이면 '기준 있음'으로 시작해요 (값을 찾아 넣는 경우가 많아서)
const form = reactive({
  valueState: props.rule.valueState === 'NONE' ? 'NONE' : 'VALUE',
  segment: props.rule.segment,
  quotePage: props.rule.quotePage ?? '',
  criterion: props.rule.criterion,
  quote: props.rule.quote,
  memo: '',
})
// 계층 선택지: 이 조건의 계층이 목록에 없으면 앞에 붙여요
const segments = SEGMENTS.includes(props.rule.segment) ? SEGMENTS : [props.rule.segment, ...SEGMENTS]

const saving = ref(false)
const message = ref('')
const valInput = ref(null)
const quoteInput = ref(null)

async function save() {
  message.value = ''
  const page = Number(form.quotePage) || null
  // 기준 있음이면 값 · 문장 · 쪽수가 다 있어야 해요 (판정에 쓰고 사용자에게 근거로 보여 줘서)
  if (form.valueState === 'VALUE' && (!form.criterion || !form.quote || !page)) {
    message.value = '기준 있음이면 기준 값, 원문 근거 문장, 쪽수를 모두 넣어 주세요.'
    return
  }
  if (page && props.notice.pageCount && (page < 1 || page > props.notice.pageCount)) {
    message.value = `쪽수는 1부터 ${props.notice.pageCount}까지 넣을 수 있어요.`
    return
  }
  saving.value = true
  try {
    const { data } = await updateRule(props.rule.ruleId, {
      valueState: form.valueState,
      segment: form.segment,
      criterion: form.criterion,
      quote: form.quote,
      quotePage: page,
      memo: form.memo,
    })
    emit('saved', data)
  } catch (e) {
    message.value = e.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
  } finally {
    saving.value = false
  }
}

// 열리면 쓸 수 있는 첫 칸에 커서, Esc로 닫기
function onKey(e) {
  if (e.key === 'Escape') emit('close')
}
onMounted(async () => {
  window.addEventListener('keydown', onKey)
  await nextTick()
  ;(form.valueState === 'VALUE' ? valInput.value : quoteInput.value)?.focus()
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
/* AppModal의 확인창과 같은 모양 + 넓은 폼 */
.modal{position:fixed;inset:0;z-index:150;display:grid;place-items:center;padding:24px;background:rgba(16,23,42,.5);animation:fade .15s}
.modal__box{width:100%;max-width:560px;max-height:calc(100vh - 48px);overflow-y:auto;padding:28px;border-radius:20px;background:#fff;box-shadow:var(--sh-3)}
.modal__box h2{font-size:19px;font-weight:800;letter-spacing:-.015em;color:var(--ink)}
.modal__box>p{margin-top:8px;font-size:15px;color:var(--sub)}
.modal__act{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
.mform{display:flex;flex-direction:column;gap:16px;margin-top:20px}
.mform__row{display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:12px}
.textarea{height:auto;min-height:88px;padding:12px 14px;line-height:1.55;resize:vertical}
@keyframes fade{from{opacity:0}to{opacity:1}}
@media (max-width:640px){
  .modal{padding:16px}
  .modal__box{padding:22px 18px}
  .mform__row{grid-template-columns:minmax(0,1fr) 96px}
}
</style>