import axios from "axios";

// 모든 API 요청이 쓰는 공통 axios
// 주소 앞부분(localhost:8080)은 안씀/ Vite 프록시가 /auth, /api를 백엔드로 넘겨 줌
const client = axios.create({
    withCredentials: true, // 로그인(세션 쿠키)을 붙일 때 쿠키를 같이 보내기 위함
})

client.interceptors.response.use(
    // 성공(2xx): 우리 ApiResponse 본문만 꺼내서 돌려줌 -> { success, status, code, message, data }
    (response) => response.data,

    // 실패(4xx, 5xx, 서버 꺼짐): 화면에서 다루기 쉽게 같은 모양으로 맞춰서 돌려줌
    (error) => {
        const body = error.response?.data
        if (body && body.code) {
            return Promise.reject(body) // 백엔드가 보낸 ApiResponse 그대로 (예: DUPLICATE_EMAIL)
        }
        return Promise.reject({ // 서버가 꺼져있는 등 응답 자체가 없을 때
            success: false,
            status: 0,
            code: 'NETWORK_ERROR',
            message: '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',  
        })
    },
)

export default client