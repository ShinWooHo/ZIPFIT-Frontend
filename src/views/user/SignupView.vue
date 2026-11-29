<template>
  <div class="page">
    <div class="container">
      <!-- 가입 완료 -->
      <section v-if="done" class="card done">
        <span class="done__mark"><AppIcon name="check" /></span>
        <h1>가입이 끝났어요</h1>

        <!-- 관심 지역·유형을 골랐는데 저장하지 못했을 때 (자동 로그인 실패 등) -->
        <p v-if="interestNotSaved" class="field__hint">관심 지역·유형은 저장하지 못했어요. 로그인한 뒤 my → 새 공고 알림에서 다시 골라 주세요.</p>
        <template v-if="loggedIn">
          <p>{{ displayName }} 님, 반가워요.<br />이제 추가 정보를 넣으면 공고마다 판정 결과를 볼 수 있어요.</p>
          <div class="done__act">
            <RouterLink class="btn btn--primary btn--lg" to="/my?go=me-profile">my에서 추가 정보 입력하기<AppIcon name="arrow-right" /></RouterLink>
            <RouterLink class="btn btn--ghost" to="/">홈으로</RouterLink>
          </div>
        </template>
        <template v-else>
          <p>가입한 이메일과 비밀번호로 로그인해 주세요.</p>
          <div class="done__act">
            <RouterLink class="btn btn--primary btn--lg" to="/login">로그인하기</RouterLink>
          </div>
        </template>
      </section>

      <div v-else class="su">
        <!-- 왼쪽: 가입 순서 (다 채운 단계는 초록 체크) -->
        <aside class="card su__nav">
          <h2>가입 순서</h2>
          <ol>
            <li v-for="(s, i) in steps" :key="s.title" :class="{ 'is-done': s.done }">
              <i><AppIcon v-if="s.done" name="check" /><template v-else>{{ i + 1 }}</template></i>{{ s.title }}
            </li>
          </ol>
          <p>가입한 뒤 my에서 추가 정보를 넣으면 판정 결과를 볼 수 있어요.</p>
        </aside>

        <form class="stack" novalidate @submit.prevent="submit">
          <div>
            <h1 class="page-title">회원가입</h1>
            <p class="page-desc">이미 회원이신가요? <RouterLink class="link" to="/login">로그인</RouterLink></p>
          </div>

          <!-- 1. 계정 만들기 -->
          <section class="card fsec">
            <div class="fsec__head"><span class="fsec__n">1</span><h2>계정 만들기</h2><p>로그인할 때 써요</p></div>
            <div class="fgrid">
              <BaseInput v-model="form.name" class="span-2" label="이름" placeholder="홍길동" autocomplete="name" :error="errors.name">
                <template #label-extra><span class="opt">선택</span></template>
              </BaseInput>
              <BaseInput v-model="form.email" class="span-2" label="이메일" type="email" placeholder="name@example.com"
                         autocomplete="email" :error="errors.email" :hint="emailOkMessage">
                <template #append>
                  <button type="button" class="btn btn--secondary check-btn" :disabled="checkingEmail" @click="onCheckEmail">
                    {{ checkingEmail ? '확인 중...' : '중복 확인' }}
                  </button>
                </template>
              </BaseInput>
              <BaseInput v-model="form.password" label="비밀번호" type="password" placeholder="8자 이상"
                         autocomplete="new-password" :error="errors.password" />
              <BaseInput v-model="form.passwordConfirm" label="비밀번호 확인" type="password" placeholder="한 번 더 입력"
                         autocomplete="new-password" :error="errors.passwordConfirm" />
            </div>
          </section>

          <!-- 2. 혼인 여부 -->
          <section class="card fsec">
            <div class="fsec__head"><span class="fsec__n">2</span><h2>혼인 여부</h2><p>신혼부부 공고 판정에 써요</p></div>
            <MaritalStatusField v-model:status="form.maritalStatus" v-model:date="form.marriageDate" :error="errors.marriageDate" />
            <p v-if="errors.maritalStatus" class="field__msg is-error">{{ errors.maritalStatus }}</p>
          </section>

          <!-- 3. 새 공고 알림 -->
          <section class="card fsec">
            <div class="fsec__head"><span class="fsec__n">3</span><h2>새 공고 알림</h2><p>나중에 바꿀 수 있어요</p></div>
            <label class="switch"><input v-model="form.alarmOn" type="checkbox" /><span class="check__t">새 공고가 올라오면 알림 받기</span></label>
            <div v-show="form.alarmOn" class="sub-box">
              <p class="field__hint">알림은 가입한 이메일로 보내 드려요. 카카오톡은 준비 중이에요.</p>
              <div class="field">
                <span class="field__label">관심 지역 <span class="opt">선택</span></span>
                <RegionPicker v-model="form.regions" />
              </div>
              <div class="field">
                <span class="field__label">관심 공급 유형 <span class="opt">선택</span></span>
                <div class="chips">
                  <label v-for="t in SUPPLY_TYPES" :key="t" class="chip chip--sm">
                    <input v-model="form.types" type="checkbox" :value="t" /><span>{{ t }}</span>
                  </label>
                </div>
              </div>
              <!-- 고른 값은 가입 → 자동 로그인 뒤에 관심 조건 API(39번)로 저장해요 -->
              <p class="field__hint">하나도 안 고르면 모든 새 공고를 알려 드려요. 나중에 my에서 바꿀 수 있어요.</p>
            </div>
          </section>

          <!-- 4. 약관 동의 -->
          <section class="card fsec">
            <div class="fsec__head"><span class="fsec__n">4</span><h2>약관 동의</h2><p>필수 1개</p></div>
            <div class="terms">
              <div class="terms__all">
                <label class="check"><input v-model="allAgreed" type="checkbox" /><span class="check__t">모두 동의해요</span></label>
              </div>
              <ul>
                <li>
                  <label class="check"><input v-model="form.privacyAgreed" type="checkbox" />
                    <span class="check__t">서비스 이용약관 및 개인정보 수집·이용 <span class="req">필수</span>
                      <span class="check__d">집핏을 쓰는 데 필요한 약속이에요. 이메일, 혼인 여부, 추가 정보는 판정에만 써요.</span></span>
                  </label>
                </li>
                <li>
                  <label class="check"><input v-model="form.mailAgreed" type="checkbox" />
                    <span class="check__t">알림 수신 동의 <span class="opt">선택</span>
                      <span class="check__d">새 공고와 정정공고 소식을 이메일로 보내 드려요.</span></span>
                  </label>
                </li>
              </ul>
            </div>
            <p v-if="errors.agree" class="field__msg is-error agree-msg">{{ errors.agree }}</p>
          </section>

          <!-- 칸에 속하지 않는 오류 (서버 꺼짐 등) -->
          <p v-if="serverMessage" class="field__msg is-error" role="alert">{{ serverMessage }}</p>

          <div class="form-foot">
            <RouterLink class="btn btn--ghost" to="/">취소</RouterLink>
            <button class="btn btn--primary btn--lg" type="submit" :disabled="loading">{{ loading ? '가입 중...' : '가입하기' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import BaseInput from '../../components/common/BaseInput.vue'
import MaritalStatusField from '../../components/user/MaritalStatusField.vue'
import RegionPicker from '../../components/user/RegionPicker.vue'
import { SUPPLY_TYPES } from '../../constants/regions'
import { signup, checkEmail } from '../../api/user'
import { syncInterests } from '../../utils/interest'
import { useAuthStore } from '../../stores/auth'
import { useUiStore } from '../../stores/ui'

const auth = useAuthStore()
const ui = useUiStore()

// 입력값
const form = reactive({
  name: '',
  email: '',
  password: '',
  passwordConfirm: '',  // 비밀번호 확인 (화면에서만 비교, 서버엔 안 보냄)
  maritalStatus: '',    // 혼인 여부 (처음엔 안 고른 상태)
  marriageDate: '',     // 혼인일 (기혼일 때만)
  alarmOn: true,        // 새 공고 알림 받기 스위치
  regions: [],          // 관심 지역 (가입 → 자동 로그인 뒤에 저장)
  types: [],            // 관심 공급 유형 (가입 → 자동 로그인 뒤에 저장)
  privacyAgreed: false, // [필수] 서비스 이용약관 및 개인정보 수집·이용
  mailAgreed: false,    // [선택] 알림 수신 동의
})

const errors = reactive({})       // 칸별 오류 문구
const serverMessage = ref('')     // 칸에 속하지 않는 오류
const loading = ref(false)        // 요청 중이면 버튼 막기
const done = ref(false)           // 가입 완료
const loggedIn = ref(false)       // 가입 뒤 자동 로그인 성공
const interestNotSaved = ref(false) // 관심 지역·유형을 골랐는데 저장하지 못함

// 이메일 중복 확인
const checkingEmail = ref(false)
const emailOkMessage = ref('')    // "사용할 수 있는 이메일" (초록 글씨). 이게 있으면 확인을 통과한 것

// 이메일을 다시 고치면 이전 확인 결과는 지워요 (다른 이메일이 됐으니까)
watch(() => form.email, () => {
  emailOkMessage.value = ''
  delete errors.email
})

// 모두 동의: 두 개 다 체크돼 있으면 체크, 누르면 둘 다 켜기/끄기
const allAgreed = computed({
  get: () => form.privacyAgreed && form.mailAgreed,
  set: (value) => {
    form.privacyAgreed = value
    form.mailAgreed = value
  },
})

// 왼쪽 '가입 순서': 단계마다 다 채웠는지
const steps = computed(() => [
  { title: '계정 만들기', done: !!emailOkMessage.value && form.password.length >= 8 && form.password === form.passwordConfirm },
  { title: '혼인 여부', done: !!form.maritalStatus && (form.maritalStatus !== 'MARRIED' || !!form.marriageDate) },
  { title: '새 공고 알림', done: !form.alarmOn || form.regions.length > 0 || form.types.length > 0 },
  { title: '약관 동의', done: form.privacyAgreed },
])

// 완료 화면에서 부를 이름 (이름을 안 넣었으면 이메일 앞부분)
const displayName = computed(() => form.name.trim() || form.email.split('@')[0])

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
  serverMessage.value = ''
}

// 서버에 보내기 전에 화면에서 먼저 확인 (서버도 다시 검사해요)
function validate() {
  if (!emailOkMessage.value) errors.email = errors.email || '이메일 중복 확인을 해 주세요.'
  if (form.password !== form.passwordConfirm) errors.passwordConfirm = '비밀번호가 서로 달라요.'
  if (!form.maritalStatus) errors.maritalStatus = '혼인 여부를 골라 주세요.'
  if (form.maritalStatus === 'MARRIED' && !form.marriageDate) errors.marriageDate = '기혼이면 혼인일을 입력해 주세요.'
  if (!form.privacyAgreed) errors.agree = '필수 약관에 동의해 주세요.'
  return Object.keys(errors).length === 0
}

// 가입하기
async function submit() {
  clearErrors()
  if (!validate()) return

  // 서버로 보낼 값만 골라서 (백엔드 SignupRequestDto 모양)
  const payload = {
    email: form.email,
    password: form.password,
    name: form.name,
    maritalStatus: form.maritalStatus,
    marriageDate: form.marriageDate || null,
    privacyAgreed: form.privacyAgreed,
    // 백엔드는 이 값 하나로 '알림 켜기'와 '동의 시각'을 같이 저장해요.
    // 그래서 스위치를 켜고 수신 동의까지 했을 때만 true로 보내요
    notificationAgreed: form.alarmOn && form.mailAgreed,
  }

  loading.value = true
  try {
    await signup(payload)
    // 가입한 이메일·비밀번호로 바로 로그인해 줘요 (실패하면 완료 화면에서 로그인하기 버튼)
    try {
      await auth.login(form.email, form.password)
      loggedIn.value = true
    } catch {
      loggedIn.value = false
    }

    // 알림을 켜고 관심 지역·유형을 골랐으면 저장해요 (로그인해야 저장할 수 있어요)
    const picked = form.alarmOn && (form.regions.length > 0 || form.types.length > 0)
    if (picked && loggedIn.value) {
      try {
        await syncInterests({ regions: form.regions, types: form.types })
      } catch {
        interestNotSaved.value = true // 가입은 됐으니 완료 화면에서 my에서 다시 고르라고 안내
      }
    } else if (picked) {
      interestNotSaved.value = true
    }

    form.password = ''
    form.passwordConfirm = ''
    done.value = true
    ui.toast('가입했어요')
  } catch (err) {
    // 서버가 보낸 실패 응답을 칸별로 나눠서 보여 줘요
    if (err.code === 'INVALID_INPUT' && err.errors) {
      err.errors.forEach((e) => { errors[e.field] = e.reason })
    } else if (err.code === 'DUPLICATE_EMAIL') {
      errors.email = err.message
    } else if (err.code === 'MARRIAGE_DATE_REQUIRED') {
      errors.marriageDate = err.message
    } else {
      serverMessage.value = err.message
    }
  } finally {
    loading.value = false
  }
}

// 이메일 중복 확인 (GET /auth/check-email)
async function onCheckEmail() {
  delete errors.email
  emailOkMessage.value = ''

  if (!form.email) {
    errors.email = '이메일을 입력해 주세요.'
    return
  }
  // 이메일 형식 검사 (글자@글자.글자)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = '이메일 형식이 올바르지 않습니다.'
    return
  }

  checkingEmail.value = true
  try {
    const res = await checkEmail(form.email)
    emailOkMessage.value = res.message
  } catch (err) {
    // 칸별 오류가 오면 그 문구를, 아니면 전체 문구를 보여 줘요
    errors.email = err.errors?.[0]?.reason || err.message
  } finally {
    checkingEmail.value = false
  }
}
</script>

<style scoped>
.su{display:grid;grid-template-columns:232px minmax(0,1fr);align-items:start;gap:32px;max-width:980px;margin:0 auto}
.su__nav{position:sticky;top:calc(var(--hd-h) + 20px);padding:20px}
.su__nav h2{margin-bottom:14px;font-size:13px;font-weight:800;color:var(--mute)}
.su__nav li{display:flex;align-items:center;gap:10px;padding:8px 0;font-size:14.5px;font-weight:600;color:var(--mute)}
.su__nav li i{display:grid;place-items:center;width:26px;height:26px;border:1.5px solid var(--line-strong);border-radius:50%;font-size:12.5px;font-weight:800;font-style:normal;color:var(--mute);transition:all .15s}
.su__nav li i .ic{font-size:14px;stroke-width:3}
.su__nav li.is-done{color:var(--ink)}
.su__nav li.is-done i{border-color:var(--ok-solid);background:var(--ok-solid);color:#fff}
.su__nav p{margin-top:14px;padding-top:14px;border-top:1px solid var(--line-2);font-size:13px;color:var(--mute)}
.fsec{padding:28px}
.fsec__head{display:flex;align-items:center;gap:12px;margin-bottom:22px}
.fsec__n{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--brand);color:#fff;font-size:14px;font-weight:800}
.fsec__head h2{font-size:19px;font-weight:800;letter-spacing:-.015em;color:var(--ink)}
.fsec__head p{margin-left:auto;font-size:13px;color:var(--mute)}
.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.fgrid .span-2{grid-column:span 2}
.check-btn{height:46px}
.sub-box{margin-top:16px;padding:18px;border:1px solid var(--line-2);border-radius:12px;background:var(--n-25);display:flex;flex-direction:column;gap:18px}
.terms{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.terms__all{padding:16px 18px;border-bottom:1px solid var(--line);background:var(--n-25)}
.terms__all .check__t{font-size:15.5px;font-weight:800}
.terms li{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--line-2)}
.terms li:last-child{border-bottom:0}
.agree-msg{margin-top:10px}
.form-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:8px}
.done{max-width:520px;margin:48px auto;padding:48px 40px;text-align:center}
.done__mark{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 20px;border-radius:50%;background:var(--ok-bg);color:var(--ok-solid);font-size:30px}
.done__mark .ic{stroke-width:2.6}
.done h1{font-size:26px;font-weight:800;letter-spacing:-.025em;color:var(--ink)}
.done p{margin-top:10px;font-size:15.5px;color:var(--sub)}
.done__act{display:flex;flex-direction:column;gap:10px;margin-top:28px}

/* 화면 너비에 따라 */
@media (max-width:900px){
  .su{grid-template-columns:minmax(0,1fr)}
  .su__nav{display:none}
}
@media (max-width:640px){
  .fgrid{grid-template-columns:minmax(0,1fr)}
  .fgrid .span-2{grid-column:auto}
}
</style>