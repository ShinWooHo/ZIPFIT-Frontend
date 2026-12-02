<template>
  <MySection id="me-alarm" title="새 공고 알림" desc="고른 지역·유형의 공고가 올라오면 알려 드려요.">
    <!-- 제목 오른쪽 스위치: 새 공고 알림 켜기·끄기 (실제 API) -->
    <template #head>
      <label class="switch">
        <input type="checkbox" :checked="setting.newNoticeYn" :disabled="!loaded || saving"
               aria-label="새 공고 알림 받기" @change="onSwitch('newNoticeYn', $event)">
      </label>
    </template>

    <!-- 불러오기 실패 / 불러오는 중 / 다 불러온 뒤 -->
    <p v-if="loadError" class="text-error" role="alert">{{ loadError }}</p>
    <p v-else-if="!loaded" class="mute">알림 설정을 불러오는 중이에요...</p>
    <template v-else>
      <!-- 켜져 있으면 받는 곳·관심 지역·유형, 꺼져 있으면 안내 문구 -->
      <div v-if="setting.newNoticeYn" class="stack">
        <div class="field">
          <span class="field__label">받는 곳</span>
          <p class="field__hint">알림은 가입한 이메일({{ setting.contact }})로 보내 드려요. 카카오톡은 준비 중이에요.</p>
        </div>

        <!-- 관심 지역·유형 (실제 API 38~40). 하나도 안 고르면 서버가 새 공고를 전부 보내요 -->
        <div class="callout callout--plain">
          <AppIcon name="info" />
          <div>관심 지역·유형을 고르면 그 공고만 알려 드려요. 하나도 안 고르면 모든 새 공고를 알려 드려요.</div>
        </div>
        <div class="field">
          <span class="field__label">관심 지역</span>
          <RegionPicker v-model="regions" />
        </div>
        <div class="field">
          <span class="field__label">관심 공급 유형</span>
          <div class="chips">
            <label v-for="t in SUPPLY_TYPES" :key="t" class="chip chip--sm">
              <input v-model="types" type="checkbox" :value="t"><span>{{ t }}</span>
            </label>
          </div>
        </div>
        <!-- 고른 걸 바꾸면 저장 버튼이 켜져요 -->
        <div class="interest-foot">
          <span v-if="dirty" class="mute">바꾼 내용이 아직 저장되지 않았어요</span>
          <button type="button" class="btn btn--primary" :disabled="!dirty || savingInterest" @click="saveInterests">
            {{ savingInterest ? '저장 중...' : '관심 조건 저장' }}
          </button>
        </div>
      </div>
      <p v-else class="mute">알림이 꺼져 있어요. 켜면 고른 지역·유형의 새 공고를 이메일로 알려 드려요.</p>

      <!-- 추천 공고 알림 (실제 API) -->
      <div class="rowline" style="margin-top:20px;padding-top:20px;border-top:1px solid var(--line-2)">
        <div>
          <b>추천 공고 알림</b>
          <p>내 조건에 맞는 공고를 골라 알려 드려요.</p>
        </div>
        <label class="switch">
          <input type="checkbox" :checked="setting.recommendYn" :disabled="saving"
                 aria-label="추천 공고 알림 받기" @change="onSwitch('recommendYn', $event)">
        </label>
      </div>
    </template>
  </MySection>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import RegionPicker from '../user/RegionPicker.vue'
import MySection from './MySection.vue'
import { SUPPLY_TYPES } from '../../constants/regions'
import { getInterests, getNotificationSetting, updateNotificationSetting } from '../../api/notification'
import { syncInterests, toSelection } from '../../utils/interest'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()

const emit = defineEmits(['loaded']) // 처음 불러오기가 끝나면 my 화면에 알려요 (?go= 이동을 그 뒤에 해요)

// 서버 값 (GET /users/me/notification-setting). 칸 이름을 서버와 똑같이 맞춰요
const setting = reactive({ newNoticeYn: false, recommendYn: false, contact: '', consentAt: null })
const loaded = ref(false)    // 처음 불러오기가 끝났는지
const loadError = ref('')
const saving = ref(false)    // 저장하는 동안 스위치를 잠깐 막아요
const agreedNow = ref(false) // 이번에 확인창에서 동의했는지 (켜면 서버가 동의 시각을 기록해요, #31)

// 관심 지역·유형 (API 38~40)
const interests = ref([])                        // 서버에 저장된 목록 [{ interestId, region, supplyType }]
const saved = ref({ regions: [], types: [] })    // 서버에 저장된 값을 화면 모양으로 바꾼 것 (바뀌었는지 비교용)
const regions = ref([])                          // 화면에서 고른 지역 (예: '서울', '경기 화성시', '강원 전체')
const types = ref([])                            // 화면에서 고른 공급 유형
const savingInterest = ref(false)

// 순서와 상관없이 같은 값들인지
const sameItems = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')
// 저장한 뒤로 고른 걸 바꿨는지 → 저장 버튼을 켤지 정해요
const dirty = computed(() => !sameItems(regions.value, saved.value.regions) || !sameItems(types.value, saved.value.types))

const NAMES = { newNoticeYn: '새 공고 알림', recommendYn: '추천 공고 알림' }

// 서버가 준 값으로 화면을 맞춰요
function apply(data) {
  setting.newNoticeYn = data?.newNoticeYn === true
  setting.recommendYn = data?.recommendYn === true
  setting.contact = data?.contact ?? ''
  setting.consentAt = data?.consentAt ?? null
}

// 서버의 관심 조건 목록으로 화면을 맞춰요
function applyInterests(list) {
  interests.value = list
  saved.value = toSelection(list)
  regions.value = [...saved.value.regions]
  types.value = [...saved.value.types]
}

// 처음 열 때 알림 설정과 관심 조건을 같이 불러오기
async function load() {
  try {
    const [settingRes, interestRes] = await Promise.all([getNotificationSetting(), getInterests()])
    apply(settingRes.data)
    applyInterests(interestRes.data ?? [])
    loaded.value = true
  } catch (err) {
    loadError.value = err.message || '알림 설정을 불러오지 못했어요.'
  } finally {
    emit('loaded')
  }
}

// 스위치를 누르면: 켜는데 수신 동의가 없으면 확인창부터, 아니면 바로 저장
function onSwitch(key, event) {
  const on = event.target.checked
  event.target.checked = setting[key] // 저장이 끝날 때까지는 원래 상태로 둬요
  if (on && !setting.consentAt && !agreedNow.value) {
    ui.openModal({
      title: '알림 수신 동의가 필요해요',
      body: '알림을 받으려면 알림 수신에 동의해야 해요. 동의하면 새 공고 소식을 이메일로 보내 드려요.',
      ok: '동의하고 켜기',
      onOk: () => {
        agreedNow.value = true
        save(key, true)
      },
    })
    return
  }
  save(key, on)
}

// PUT /users/me/notification-setting: 바꾼 칸 하나만 보내요 (안 보낸 칸은 서버가 그대로 둬요)
async function save(key, value) {
  saving.value = true
  try {
    const res = await updateNotificationSetting({ [key]: value })
    apply(res.data) // 서버가 저장한 값으로 다시 맞춰요
    ui.toast(`${NAMES[key]}을 ${value ? '켰어요' : '껐어요'}`)
  } catch (err) {
    ui.toast(err.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 'error')
  } finally {
    saving.value = false
  }
}

// 관심 조건 저장: 뺀 것은 삭제(40), 새로 고른 것은 등록(39)
async function saveInterests() {
  savingInterest.value = true
  try {
    applyInterests(await syncInterests({ regions: regions.value, types: types.value }, interests.value))
    ui.toast('관심 조건을 저장했어요')
  } catch (err) {
    ui.toast(err.message || '관심 조건을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 'error')
    // 중간에 실패하면 서버에 실제로 남은 목록만 다시 받아요 (화면에서 고른 건 그대로 둬서 다시 저장할 수 있게)
    try {
      const res = await getInterests()
      interests.value = res.data ?? []
      saved.value = toSelection(interests.value)
    } catch {
      // 다시 받기도 실패하면 그대로 둬요
    }
  } finally {
    savingInterest.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.interest-foot{display:flex;align-items:center;justify-content:flex-end;gap:12px;font-size:13.5px}
</style>