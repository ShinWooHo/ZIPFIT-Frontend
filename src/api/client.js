import axios from "axios";
import { useAuthStore } from "../stores/auth";

// 모든 API 요청이 쓰는 공통 axios
// 모든 요청 앞에 /api를 붙여요. 예: client.get('/notices') → /api/notices
// 개발 때는 vite 프록시가, 배포 때는 nginx가 /api를 떼고 백엔드로 넘겨요 (화면 주소 /notices와 안 겹치게)
const client = axios.create({
    baseURL: '/api',
    withCredentials: true, // 로그인(세션 쿠키)을 붙일 때 쿠키를 같이 보내기 위함
})

client.interceptors.request.use((config) => {
    const auth = useAuthStore()
    if (auth.accessToken) {
        config.headers.Authorization = `Bearer ${auth.accessToken}`
    }
    return config
})

// 재발급 요청이 여러 개 동시에 나가지 않게, 진행 중인 재발급을 함께 기다림
let refreshing = null

client.interceptors.response.use(
    // 성공(2xx): 우리 ApiResponse 본문만 꺼내서 돌려줌 -> { success, status, code, message, data }

    (response) => response.data,

    // 실패(4xx, 5xx 서버 꺼짐)
    async (error) => {
        const body = error.response?.data
        const config = error.config

        // 액세스 토큰 만료 -> 한 번만 재발급 받고 원래 요청을 다시 보냄
        if (body?.code === 'EXPIRED_ACCESS_TOKEN' && config && !config._retried && !config.skipAuthRefresh) {
            config._retried = true
            try {
                refreshing = refreshing || useAuthStore().refresh()
                await refreshing
                return client(config)
            } catch {
                // 재발급도 실패 -> 다시 로그인해야함. 아래에서 원래 오류를 돌려줌
            } finally {
                refreshing = null
            }
        }

        if (body && body.code) {
            return Promise.reject(body)
            // 백엔드가 보낸 ApiResponse 그대로 (예: LOGIN_FAILED)
        }
        return Promise.reject({
            // 서버가 꺼져있는 등 응답 자체가 없을 때
            success: false,
            status: 0,
            code: 'NETWORK_ERROR',
            message: '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
        })
    },
)

export default client