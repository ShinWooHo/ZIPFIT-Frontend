<template>
    <label class="field">
        <span class="label">{{ label }}<slot name="label-extra"/></span>
        <div class="row">
            <input
                v-model="model"
                :type="type"
                :placeholder="placeholder"
                :disabled="disabled"
                :class="{ invalid: error }"
            />
            <!-- 입력칸 오른쪽에 버튼 등을 끼우는 자리 (예: 중복 확인) -->
            <slot name="append" />
        </div>
        <p v-if="error" class="text-error">{{ error }}</p>
        <p v-else-if="hint" class="text-ok">{{ hint }}</p>
    </label>    
</template>

<script setup>
// 부모가 넘겨주는 설정 값(props)
defineProps({
    label: String,                          // 칸 제목 (예: 이메일)
    type: { type: String, default: 'text'}, // text / password / email / date
    placeholder: String,                    // 칸 안의 안내 글자
    error: String,                          // 오류 문구(있으면 빨간 글씨로 표시)
    hint: String,                           // 성공 안내 문구(오류가 없을 때 초록 글씨로 표시)
    disabled: Boolean                       // true면 입력 막기
})

// 부모와 값을 주고받는 연결 (v-model)
const model = defineModel()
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
    border-color: var(--blue); 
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