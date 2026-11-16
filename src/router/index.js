import { createRouter, createWebHistory } from "vue-router";
import SignupView from "../views/user/SignupView.vue";
import LoginView from "../views/user/LoginView.vue";
import ShNoticeUploadView from "../views/admin/ShNoticeUploadView.vue"; // SH 공고문을 등록하는 관리자 화면

// 주소 <-> 화면 연결 목록
const routes = [
    { path: '/', redirect: '/login' }, // 공고 목록 만들면 바꿀 예정
    { path: '/login', component: LoginView }, // 로그인
    { path: '/signup', component: SignupView }, // 회원가입
    { path: '/admin/sh-notices', component: ShNoticeUploadView }, // 관리자 SH PDF 등록
    
]

export default createRouter({
    history: createWebHistory(), // 주소를 /signup처럼 깔끔하게 (# 없이)
    routes,
})
