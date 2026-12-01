<template>
  <!-- 검수 상세 오른쪽 공고문 보기 (관리자 전용 GET /admin/notices/{noticeId}/pdf).
       브라우저의 PDF 뷰어로 원문을 그대로 보여 주고, 왼쪽 'N쪽 보기'를 누르면 그 쪽을 열어요 -->
  <section id="pdfv" class="card pdfv" aria-label="공고문 원문">
    <p v-if="loading" class="empty">공고문을 불러오는 중이에요</p>
    <div v-else-if="!url" class="empty">
      <AppIcon name="file" /><b>공고문 PDF를 불러오지 못했어요</b>서버에 공고문 파일이 없거나 잠시 연결이 안 돼요. 위쪽 버튼으로 기관 사이트에서 원문을 볼 수 있어요.
    </div>
    <template v-else>
      <div class="pdfv__bar">
        <AppIcon name="file" />
        <span class="pdfv__name" :title="notice.title">{{ notice.title }}</span>
        <span class="num pdfv__pg"><b>{{ page }}</b>쪽</span>
        <a class="btn btn--ghost btn--sm" :href="url" target="_blank" rel="noopener">새 창</a>
      </div>
      <!-- PDF 안에는 색을 칠할 수 없어서, 고른 조건의 근거 문장을 위에 보여 줘요 (Ctrl+F로 찾기 쉽게) -->
      <p v-if="hint" class="pdfv__hl"><AppIcon name="eye" />{{ hint }}</p>
      <!-- 쪽이 바뀌면 key가 바뀌어서 iframe을 새로 열어요. 주소 끝 #page=N이 그 쪽을 열게 해요 -->
      <iframe :key="page" class="pdfv__frame" :src="`${url}#page=${page}`" :title="`공고문 ${page}쪽`"></iframe>
      <p class="pdfv__foot"><AppIcon name="lock" />원본 공고문은 관리자 검수용이에요. 사용자에게는 원문 링크만 보여 줘요.</p>
    </template>
  </section>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import { getNoticePdf } from '../../api/admin'

// notice: 공고 (noticeId · title · rules), page: 보는 쪽 (v-model:page), focusId: 고른 조건 번호
const props = defineProps({
  notice: { type: Object, required: true },
  page: { type: Number, required: true },
  focusId: { type: Number, default: null },
})
// ready: PDF를 불러왔는지 (검수 화면이 'N쪽 보기' 버튼을 보여 줄지 정해요)
const emit = defineEmits(['update:page', 'ready'])

const url = ref('')       // 브라우저 안에서만 쓰는 PDF 주소 (blob:...)
const loading = ref(true)

// 받은 PDF를 브라우저 안 주소로 바꿔요. 다른 공고로 넘어가면 이전 주소는 지워서 메모리를 비워요
async function load(noticeId) {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
  loading.value = true
  try {
    const blob = await getNoticePdf(noticeId)
    if (props.notice.noticeId !== noticeId) return // 기다리는 사이 다른 공고로 넘어갔으면 버려요
    url.value = URL.createObjectURL(blob)
  } catch {
    url.value = ''
  } finally {
    loading.value = false
    emit('ready', !!url.value)
  }
}
watch(() => props.notice.noticeId, load, { immediate: true })
onUnmounted(() => { if (url.value) URL.revokeObjectURL(url.value) })

// 위쪽 안내 한 줄: 고른 조건이 지금 쪽에 있을 때 그 근거 문장
const hint = computed(() => {
  const r = props.notice.rules.find((x) => x.ruleId === props.focusId)
  if (!r || r.quotePage !== props.page || !r.quote) return ''
  return `‘${r.label}’ 근거: “${r.quote}”`
})
</script>

<style scoped>
.pdfv__frame{display:block;width:100%;height:calc(100vh - var(--hd-h) - 170px);min-height:520px;border:0;background:var(--n-200)}
@media (max-width:1100px){ .pdfv__frame{height:70vh} }
</style>