import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // 개발 서버에서 /auth, /api로 시작하는 요청은 백엔드(8080)로 넘김
    proxy: {
      '/auth': 'http://localhost:8080',
      '/api': 'http://localhost:8080',
      '/users' : 'http://localhost:8080',
      '/input-fields' : 'http://localhost:8080',
      '/common' : 'http://localhost:8080',
    },
  },
})
