<template>
  <div class="auth">
    <div class="auth__form">
      <div class="auth__box">
        <h1>로그인</h1>
        <p>이메일과 비밀번호를 넣어 주세요.</p>

        <form novalidate @submit.prevent="submit">
          <BaseInput v-model="form.email" label="이메일" type="email" placeholder="name@example.com"
                     autocomplete="username" :error="errors.email" />
          <BaseInput v-model="form.password" label="비밀번호" type="password" placeholder="비밀번호"
                     autocomplete="current-password" :error="errors.password" />
          <!-- 로그인 실패처럼 서버가 보낸 문구 -->
          <p v-if="serverMessage" class="field__msg is-error" role="alert">{{ serverMessage }}</p>
          <button class="btn btn--primary btn--lg btn--block" type="submit" :disabled="loading">
            {{ loading ? '로그인 중...' : '로그인' }}
          </button>
        </form>

        <p class="auth__alt">아직 회원이 아니신가요? <RouterLink class="link" to="/signup">회원가입</RouterLink></p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseInput from '../../components/common/BaseInput.vue'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'

const auth = useAuthStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()

// 입력값
const form = reactive({ email: '', password: '' })
const errors = reactive({})
const serverMessage = ref('')
const loading = ref(false)

// 로그인 뒤에 갈 곳: 로그인이 필요해서 왔다면(?redirect=...) 원래 가려던 곳, 아니면 홈
function goNext() {
  const r = route.query.redirect
  router.replace(typeof r === 'string' && r.startsWith('/') ? r : '/')
}

// 이미 로그인한 채로 이 화면에 오면 바로 넘겨요
onMounted(() => {
  if (auth.isLoggedIn) goNext()
})

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
  serverMessage.value = ''
}

// 서버에 보내기 전에 빈칸만 먼저 확인 (형식 검사는 서버도 다시 해요)
function validate() {
  if (!form.email) errors.email = '이메일을 입력해 주세요.'
  if (!form.password) errors.password = '비밀번호를 입력해 주세요.'
  return Object.keys(errors).length === 0
}

async function submit() {
  clearErrors()
  if (!validate()) return

  loading.value = true
  try {
    await auth.login(form.email, form.password)
    form.password = ''
    ui.toast('로그인했어요')
    goNext()
  } catch (err) {
    // 칸별 오류(400)는 각 칸 아래에, 나머지(로그인 실패 등)는 버튼 위에
    if (err.code === 'INVALID_INPUT' && err.errors) {
      err.errors.forEach((e) => { errors[e.field] = e.reason })
    } else {
      serverMessage.value = err.message
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth{min-height:calc(100vh - var(--hd-h) - 1px)}
.auth__form{display:flex;justify-content:center;padding:72px 16px 96px}
.auth__box{width:100%;max-width:440px;padding:40px;border:1px solid var(--line);border-radius:var(--r-xl);background:#fff;box-shadow:var(--sh-2)}
.auth__box h1{font-size:28px;font-weight:800;letter-spacing:-.025em;color:var(--ink)}
.auth__box>p{margin-top:8px;font-size:15px;color:var(--mute)}
.auth__box form{display:flex;flex-direction:column;gap:18px;margin-top:28px}
.auth__alt{margin-top:22px;text-align:center;font-size:14.5px;color:var(--mute)}

@media (max-width:640px){
  .auth__form{padding:32px 16px 56px}
  .auth__box{padding:28px 20px}
}
</style>