import { defineStore } from "pinia"
import { ref } from 'vue'

// 화면 공통 알림창(토스트)·확인창(모달) 상태
// 어느 화면에서든 useUiStore().toast('저장했어요')처럼 불러 사용
export const useUiStore = defineStore('ui', () => {
    // ===== 알림창: 화면 아래에 2.4초 떴다 사라짐 =====
    const toastMessage = ref('')
    const toastShow = ref(false)
    let toastTimer = null

    function toast(message) {
        toastMessage.value = message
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

    return { toastMessage, toastShow, toast, modal, openModal, closeModal, confirmModal }
})