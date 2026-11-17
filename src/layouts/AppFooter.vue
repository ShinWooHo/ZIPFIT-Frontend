<template>
  <footer class="ft">
    <div class="container ft__in">
      <div class="ft__brand">
        <RouterLink class="logo" to="/" aria-label="집핏 홈">
          <!-- 머리말과 같은 로고 -->
          <svg class="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#5B47E0" />
            <path d="M8 15.5 16 8.5l8 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
            <path d="m11.2 19 3.3 3.3 6.3-6.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="logo__name">집핏</span>
        </RouterLink>
        <p>청년·신혼부부가 LH·SH 임대 공고에 신청할 수 있는지, 공고문 원문 근거와 함께 알려 드려요.</p>
      </div>

      <div>
        <h4>서비스</h4>
        <ul>
          <li><RouterLink to="/notices">공고 찾기</RouterLink></li>
          <li><RouterLink to="/chatbot">챗봇</RouterLink></li>
          <li><RouterLink to="/my">my (내 정보 · 추가 정보 · 알림)</RouterLink></li>
        </ul>
      </div>

      <div>
        <h4>꼭 알아 두세요</h4>
        <p>판정 결과는 참고용이에요. 최종 자격은 공고문과 공급 기관의 심사로 정해져요. 신청 전에 공고문 원문을 꼭 확인해 주세요.</p>
      </div>
    </div>

    <div class="ft__bar">
      <div class="container">
        <span>© 2026 ZIPFIT · 팀 프로젝트</span>
        <span>공고 출처: LH·SH 공고문</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.ft{border-top:1px solid var(--line);background:#fff;font-size:13.5px;color:var(--mute)}
.ft__in{display:grid;grid-template-columns:1.4fr 1fr 1.6fr;gap:40px;padding-top:48px;padding-bottom:40px}
.ft__brand p{max-width:300px;margin-top:14px;line-height:1.65}
.ft h4{margin-bottom:12px;font-size:13.5px;font-weight:800;color:var(--ink)}
.ft li+li{margin-top:8px}
.ft li a:hover{color:var(--ink)}
.ft__bar{border-top:1px solid var(--line-2)}
.ft__bar .container{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding-top:18px;padding-bottom:22px;font-size:12.5px}
/* 로고 (머리말의 스타일은 그 파일 안에서만 적용돼서 여기에도 둬요) */
.logo{display:inline-flex;align-items:center;gap:10px}
.logo__mark{width:30px;height:30px}
.logo__name{font-size:19px;font-weight:800;letter-spacing:-.02em;color:var(--ink)}

/* 화면 너비에 따라 */
@media (max-width:900px){ .ft__in{grid-template-columns:1fr 1fr} }
@media (max-width:640px){ .ft__in{grid-template-columns:minmax(0,1fr);gap:28px} }
</style>