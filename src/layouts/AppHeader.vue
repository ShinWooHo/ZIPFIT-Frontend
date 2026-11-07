<template>
    <header class="header">
        <div class="inner">
            <RouterLink to="/" class="logo">집핏</RouterLink>
            <nav class="menu">
                <RouterLink to="/notices">공고</RouterLink>
                <RouterLink to="/profile">내 정보</RouterLink>
                <RouterLink to="/notifications">알림 설정</RouterLink>
            </nav>

            <div class="right">
                <RouterLink to="/login" class="btn">로그인</RouterLink>
                <RouterLink to="/signup" class="btn btn-primary">회원가입</RouterLink>
            </div>
        </div>
    </header>    
</template>



<script setup>

</script>


<style scoped>
.header {
    background: #fff;
    border-bottom: 1px solid var(--line);
}

.inner {
    max-width: 1000px;
    margin: 0 auto;
    height: 58px;
    padding: 0 20px;
    display: flex;
    align-items: center;
    gap: 32px;
}

.logo {
    font-size: 21px;
    font-weight: 800;
    color: var(--blue);
}

.menu {
    display: flex;
    gap: 20px;
    height: 100%;
}

.menu a {
    display: flex;
    align-items: center;
    color: var(--sub);
    border-bottom: 2px solid transparent;
}

/* 지금 보고 있는 메뉴 강조 (RouterLink가 자동으로 붙여주는 클래스)*/
.menu a.router-link-active {
    color: var(--ink);
    font-weight: 700;
    border-bottom-color: var(--blue);
}

.right {
    margin-left: auto; /* 오른쪽 끝으로 밀기 */
    display: flex;
    gap: 8px;
}
</style>