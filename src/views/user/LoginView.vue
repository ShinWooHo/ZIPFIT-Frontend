<template>
    <main class="page">
        <section class="card login">
            <h1>로그인</h1>
            <p class="text-sub intro">로그인하면 내 조건에 맞는 공고를 먼저 보여 드려요.</p>
            <!-- 로그인 완료 후 (공고 목록 화면이 생기면 그쪽으로 바로 이동하게 바꿀 예정)-->
             <div v-if="auth.isLoggedIn" class="done">
                <p class="done-title">로그인되었습니다.</p>
                <p class="text-sub">공고 목록 화면은 준비 중입니다.</p>
             </div>

             <form v-else @submit.prevent="submit">
                <BaseInput v-model="form.email" label="이메일" type="email" placeholder="name@example.com" :error="errors.email" />
                <BaseInput v-model="form.password" label="비밀번호" type="password" placeholder="비밀번호" :error="errors.password" />
                <!-- 로그인 실패 등 전체 메시지 -->
                <p v-if="serverMessage" class="text-error server">{{ serverMessage }}</p>

                <button type="submit" class="btn btn-primary btn-block submit" :disabled="loading">{{ loading ? '로그인 중...' : '로그인' }}</button>
                <p class="text-sub to-signup">아직 회원이 아니신가요?
                    <RouterLink to="/signup" class="link">회원가입</RouterLink>
                </p>
             </form>
        </section>

        <p class="browse"><RouterLink to="/notices" class="browse-link">로그인 없이 공고 둘러보기</RouterLink></p>
    </main>    
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseInput from '../../components/common/BaseInput.vue';
import { useAuthStore } from '../../stores/auth';

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

// 입력값
const form = reactive({
    email: '',
    password: '',
})

const errors = reactive({})
const serverMessage = ref('')
const loading = ref(false)

function clearErrors() {
    Object.keys(errors).forEach((key) => delete 
    errors[key])
    serverMessage.value = ''
}

// 서버에 보내기 전에 빈칸만 먼저 확인 (형식 검사는 서버도 다시 함)
function validate() {
    if (!form.email) errors.email = '이메일을 입력해주세요.'
    if (!form.password) errors.password = '비밀번호를 입력해주세요.'
    return Object.keys(errors).length === 0
}

async function submit() {
    clearErrors()
    if (!validate()) return
    
    loading.value = true
    try {
        await auth.login(form.email, form.password)
        form.password = ''

        // 로그인이 필요해서 이 화면으로 왔다면(? redirect=...) 원래 가려던 곳으로 보냄
        if (route.query.redirect) {
            router.push(route.query.redirect)
        }
    } catch (err) {
        if (err.code === 'INVALID_INPUT' && err.errors) {
            err.errors.forEach((e) => {
                errors[e.field] = e.reason 
            })
        } else {
            serverMessage.value = err.message
        }
    } finally {
        loading.value = false
    }
}

</script>

<style scoped>
.page {
  padding: 40px 20px;
}

.login {
  max-width: 440px;
  margin: 0 auto;
  padding: 32px;
}

h1 {
  text-align: center;
  font-size: 25px;
}

.intro {
  text-align: center;
  font-size: 14px;
  margin-top: 4px;
}

.submit {
  margin-top: 20px;
}

.server {
  margin-top: 12px;
}

.to-signup {
  text-align: center;
  font-size: 14px;
  margin-top: 16px;
}

.link {
  text-decoration: underline;
  font-weight: 600;
}

.browse {
  text-align: center;
  margin-top: 14px;
  font-size: 14px;
}

.browse-link {
  color: var(--sub);
  text-decoration: underline;
  font-weight: 600;
}

.done {
  text-align: center;
  margin-top: 20px;
}

.done-title {
  font-weight: 700;
  font-size: 17px;
}
</style>