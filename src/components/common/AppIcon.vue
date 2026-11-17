<template>
    <!-- v-html: icon.js에 적어 둔 그림 조각을 svg안에 넣어줌 --> 
    <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" v-html="ICONS[name] || ''"></svg>    
</template>

<script setup>
import { ICONS } from './icon';

// 아이콘 이름 (예: check, x, bell)
// 크기는 글자 크기(font-size)를 따른다. style.css의 .ic가 1em으로 맞춰 둠
defineProps({
    name: { type: String, required: true },
})
</script>
