<template>
  <main class="page">
    <section class="card signup">
      <h1>회원가입</h1>

      <!-- 가입 완료 후 -->
      <div v-if="done" class="done">
        <p class="done-title">회원가입이 완료되었습니다!! 🎉</p>
        <p class="text-sub"><RouterLink to="/login">로그인하러가기</RouterLink></p>
      </div>

      <!-- 가입 폼 -->
      <form v-else @submit.prevent="submit">
        <BaseInput v-model="form.email" label="이메일" type="email" placeholder="name@example.com"
                   :error="errors.email" :hint="emailOkMessage">
          <template #append>
            <button type="button" class="btn check-btn" :disabled="checkingEmail" @click="onCheckEmail">
              {{ checkingEmail ? '확인 중...' : '중복 확인' }}
            </button>
          </template>
        </BaseInput>
        <BaseInput v-model="form.password" label="비밀번호" type="password" placeholder="8~64자" :error="errors.password"/>
        <BaseInput v-model="form.passwordConfirm" label="비밀번호 확인" type="password" placeholder="한 번 더 입력" :error="errors.passwordConfirm"/>
        <BaseInput v-model="form.name" label="이름" placeholder="김집핏" :error="errors.name">
          <template #label-extra><small class="text-mute"> (선택)</small></template>
        </BaseInput>

        <MaritalStatusField 
        v-model:status="form.maritalStatus" 
        v-model:date="form.marriageDate" />
        <p v-if="errors.marriageDate" class="text-error">{{ errors.marriageDate }}</p>

        <!-- 약관 동의 -->
        <div class="agree">
          <label class="all"><input type="checkbox" v-model="allAgreed" />전체 동의</label>
          <label><input type="checkbox" v-model="form.termsAgreed" />[필수] 서비스 이용약관</label>
          <label><input type="checkbox" v-model="form.privacyAgreed" />[필수] 개인정보 수집·이용</label>
          <label><input type="checkbox" v-model="form.notificationAgreed" />[선택] 새 공고 알림 받기</label>
        </div>
        <p v-if="errors.agree" class="text-error">{{ errors.agree }}</p>

        <!-- 서버 오류 등 전체 메시지 -->
        <p v-if="serverMessage" class="text-error server">{{ serverMessage }}</p>

        <button type="submit" class="btn btn-primary btn-block submit" :disabled="loading">
          {{ loading ? '가입 중...' : '가입하기' }}
        </button>
      </form>
    </section>
  </main>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue';
import BaseInput from '../../components/common/BaseInput.vue';
import MaritalStatusField from '../../components/user/MaritalStatusField.vue';
import { signup, checkEmail } from '../../api/user'

// 입력값
const form = reactive({
  email: '',
  password: '',
  passwordConfirm: '',          // 비밀번호 확인 (화면에서만 비교, 서버엔 안 보냄)
  name: '',
  maritalStatus: 'SINGLE',      //혼인 여부 (처음엔 미혼)
  marriageDate: '',             // 혼인일
  termsAgreed: false,           // 이용약관(화면에서만 확인)
  privacyAgreed: false,         // 개인정보 동의 (서버로 보냄)
  notificationAgreed: false,    // [선택] 새 공고 알림 받기 (서버로 보냄, 백엔드 저장은 아직 미구현)
})

// 칸별 오류 문구 
const errors = reactive({})
const serverMessage = ref('')   // 칸에 속하지 않는 오류(서버 꺼짐 등)
const loading = ref(false)      // 요청 중이면 버튼 막기
const done = ref(false)         // 가입 완료 여부

// 이메일 중복 확인
const checkingEmail = ref(false)   // 확인 요청 중이면 버튼 막기
const emailOkMessage = ref('')     // "사용할 수 있는 이메일" 안내 (초록 글씨)

// 이메일을 다시 고치면 이전 확인 결과는 지움 (다른 이메일이 됐으니까)
watch(() => form.email, () => {
  emailOkMessage.value = ''
  delete errors.email
})

// 전체 동의: 세 개(필수 2 + 선택 1) 모두 체크돼 있으면 체크, 누르면 전부 켜기/끄기
const allAgreed = computed({
  get: () => form.termsAgreed && form.privacyAgreed && form.notificationAgreed,
  set: (value) => {
    form.termsAgreed = value
    form.privacyAgreed = value
    form.notificationAgreed = value
  },
})

// 오류 문구 전부 지우기
function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
  serverMessage.value = ''
}

// 서버에 보내기 전에 화면에서 먼저 확인 (서버도 다시 검사함)
function validate() {
  if (form.password !== form.passwordConfirm) {
    errors.passwordConfirm = '비밀번호가 서로 달라요.'
  }
  if (form.maritalStatus === 'MARRIED' && !form.marriageDate) {
    errors.marriageDate = '기혼이면 혼인일을 입력해 주세요.'
  }
  if (!form.termsAgreed || !form.privacyAgreed) {
    errors.agree = '필수 약관에 모두 동의해 주세요.'
  }
  return Object.keys(errors).length === 0   // 오류가 없으면 true
}

// 가입하기 버튼
async function submit() {
  clearErrors()
  if (!validate()) return

  // 서버로 보낼 값만 골라서 (백엔드 SignupRequest 모양)
  const payload = {
    email: form.email,
    password: form.password,
    name: form.name,
    maritalStatus: form.maritalStatus,
    marriageDate: form.marriageDate || null,       // 빈칸이면 null
    privacyAgreed: form.privacyAgreed,
    notificationAgreed: form.notificationAgreed,   // 백엔드에 칸이 아직 없어서 지금은 무시됨
  }

  loading.value = true
  try {
    await signup(payload)
    done.value = true
  } catch (err) {
    // 서버가 보낸 ApiResponse 실패 응답을 화면에 나눠서 보여 줌
    if (err.code === 'INVALID_INPUT' && err.errors) {
      err.errors.forEach((e) => { errors[e.field] = e.reason })   // 칸별 오류
    } else if (err.code === 'DUPLICATE_EMAIL') {
      errors.email = err.message
    } else if (err.code === 'MARRIAGE_DATE_REQUIRED') {
      errors.marriageDate = err.message
    } else {
      serverMessage.value = err.message                           // 그 밖의 오류
    }
  } finally {
    loading.value = false
  }
}

async function onCheckEmail() {
  delete errors.email
  emailOkMessage.value = ''

  if (!form.email) {
    errors.email = '이메일을 입력해 주세요.'
    return
  }

  // 이메일 형식 검사 (글자@글자.글자)            ← 추가
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailPattern.test(form.email)) {
    errors.email = '이메일 형식이 올바르지 않습니다.'
    return
  }

  checkingEmail.value = true
  try {
    const res = await checkEmail(form.email)
    emailOkMessage.value = res.message
  } catch (err) {
    // 칸별 오류(errors)가 오면 그 문구를, 아니면 전체 문구를 보여 줌   ← 바뀜
    errors.email = err.errors?.[0]?.reason || err.message
  } finally {
    checkingEmail.value = false
  }
}
</script>

<style scoped>
.page {
  padding: 40px 20px;
}

.signup {
  max-width: 440px;
  margin: 0 auto;
  padding: 32px;
}

h1 {
  text-align: center;
  font-size: 25px;
}

.agree { 
  margin-top: 20px; 
  border: 1px solid 
  var(--line); 
  border-radius: 10px; 
  padding: 12px 14px; 
  font-size: 14px; 
}

.agree label { 
  display: flex; 
  gap: 8px; 
  align-items: center; 
  padding: 3px 0; 
}

.agree .all { 
  font-weight: 700; 
  border-bottom: 1px solid 
  var(--line); 
  padding-bottom: 8px; 
  margin-bottom: 6px; 
}

.check-btn {
  white-space: nowrap;   /* "중복 확인" 글자가 두 줄로 안 꺾이게 */
}

.server {
  margin-top: 12px; 
  text-align: center; 
}

.submit { 
  margin-top: 20px; 
}

.done { 
  text-align: center; 
  padding: 24px 0; 
}

.done-title { 
  font-size: 18px; 
  font-weight: 700; 
  margin-bottom: 6px; 
}
</style>