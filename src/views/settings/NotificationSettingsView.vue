<template>
  <main class="page">
    <section class="card settings">
      <h1>알림 설정</h1>

      <!-- 새 공고 알림 -->
      <div class="toggle-row">
        <div class="toggle-info">
          <p class="toggle-title">새 공고 알림 수신 동의</p>
          <p class="toggle-desc">새로운 공고가 등록되면 알림을 받아보세요.</p>
        </div>
        <label class="switch">
          <input type="checkbox" v-model="newJobAlert" @change="onToggle" />
          <span class="slider"></span>
        </label>
      </div>

      <!-- 추천 공고 알림 -->
      <div class="toggle-row">
        <div class="toggle-info">
          <p class="toggle-title">추천 공고 알림 수신 동의</p>
          <p class="toggle-desc">이력 기반 맞춤 추천 공고를 받아보세요.</p>
        </div>
        <label class="switch">
          <input type="checkbox" v-model="recommendedJobAlert" @change="onToggle" />
          <span class="slider"></span>
        </label>
      </div>

      <!-- 상태 메시지 -->
      <p v-if="message" :class="['status-msg', error ? 'text-error' : 'text-ok']">{{ message }}</p>
    </section>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getNotificationPreferences, updateNotificationPreferences } from '../../api/notification'

const newJobAlert = ref(false)
const recommendedJobAlert = ref(false)
const message = ref('')
const error = ref(false)

// 알림 동의 상태 조회
async function fetchPreferences() {
  try {
    const res = await getNotificationPreferences()
    if (res.success && res.data) {
      newJobAlert.value = res.data.newJobAlert || false
      recommendedJobAlert.value = res.data.recommendedJobAlert || false
    }
  } catch (err) {
    console.warn('알림 설정 조회 실패:', err)
  }
}

// 토글 변경 시 서버에 저장
async function onToggle() {
  message.value = ''
  error.value = false
  try {
    const payload = {
      newJobAlert: newJobAlert.value,
      recommendedJobAlert: recommendedJobAlert.value,
    }
    const res = await updateNotificationPreferences(payload)
    if (res.success) {
      message.value = '설정이 저장되었습니다.'
      error.value = false
    }
  } catch (err) {
    message.value = err.message || '저장에 실패했습니다.'
    error.value = true
  }
}

onMounted(fetchPreferences)
</script>

<style scoped>
.page {
  padding: 40px 20px;
}

.settings {
  max-width: 600px;
  margin: 0 auto;
  padding: 32px;
}

h1 {
  text-align: center;
  font-size: 25px;
  margin-bottom: 24px;
}

.toggle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid var(--line);
}

.toggle-row:last-of-type {
  border-bottom: none;
}

.toggle-info {
  flex: 1;
  margin-right: 16px;
}

.toggle-title {
  font-weight: 700;
  font-size: 15px;
  margin-bottom: 4px;
}

.toggle-desc {
  color: var(--sub);
  font-size: 13px;
}

/* 토글 스위치 */
.switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 28px;
  flex-shrink: 0;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #d1d5db;
  border-radius: 28px;
  transition: 0.3s;
}

.slider::before {
  content: '';
  position: absolute;
  height: 22px;
  width: 22px;
  left: 3px;
  bottom: 3px;
  background-color: #fff;
  border-radius: 50%;
  transition: 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

input:checked + .slider {
  background-color: var(--blue);
}

input:checked + .slider::before {
  transform: translateX(24px);
}

.status-msg {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
}
</style>
