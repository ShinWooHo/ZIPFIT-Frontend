<template>
    <div class="field">
        <span class="label">혼인 여부 <em class="required">*</em></span>
        <div class="seg">
            <button 
                v-for="opt in options"
                :key="opt.value"
                type="button"
                :class="{ on: status === opt.value }"
                @click="status = opt.value"
            >
                {{ opt.label }}
        </button>
        </div>
        <p class="text-mute hint">신혼부부 공고 자격을 판정할 때 써요.</p>
    </div>
    
    <div class="field">
        <span class="label">혼인일</span>
        <input v-model="date" type="date" :disabled="status !== 'MARRIED'" />
        <p class="text-mute hint">
            {{ status === 'MARRIED' ? '혼인신고일을 입력해 주세요.' : "'기혼'을 선택하면 입력할 수 있어요." }}
        </p>
    </div>
</template>

<script setup>
import { watch } from 'vue';

// 부모와 연결되는 값 2개
const status = defineModel('status') // 혼인여부: 'SINGLE' / 'ENGAGED' / 'MARRIED'
const date = defineModel('date')    // 혼인일: '2026-11-07'

// 버튼 3개 (value는 백엔드 enum 이름과 같게)
const options = [
    { value: 'SINGLE', label: '미혼'},
    { value: 'ENGAGED', label: '예비 신혼부부'},
    { value: 'MARRIED', label: '기혼'}, 
]

// 기혼이 아닌 걸로 바꾸면 입력했던 혼인일 지움
watch(status, (newStatus) => {
    if (newStatus != 'MARRIED') date.value = ''
})
</script>

<style scoped>
.field { 
    margin-top: 16px; 
}

.label { 
    display: block; 
    font-weight: 600; 
    font-size: 14px; 
    margin-bottom: 6px; 
}

.required { 
    color: var(--no); 
    font-style: normal; 
}

.seg {
  display: grid;
  grid-template-columns: repeat(3, 1fr);   /* 3칸 똑같이 */
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
}

.seg button {
  border: 0;
  border-right: 1px solid var(--line);
  background: #fff;
  padding: 10px 4px;
  color: var(--sub);
}

.seg button:last-child { 
    border-right: 0; 
}

.seg button.on { 
    background: var(--blue-light); 
    color: var(--blue); 
    font-weight: 700; 
}

input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
}

input:disabled { 
    background: #f1f3f6; 
    color: var(--mute); 
    cursor: not-allowed; 
}

.hint { 
    margin-top: 4px; 
}
</style>