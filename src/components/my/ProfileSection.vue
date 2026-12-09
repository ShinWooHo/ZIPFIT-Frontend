<template>
  <MySection id="me-profile" title="내 추가 정보" desc="판정에 쓰는 8가지 값이에요." :flush="loaded && editing">
    <!-- 제목 오른쪽: 보는 중이면 '수정하기', 고치는 중이면(저장한 값이 있을 때만) '취소' -->
    <template #head>
      <button v-if="loaded && !editing" type="button" class="btn btn--secondary btn--sm" @click="startEdit">
        <AppIcon name="pencil" />수정하기
      </button>
      <button v-else-if="loaded && saved" type="button" class="btn btn--ghost btn--sm" @click="cancelEdit">취소</button>
    </template>

    <!-- 불러오기 실패 / 불러오는 중 -->
    <p v-if="loadError" class="text-error" role="alert">{{ loadError }}</p>
    <p v-else-if="!loaded" class="mute">추가 정보를 불러오는 중이에요...</p>

    <!-- 보기: 저장한 값 8개 -->
    <dl v-else-if="!editing" class="kv">
      <div v-for="f in fields" :key="f.inputCode">
        <dt>{{ f.label }}</dt>
        <dd v-if="f.subFields">
          {{ won(saved[f.subFields[0].key]) }}
          <small>세대 {{ won(saved[f.subFields[1].key]) }}</small>
        </dd>
        <dd v-else>{{ display(f) }}</dd>
      </div>
    </dl>

    <!-- 입력: 8개 항목 + 진행 상자 -->
    <form v-else novalidate @submit.prevent="save">
      <div style="padding:20px 24px 0">
        <div class="callout callout--plain">
          <AppIcon name="info" />
          <div><b>모르는 값은 항목 아래 확인 사이트에서 찾아 넣어 주세요.</b> 정부24·청약홈·홈택스처럼 본인 정보를 바로 조회할 수 있는 곳을 연결해 두었어요. 가구원 정보(가구원 무주택, 세대 합산 총자산·자동차)는 모르면 ‘모름’을 고를 수 있어요.</div>
        </div>
      </div>

      <div v-for="(f, i) in fields" :id="`ef-${f.inputCode}`" :key="f.inputCode" class="ef">
        <div class="ef__top">
          <span class="ef__label"><i>{{ i + 1 }}</i>{{ f.label }}</span>
          <button v-if="guide(f).q" type="button" class="ef__q" :aria-expanded="openHelp === f.inputCode"
                  @click="openHelp = openHelp === f.inputCode ? null : f.inputCode">
            <AppIcon name="help" />{{ guide(f).q }}
          </button>
        </div>
        <p class="ef__ask">{{ guide(f).ask }}</p>
        <p class="ef__a" :class="{ 'is-open': openHelp === f.inputCode }">{{ guide(f).a }}</p>

        <div class="ef__ctl">
          <!-- 날짜 -->
          <input v-if="f.inputType === 'DATE'" v-model="form.birthDate" class="input" type="date" min="1900-01-01" :max="today" :aria-label="f.label">

          <!-- 여러 개 고르기 ('해당없음'은 혼자만) -->
          <div v-else-if="f.inputType === 'MULTI'" class="chips" role="group" :aria-label="f.label">
            <label v-for="o in f.choiceOptions" :key="o.value" class="chip">
              <input type="checkbox" :value="o.value" :checked="form.occupationGroups.includes(o.value)"
                     @change="toggleJob(o.value, $event.target.checked)"><span>{{ o.label }}</span>
            </label>
          </div>

          <!-- 하나 고르기 -->
          <div v-else-if="f.inputType === 'SELECT'" class="segmented" role="radiogroup" :aria-label="f.label"
               :style="{ flex: 1, maxWidth: choices(f).length * 150 + 'px' }">
            <label v-for="o in choices(f)" :key="o.value">
              <input v-model="form[KEY[f.inputCode]]" type="radio" :name="f.inputCode" :value="o.value"><span>{{ o.label }}</span>
            </label>
          </div>

          <!-- 숫자 2칸: 본인 명의 + 세대 합산('모름' 가능) -->
          <div v-else-if="f.subFields" class="ef__pair">
            <div class="ef__fam">
              <div class="unit">
                <span class="unit__p">본인</span>
                <input class="input" inputmode="numeric" placeholder="0" :value="shown(f.subFields[0].key)"
                       :aria-label="f.label + ' 본인'" @input="setNumber(f.subFields[0].key, $event)">
                <span class="unit__s">{{ f.unit }}</span>
              </div>
              <!-- 읽는 법: 3,000,000을 치면 '= 300만원' -->
              <p v-if="reading(f.subFields[0].key)" class="ef__read">{{ reading(f.subFields[0].key) }}</p>
            </div>
            <div class="ef__fam">
              <div class="unit">
                <span class="unit__p">세대</span>
                <input class="input" inputmode="numeric" placeholder="0" :value="shown(f.subFields[1].key)"
                       :disabled="unknown[f.subFields[1].key]" :aria-label="f.label + ' 세대'"
                       @input="setNumber(f.subFields[1].key, $event)">
                <span class="unit__s">{{ f.unit }}</span>
              </div>
              <p v-if="reading(f.subFields[1].key)" class="ef__read">{{ reading(f.subFields[1].key) }}</p>
              <label class="check ef__unk">
                <input v-model="unknown[f.subFields[1].key]" type="checkbox" @change="form[f.subFields[1].key] = ''">
                <span class="check__t">세대 합산 모름</span>
              </label>
            </div>
          </div>

          <!-- 숫자 1칸 -->
          <div v-else class="ef__one">
            <div class="unit">
              <input class="input" inputmode="numeric" placeholder="0" :value="shown(KEY[f.inputCode])"
                     :aria-label="f.label" @input="setNumber(KEY[f.inputCode], $event)">
              <span class="unit__s">{{ f.unit }}</span>
            </div>
            <p v-if="reading(KEY[f.inputCode])" class="ef__read">{{ reading(KEY[f.inputCode]) }}</p>
          </div>
        </div>

        <!-- 확인 사이트 (정적) -->
        <p v-if="guide(f).link" class="ef__link">
          <a :href="guide(f).link.url" target="_blank" rel="noopener">{{ guide(f).link.text }}<AppIcon name="external" /></a>
          <span>{{ guide(f).link.hint }}</span>
        </p>
      </div>

      <!-- 입력 진행 + 저장 -->
      <div class="prog" style="border-top:1px solid var(--line-2)">
        <div class="prog__top">
          <span>입력한 항목</span>
          <b>{{ filledCount }}<span class="mute" style="font-size:14px"> / {{ fields.length }}</span></b>
        </div>
        <div class="prog__bar"><i :style="{ width: (filledCount / fields.length) * 100 + '%' }"></i></div>
        <ul>
          <li v-for="f in fields" :key="f.inputCode" :class="{ 'is-on': isFilled(f) }"><AppIcon name="check" />{{ f.label }}</li>
        </ul>
        <button class="btn btn--primary btn--block" type="submit" :disabled="saving">{{ saving ? '저장 중...' : '저장하기' }}</button>
        <p class="vc__note" style="margin-top:10px">8개를 모두 채워야 저장돼요. 가구원 정보는 모르면 ‘모름’으로 둘 수 있고, ‘모름’은 0이 아니라 ‘확인 필요’로 판정해요.</p>
      </div>
    </form>
  </MySection>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import MySection from './MySection.vue'
import { getInputFields } from '../../api/inputField'
import { getProfile, saveProfile } from '../../api/profile'
import { PROFILE_GUIDE } from '../../constants/profileGuide'
import { useUiStore } from '../../stores/ui'
import { formatWon, withComma } from '../../utils/format'

const ui = useUiStore()
const emit = defineEmits(['loaded']) // 처음 불러오기가 끝나면 my 화면에 알려요 (?go= 이동을 그 뒤에 해요)

// 항목 코드 → 저장할 칸 이름 (총자산·자동차 가액은 서버가 준 subFields의 key를 써요)
const KEY = {
  BIRTH_DATE: 'birthDate',
  OCCUPATION_GROUPS: 'occupationGroups',
  HOMELESS_SELF: 'homelessSelf',
  HOMELESS_HOUSEHOLD: 'homelessHousehold',
  HOUSEHOLD_SIZE: 'householdSize',
  MONTHLY_INCOME: 'monthlyIncome',
}
// 저장할 때 숫자로 바꾸는 칸
const NUMBER_KEYS = ['householdSize', 'monthlyIncome', 'totalAssetsSelf', 'totalAssetsHousehold', 'carValueSelf', 'carValueHousehold']
// 금액 칸 (원 단위, 11-25 결정). 입력칸에는 쉼표를 넣어 보여 주고, 아래에 읽는 법을 보여 줘요
const MONEY_KEYS = ['monthlyIncome', 'totalAssetsSelf', 'totalAssetsHousehold', 'carValueSelf', 'carValueHousehold']

// 입력칸 값 (숫자 칸도 빈칸을 두려고 글자로 들고 있다가, 저장할 때 숫자로 바꿔요)
const blank = () => ({
  birthDate: '', occupationGroups: [], homelessSelf: '', homelessHousehold: '',
  householdSize: '', monthlyIncome: '', totalAssetsSelf: '', totalAssetsHousehold: '', carValueSelf: '', carValueHousehold: '',
})

const fields = ref([])     // GET /input-fields (항목 8개)
const saved = ref(null)    // GET /users/me/profile (저장 전이면 null)
const form = reactive(blank())
const unknown = reactive({ totalAssetsHousehold: false, carValueHousehold: false }) // 세대 합산 '모름'
const loaded = ref(false)
const loadError = ref('')
const editing = ref(false)
const saving = ref(false)
const openHelp = ref(null) // 펼친 도움말 (항목 코드)

// 오늘 날짜 'YYYY-MM-DD' (생년월일을 미래로 못 고르게)
const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

const guide = (f) => PROFILE_GUIDE[f.inputCode] ?? {}

// 본인 무주택은 '모름'을 숨겨요 (가구원 정보만 '모름' 허용, 11-17 결정)
const choices = (f) => (f.inputCode === 'HOMELESS_SELF' ? f.choiceOptions.filter((o) => o.value !== 'UNKNOWN') : f.choiceOptions)

// 처음 열 때: 항목 8개와 저장한 값을 같이 불러와요
async function load() {
  try {
    const [fieldRes, profileRes] = await Promise.all([getInputFields(), getProfile()])
    fields.value = fieldRes.data
    saved.value = profileRes.data ?? null
    editing.value = !saved.value // 아직 저장 안 했으면 바로 입력 화면
    fill(saved.value)
    loaded.value = true
  } catch (err) {
    loadError.value = err.message || '추가 정보를 불러오지 못했어요.'
  } finally {
    emit('loaded')
  }
}

// 저장한 값으로 입력칸 채우기 (없으면 빈칸)
function fill(p) {
  Object.assign(form, blank())
  unknown.totalAssetsHousehold = false
  unknown.carValueHousehold = false
  if (!p) return
  form.birthDate = p.birthDate ?? ''
  form.occupationGroups = [...(p.occupationGroups ?? [])]
  form.homelessSelf = p.homelessSelf === 'UNKNOWN' ? '' : (p.homelessSelf ?? '') // 본인 '모름'은 없는 선택지라 다시 고르게
  form.homelessHousehold = p.homelessHousehold ?? ''
  NUMBER_KEYS.forEach((k) => { form[k] = p[k] == null ? '' : String(p[k]) })
  unknown.totalAssetsHousehold = p.totalAssetsHousehold == null // 세대 합산이 비어 있으면 '모름'으로 저장한 것
  unknown.carValueHousehold = p.carValueHousehold == null
}

// 입력칸에 보여 줄 글자: 금액이면 쉼표를 넣어요 (form에는 숫자만 들고 있어요)
const shown = (key) => (MONEY_KEYS.includes(key) ? withComma(form[key]) : form[key])
// 금액 읽는 법: '3000000' → '= 300만원' (단위를 헷갈려 300만 넣는 실수를 바로 알아보게)
const reading = (key) => (MONEY_KEYS.includes(key) && form[key] !== '' ? '= ' + formatWon(form[key]) : '')

// 숫자 칸: 숫자만 남겨요. 금액 칸은 쉼표를 넣어 보여 주고, 커서는 치던 자리에 그대로 둬요
function setNumber(key, event) {
  const el = event.target
  const digitsBeforeCaret = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/[^\d]/g, '').length
  form[key] = el.value.replace(/[^\d]/g, '')
  el.value = shown(key)
  let pos = 0
  for (let seen = 0; pos < el.value.length && seen < digitsBeforeCaret; pos++) {
    if (/\d/.test(el.value[pos])) seen++
  }
  el.setSelectionRange(pos, pos)
}

// 학업·직업: '해당없음'은 다른 것과 같이 못 골라요
function toggleJob(value, checked) {
  const rest = form.occupationGroups.filter((v) => v !== value)
  if (!checked) form.occupationGroups = rest
  else if (value === 'NONE') form.occupationGroups = ['NONE']
  else form.occupationGroups = [...rest.filter((v) => v !== 'NONE'), value]
}

// 항목을 다 채웠는지 (세대 합산은 '모름'이어도 채운 걸로 봐요)
function isFilled(f) {
  if (f.subFields) {
    const [self, fam] = f.subFields.map((s) => s.key)
    return form[self] !== '' && (form[fam] !== '' || unknown[fam])
  }
  const v = form[KEY[f.inputCode]]
  return Array.isArray(v) ? v.length > 0 : v !== ''
}
const filledCount = computed(() => fields.value.filter(isFilled).length)

// 서버에 보낼 모양 (PUT은 8개를 통째로 덮어써요. '모름'은 null)
function toPayload() {
  const num = (k) => (form[k] === '' ? null : Number(form[k]))
  return {
    birthDate: form.birthDate,
    occupationGroups: [...form.occupationGroups],
    homelessSelf: form.homelessSelf,
    homelessHousehold: form.homelessHousehold,
    householdSize: num('householdSize'),
    monthlyIncome: num('monthlyIncome'),
    totalAssetsSelf: num('totalAssetsSelf'),
    totalAssetsHousehold: unknown.totalAssetsHousehold ? null : num('totalAssetsHousehold'),
    carValueSelf: num('carValueSelf'),
    carValueHousehold: unknown.carValueHousehold ? null : num('carValueHousehold'),
  }
}

// 본인 값과 세대 값이 서로 맞는지 (서버도 같은 검사를 해요. 여기서는 저장 버튼을 누르자마자 이유를 알려 주려고)
function mismatchReason(p) {
  const single = p.householdSize === 1
  // 세대 합산은 본인 몫이 들어가서 본인보다 작을 수 없고, 1인 가구면 본인과 같아야 해요 ('모름'=null은 비교 안 해요)
  const bad = (self, fam) => self != null && fam != null && (single ? fam !== self : fam < self)
  if (bad(p.totalAssetsSelf, p.totalAssetsHousehold)) {
    return '세대 합산 총자산은 본인보다 작을 수 없고, 1인 가구면 본인과 같아야 해요.'
  }
  if (bad(p.carValueSelf, p.carValueHousehold)) {
    return '세대 합산 자동차 가액은 본인보다 작을 수 없고, 1인 가구면 본인과 같아야 해요.'
  }
  // 가구원 무주택은 '본인 포함 모두 무주택'이라, 본인이 집이 있으면 '예'가 될 수 없어요
  const hs = p.homelessSelf
  const hh = p.homelessHousehold
  if (hh !== 'UNKNOWN' && ((hs === 'FALSE' && hh === 'TRUE') || (single && hs !== hh))) {
    return "가구원 무주택 여부를 확인해 주세요. 본인이 집이 있으면 '예'를 고를 수 없고, 1인 가구면 본인 답과 같아야 해요."
  }
  return ''
}

// 저장하기: 빈 항목이 있으면 알려 주고 멈춰요 → PUT /users/me/profile
async function save() {
  const miss = fields.value.filter((f) => !isFilled(f))
  if (miss.length) {
    ui.toast('아직 안 채운 항목이 있어요: ' + miss.map((f) => f.label).join(', '), 'error')
    return
  }
  const payload = toPayload()
  const reason = mismatchReason(payload)
  if (reason) {
    ui.toast(reason, 'error')
    return
  }
  saving.value = true
  try {
    await saveProfile(payload)
    saved.value = payload // 서버가 받은 값 그대로 보기 화면에 보여 줘요
    editing.value = false
    ui.toast('추가 정보를 저장했어요')
    scrollToTop()
  } catch (err) {
    // 칸별 오류(400)면 첫 번째 이유를 보여 줘요
    ui.toast(err.errors?.[0]?.reason || err.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 'error')
  } finally {
    saving.value = false
  }
}

function startEdit() {
  fill(saved.value)
  editing.value = true
  scrollToTop()
}

function cancelEdit() {
  editing.value = false
  scrollToTop()
}

// 공고 상세의 'my에서 입력하기'로 왔을 때: 수정 화면을 열고 그 항목으로 내려가 잠깐 강조해요
// (my 화면이 다른 구역을 다 불러온 뒤에 불러요. MyView.vue의 onSectionLoaded)
async function openField(inputCode) {
  if (!fields.value.some((f) => f.inputCode === inputCode)) return // 모르는 항목이면 그냥 둬요
  if (!editing.value) {
    fill(saved.value)
    editing.value = true
  }
  await nextTick() // 입력 칸이 그려진 다음에
  const el = document.getElementById(`ef-${inputCode}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.classList.add('ef--focus')
  setTimeout(() => el.classList.remove('ef--focus'), 2500)
}
defineExpose({ openField }) // my 화면(MyView.vue)에서 부를 수 있게

// 화면 모양이 바뀌면 이 구역 맨 위로
async function scrollToTop() {
  await nextTick()
  document.getElementById('me-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// 보기 화면 글자
const labelOf = (f, v) => f.choiceOptions?.find((o) => o.value === v)?.label ?? v
const won = (v) => (v == null ? '모름' : formatWon(v)) // 원 단위 → '300만원', '2억 5,400만원'
function display(f) {
  const p = saved.value
  if (f.inputType === 'DATE') return p.birthDate.replaceAll('-', '.')
  if (f.inputType === 'MULTI') return p.occupationGroups.map((v) => labelOf(f, v)).join(', ')
  if (f.inputType === 'SELECT') return labelOf(f, p[KEY[f.inputCode]])
  const v = p[KEY[f.inputCode]]
  return f.unit === '명' ? v + '명' : won(v)
}

onMounted(load)
</script>

<style scoped>
/* 공고 상세에서 넘어온 항목 잠깐 강조 */
.ef{transition:background-color .4s}
.ef--focus{background:var(--brand-50);box-shadow:inset 3px 0 0 var(--brand)}
/* 금액 읽는 법 ('= 300만원') */
.ef__read{margin:0;font-size:12.5px;font-weight:600;color:var(--brand-hover);font-variant-numeric:tabular-nums}
.ef__one .ef__read{margin-top:6px}
</style>