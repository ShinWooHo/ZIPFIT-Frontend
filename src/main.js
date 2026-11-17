import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import reveal from './directives/reveal.js'


const app = createApp(App)
app.use(createPinia()) // 로그인 상태 보관함 (Pinia) 켜기
app.directive('reveal', reveal) // v-reveal: 스크롤하면 아래에서 올라오며 나타나기 (모든 화면에서 사용 가능)

// 새로고침하면 메모리의 액세스 토큰이 사라지므로, 
// 리프레시 토큰 쿠키로 로그인 상태를 먼저 되살린 다음 라우터를 킴
// (라우터를 먼저 켜면, 되살리기 전에 '로그인 안 됨'으로 보고 로그인 화면으로 보냄)
useAuthStore().restore().finally(() => {
    app.use(router)
    app.mount('#app')
})
    
