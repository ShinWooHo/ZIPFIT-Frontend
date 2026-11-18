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
          <input type="checkbox" v-model="newNoticeYn" @change="onToggle" />
          <span class="slider"></span>
        </label>
      </div>

      <!-- 추천 공고 알림 -->
      <div class="toggle-row">
        <div class="toggle-info">
          <p class="toggle-title">추천 공고 알림 수신 동의</p>
          <p class="toggle-desc">내 조건에 맞는 공고를 골라 알려 드려요.</p>
        </div>
        <label class="switch">
          <input type="checkbox" v-model="recommendYn" @change="onToggle" />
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
import { getNotificationSetting, updateNotificationSetting } from '../../api/notification'

// 서버 칸 이름(newNoticeYn, recommendYn)과 똑같이 맞춰요
const newNoticeYn = ref(false) // 새 공고 알림
const recommendYn = ref(false) // 추천 공고 알림
const message = ref('')
const error = ref(false)

// 서버가 준 값으로 스위치를 맞춰요
function apply(data) {
  newNoticeYn.value = data?.newNoticeYn === true
  recommendYn.value = data?.recommendYn === true
}

// 알림 설정 조회
async function fetchSetting() {
  try {
    const res = await getNotificationSetting()
    apply(res.data)
  } catch (err) {
    message.value = err.message || '알림 설정을 불러오지 못했어요.'
    error.value = true
  }
}

// 스위치를 바꾸면 서버에 저장
async function onToggle() {
  message.value = ''
  error.value = false
  try {
    const res = await updateNotificationSetting({
      newNoticeYn: newNoticeYn.value,
      recommendYn: recommendYn.value,
    })
    apply(res.data) // 서버가 저장한 값으로 다시 맞춰요
    message.value = '설정을 저장했어요.'
  } catch (err) {
    message.value = err.message || '저장하지 못했어요.'
    error.value = true
    await fetchSetting() // 실패하면 서버에 있는 값으로 되돌려요
  }
}

onMounted(fetchSetting)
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
