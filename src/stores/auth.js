import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { login as loginApi, refresh  as refreshApi, logout as logoutApi } from '../api/auth'
import { clearRecommendInput } from '../composables/useRecommend'

// 로그인 상태 보관 (Pinia)
// 액세스 토큰은 메모리(이 변수)에만 둠 -> 새로고침하면 사라짐
// 대신 HttpOnly 쿠키에 든 리프레시 토큰으로 다시 받아옴(restore)
// 리프레시 토큰은 자바스크립트가 못 읽음. (브라우저가 /auth 요청에 알아서 붙임)
export const useAuthStore = defineStore('auth', 
    () => {
        const accessToken = ref(null)

        const isLoggedIn = computed(() => 
            accessToken.value != null)
        
        // 로그인 (POST /auth/login) -> 액세스 토큰 저장
        async function login(email, password) {
            const res = await loginApi(email, password)
            accessToken.value = res.data.accessToken
        }
        
        // 재발급 (POST /auth/refresh) -> 새 액세스 토큰 저장
        // 실패하면 로그아웃 상태로 만들고 오류를 그대로 던짐
        async function refresh() {
            try {
                const res = await refreshApi()
                accessToken.value = res.data.accessToken
                return accessToken.value
            } catch (err) {
                accessToken.value = null
                throw err
            }
        }

        // 앱을 처음 켤 때(새로고침 포함) 쿠키가 살아 있으면 로그인 상태를 되살림
        // 쿠키가 없거나 만료면 조용히 비로그인 상태로 둠
        async function restore() {
            try {
                await refresh()
            } catch {
                // 비로그인 상태로 시작
            }
        }

        // 로그아웃 (POST /auth/logout)
        // 1. 서버에 알려서 DB 리프레시 토큰 삭제 + 쿠키 삭제
        // 2. 서버 요청이 실패해도(서버 꺼짐 등) 화면은 로그아웃 상태로 만듦(finally)
        async function logout() {
            try {
                await logoutApi()
            } catch {
                // 실패해도 아래 finally에서 화면은 로그아웃 처리
            } finally {
                clear()
            }
        }

        // 메모리의 액세스 토큰만 지움 (화면을 비로그인 상태로)
        function clear() {
            accessToken.value = null
            clearRecommendInput() // 앞 사람이 넣은 거주지, 청약 횟수도 같이 지움
        }

        return { accessToken, isLoggedIn, login, refresh, restore, logout, clear }
    })