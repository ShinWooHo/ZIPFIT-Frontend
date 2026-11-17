// v-reveal: 화면에 들어오면 아래에서 올라오며 나타나요 (v4 홈 애니메이션)
// 사용: <div v-reveal>   또는   <div v-reveal="0.1">  (숫자 = 늦게 시작할 초, 카드를 차례로 올릴 때)
// - 30% 이상 보여야 올라와요 (큰 화면에서 카드 윗부분만 살짝 걸쳤을 때 미리 나타나지 않게)
// - 화면 '아래'로 다시 나가면 숨겨서, 스크롤을 올렸다 내리면 또 올라와요
// - 위로 지나간 건 그대로 둬요 (스크롤을 올릴 때 깜빡이지 않게)
// 움직임 자체는 style.css의 .reveal / .is-in 이 해요

let observer = null

// 화면에 보이는지 지켜보는 도구를 하나만 만들어서 같이 써요
function getObserver() {
    if (!observer) {
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) entry.target.classList.add('is-in')
                else if (entry.boundingClientRect.top > 0) entry.target.classList.remove('is-in')
            })
        }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' })
    }
    return observer
}

export default {
    // 태그가 화면에 붙을 때
    mounted(el, binding) {
        el.classList.add('reveal')
        el.style.setProperty('--d', (binding.value || 0) + 's')
        // 아주 오래된 브라우저는 지켜보는 도구가 없어서 그냥 바로 보여 줘요
        if (!('IntersectionObserver' in window)) {
            el.classList.add('is-in')
            return
        }
        getObserver().observe(el)
    },
    // 태그가 화면에서 빠질 때 (다른 화면으로 이동 등) 지켜보기를 멈춰요
    unmounted(el) {
        if (observer) observer.unobserve(el)
    },
}