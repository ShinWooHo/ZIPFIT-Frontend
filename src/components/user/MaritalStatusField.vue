<template>
  <!-- 셋 중 하나만 고르는 버튼 묶음 (모양은 style.css의 .segmented) -->
  <div class="segmented" role="radiogroup" aria-label="혼인 여부">
    <label v-for="opt in options" :key="opt.value">
      <input v-model="status" type="radio" name="marital" :value="opt.value" />
      <span>{{ opt.label }}</span>
    </label>
  </div>
  <p class="field__hint hint">예비 신혼부부는 혼인 예정인 분이에요. 나중에 my에서 바꿀 수 있어요.</p>

  <!-- 기혼일 때만 혼인일 -->
  <div v-if="status === 'MARRIED'" class="field marriage">
    <label class="field__label" :for="dateId">혼인일 <span class="req">필수</span></label>
    <input :id="dateId" v-model="date" class="input date" :class="{ 'is-error': error }" type="date" min="1900-01-01" :max="today" />
    <p v-if="error" class="field__msg is-error">{{ error }}</p>
    <p v-else class="field__hint">혼인신고일을 넣어 주세요. 혼인 기간이 기준인 공고를 판정할 때 써요.</p>
  </div>
</template>

<script setup>
import { useId, watch } from 'vue'
import { daysFromToday } from '../../utils/format'

// 부모와 연결되는 값 2개
const status = defineModel('status') // 혼인 여부: 'SINGLE' / 'ENGAGED' / 'MARRIED'
const date = defineModel('date')     // 혼인일: '2026-11-07'

// 혼인일 오류 문구 (부모가 넘겨줌)
defineProps({ error: String })

const dateId = useId()
const today = daysFromToday(0) // 미래 날짜는 못 고르게

// 버튼 3개 (value는 백엔드 enum 이름과 같게)
const options = [
  { value: 'SINGLE', label: '미혼' },
  { value: 'ENGAGED', label: '예비 신혼부부' },
  { value: 'MARRIED', label: '기혼' },
]

// 기혼이 아닌 걸로 바꾸면 입력했던 혼인일은 지워요
watch(status, (newStatus) => {
  if (newStatus !== 'MARRIED') date.value = ''
})
</script>

<style scoped>
.hint{margin-top:10px}
.marriage{margin-top:18px}
.date{max-width:240px}
</style>