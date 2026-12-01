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
              <!-- 공고마다 계층 이름이 달라서 고를 수도, 직접 쓸 수도 있게 해요 -->
              <input id="m-seg" v-model.trim="form.segment" class="input" list="m-seg-list" autocomplete="off">
              <datalist id="m-seg-list">
                <option v-for="s in segments" :key="s" :value="s" />
              </datalist>
            </div>
            <div class="field">
              <label class="field__label" for="m-page">쪽수</label>
              <input id="m-page" v-model="form.quotePage" class="input" type="number" min="1" :max="notice.pageCount || undefined" inputmode="numeric">
            </div>
          </div>

          <!-- 숫자 조건(나이 · 금액 · 횟수)은 숫자 칸, 나머지(무주택 · 혼인 · 지역 · 날짜 · 문장)는 글자 칸 -->
          <div class="field">
            <label class="field__label" for="m-val">기준 값<template v-if="numeric && unit"> ({{ unit }})</template></label>
            <input v-if="numeric" id="m-val" ref="valInput" v-model.number="form.valueNum" class="input" type="number" step="any" min="0"
                   :disabled="form.valueState !== 'VALUE'">
            <input v-else id="m-val" ref="valInput" v-model.trim="form.valueText" class="input" autocomplete="off"
                   :disabled="form.valueState !== 'VALUE'">
            <p class="field__hint">
              <template v-if="unit === '원'">금액은 원 단위 숫자로 적어요. 공고문이 천원 단위면 바꿔서 적어요. 예: 345,000천원 → 345000000</template>
              <template v-else-if="numeric">공고문의 기준 숫자만 적어요. 이상 · 이하는 조건 종류가 정해요 ({{ rule.label }}).</template>
              <template v-else>지금 값: {{ rule.raw.valueText || '없음' }}. 예: TRUE(예) · SINGLE(미혼) · 2019-12-01 · 서울특별시</template>
            </p>
          </div>

          <div class="field">
            <label class="field__label" for="m-quote">원문 근거 문장</label>
            <textarea id="m-quote" ref="quoteInput" v-model.trim="form.quote" class="input textarea" rows="3"
                      placeholder="공고문에 있는 문장을 그대로 옮겨 적어요"></textarea>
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
import { isNumberField, unitOf } from '../../constants/admin'

// notice: 공고 (제목 · 상태 · 쪽수), rule: 고칠 조건
const props = defineProps({
  notice: { type: Object, required: true },
  rule: { type: Object, required: true },
})
const emit = defineEmits(['close', 'saved'])

// raw: 백엔드가 준 조건 그대로 (fieldCode · valueNum · valueText …). 저장할 때 바꾸지 않은 칸도 그대로 보내요
const raw = props.rule.raw
const numeric = isNumberField(raw.fieldCode) // 숫자로 비교하는 조건이면 숫자 칸
const unit = unitOf(raw.fieldCode)

// 입력 칸 처음 값. 미확인(NOT_STATED)이면 '기준 있음'으로 시작해요 (값을 찾아 넣는 경우가 많아서)
const form = reactive({
  valueState: props.rule.valueState === 'NONE' ? 'NONE' : 'VALUE',
  segment: props.rule.segment,
  quotePage: props.rule.quotePage ?? '',
  valueNum: raw.valueNum != null ? Number(raw.valueNum) : '',
  valueText: raw.valueText ?? '',
  quote: props.rule.quote ?? '',
})
// 계층 선택지: 이 공고에 있는 계층 이름들 + 공통
const segments = [...new Set(['공통', ...props.notice.rules.map((r) => r.segment)])]

const saving = ref(false)
const message = ref('')
const valInput = ref(null)
const quoteInput = ref(null)

async function save() {
  message.value = ''
  const page = Number(form.quotePage) || null
  // 기준 있음이면 값 · 문장 · 쪽수가 다 있어야 해요 (판정에 쓰고 사용자에게 근거로 보여 줘서)
  const hasValue = numeric ? form.valueNum !== '' && form.valueNum != null : !!form.valueText
  if (form.valueState === 'VALUE' && (!hasValue || !form.quote || !page)) {
    message.value = '기준 있음이면 기준 값, 원문 근거 문장, 쪽수를 모두 넣어 주세요.'
    return
  }
  if (page && props.notice.pageCount && (page < 1 || page > props.notice.pageCount)) {
    message.value = `쪽수는 1부터 ${props.notice.pageCount}까지 넣을 수 있어요.`
    return
  }
  saving.value = true
  try {
    const { data } = await updateRule(props.rule.ruleId, raw, {
      valueState: form.valueState,
      segment: form.segment,
      valueNum: numeric ? form.valueNum : null,
      valueText: numeric ? null : form.valueText,
      quote: form.quote,
      quotePage: page,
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