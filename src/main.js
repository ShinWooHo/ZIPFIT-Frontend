import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'


const app = createApp(App)
app.use(createPinia()) // 로그인 상태 보관함 (Pinia) 켜기
app.use(router)

// 새로고침하면 메모리의 액세스 토큰이 사라지므로, 
// 화면을 띄우기 전에 리프레시 토큰 쿠키로 로그인 상태를 한 번 되살려 봄
useAuthStore().restore().finally(() => 
app.mount('#app'))