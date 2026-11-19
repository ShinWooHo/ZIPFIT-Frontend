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

        <!-- 관심 지역·유형: 저장 API(38~40번)가 아직 없어서 화면만 있어요 (정적) -->
        <div class="callout callout--plain">
          <AppIcon name="info" />
          <div>관심 지역·유형 저장은 준비 중이에요. 지금은 골라도 저장되지 않아요.</div>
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
import { onMounted, reactive, ref } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import RegionPicker from '../user/RegionPicker.vue'
import MySection from './MySection.vue'
import { SUPPLY_TYPES } from '../../constants/regions'
import { getNotificationSetting, updateNotificationSetting } from '../../api/notification'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()

const emit = defineEmits(['loaded']) // 처음 불러오기가 끝나면 my 화면에 알려요 (?go= 이동을 그 뒤에 해요)

// 서버 값 (GET /users/me/notification-setting). 칸 이름을 서버와 똑같이 맞춰요
const setting = reactive({ newNoticeYn: false, recommendYn: false, contact: '', consentAt: null })
const loaded = ref(false)    // 처음 불러오기가 끝났는지
const loadError = ref('')
const saving = ref(false)    // 저장하는 동안 스위치를 잠깐 막아요
const agreedNow = ref(false) // 이번에 확인창에서 동의했는지 (켤 때 동의 시각 저장은 아직 백엔드에 없어요, docs/07)

// 관심 지역·유형: 저장 API가 아직 없어서 화면에서만 들고 있어요 (정적)
const regions = ref([])
const types = ref([])

const NAMES = { newNoticeYn: '새 공고 알림', recommendYn: '추천 공고 알림' }

// 서버가 준 값으로 화면을 맞춰요
function apply(data) {
  setting.newNoticeYn = data?.newNoticeYn === true
  setting.recommendYn = data?.recommendYn === true
  setting.contact = data?.contact ?? ''
  setting.consentAt = data?.consentAt ?? null
}

// 처음 열 때 알림 설정 불러오기
async function load() {
  try {
    const res = await getNotificationSetting()
    apply(res.data)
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
    ui.toast(err.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>