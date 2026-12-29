# SVG와 JavaScript로 구현하는 클릭, 드래그, 강조 표시

서버 룸 토폴로지 맵, 극장 좌석 예약 화면, 간단한 온라인 포스터 편집기처럼 사용자와 상호작용하는 그래픽을 만들어야 할 때가 있습니다. 이럴 때 많은 개발자가 먼저 Canvas를 떠올리거나 Fabric.js, Konva 같은 그래픽 라이브러리를 도입합니다.

하지만 요구 사항이 요소의 클릭, 드래그, 강조 표시 수준이라면 순수 JavaScript와 기본 SVG만으로도 충분히 해결됩니다. SVG는 본질적으로 DOM 노드이기 때문에 무거운 의존성을 추가하거나 별도의 렌더링 컨텍스트를 관리할 필요가 없습니다. 이 글에서는 처음부터 가벼운 대화형 SVG 엔진을 구성하는 핵심 원리를 단계별로 정리합니다.

## SVG를 인라인 DOM으로 다루기

SVG는 `<img src="logo.svg" />`처럼 이미지 태그로 불러오는 방식에 익숙한 편입니다. 그러나 이 방식으로는 브라우저가 SVG를 닫힌 그래픽 블록으로 취급하기 때문에 내부 요소에 접근하거나 개별 경로에 클릭 이벤트를 연결할 수 없습니다.

상호작용이 필요하다면 SVG 코드를 HTML에 인라인으로 직접 삽입해야 합니다.

```html
<div id="editor">
  <svg viewBox="0 0 800 600">
    <circle cx="100" cy="100" r="50" fill="red" />
    <path d="M..." fill="blue" />
  </svg>
</div>
```

이렇게 DOM 트리에 포함하면 `<circle>`이나 `<path>`도 일반 `<div>`, `<button>`과 동일하게 다룰 수 있습니다. `document.querySelector('circle')`으로 노드를 찾고, `addEventListener`로 이벤트를 연결하고, CSS hover 스타일까지 적용됩니다. 모든 SVG 상호작용은 이 구조에서 출발합니다.

## 요소별 고유 식별자 부여하기

디자이너가 Figma에서 내보낸 복잡한 SVG를 받아 보면 수백 개의 경로가 얽혀 있으면서도 `id`가 아예 없거나 `Rectangle_12_copy`처럼 관리하기 어려운 이름이 붙어 있는 경우가 많습니다. 편집기를 만들 때 사용자가 정확히 어떤 요소를 클릭했는지 구분하려면 고유한 식별자가 필요합니다.

컨테이너에 SVG를 렌더링하기 전에 간단한 스크립트로 `path`, `rect`, `circle`, `ellipse`, `polygon`, `line` 같은 실제 시각 태그를 순회하며 `data-editor-id` 같은 고유 속성을 부여해 두면 이후 상태 관리가 훨씬 수월해집니다.

![data-editor-id로 SVG 요소에 고유 식별자를 자동으로 부여하는 예시](/content/images/interaction-code.png)

> 주의할 점: `<defs>`, `<clipPath>`, `<mask>` 내부 요소는 렌더링 정의용이므로 식별자를 붙이거나 직접 조작하지 않습니다. `<g>` 그룹 태그 역시 복잡한 `transform`이 걸려 있는 경우가 많고, 드래그할 때 그룹 전체를 함께 이동해야 하므로 별도로 구분해 처리합니다.

## 클릭 선택 시 버블링과 히트 영역 처리하기

SVG 요소는 DOM 노드이기 때문에 클릭 이벤트 바인딩 자체는 단순합니다.

```javascript
element.addEventListener('pointerdown', (e) => {
  console.log('선택되었습니다!', e.target);
});
```

다만 실제로 붙여 보면 두 가지 문제를 금방 마주하게 됩니다.

첫째는 이벤트 버블링입니다. 특정 `<path>`를 클릭하면 이벤트가 상위 `<g>`를 거쳐 가장 바깥쪽 `<svg>`까지 전파됩니다. 보통 빈 공간을 클릭했을 때 선택을 해제하려고 `<svg>`에 이벤트를 연결해 두는데, `e.stopPropagation()`으로 버블링을 막지 않으면 요소를 클릭하는 순간 선택 해제 로직까지 함께 실행되어 선택이 곧바로 풀려 버립니다.

둘째는 가는 선의 클릭 영역입니다. `stroke-width="1"`인 선은 마우스로 정확히 짚어 클릭하기가 까다롭습니다. 이럴 때는 같은 경로 위에 투명하고(`stroke="transparent"`) 두꺼운(예: `stroke-width="20"`) 고스트 경로(ghost path)를 겹쳐 놓으면 시각적인 형태를 해치지 않으면서 클릭 영역만 넓힐 수 있습니다.

![이벤트 버블링 차단과 투명 히트 영역을 포함한 SVG 상호작용 구조](/content/images/svg-interaction.png)

## 드래그 구현과 좌표계 변환

드래그 흐름 자체는 익숙합니다. `pointerdown`에서 시작 좌표를 기록하고, `pointermove`에서 이동량(delta)을 계산하며, `pointerup`에서 종료합니다.

문제는 화면 좌표계와 SVG 내부 좌표계가 다르다는 점입니다. 마우스가 화면에서 움직인 픽셀 이동량(Screen Coordinate)을 SVG 요소의 `x`, `y` 속성에 그대로 더하면 요소가 엉뚱한 위치로 튀거나 화면 밖으로 밀려나기 쉽습니다. SVG에는 자체 `viewBox`가 있고, 페이지 자체가 확대되어 있을 수도 있으며, 요소가 `transform: scale(0.5)`가 적용된 여러 `<g>` 그룹 안에 중첩되어 있을 수도 있기 때문입니다.

이때 필요한 API가 `getScreenCTM()`입니다. Current Transform Matrix의 약자로, 요소와 화면 사이의 좌표 변환 행렬을 반환합니다. 이 행렬을 이용하면 화면상의 이동량을 SVG 내부 좌표계의 이동량으로 정확히 환산할 수 있습니다.

```javascript
// 현재 요소의 변환 행렬 가져오기
const ctm = element.getScreenCTM();
// 화면 차이를 실제 SVG 좌표 차이로 변환
const svgDx = screenDx / ctm.a;
const svgDy = screenDy / ctm.d;
```

[SVGDO](/ko)의 드래그 엔진도 이 행렬 계산을 중심으로 동작합니다. 변환 행렬만 정확히 적용하면 캔버스가 확대되어 있거나 요소가 여러 그룹 안에 중첩되어 있어도 포인터를 자연스럽게 따라옵니다.

## 선택 강조 표시와 경계 상자

요소가 선택되었을 때는 사용자가 바로 인지할 수 있는 시각적 피드백이 필요합니다.

![경계 상자 오버레이를 활용한 SVG 선택 및 강조 표시 예시](/content/images/clean-highlight-demo.png)

가장 단순한 방법은 요소의 `stroke` 색상을 파란색으로 직접 바꾸는 것이지만, 원래 색상을 덮어쓰게 되어 선택을 해제할 때 복원할 색상을 따로 저장해 두어야 합니다.

보다 깔끔한 방식은 원본을 건드리지 않고 경계 상자(Bounding Box)를 그리는 것입니다. `getBoundingClientRect()`로 요소의 영역을 계산한 뒤, 채우기는 없고 파란색 테두리만 있는 `<rect>`를 원본 위에 동적으로 덧그립니다. 이 경계 상자의 네 모서리에 작은 점을 추가하면 일반적인 크기 조정 핸들(resize handles)로도 확장할 수 있습니다.

## 정리

클릭 선택, 드래그, 강조 표시까지 모두 기본 DOM API와 좌표 변환 행렬만으로 구현했습니다. 무거운 타사 라이브러리 없이도 SVG의 동작 원리를 정확히 이해하면 브라우저 안에서 동작하는 가벼운 벡터 편집기를 직접 만들 수 있습니다.

---

### 관련 가이드

- [SVG 스트로크 애니메이션 및 패스 모핑](/resources/svg-advanced-animation)
- [SVG 필터 및 시각 효과 가이드](/resources/svg-filters-and-effects)
