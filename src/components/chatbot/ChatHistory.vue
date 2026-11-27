<template>
  <!-- 이전 대화 목록 (API 19). 누르면 그 대화를 불러와서 이어서 물어볼 수 있어요 -->
  <section class="card hist" aria-labelledby="hist-title">
    <div class="hist__head">
      <h2 id="hist-title" class="card__title">이전 대화</h2>
      <button type="button" class="btn btn--soft btn--sm" :disabled="disabled" @click="emit('new')">
        <AppIcon name="plus" />새 대화
      </button>
    </div>

    <p v-if="loading" class="hist__msg mute">불러오는 중이에요</p>
    <div v-else-if="error" class="hist__msg">
      <span class="mute">{{ error }}</span>
      <button type="button" class="link-btn" @click="emit('reload')">다시 불러오기</button>
    </div>
    <p v-else-if="!sessions.length" class="hist__msg mute">아직 대화가 없어요. 질문하면 여기에 남아요.</p>

    <ul v-else class="hist__list">
      <li v-for="s in sessions" :key="s.sessionId" class="hist__item" :class="{ 'is-on': s.sessionId === activeId }">
        <button type="button" class="hist__open" :disabled="disabled"
                :aria-current="s.sessionId === activeId ? 'true' : undefined" @click="emit('open', s)">
          <AppIcon :name="s.conversationType === 'NOTICE' ? 'file' : 'help'" />
          <span class="hist__txt">
            <b>{{ titleOf(s) }}</b>
            <small>{{ s.lastMessage }}</small>
          </span>
          <time class="hist__at num" :datetime="s.lastMessageAt">{{ when(s.lastMessageAt) }}</time>
        </button>
        <button type="button" class="icon-btn hist__del" :disabled="disabled"
                :aria-label="`${titleOf(s)} 대화 지우기`" @click="emit('remove', s)">
          <AppIcon name="x" />
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import AppIcon from '../common/AppIcon.vue'
import { daysFromToday, monthDay } from '../../utils/format'

// sessions: 대화 목록 (19번 응답), activeId: 지금 화면에 열린 대화 번호
// disabled: 답을 기다리거나 동의창이 떠 있을 때 (그동안은 다른 대화로 못 옮겨요)
defineProps({
  sessions: { type: Array, required: true },
  activeId: { type: Number, default: null },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['open', 'remove', 'new', 'reload'])

// 공고 대화는 공고 이름, 입력 도움은 '입력 도움'
function titleOf(s) {
  if (s.conversationType !== 'NOTICE') return '입력 도움'
  return s.noticeTitle || `공고 ${s.noticeId}`
}

// 오늘 대화는 시각(15:20), 그 전은 날짜(11.25)
function when(iso) {
  if (!iso) return ''
  return iso.slice(0, 10) === daysFromToday(0) ? iso.slice(11, 16) : monthDay(iso.slice(0, 10))
}
</script>

<style scoped>
.hist{overflow:hidden}
.hist__head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid var(--line-2)}
.hist__msg{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:16px 20px;font-size:13.5px}
.hist__list{max-height:340px;overflow-y:auto}
.hist__item{display:flex;align-items:center;border-bottom:1px solid var(--line-2);transition:background .12s}
.hist__item:last-child{border-bottom:0}
.hist__item:hover{background:var(--n-25)}
.hist__item.is-on{background:var(--brand-50);box-shadow:inset 3px 0 0 var(--brand)}
.hist__open{display:flex;flex:1;align-items:flex-start;gap:10px;min-width:0;padding:12px 6px 12px 20px;border:0;background:none;text-align:left}
.hist__open:disabled{cursor:not-allowed;opacity:.6}
.hist__open>.ic{margin-top:3px;font-size:16px;color:var(--faint)}
.hist__item.is-on .hist__open>.ic{color:var(--brand)}
.hist__txt{flex:1;min-width:0}
.hist__txt b{display:block;overflow:hidden;font-size:14px;font-weight:700;color:var(--ink);text-overflow:ellipsis;white-space:nowrap}
.hist__txt small{display:block;overflow:hidden;margin-top:2px;font-size:12.5px;color:var(--mute);text-overflow:ellipsis;white-space:nowrap}
.hist__at{flex-shrink:0;margin-top:2px;font-size:12px;color:var(--faint)}
.hist__del{flex-shrink:0;width:30px;height:30px;margin-right:10px;font-size:15px}
.hist__del:disabled{opacity:.35;cursor:not-allowed}
</style>
