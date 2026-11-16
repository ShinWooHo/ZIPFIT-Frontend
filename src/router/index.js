import { createRouter, createWebHistory } from "vue-router";
import SignupView from "../views/user/SignupView.vue";
import LoginView from "../views/user/LoginView.vue";
import NotificationSettingsView from "../views/settings/NotificationSettingsView.vue";

// 주소 <-> 화면 연결 목록
const routes = [
    { path: '/', redirect: '/login' }, // 공고 목록 만들면 바꿀 예정
    { path: '/login', component: LoginView }, // 로그인
    { path: '/signup', component: SignupView }, // 회원가입
    { path: '/notifications', component: NotificationSettingsView }, // 알림 설정
]

export default createRouter({
    history: createWebHistory(), // 주소를 /signup처럼 깔끔하게 (# 없이)
    routes,
})