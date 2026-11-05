<script setup>
import { ref, onMounted } from 'vue'

const status = ref('확인 중...')

onMounted(async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/health`)
    const data = await res.json()
    status.value = data.status
    } catch (e) {
    status.value = '연결 실패: ' + e.message
  }
})
</script>

<template>
  <h1>백엔드 상태: {{ status }}</h1>
</template>