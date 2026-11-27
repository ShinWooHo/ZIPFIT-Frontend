<template>
  <div class="page">
    <div class="container">
      <RouterLink class="back" to="/notices"><AppIcon name="arrow-left" />공고 목록</RouterLink>

      <!-- 불러오는 중 / 없는 공고·오류 / 상세 -->
      <p v-if="!loaded" class="mute">공고를 불러오는 중이에요...</p>
      <div v-else-if="loadError" class="card">
        <div class="empty">
          <AppIcon name="search" />
          <b>{{ loadError }}</b>주소가 바뀌었거나 내려간 공고일 수 있어요.<br>
          <RouterLink class="btn btn--secondary btn--sm" to="/notices">공고 목록으로</RouterLink>
        </div>
      </div>
      <template v-else>
        <!-- 머리말: 태그·제목·기관, 공고 원문 링크, 핵심 정보 4칸 -->
        <section class="card dh">
          <div class="dh__top">
            <div>
              <div class="dh__tags">
                <NoticeTags :notice="n" />
                <span class="tag tag--line">{{ n.status || '접수 상태 미정' }}</span>
                <DdayBadge v-if="n.applyEndDate" :end="n.applyEndDate" />
              </div>
              <h1 class="dh__title">{{ n.title }}</h1>
              <!-- 공고번호는 있을 때만 (SH 공고는 API가 없어서 공고번호가 없어요) -->
            </div>
            <div class="dh__act">
              <!-- 원본 공고문 파일(PDF)은 관리자 검수용이라 주지 않아요. 기관의 공고 페이지 링크만 줘요 (기획안 7장 '공고문 출처 링크') -->
              <a v-if="n.detailUrl" class="btn btn--secondary btn--sm" :href="n.detailUrl" target="_blank" rel="noopener noreferrer"><AppIcon name="external" />공고 원문 보기</a>
            </div>
          </div>
          <dl class="dh__meta">
            <div><AppIcon name="calendar" /><div><dt>신청 기간</dt><dd class="num">{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '미정' }}</dd></div></div>
            <div><AppIcon name="building" /><div><dt>공급 호수</dt><dd class="num">{{ n.supplyCount == null ? '공고 원문 참고' : n.supplyCount.toLocaleString('ko-KR') + '호' }}</dd></div></div>
            <div><AppIcon name="send" /><div><dt>신청 방법</dt><dd>{{ n.applyMethod || '공고 원문 참고' }}</dd></div></div>
            <div><AppIcon name="pin" /><div><dt>공급 위치</dt><dd>{{ placeText }}</dd></div></div>
          </dl>
        </section>

        <div class="cols">
          <div class="stack">
            <!-- 신청 조건: 공고문에서 뽑은 조건과 원문 문장·쪽수 -->
            <section class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">신청 조건</h2>
                </div>
              </div>
              <div class="empty">
                <AppIcon name="clock" />
                <b>신청 조건은 공고 원문을 확인해 주세요.</b>
              </div>
            </section>

            <!-- 일정 -->
            <section class="card">
              <div class="card__head"><h2 class="card__title">일정</h2></div>
              <dl class="sched">
                <div><dt>모집공고일</dt><dd class="num">{{ fullDate(n.noticeDate) }}</dd></div>
                <div><dt>신청 기간</dt><dd class="num">{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '미정' }}</dd></div>
              </dl>
            </section>

            <!-- 공급 정보: 주택형별 호수와 위치 -->
            <section v-if="n.supplyUnits?.length" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">공급 정보</h2>
                  <p class="card__desc">주택형별 공급 호수와 위치예요. 임대료는 공고 원문에서 확인해 주세요.</p>
                </div>
              </div>
              <table class="utable">
                <thead><tr><th>주택형</th><th>공급 호수</th><th>위치</th></tr></thead>
                <tbody>
                  <tr v-for="(u, i) in n.supplyUnits" :key="i">
                    <td>{{ u.houseType }}</td>
                    <td class="num">{{ u.count == null ? '—' : u.count.toLocaleString('ko-KR') + '호' }}</td>
                    <td>{{ u.place }}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          <aside class="cols__side">
            <!-- 내 판정: 판정 API(16번)를 확인한 뒤에 채워요. 지금은 추가 정보를 넣었는지만 실제 값 -->
            <section class="card">
              <div class="card__head"><h2 class="card__title">내 판정</h2></div>
              <div class="vc__lock">
                <template v-if="!hasProfile">
                  <AppIcon name="list-check" />
                  <b>추가 정보가 필요해요</b>
                  <p>소득·자산 같은 8가지를 넣으면 판정해 드려요.</p>
                  <RouterLink class="btn btn--primary btn--sm" to="/my?go=me-profile">my에서 입력하기</RouterLink>
                </template>
                <template v-else>
                  <AppIcon name="clock" />
                  <b>판정 결과를 준비하고 있어요</b>
                  <p>조건마다 충족 여부와 이유를 곧 보여 드릴게요.</p>
                </template>
              </div>
              <div class="vc__foot">
                <a v-if="n.detailUrl" class="btn btn--primary btn--block" :href="n.detailUrl" target="_blank" rel="noopener noreferrer">신청 사이트 열기<AppIcon name="external" /></a>
                <p class="vc__note">{{ n.applyStartDate && !started ? `${monthDay(n.applyStartDate)}부터 신청할 수 있어요. ` : '' }}판정 결과는 참고용이에요. 최종 자격은 공고문과 기관 심사로 정해져요.</p>
              </div>
            </section>

            <!-- 챗봇: 누르면 이 공고의 '공고 질문' 탭으로 열려요 -->
            <div class="card tip">
              <span class="tip__ic"><AppIcon name="bot" /></span>
              <div>
                <b>조건이 헷갈리나요?</b>
                <p>이 공고문을 근거로 챗봇이 답해 드려요.</p>
                <RouterLink class="btn btn--soft btn--sm" :to="`/chatbot?notice=${n.noticeId}`">챗봇에게 묻기</RouterLink>
              </div>
            </div>
          </aside>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import DdayBadge from '../../components/notice/DdayBadge.vue'
import NoticeTags from '../../components/notice/NoticeTags.vue'
import { getNotice } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { daysLeft, monthDay, period } from '../../utils/format'

const route = useRoute()

const n = ref(null)
const loaded = ref(false)     // 공고와 추가 정보를 다 확인했는지
const loadError = ref('')
const hasProfile = ref(false) // 추가 정보를 저장했는지 (실제 API로 확인)

// 접수가 시작됐는지 (시작일이 오늘이거나 지났으면)
const started = computed(() => n.value.applyStartDate && daysLeft(n.value.applyStartDate) <= 0)


// 공급 위치: 첫 위치 + '외 N곳' (같은 위치는 한 번만 세요)
const placeText = computed(() => {
  const places = [...new Set((n.value.supplyUnits ?? []).map((u) => u.place).filter(Boolean))]
  if (!places.length) return n.value.region || '공고 원문 참고'
  return places.length > 1 ? `${places[0]} 외 ${places.length - 1}곳` : places[0]
})

// 'YYYY-MM-DD' → 'YYYY.MM.DD'
const fullDate = (s) => s?.replaceAll('-', '.') || '미정'

watch(() => route.params.id, async (id, _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  loaded.value = false
  loadError.value = ''
  try {
    const [{ data }, profile] = await Promise.all([getNotice(id), getProfile().catch(() => null)])
    if (!current) return
    const supplyUnits = (data.supplies ?? []).map((unit) => ({
      houseType: unit.houseType,
      count: unit.supplyCount,
      place: unit.location,
    }))
    n.value = {
      ...data,
      noticeDate: data.postDate?.slice(0, 10),
      applyStartDate: data.applyStartDate?.slice(0, 10),
      applyEndDate: data.applyEndDate?.slice(0, 10),
      supplyUnits,
      supplyCount: supplyUnits.length && supplyUnits.every((unit) => unit.count != null)
        ? supplyUnits.reduce((total, unit) => total + unit.count, 0) : null,
    }
    hasProfile.value = !!profile?.data
  } catch (error) {
    if (current) loadError.value = error.message || '공고를 불러오지 못했어요.'
  } finally {
    if (current) loaded.value = true
  }
}, { immediate: true })
</script>
