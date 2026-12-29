# SVG 기초부터 실전까지: 코드로 이해하는 벡터 그래픽 가이드

*프론트엔드 실무에서 바로 활용할 수 있는 SVG의 핵심 원리와 예제를 정리했습니다.*

프론트엔드 개발자나 코드를 함께 다루는 디자이너라면 SVG(Scalable Vector Graphics)에 양가적인 감정을 느끼기 쉽습니다.
어떤 해상도에서도 선명하고 용량이 가벼우며, CSS와 JavaScript로 속성을 직접 제어할 수 있다는 점은 분명 큰 장점입니다.
다만 디자인 툴에서 내보낸 SVG 파일을 열었을 때 화면을 가득 채운 `<path d="M... C... Z">` 문자열을 마주하면 구조가 한눈에 들어오지 않아 수정을 망설이게 됩니다.

<div align="center">
  <img src="/content/images/angry-typing.gif" alt="복잡한 SVG 코드 때문에 고민하는 모습" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

이 글에서는 기본 도형부터 경로 명령어, 좌표계, 재사용, 필터, 네이티브 애니메이션까지 실제 코드와 브라우저 렌더링 결과를 함께 보며 단계별로 정리합니다.

## 1. SVG란 무엇이며, 왜 PNG 대신 사용할까?

SVG는 특별한 바이너리 포맷이 아닌 XML 기반의 텍스트 파일입니다.
HTML과 마찬가지로 일반 텍스트 편집기에서 열 수 있고, 태그와 속성으로 그래픽을 정의합니다.

PNG 같은 비트맵 이미지는 픽셀 단위로 정보를 저장하기 때문에 화면을 확대하면 계단 현상과 흐림이 눈에 띕니다.
반면 SVG는 벡터 이미지로, "좌표 `(10, 10)`에 반지름 `5`인 원을 그린다"처럼 기하학적 수식과 명령어를 기록합니다. 브라우저가 현재 확대 비율에 맞춰 매번 다시 렌더링하므로 크기를 아무리 키워도 경계선이 선명하게 유지됩니다.

간단한 예제부터 살펴보겠습니다.

### 1.1 첫 번째 SVG 캔버스 만들기

먼저 가장 기본적인 `<svg>` 요소를 작성해 빈 캔버스를 만듭니다.

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!-- 여기에 그림을 그립니다 -->
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;"></svg>

이제 이 영역 안에 도형 태그를 하나씩 채워 넣으면 그래픽이 그려집니다.

---

## 2. 기본 도형 그리기

SVG는 자주 쓰는 기하학 도형을 위한 전용 태그를 기본 제공합니다.

### 2.1 직사각형 `<rect>`

`<rect>` 태그는 직사각형을 그릴 때 사용하며, 다음 속성을 지정합니다.
- `x`, `y`: 왼쪽 상단 모서리의 좌표 (SVG 기본 원점 `(0, 0)`은 왼쪽 상단입니다)
- `width`, `height`: 너비와 높이
- `fill`: 채우기 색상
- `rx`, `ry`: 모서리 둥글기 반경

```html
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>

Canvas API로 컨텍스트를 가져와 경로를 여는 과정 없이, 태그 한 줄로 둥근 모서리 직사각형이 바로 렌더링됩니다.

### 2.2 원 `<circle>`

원은 중심 좌표와 반지름만 지정하면 됩니다.
- `cx`, `cy`: 원의 중심 좌표 (Center X, Center Y)
- `r`: 반지름 (Radius)

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>
```

*이 예제에서는 `stroke`(윤곽선 색상)와 `stroke-width`(윤곽선 두께) 속성도 함께 지정했습니다.*

**[실시간 프론트엔드 렌더링]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>

직접 작성한 코드가 의도한 좌표와 스타일대로 그려지는 것을 확인했다면, 기본 구조는 이미 익힌 셈입니다.

<div align="center">
  <img src="/content/images/spongebob-rainbow.gif" alt="SVG 도형 렌더링이 정상적으로 완료된 모습" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

### 2.3 타원 `<ellipse>`, 선 `<line>`, 다각형 `<polygon>`

나머지 기본 도형도 속성 체계가 비슷합니다.
- `ellipse`는 반지름을 수평 `rx`와 수직 `ry`로 나누어 지정합니다.
- `line`은 시작점 `(x1, y1)`과 끝점 `(x2, y2)`을 지정합니다.
- `polygon`은 `points="x,y x,y x,y"` 형식으로 좌표를 나열해 닫힌 도형을 만듭니다.

세 가지 도형을 하나의 캔버스에 배치해 보겠습니다.

```html
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px;">
  <!-- 타원 -->
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  
  <!-- 선 -->
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  
  <!-- 다각형 (삼각형) -->
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>

일상적인 UI 작업의 상당수는 이 기본 도형들로 해결됩니다. 하지만 실무에서 가장 자주 마주치고 까다롭게 느껴지는 요소는 `<path>`입니다.

---

## 3. `<path>` 경로 명령어 이해하기

Figma에서 아이콘을 내보내면 `rect`나 `circle`보다 `<path>` 태그가 훨씬 많이 보입니다.
`<path>`는 직선, 곡선, 호를 자유롭게 조합해 어떤 형태든 그릴 수 있는 범용 요소이며, 핵심은 `d`(data) 속성입니다.

`d` 속성의 문자열은 순서대로 실행되는 드로잉 명령어 목록입니다. 대소문자 구분 규칙만 기억하면 읽기 훨씬 수월해집니다.
- 대문자: 절대 좌표 (캔버스 원점 `0,0` 기준)
- 소문자: 상대 좌표 (직전 펜 위치 기준)

### 3.1 이동(M/m)과 직선(L/l)

- `M x y` (Move to): 선을 긋지 않고 펜을 좌표 `(x, y)`로 이동합니다.
- `L x y` (Line to): 현재 위치에서 좌표 `(x, y)`까지 직선을 그립니다.
- `H x` / `V y`: 수평선 또는 수직선을 그립니다.
- `Z` / `z` (Close path): 현재 위치와 시작점을 직선으로 이어 도형을 닫습니다.

이 명령어들만으로 간단한 집 아이콘을 그려 보겠습니다.

```html
<svg width="200" height="200" style="background: #282c34; border-radius: 12px;">
  <!--
    1. M 100 30 -> 꼭대기로 이동
    2. L 170 100 -> 오른쪽 처마까지 선 긋기
    3. L 150 100 -> 오른쪽 벽까지 약간 후퇴
    4. L 150 170 -> 오른쪽 벽을 아래로 그림
    5. L 50 170 -> 왼쪽으로 바닥 그림
    6. L 50 100 -> 왼쪽 벽을 위로 그림
    7. L 30 100 -> 왼쪽 처마를 밖으로 빼냄
    8. Z -> 닫아서 꼭대기로 연결
  -->
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="200" height="200" style="background: #282c34; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>

좌표 흐름을 따라 읽으면 복잡한 도형도 단계별로 분해할 수 있습니다.

### 3.2 베지어 곡선(C/Q)과 호(A)

부드러운 곡선을 표현할 때는 베지어 곡선과 호 명령어를 사용합니다.
- `C x1 y1, x2 y2, x y` (3차 베지어 곡선): 제어점 두 개를 사용해 곡률을 조절합니다.
- `Q x1 y1, x y` (2차 베지어 곡선): 제어점 하나로 곡선을 만듭니다.
- `A rx ry x-axis-rotation large-arc-flag sweep-flag x y` (호): 반지름과 회전, 방향 플래그까지 지정해야 해서 매개변수가 많습니다.

2차 베지어 명령어 `Q` 두 번으로 잎사귀 모양을 만들어 보겠습니다.

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!--
    M 50 150: 시작점은 왼쪽 아래
    Q 50 50, 150 50: 제어점은 왼쪽 위 (50,50), 끝점은 오른쪽 위 (150,50)
    Q 150 150, 50 150: 제어점은 오른쪽 아래 (150,150), 끝점은 시작점 (50,150)
  -->
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>

### 3.3 실전 예제: 경로와 변환으로 로고 그리기

앞에서 다룬 `<path>`, 기본 도형, 변환(`transform`)을 조합해 SVGDO 로고를 코드로 구현한 예제입니다.

```html
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 메인 연결선 (베지어 곡선) -->
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  
  <!-- 오렌지색 중앙 모듈 -->
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  
  <!-- 양쪽 끝의 파란색 노드 -->
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  
  <!-- 마우스 포인터 아이콘 (그룹화 및 회전) -->
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>

경로 명령어와 그룹 변환의 조합에 익숙해지면, 복잡한 그래픽 에셋 없이도 브라우저에서 필요한 로고나 아이콘을 직접 구성하고 미세 조정할 수 있습니다.

<div align="center">
  <img src="/content/images/mind-blown.gif" alt="SVG 경로와 변환을 결합해 로고를 구현한 뒤의 반응" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

---

## 4. SVG 좌표계와 viewBox 이해하기

외부에서 복사한 SVG 코드를 프로젝트에 넣었을 때 도형이 지나치게 커지거나 일부가 잘리고, 심지어 화면에서 아예 사라지는 경우가 종종 있습니다.
대부분은 SVG 좌표계, 특히 `viewBox` 속성의 동작 방식을 놓쳐서 생기는 문제입니다.

### 4.1 width/height와 viewBox의 차이

최상위 `<svg>` 태그의 `width`와 `height`는 페이지 레이아웃에서 SVG가 차지하는 실제 물리적 크기(뷰포트)를 결정합니다. 창문의 크기와 비슷합니다.

반면 `viewBox="min-x min-y width height"`는 SVG 내부 그래픽이 사용하는 논리적 좌표계와 가시 영역을 정의합니다. 창문 너머로 바라보는 영역의 범위와 확대 비율을 정하는 역할입니다.

```html
<!-- 물리적 공간은 200x200이지만, 내부 좌표계는 0~100으로 매핑됨 -->
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 이 내부 좌표계에서 가로세로 50인 직사각형을 그림 -->
  <!-- 내부 최대 좌표가 100이므로, 이 직사각형은 물리적 창의 절반을 차지합니다! -->
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>

`<rect>`의 너비를 `50`으로 적었지만, `viewBox`가 `0 0 100 100`으로 설정되어 `200×200` 뷰포트에 2배로 매핑되므로 화면에서는 `100`픽셀을 차지합니다. 이 원리를 이해하면 아이콘과 일러스트를 반응형으로 안정적으로 다룰 수 있습니다.

---

## 5. 코드 재사용: `<g>`, `<defs>`, `<use>`

HTML에서 반복되는 마크업을 컴포넌트로 분리하듯, SVG에서도 같은 도형이나 경로를 정의하고 재사용할 수 있습니다. 긴 `<path>` 문자열을 여러 번 복사해 붙여 넣을 필요가 없습니다.

### 5.1 `<g>` 그룹 태그

`<g>`는 Group의 약자로, 여러 요소를 하나의 논리적 묶음으로 관리할 때 사용합니다.
코드 가독성이 좋아질 뿐 아니라 `transform`, `fill`, `opacity` 같은 속성을 그룹 단위로 한꺼번에 적용할 수 있습니다. 앞서 작성한 로고 예제에서도 포인터 아이콘의 이동, 확대, 회전을 `<g>` 태그에 묶어 처리했습니다.

### 5.2 `<defs>`와 `<use>`로 요소 재사용하기

`<defs>`(Definitions)는 화면에 바로 그리지 않고 나중에 참조할 그래픽 요소를 보관하는 영역입니다. 안에 정의한 도형은 `<use>` 태그로 호출한 위치에만 렌더링됩니다.

그리드나 별처럼 같은 모양이 반복되는 패턴을 구성할 때 특히 유용합니다.

```html
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 별 컴포넌트 정의 -->
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>

  <!-- 별을 마구 소환! 각각 다른 위치에 배치 -->
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>

중복 마크업을 크게 줄이면서 파일 크기와 렌더링 부담을 함께 낮출 수 있습니다.

---

## 6. 텍스트 렌더링: `<text>`와 `<textPath>`

SVG는 기하학 도형뿐 아니라 텍스트도 네이티브하게 렌더링합니다. 비트맵 이미지와 달리 검색 엔진이 텍스트 내용을 인덱싱할 수 있고, 사용자가 직접 드래그해 선택하거나 복사하는 것도 가능합니다.

### 6.1 기본 텍스트 렌더링

```html
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 참고: 텍스트의 y 좌표는 베이스라인(baseline)입니다 -->
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>

### 6.2 경로를 따라 배치하는 텍스트

`<textPath>`를 사용하면 임의의 `<path>` 곡선을 따라 텍스트를 배치할 수 있습니다. CSS만으로 구현하려면 각 글자를 개별 회전시켜야 해서 번거롭지만, SVG에서는 정의된 경로를 참조하는 코드 몇 줄로 깔끔하게 처리됩니다.

```html
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 곡선 경로를 정의하고 ID 부여 -->
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  
  <!-- 경로를 눈으로 확인할 수 있도록 그림 -->
  <use href="#curve" />
  
  <!-- 텍스트를 곡선을 따라 배치 -->
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      곡선을 따라 춤추는 섹시한 텍스트
    </textPath>
  </text>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  <use href="#curve" />
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      곡선을 따라 춤추는 섹시한 텍스트
    </textPath>
  </text>
</svg>

---

## 7. 그라디언트와 필터 적용하기

단색 채우기만으로 표현이 단조롭다면 SVG가 기본 제공하는 그라디언트와 필터 프리미티브를 활용할 수 있습니다. 그림자, 블러, 발광 같은 시각 효과도 SVG 내부에서 직접 정의합니다.

### 7.1 선형 그라디언트 `<linearGradient>`

그라디언트는 `<defs>` 안에 정의한 뒤, 도형의 `fill`이나 `stroke` 속성에서 `url(#id)` 형태로 참조합니다.

```html
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  
  <!-- 둥근 모서리 직사각형의 fill 속성에 그라디언트 적용 -->
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>

### 7.2 네온 발광 필터 `<filter>`

`<feGaussianBlur>`로 반경이 다른 흐림 레이어를 만들고 `<feMerge>`로 원본 그래픽과 겹치면 네온 사인 같은 발광 효과를 만들 수 있습니다.

```html
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 발광 필터 정의 -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <!-- 도형에 가우시안 블러 적용 -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      
      <!-- 원본 이미지와 블러 결과를 병합 -->
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- 발광하는 텍스트 그리기 -->
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>

---

## 8. SMIL 네이티브 애니메이션

CSS 애니메이션이나 JavaScript 라이브러리 없이도, SVG 내부의 SMIL(Synchronized Multimedia Integration Language) 태그만으로 상태 전환과 모션을 정의할 수 있습니다.

### 8.1 기본 속성과 변환 애니메이션

아래 예제는 CSS를 전혀 사용하지 않고 SVG 네이티브 `<animateTransform>`과 `<set>` 태그만으로 자동 회전과 마우스 오버 색상 변경을 구현한 태양 아이콘입니다.

```html
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>
```

**[실시간 프론트엔드 렌더링 (태양 중심에 마우스를 올려보세요)]**
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>

외부 스크립트나 별도 스타일시트에 의존하지 않고 단일 SVG 파일 안에서 인터랙션까지 완결할 수 있습니다.

### 8.2 선 긋기 애니메이션 (stroke-dasharray)

SVG에서 가장 널리 쓰이는 모션 패턴 중 하나는 선이 서서히 그려지는 듯한 스트로크 애니메이션입니다.

원리는 다음 두 속성의 조합입니다.
- `stroke-dasharray`: 실선을 점선 패턴으로 나눕니다. 경로 전체 길이 이상으로 크게 설정하면 "전체 길이의 선 + 전체 길이의 빈 구간"이 만들어집니다.
- `stroke-dashoffset`: 점선 패턴이 시작되는 위치를 밀어냅니다. 이 값을 시간에 따라 줄이면 선이 그려지는 효과가 나타납니다.

```html
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 섹시한 사인파 곡선 -->
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>

### 8.3 경로 이동 애니메이션 `<animateMotion>`

요소를 특정 곡선 궤적을 따라 이동시키려면 `<animateMotion>`과 `<mpath>`를 사용합니다. 좌표 계산을 JavaScript로 직접 구현하지 않아도 경로에 맞춘 이동을 선언적으로 작성할 수 있습니다.

```html
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 운동 궤적을 참조용으로 그림 -->
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  
  <!-- 이 동그라미가 궤적을 따라 움직입니다 -->
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>
```

**[실시간 프론트엔드 렌더링]**
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>

---

## 9. 정리하며

빈 `<svg>` 캔버스부터 베지어 곡선, `viewBox` 좌표계, `<defs>` 재사용, 네온 발광 필터, SMIL 네이티브 애니메이션까지 살펴봤습니다. 여기까지 예제를 직접 따라 해 봤다면 `<path>` 코드를 마주했을 때의 막연한 부담은 상당 부분 해소됐을 것입니다.

이 모든 효과는 수십에서 수백 KB에 달하는 외부 애니메이션 라이브러리 없이도 표준 DOM API와 기본적인 좌표 계산만으로 구현됩니다. SVG의 동작 원리를 이해해 두면 아이콘 최적화와 간단한 인터랙션은 물론, 브라우저 위에서 직접 벡터 에디터를 설계할 때도 든든한 기반이 됩니다.

<div align="center">
  <img src="/content/images/cat-typing.gif" alt="키보드를 빠르게 치며 코딩하는 고양이" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>
