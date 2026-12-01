import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // 화면은 API를 전부 /api/... 로 불러요 (src/api/client.js의 baseURL)
    // 개발 서버가 앞의 /api를 떼고 백엔드(8080)로 넘겨요. 예: /api/notices → /notices
    // 배포 서버의 nginx도 똑같이 해요. 그래서 화면 주소(/notices)와 API 주소가 겹치지 않아요
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        rewrite: (path) => path.replace(/^\/api/, ''),
        // 백엔드가 재발급 쿠키를 Path=/auth로 주는데, 화면은 /api/auth/...로 부르니까 쿠키 경로를 맞춰 줘요
        cookiePathRewrite: { '/auth': '/api/auth' },
      },
    },
  },
})