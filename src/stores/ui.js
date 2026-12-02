import { defineStore } from "pinia"
import { ref } from 'vue'

// 화면 공통 알림창(토스트)·확인창(모달) 상태
// 어느 화면에서든 useUiStore().toast('저장했어요')처럼 불러 사용
// 실패 알림은 useUiStore().toast('저장하지 못했어요', 'error')처럼 두 번째 값에 'error'
export const useUiStore = defineStore('ui', () => {
    // ===== 알림창: 화면 아래에 2.4초 떴다 사라짐 =====
    const toastMessage = ref('')
    const toastShow = ref(false)
    const toastType = ref('success') // 'success'(초록 체크) | 'error'(빨간 느낌표)
    let toastTimer = null

    function toast(message, type = 'success') {
        toastMessage.value = message
        toastType.value = type
        toastShow.value = true
        clearTimeout(toastTimer) // 연달아 띄우면 처음부터 시간 다시 셈

        toastTimer = setTimeout(() => { toastShow.value = false }, 2400)
    }

    // ==== 확인창: { title, body, ok, danger, onOk } 를 넣으면 열리고, null이면 닫힘 ====
    const modal = ref(null)

    function openModal(options) {
        modal.value = { ok: '확인', danger: false, ...options } // ok, danger는 안 넣으면 기본값
    }

    function closeModal() {
        modal.value = null
    }

    function confirmModal() {
        const onOk = modal.value?.onOk
        closeModal()
        if (onOk) onOk()
    }

    return { toastMessage, toastShow, toastType, toast, modal, openModal, closeModal, confirmModal }
})