<template>
    <div class="field">
        <label class="field__label" :for="id">{{ label }}<slot name="label-extra" /></label>
        <!-- 오른쪽에 버튼을 끼우면(append) 가로로 나란히, 비밀번호면 보기 버튼을 칸 안에 -->
        <div :class="{ 'input-row': $slots.append, pw: isPassword }">
            <input :id="id" v-model="model" class="input" :class="{ 'is-error': error }"
            :type="isPassword && show ? 'text' : type"
            :placeholder="placeholder"
            :disabled="disabled"
            :autocomplete="autocomplete"
            />

            <!-- 비밀번호 보기 / 숨기기 -->
            <button v-if="isPassword" type="button" class="icon-btn" :aria-label="show ? '비밀번호 숨기기' : '비밀번호 보기'" @click="show = !show">
                <AppIcon :name="show ? 'eye-off' : 'eye'" />
            </button>
            <!-- 입력칸 오른쪽에 버튼 등을 끼우는 자리 (예: 중복 확인) -->
            <slot name="append" />
        </div>
        <p v-if="error" class="field__msg is-error">{{ error }}</p>
        <p v-else-if="hint" class="field__msg is-ok">{{ hint }}</p>
        <p v-else-if="help" class="field__hint">{{ help }}</p>
    </div>   
</template>

<script setup>
import { computed, ref, useId } from 'vue'
import AppIcon from './AppIcon.vue'

// 부모가 넘겨주는 설정 값
const props = defineProps({
  label: String,                           // 칸 제목 (예: 이메일)
  type: { type: String, default: 'text' }, // text / password / email / date
  placeholder: String,                     // 칸 안의 안내 글자
  error: String,                           // 오류 문구 (빨간 글씨)
  hint: String,                            // 성공 문구 (초록 글씨, 오류가 없을 때)
  help: String,                            // 회색 안내 문구 (오류·성공이 없을 때)
  disabled: Boolean,                       // true면 입력 막기
  autocomplete: String,                    // 브라우저 자동 완성 종류 (username, current-password 등)
})

// 부모와 값을 주고받는 연결 (v-model)
const model = defineModel()

// 제목(label)을 누르면 입력칸에 커서가 가도록 둘을 같은 id로 이어요 (Vue 3.5의 useId)
const id = useId()

const isPassword = computed(() => props.type === 'password')
const show = ref(false) // 비밀번호를 글자로 보여 주는 중인지
</script>

<style scoped>
.field { 
    display: block; 
    margin-top: 16px; 
}

.label { 
    display: block; 
    font-weight: 600; 
    font-size: 14px; 
    margin-bottom: 6px; 
}

.row {
    display: flex;      /* 입력칸과 버튼을 가로로 나란히 */
    gap: 8px;
}

input {
  flex: 1;              /* 버튼을 뺀 남은 폭을 전부 차지 */
  min-width: 0;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
}

input:focus { 
    outline: none; 
    border-color: var(--brand);
}

input:disabled { 
    background: #f1f3f6; 
    color: var(--mute); 
    cursor: not-allowed;
}

input.invalid { 
    border-color: var(--no); 
}

.text-error,
.text-ok {
    margin-top: 4px;
}
</style>