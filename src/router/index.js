import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import HomeView from "../views/HomeView.vue";
import SignupView from "../views/user/SignupView.vue";
import LoginView from "../views/user/LoginView.vue";
import MyView from "../views/user/MyView.vue";
import NoticesView from "../views/notice/NoticesView.vue";
import NoticeDetailView from "../views/notice/NoticeDetailView.vue";
import NotFoundView from "../views/NotFoundView.vue";
import ShNoticeUploadView from "../views/admin/ShNoticeUploadView.vue"; // SH 공고문을 등록하는 관리자 화면
import ChatbotView from "../views/chatbot/ChatbotView.vue";

// 주소 <-> 화면 연결 목록
// meta.requiresAuth: true 면 로그인해야 들어갈 수 있는 화면
const routes = [
    { path: '/', component: HomeView },                                      // 홈
    { path: '/login', component: LoginView },                                // 로그인
    { path: '/signup', component: SignupView },                              // 회원가입
    { path: '/my', component: MyView, meta: { requiresAuth: true } },        // my (계정·추가 정보·알림·탈퇴)
    { path: '/notifications', redirect: '/my?go=me-alarm' },                 // 예전 알림 설정 주소 → my의 알림 구역
    { path: '/notices', component: NoticesView, meta: { requiresAuth: true } },                            // 공고 찾기 (목록)
    { path: '/notices/:id', component: NoticeDetailView, meta: { requiresAuth: true } }, // 공고 상세 (로그인)
    { path: '/admin/sh-notices', component: ShNoticeUploadView },            // 관리자 SH PDF 등록
    { path: '/chatbot', component: ChatbotView, meta: { requiresAuth: true } }, // 챗봇 (로그인, ?notice=번호면 그 공고 질문으로)
    { path: '/:pathMatch(.*)*', component: NotFoundView },                   // 위에 없는 주소 전부 -> 꼭 맨 마지막에 둬요
]

const router = createRouter({
    history: createWebHistory(), // 주소를 /signup처럼 깔끔하게 (# 없이)
    routes,

    // 화면을 옮기면 맨 위로, 뒤로 가기면 보던 위치로, #main 같은 주소면 그 위치로
    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) return savedPosition
        if (to.hash) return { el: to.hash, top: 72 } // 머리말(64px)에 안 가리게 조금 띄움
        if (to.query.go) return false // /my?go=me-alarm처럼 구역을 정해 오면 MyView가 스크롤해요 (여기서 맨 위로 올리면 그 스크롤이 취소돼요)
        return { top: 0 }
    },
})

// 화면을 옮기기 직전마다 실행돼요
// 로그인이 필요한 화면인데 로그인 안 했으면 -> 로그인 화면으로 (원래 가려던 주소는 redirect에 담아서)
router.beforeEach((to) => {
    const auth = useAuthStore()
    if (to.meta.requiresAuth && !auth.isLoggedIn) {
        return { path: '/login', query: { redirect: to.fullPath } }
    }
})

export default router
