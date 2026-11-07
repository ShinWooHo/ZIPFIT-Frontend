import { createRouter, createWebHistory } from "vue-router";
import SignupView from "../views/user/SignupView.vue";

// 주소 <-> 화면 연결 목록
const routes = [
    { path: '/', redirect: '/signup' },
    // 첫 화면은 일단 회원가입으로 (공고 목록 만들면 바꿀 예정)
    { path: '/signup', component: SignupView },
    // 회원가입
]

export default createRouter({
    history: createWebHistory(), // 주소를 /signup처럼 깔끔하게 (# 없이)
    routes,
})