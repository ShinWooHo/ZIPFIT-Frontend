<template>
  <MySection id="me-account" title="계정" desc="로그인 정보와 혼인 여부예요.">
    <!-- 제목 오른쪽: 보는 중이면 '수정하기', 고치는 중이면 '취소' (추가 정보 구역과 같은 모양) -->
    <template #head>
      <button v-if="loaded && !editing" type="button" class="btn btn--secondary btn--sm" @click="startEdit">
        <AppIcon name="pencil" />수정하기
      </button>
      <button v-else-if="loaded && editing" type="button" class="btn btn--ghost btn--sm" @click="cancelEdit">취소</button>
    </template>

    <!-- 불러오기 실패 / 불러오는 중 / 다 불러온 뒤 -->
    <p v-if="loadError" class="text-error" role="alert">{{ loadError }}</p>
    <p v-else-if="!loaded" class="mute">계정 정보를 불러오는 중이에요...</p>
    <template v-else>
      <!-- 보기 (GET /users/me) -->
      <dl v-if="!editing" class="kv kv--2">
        <div><dt>이름</dt><dd>{{ account.name || '입력하지 않음' }}</dd></div>
        <div><dt>이메일</dt><dd>{{ account.email }}</dd></div>
        <div style="grid-column:span 2">
          <dt>혼인 여부</dt>
          <dd>{{ maritalLabel(account.maritalStatus) }}<small v-if="account.marriageDate">혼인일 {{ account.marriageDate }}</small></dd>
        </div>
      </dl>

      <!-- 고치기 (PUT /users/me): 이름 · 혼인 여부 · 혼인일. 이메일은 로그인 아이디라 못 바꿔요 -->
      <form v-else novalidate @submit.prevent="saveAccount">
        <div class="fgrid">
          <BaseInput v-model="form.name" label="이름" placeholder="홍길동" autocomplete="name" :error="errors.name">
            <template #label-extra><span class="opt">선택</span></template>
          </BaseInput>
          <BaseInput :model-value="account.email" label="이메일" disabled help="이메일은 로그인 아이디라 바꿀 수 없어요." />
        </div>
        <div class="field acc__marital">
          <span class="field__label">혼인 여부</span>
          <MaritalStatusField v-model:status="form.maritalStatus" v-model:date="form.marriageDate" :error="errors.marriageDate" />
          <p v-if="errors.maritalStatus" class="field__msg is-error">{{ errors.maritalStatus }}</p>
        </div>
        <p v-if="saveMessage" class="field__msg is-error" role="alert">{{ saveMessage }}</p>
        <div class="acc__foot">
          <button class="btn btn--primary" type="submit" :disabled="saving">{{ saving ? '저장 중...' : '저장하기' }}</button>
        </div>
      </form>

      <!-- 비밀번호 (PUT /users/me/password) -->
      <div class="acc__pw">
        <div class="rowline">
          <div>
            <b>비밀번호</b>
            <p>바꾸면 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인해요.</p>
          </div>
          <button v-if="!pwOpen" type="button" class="btn btn--secondary btn--sm" @click="openPw">비밀번호 바꾸기</button>
        </div>
        <form v-if="pwOpen" novalidate @submit.prevent="savePassword">
          <BaseInput v-model="pw.current" label="현재 비밀번호" type="password" autocomplete="current-password" :error="pwErrors.currentPassword" />
          <div class="fgrid">
            <BaseInput v-model="pw.next" label="새 비밀번호" type="password" placeholder="8자 이상" autocomplete="new-password" :error="pwErrors.newPassword" />
            <BaseInput v-model="pw.confirm" label="새 비밀번호 확인" type="password" placeholder="한 번 더 입력" autocomplete="new-password" :error="pwErrors.confirm" />
          </div>
          <p v-if="pwMessage" class="field__msg is-error" role="alert">{{ pwMessage }}</p>
          <div class="acc__foot">
            <button type="button" class="btn btn--ghost" @click="closePw">취소</button>
            <button class="btn btn--primary" type="submit" :disabled="pwSaving">{{ pwSaving ? '바꾸는 중...' : '비밀번호 바꾸기' }}</button>
          </div>
        </form>
      </div>
    </template>
  </MySection>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '../common/AppIcon.vue'
import BaseInput from '../common/BaseInput.vue'
import MaritalStatusField from '../user/MaritalStatusField.vue'
import MySection from './MySection.vue'
import { getMyAccount, updateMyAccount, changePassword } from '../../api/user'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'

const emit = defineEmits(['loaded']) // 처음 불러오기가 끝나면 my 화면에 알려요 (?go= 이동을 그 뒤에 해요)
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

// 혼인 여부 이름 (서버 값 SINGLE / ENGAGED / MARRIED → 화면 글자)
const MARITAL_LABELS = { SINGLE: '미혼', ENGAGED: '예비 신혼부부', MARRIED: '기혼' }
function maritalLabel(value) {
  return MARITAL_LABELS[value] || '-'
}

// ---------- 보기 ----------
// 서버 값 (GET /users/me). 칸 이름을 서버와 똑같이 맞춰요
const account = reactive({ email: '', name: '', maritalStatus: 'SINGLE', marriageDate: null })
const loaded = ref(false)
const loadError = ref('')

function apply(data) {
  account.email = data?.email ?? ''
  account.name = data?.name ?? '' // 가입 때 이름을 비워 두면 null → '입력하지 않음'
  account.maritalStatus = data?.maritalStatus ?? 'SINGLE'
  account.marriageDate = data?.marriageDate ?? null // 기혼일 때만 와요
}

// 처음 열 때 계정 정보 불러오기
async function load() {
  try {
    const res = await getMyAccount()
    apply(res.data)
    loaded.value = true
  } catch (err) {
    loadError.value = err.message || '계정 정보를 불러오지 못했어요.'
  } finally {
    emit('loaded')
  }
}

// ---------- 고치기 (이름 · 혼인 여부 · 혼인일) ----------
const editing = ref(false)
const saving = ref(false)
const form = reactive({ name: '', maritalStatus: '', marriageDate: '' })
const errors = reactive({})    // 칸별 오류 문구
const saveMessage = ref('')    // 칸에 속하지 않는 오류

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
  saveMessage.value = ''
}

// '수정하기': 지금 값으로 입력칸을 채워요
function startEdit() {
  clearErrors()
  form.name = account.name
  form.maritalStatus = account.maritalStatus
  form.marriageDate = account.marriageDate || ''
  editing.value = true
}

function cancelEdit() {
  clearErrors()
  editing.value = false
}

// 서버에 보내기 전에 화면에서 먼저 확인 (서버도 다시 검사해요, 회원가입과 같은 규칙)
function validate() {
  if (form.name.trim().length > 20) errors.name = '이름은 20자 이하로 입력해주세요.'
  if (!form.maritalStatus) errors.maritalStatus = '혼인 여부를 골라 주세요.'
  if (form.maritalStatus === 'MARRIED' && !form.marriageDate) errors.marriageDate = '기혼이면 혼인일을 입력해 주세요.'
  return Object.keys(errors).length === 0
}

async function saveAccount() {
  clearErrors()
  if (!validate()) return
  saving.value = true
  try {
    const res = await updateMyAccount({
      name: form.name,
      maritalStatus: form.maritalStatus,
      marriageDate: form.maritalStatus === 'MARRIED' ? form.marriageDate : null,
    })
    apply(res.data) // 서버가 저장한 값으로 다시 맞춰요
    editing.value = false
    ui.toast('계정 정보를 저장했어요')
  } catch (err) {
    // 서버가 보낸 실패 응답을 칸별로 나눠서 보여 줘요
    if (err.code === 'INVALID_INPUT' && err.errors) {
      err.errors.forEach((e) => { errors[e.field] = e.reason })
    } else if (err.code === 'MARRIAGE_DATE_REQUIRED') {
      errors.marriageDate = err.message
    } else {
      saveMessage.value = err.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
    }
  } finally {
    saving.value = false
  }
}

// ---------- 비밀번호 바꾸기 ----------
const pwOpen = ref(false)
const pwSaving = ref(false)
const pw = reactive({ current: '', next: '', confirm: '' }) // '확인'은 화면에서만 비교, 서버엔 안 보내요
const pwErrors = reactive({})
const pwMessage = ref('')

function clearPwErrors() {
  Object.keys(pwErrors).forEach((key) => delete pwErrors[key])
  pwMessage.value = ''
}

function openPw() {
  clearPwErrors()
  pwOpen.value = true
}

// 닫을 때 입력한 비밀번호는 지워요 (화면에 남겨 두지 않게)
function closePw() {
  pw.current = ''
  pw.next = ''
  pw.confirm = ''
  clearPwErrors()
  pwOpen.value = false
}

function validatePw() {
  if (!pw.current) pwErrors.currentPassword = '현재 비밀번호를 입력해 주세요.'
  if (pw.next.length < 8 || pw.next.length > 64) pwErrors.newPassword = '비밀번호는 8~64자로 입력해 주세요.'
  if (pw.next !== pw.confirm) pwErrors.confirm = '새 비밀번호가 서로 달라요.'
  return Object.keys(pwErrors).length === 0
}

async function savePassword() {
  clearPwErrors()
  if (!validatePw()) return
  pwSaving.value = true
  try {
    await changePassword({ currentPassword: pw.current, newPassword: pw.next })
    // 서버가 모든 기기의 리프레시 토큰과 이 브라우저의 쿠키를 지웠어요 → 메모리의 액세스 토큰도 지우고 로그인 화면으로
    closePw()
    auth.clear()
    ui.toast('비밀번호를 바꿨어요. 새 비밀번호로 다시 로그인해 주세요')
    router.push('/login')
  } catch (err) {
    if (err.code === 'CURRENT_PASSWORD_MISMATCH') {
      pwErrors.currentPassword = err.message
    } else if (err.code === 'SAME_PASSWORD') {
      pwErrors.newPassword = err.message // 지금 쓰는 비밀번호와 같을 때
    } else if (err.code === 'INVALID_INPUT' && err.errors) {
      err.errors.forEach((e) => { pwErrors[e.field] = e.reason })
    } else {
      pwMessage.value = err.message || '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'
    }
  } finally {
    pwSaving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.acc__marital{margin-top:18px}
.acc__foot{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}
.acc__pw{margin-top:22px;padding-top:22px;border-top:1px solid var(--line-2)}
</style>