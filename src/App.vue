<template>
  <!-- 키보드 사용자를 위한 '본문으로 건너뛰기' (Tab을 누르면 왼쪽 위에 나타남) -->
  <a class="skip" href="#main">본문으로 건너뛰기</a>
  <AppHeader />
  <main id="main">
    <!-- 주소에 맞는 화면이 여기에 그려짐 -->
    <RouterView />
  </main>
  <AppFooter />
  <AppToast />
  <AppModal />
</template>

<script setup>
import AppModal from './components/common/AppModal.vue';
import AppToast from './components/common/AppToast.vue';
import AppFooter from './layouts/AppFooter.vue';
import AppHeader from './layouts/AppHeader.vue';
</script>