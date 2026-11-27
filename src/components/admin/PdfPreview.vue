<template>
  <!-- 검수 상세 오른쪽 공고문 보기.
       원본 PDF를 관리자에게 주는 API가 아직 없어서 쪽을 비슷하게 그린 예시예요 (docs/07 관리자 목업 3번).
       API가 생기면 .paper 대신 pdf.js로 그린 실제 쪽을 넣고, 위 쪽 넘기기 · 색칠 안내는 그대로 써요. -->
  <section id="pdfv" class="card pdfv" aria-label="공고문 원문">
    <div v-if="!notice.fileName" class="empty">
      <AppIcon name="file" /><b>공고문을 아직 받지 못했어요</b>내려받기에 성공하면 여기에서 원문과 나란히 볼 수 있어요.
    </div>
    <template v-else>
      <div class="pdfv__bar">
        <AppIcon name="file" />
        <span class="pdfv__name" :title="notice.fileName">{{ notice.fileName }}</span>
        <button type="button" class="icon-btn" aria-label="이전 쪽" :disabled="page <= 1" @click="go(-1)"><AppIcon name="chevron-left" /></button>
        <span class="num pdfv__pg"><b>{{ page }}</b> / {{ notice.pageCount }}쪽</span>
        <button type="button" class="icon-btn" aria-label="다음 쪽" :disabled="page >= notice.pageCount" @click="go(1)"><AppIcon name="chevron-right" /></button>
      </div>
      <p v-if="hint" class="pdfv__hl"><AppIcon :name="hint.icon" />{{ hint.text }}</p>
      <div class="pdfv__stage">
        <div class="paper">
          <template v-if="page === 1">
            <h3 class="paper__title">{{ notice.title }}</h3>
            <p class="paper__meta">{{ notice.source === 'SH' ? '서울주택도시공사' : '한국토지주택공사' }}<template v-if="notice.noticeNo"> 공고 제{{ notice.noticeNo }}호</template></p>
          </template>
          <h4>{{ PAGE_HEAD[page] || '4. 기타 안내' }}</h4>
          <!-- 이 쪽에 있는 근거 문장들. 고른 조건의 문장은 노란 색칠 -->
          <p v-for="r in quotes" :key="r.ruleId">
            <b v-if="r.segment !== '공통'">[{{ r.segment }}] </b>
            <mark v-if="r.ruleId === focusId">{{ r.quote }}</mark><template v-else>{{ r.quote }}</template>
          </p>
          <p>{{ FILLER[page % 3] }}</p>
          <div class="paper__lines"><i></i><i></i><i></i><i></i></div>
          <span class="paper__no">- {{ page }} -</span>
        </div>
      </div>
      <p class="pdfv__foot"><AppIcon name="lock" />원본 공고문은 관리자 검수용이에요. 사용자에게는 원문 링크만 보여 줘요.</p>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from '../common/AppIcon.vue'

// notice: 공고 (fileName · pageCount · rules), page: 보는 쪽 (v-model:page), focusId: 색칠할 조건 번호
const props = defineProps({
  notice: { type: Object, required: true },
  page: { type: Number, required: true },
  focusId: { type: Number, default: null },
})
const emit = defineEmits(['update:page'])

// 예시 그림용 쪽 제목 · 채움 문장 (실제 PDF가 나오면 지워요)
const PAGE_HEAD = { 1: '1. 공급 개요', 2: '1-1. 공급 대상 주택', 3: '2. 신청자격', 4: '2-1. 무주택 요건', 5: '2-2. 소득 기준', 6: '2-3. 자산 기준', 7: '2-4. 자동차 기준', 8: '3. 신청 방법 및 일정', 9: '3-1. 거주 · 근무 요건' }
const FILLER = [
  '※ 신청자격은 입주자모집공고일을 기준으로 판단합니다.',
  '※ 세대구성원 전원의 자격을 함께 확인하며, 자격이 없는 것으로 확인되면 계약이 취소될 수 있습니다.',
  '※ 금액 단위는 따로 적지 않으면 천원입니다.',
]

function go(d) {
  emit('update:page', Math.min(props.notice.pageCount, Math.max(1, props.page + d)))
}

// 이 쪽에 있는 근거 문장 (이 쪽에 없다고 나온 문장은 빼요)
const quotes = computed(() => props.notice.rules.filter((r) => r.quotePage === props.page && r.quote && !r.quoteMissing))

// 위쪽 안내 한 줄: 고른 조건이 이 쪽에 있을 때만
const hint = computed(() => {
  const r = props.notice.rules.find((x) => x.ruleId === props.focusId)
  if (!r || r.quotePage !== props.page) return null
  if (r.quoteMissing) return { icon: 'search', text: 'AI가 준 문장은 이 쪽에 없어요. 이 쪽에서 비슷한 문장을 찾아 주세요.' }
  if (r.quote) return { icon: 'eye', text: `‘${r.label}’ 근거 문장에 색을 칠했어요.` }
  return null
})
</script>