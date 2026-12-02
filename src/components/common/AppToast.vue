<template>
  <!-- role="status": 화면 낭독기가 알림 글자를 읽어 줘요 -->
  <div class="toast" :class="{ 'is-show': ui.toastShow, 'is-error': ui.toastType === 'error' }" role="status" aria-live="polite">
    <!-- 실패 알림에는 체크 대신 느낌표 (성공처럼 보이지 않게) -->
    <AppIcon :name="ui.toastType === 'error' ? 'alert' : 'check'" />
    <span>{{ ui.toastMessage }}</span>
  </div>
</template>

<script setup>
import { useUiStore } from '../../stores/ui'
import AppIcon from './AppIcon.vue'

const ui = useUiStore()
</script>

<style scoped>
/* 평소에는 아래로 살짝 내려가 투명 → is-show가 붙으면 위로 올라오며 보여요 */
.toast{position:fixed;left:50%;bottom:32px;z-index:200;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);padding:14px 20px;border-radius:14px;background:var(--n-900);color:#fff;font-size:14.5px;font-weight:600;box-shadow:var(--sh-3);opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .2s,transform .2s}
.toast.is-show{opacity:1;transform:translate(-50%,0)}
.toast .ic{font-size:18px;color:#7EE2A8;stroke-width:2.6}
.toast.is-error .ic{color:#FF9B9B}
</style>