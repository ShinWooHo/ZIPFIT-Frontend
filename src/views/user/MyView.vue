<template>
  <div class="page">
    <div class="container">
      <div class="page-head">
        <div>
          <h1 class="page-title">my</h1>
          <p class="page-desc">계정, 추가 정보, 알림 설정을 관리해요.</p>
        </div>
      </div>

      <div class="me">
        <!-- 왼쪽 메뉴: 누르면 그 구역으로 이동 -->
        <nav class="me__nav" aria-label="my 메뉴">
          <a v-for="item in MENU" :key="item.id" role="button" tabindex="0"
             :class="{ 'is-active': active === item.id }"
             @click="go(item.id)" @keydown.enter="go(item.id)">
            <AppIcon :name="item.icon" />{{ item.label }}
          </a>
        </nav>

        <div class="stack">
          <!-- 계정: 조회·수정 API가 아직 없어서 화면만 (정적) -->
          <MySection id="me-account" title="계정" desc="로그인 정보와 혼인 여부예요.">
            <div class="callout callout--plain" style="margin-bottom:18px">
              <AppIcon name="info" />
              <div>계정 정보 보기·수정은 준비 중이에요.</div>
            </div>
            <div class="fgrid">
              <div class="field">
                <label class="field__label" for="me-name">이름</label>
                <input id="me-name" class="input" placeholder="준비 중" disabled>
              </div>
              <div class="field">
                <label class="field__label" for="me-email">이메일</label>
                <input id="me-email" class="input" placeholder="준비 중" disabled>
              </div>
              <div class="field">
                <label class="field__label" for="me-marital">혼인 여부</label>
                <select id="me-marital" class="select" disabled>
                  <option v-for="m in MARITAL" :key="m.value" :value="m.value">{{ m.label }}</option>
                </select>
              </div>
              <div class="field">
                <span class="field__label">비밀번호</span>
                <button type="button" class="btn btn--secondary" disabled>비밀번호 바꾸기</button>
              </div>
            </div>
          </MySection>

          <!-- 내 추가 정보: 항목·저장은 실제 API, 안내 문구·확인 사이트는 정적 (ProfileSection.vue) -->
          <ProfileSection @loaded="onSectionLoaded" />

          <!-- 새 공고 알림: 켜기·끄기는 실제 API, 관심 지역·유형은 정적 (AlarmSection.vue) -->
          <AlarmSection @loaded="onSectionLoaded" />

          <!-- 회원 탈퇴: 실제 API (DELETE /users/me) -->
          <MySection id="me-leave" title="회원 탈퇴" desc="탈퇴하면 저장한 정보가 모두 지워져요.">
            <div class="rowline">
              <div>
                <b>집핏을 그만 쓰시나요?</b>
                <p>추가 정보, 알림 설정, 챗봇 대화가 함께 지워지고 되돌릴 수 없어요.</p>
              </div>
              <button type="button" class="btn btn--danger btn--sm" @click="askWithdraw">회원 탈퇴</button>
            </div>
          </MySection>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import MySection from '../../components/my/MySection.vue'
import { useAuthStore } from '../../stores/auth'
import AlarmSection from '../../components/my/AlarmSection.vue'
import ProfileSection from '../../components/my/ProfileSection.vue'
import { useUiStore } from '../../stores/ui'
import { withdraw } from '../../api/user'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

// 왼쪽 메뉴 (id는 아래 구역의 id와 같아요)
const MENU = [
  { id: 'me-account', icon: 'user', label: '계정' },
  { id: 'me-profile', icon: 'id', label: '내 추가 정보' },
  { id: 'me-alarm', icon: 'bell', label: '새 공고 알림' },
  { id: 'me-leave', icon: 'logout', label: '회원 탈퇴' },
]

// 혼인 여부 이름 (계정 구역은 정적이라 화면에만 써요)
const MARITAL = [
  { value: 'SINGLE', label: '미혼' },
  { value: 'ENGAGED', label: '예비 신혼부부' },
  { value: 'MARRIED', label: '기혼' },
]

const active = ref('me-account')

// 메뉴를 누르면 그 구역으로 부드럽게 이동
function go(id) {
  active.value = id
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// /my?go=me-alarm 처럼 구역을 정해서 오면, 서버 값을 불러오는 구역(추가 정보·알림)이 다 그려진 뒤에 이동해요
// (먼저 이동하면, 위 구역이 불러온 내용만큼 길어지면서 목표 구역이 아래로 밀려나요)
const LOADING_SECTIONS = 2 // ProfileSection, AlarmSection
let loadedCount = 0
let pendingGo = null

onMounted(() => {
  const target = route.query.go
  if (typeof target === 'string' && MENU.some((m) => m.id === target)) {
    active.value = target // 메뉴 표시는 바로 바꾸고
    pendingGo = target    // 이동은 구역들을 다 불러온 뒤에
  }
})

async function onSectionLoaded() {
  loadedCount += 1
  if (loadedCount < LOADING_SECTIONS || !pendingGo) return
  await nextTick() // 불러온 내용이 화면에 그려진 다음에
  go(pendingGo)
  pendingGo = null
}

// 회원 탈퇴: 확인창 → DELETE /users/me → 로그인 상태 지우고 홈으로
function askWithdraw() {
  ui.openModal({
    title: '정말 탈퇴할까요?',
    body: '탈퇴하면 저장한 추가 정보와 알림 설정이 모두 지워지고 되돌릴 수 없어요.',
    ok: '탈퇴하기',
    danger: true,
    onOk: doWithdraw,
  })
}

async function doWithdraw() {
  try {
    await withdraw()
    auth.clear() // 메모리의 액세스 토큰 지우기 (리프레시 쿠키는 서버가 지움)
    ui.toast('탈퇴했어요. 그동안 이용해 주셔서 고마워요')
    router.push('/')
  } catch (err) {
    ui.toast(err.message || '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.')
  }
}
</script>