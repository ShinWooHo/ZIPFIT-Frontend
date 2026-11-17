<template>
  <!-- 바깥 어두운 곳을 누르면 닫힘 (@click.self: 상자 안을 누른 건 무시) -->
  <div v-if="ui.modal" class="modal" @click.self="ui.closeModal()">
    <div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">{{ ui.modal.title }}</h2>
      <p>{{ ui.modal.body }}</p>
      <div class="modal__act">
        <button ref="cancelBtn" type="button" class="btn btn--ghost" @click="ui.closeModal()">취소</button>
        <button type="button" class="btn" :class="ui.modal.danger ? 'btn--danger' : 'btn--primary'"
                @click="ui.confirmModal()">{{ ui.modal.ok }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()
const cancelBtn = ref(null)

// 확인창이 열리면 '취소' 버튼에 커서를 둬요 (키보드로 바로 고를 수 있게)
watch(() => ui.modal, async (m) => {
  if (m) {
    await nextTick() // 창이 그려진 다음에
    cancelBtn.value?.focus()
  }
})

// Esc 키로 닫기
function onKey(e) {
  if (e.key === 'Escape' && ui.modal) ui.closeModal()
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.modal{position:fixed;inset:0;z-index:150;display:grid;place-items:center;padding:24px;background:rgba(16,23,42,.5);animation:fade .15s}
.modal__box{width:100%;max-width:420px;padding:28px;border-radius:20px;background:#fff;box-shadow:var(--sh-3)}
.modal__box h2{font-size:19px;font-weight:800;letter-spacing:-.015em;color:var(--ink)}
.modal__box p{margin-top:8px;font-size:15px;color:var(--sub)}
.modal__act{display:flex;justify-content:flex-end;gap:8px;margin-top:24px}
@keyframes fade{from{opacity:0}to{opacity:1}}
</style>