<template>
  <div class="rp">
    <div class="rp__body">
      <div>
        <p class="rp__g">특별시 · 광역시</p>
        <div class="chips">
          <button v-for="m in METROS" :key="m" type="button" class="chip-btn chip-btn--sm"
                  :class="{ 'is-on': has(m) }" :aria-pressed="has(m)" @click="toggle(m)">{{ m }}</button>
        </div>
      </div>
      <div>
        <p class="rp__g">도 <small>눌러서 시를 고르세요</small></p>
        <div class="chips">
          <button v-for="p in PROVINCE_NAMES" :key="p" type="button" class="chip-btn chip-btn--sm"
                  :class="{ 'is-on': countIn(p) > 0 }" :aria-expanded="open === p" @click="open = open === p ? null : p">
            {{ p }}<span v-if="countIn(p)" class="num">{{ has(p + ' 전체') ? '전체' : countIn(p) }}</span><AppIcon name="chevron-right" />
          </button>
        </div>
      </div>
      <!-- 도를 누르면 그 도의 시가 펼쳐져요 (군은 빼고 시만) -->
      <div v-if="open" class="rp__cities">
        <h5>{{ open }}에서 고르기</h5>
        <div class="chips">
          <button type="button" class="chip-btn chip-btn--sm" :class="{ 'is-on': has(open + ' 전체') }"
                  @click="toggle(open + ' 전체')">전체</button>
          <button v-for="c in PROVINCES[open]" :key="c" type="button" class="chip-btn chip-btn--sm"
                  :class="{ 'is-on': has(open + ' ' + c) }" @click="toggle(open + ' ' + c)">{{ c }}</button>
        </div>
      </div>
    </div>
    <div class="rp__sum"><b>고른 지역</b><span>{{ selected.length ? selected.join(', ') : '아직 없어요' }}</span></div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import { METROS, PROVINCES } from '../../constants/regions'

// 고른 지역 목록 (예: ['서울', '경기 화성시', '강원 전체']) - 부모와 v-model로 주고받아요
const selected = defineModel({ type: Array, default: () => [] })

const PROVINCE_NAMES = Object.keys(PROVINCES)
const open = ref(null) // 지금 펼친 도

const has = (v) => selected.value.includes(v)
// 그 도에서 고른 개수
const countIn = (p) => selected.value.filter((v) => v.startsWith(p + ' ')).length

// 누르면 넣거나 빼요.
// '경기 전체'를 고르면 경기의 시들은 지우고, 시를 고르면 '경기 전체'를 지워요
function toggle(v) {
  if (has(v)) {
    selected.value = selected.value.filter((x) => x !== v)
    return
  }
  const [p, c] = v.split(' ')
  let next = selected.value
  if (c) next = next.filter((x) => !(x.startsWith(p + ' ') && (c === '전체' || x === p + ' 전체')))
  selected.value = [...next, v]
}
</script>

<style scoped>
.rp{border:1px solid var(--line);border-radius:12px;background:#fff}
.rp__body{padding:16px;display:flex;flex-direction:column;gap:14px}
.rp__g{font-size:12.5px;font-weight:800;color:var(--mute)}
.rp__g small{margin-left:6px;font-weight:500}
.rp__g + .chips{margin-top:8px}
.rp__cities{padding:14px;border-radius:10px;background:var(--n-25);border:1px solid var(--line-2)}
.rp__cities h5{margin:0 0 10px;font-size:13px;font-weight:800;color:var(--ink)}
.rp__sum{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line-2);background:var(--n-25);border-radius:0 0 12px 12px;font-size:13.5px;color:var(--sub)}
.rp__sum b{flex-shrink:0;color:var(--ink)}
.chip-btn .num{margin-left:2px;font-weight:800}
</style>