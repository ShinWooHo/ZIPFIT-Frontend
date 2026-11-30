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
      '^/chatbot/messages$': 'http://localhost:8080',
      '^/chatbot/sessions(?:/.*)?$': 'http://localhost:8080', // 대화 목록 · 내역 · 삭제 (19~21). 화면 주소 /chatbot과는 겹치지 않아요
      '^/notices/[0-9]+/extra-questions$': 'http://localhost:8080',
      '^/judgments$': 'http://localhost:8080', // 전체 공고 판정 (15). 화면 주소에는 /judgments가 없어요
      '^/notices/[0-9]+/judgment(?:/explanation)?$': 'http://localhost:8080', // 공고별 최종 판정 (16) · 판정 근거 설명 (17)
      '^/notices/region-counts(?:\\?|$)': 'http://localhost:8080', // 지역별 공고 수 (10). 화면 주소에는 없어요
      '^/notices(?:/[0-9]+)?(?:\\?|$)': {
        target: 'http://localhost:8080',
        bypass(req) {
          if (req.headers.accept?.includes('text/html')) return '/index.html'
        },
      },
      '^/admin/notices/upload$': 'http://localhost:8080', // 등록 API만 전달하고 관리자 화면 주소는 Vue에서 처리
      '^/admin/notices/sh(?:\\?|$)': 'http://localhost:8080', // 페이지 번호가 붙은 관리자 등록 내역 요청도 백엔드에 전달
    },
  },
})