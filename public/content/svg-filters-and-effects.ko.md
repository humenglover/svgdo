# SVG 필터와 시각 효과: 네온 발광부터 노이즈 텍스처까지

CSS만 오래 다루다 보면 웹에서 자연스러운 시각 효과를 구현하기가 생각보다 까다롭다는 느낌을 자주 받습니다. 발광 효과를 만들려고 `box-shadow`를 여러 겹 쌓아 두거나, 액체처럼 합쳐지는 모션 요청이 들어오면 무거운 GIF로 내보내거나 Canvas로 우회하는 경우도 적지 않습니다.

이럴 때 대안이 되는 기능이 SVG 필터입니다. 사양 자체는 오래됐지만 실무에서는 의외로 잘 쓰이지 않습니다. 벡터 도형을 그리는 용도를 넘어, 브라우저 안에서 이미지 처리 엔진처럼 노드 단위로 효과를 조합할 수 있는 선언적 도구입니다. 코드 분량은 몇 KB 수준이고 외부 이미지 리소스를 불러올 필요도 없습니다.

이 글에서는 자주 쓰이는 네 가지 SVG 필터 패턴을 코드와 함께 살펴봅니다. 각 예제는 온라인 에디터 [SVGDO](/ko/)에 붙여넣어 매개변수를 바꿔 가며 바로 확인하실 수 있습니다.

---

## 1. `box-shadow` 대신 여러 단계 블러로 네온 발광 만들기

네온 효과를 넣을 때 흔히 `box-shadow: 0 0 10px #f00`부터 작성하곤 합니다. 하지만 단일 그림자만 쓰면 빛이 퍼지는 깊이감 없이 탁한 안개층처럼 보이기 쉽습니다.

실제 발광에 가까운 느낌을 내려면 반경이 서로 다른 블러 레이어를 여러 장 겹쳐야 합니다. SVG에서는 `<feGaussianBlur>`와 `<feMerge>`를 조합해 이 구조를 깔끔하게 표현할 수 있습니다.

![다단계 블러로 구현한 네온 발광 필터](/content/images/filter-neon.png)

```xml
<filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
  <!-- 강도가 다른 3개의 블러 레이어 생성 -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur1" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur2" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur3" />
  
  <!-- 원본 그래픽 위에 겹쳐서 병합 -->
  <feMerge>
    <feMergeNode in="blur3" />
    <feMergeNode in="blur2" />
    <feMergeNode in="blur1" />
    <feMergeNode in="SourceGraphic" />
  </feMerge>
</filter>
```

여기서 눈여겨볼 부분은 `<filter>`에 지정한 `x="-50%"`와 `width="200%"`입니다. 이 영역 확장을 빼먹으면 브라우저가 텍스트나 도형의 기본 경계 상자 기준으로 블러를 잘라 버립니다. SVG 필터를 처음 다룰 때 가장 자주 겪는 문제이기도 합니다. 코드를 SVGDO 에디터에 붙여넣고 왼쪽에서 수치를 조정하면서 오른쪽 미리보기를 보면 반경별 차이를 빠르게 파악할 수 있습니다.

---

## 2. 블러와 알파 임계값으로 구현하는 구이(Gooey) 효과

두 원이나 도형이 가까워질 때 액체 방울처럼 이어지는 구이(Gooey) 효과는 CSS만으로는 깔끔하게 만들기 어렵습니다.

![블러와 색상 행렬로 구현한 Gooey 융합 효과](/content/images/filter-gooey.png)

원리는 간단합니다. 먼저 `feGaussianBlur`로 가장자리를 흐리게 만들어 두 도형이 흐릿한 영역에서 겹치게 합니다. 그다음 `feColorMatrix`로 알파(Alpha) 채널의 대비를 크게 끌어올려 반투명 경계를 단색처럼 끊어 줍니다.

```xml
<filter id="gooey">
  <!-- 1단계: 강력한 블러 효과 -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
  <!-- 2단계: 알파 채널을 강제로 순수하게 만듦 -->
  <feColorMatrix in="blur" mode="matrix" values="
    1 0 0 0 0  
    0 1 0 0 0  
    0 0 1 0 0  
    0 0 0 20 -9" result="gooey" />
  <!-- 3단계: 원본 그래픽을 위에 덮어 색상을 선명하게 유지 -->
  <feBlend in="SourceGraphic" in2="gooey" operator="atop" />
</filter>
```

마지막 행의 `20 -9`는 알파 값에 20을 곱한 뒤 9를 뺀다는 뜻입니다. 이렇게 계산하면 흐릿하게 번진 반투명 그라데이션이 특정 지점에서 급격히 잘리면서, 두 도형이 맞닿을 때 표면 장력으로 붙는 듯한 형태가 만들어집니다.

---

## 3. `feTurbulence`와 `feDisplacementMap`으로 글리치 효과 구현하기

사이버펑크풍 글리치 효과를 만들 때 Canvas 셰이더까지 도입하면 구현 부담이 커지고, CSS `clip-path`로 조각을 나누어 애니메이션하면 유지보수가 번거롭습니다.

SVG에서는 `<feTurbulence>`로 노이즈 신호를 만든 뒤 `<feDisplacementMap>`으로 원본 픽셀을 밀어내는 방식으로 처리합니다.

![노이즈와 변위 맵으로 만든 글리치 효과](/content/images/filter-glitch.png)

```xml
<filter id="glitch">
  <!-- 고주파수 스트라이프 노이즈 생성 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.05 0.95" numOctaves="1" result="noise" />
  <!-- 노이즈를 더욱 강하게 억압 -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -1" result="band" />
  <!-- 핵심 단계: 노이즈를 사용하여 원본 그래픽을 수평으로 왜곡 -->
  <feDisplacementMap in="SourceGraphic" in2="band" scale="30" xChannelSelector="R" yChannelSelector="G" />
</filter>
```

이 코드를 SVGDO에 넣고 `scale="30"` 값을 조절해 보면, 수평 방향으로 어긋나는 왜곡 강도가 어떻게 달라지는지 즉시 확인 가능합니다.

---

## 4. 외부 이미지 없이 종이 질감 텍스처 생성하기

거친 종이 질감 배경이 필요할 때 2MB에 가까운 래스터 이미지를 그대로 내려받으면 초기 로딩이 느려지고 Retina 디스플레이에서 흐릿하게 보일 수 있습니다.

`<feTurbulence>`가 만들어 내는 펄린 노이즈(Perlin Noise)를 활용하면 단 몇 줄의 코드만으로 해상도에 구애받지 않는 종이 텍스처를 생성합니다.

![feTurbulence로 생성한 종이 질감 텍스처](/content/images/filter-paper.png)

```xml
<filter id="paper-texture">
  <!-- 고밀도 과립 노이즈 생성 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
  <!-- 노이즈가 너무 지저분해 보이지 않도록 불투명도 낮춤 -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0.15 0" result="coloredNoise" />
  <!-- 곱하기(multiply) 모드를 사용하여 배경과 혼합 -->
  <feBlend mode="multiply" in="SourceGraphic" in2="coloredNoise" />
</filter>
```

## 성능 고려 사항과 디버깅 팁

SVG 필터는 활용 범위가 넓지만 남용은 피해야 합니다. 내부적으로 GPU 연산 비용이 적지 않기 때문입니다.

큰 프로젝트 코드 안에서 속성을 하나씩 고치며 결과를 확인하기보다, 분리된 환경에서 먼저 디버깅하는 편이 훨씬 빠릅니다. 매개변수를 조정할 때는 [SVGDO](/ko/)에서 왼쪽에 코드를 붙여넣고 오른쪽 실시간 미리보기로 변화를 확인해 보세요. 불필요한 시행착오를 크게 줄여 줍니다.

---

### 관련 가이드

- [SVG 애니메이션 실전 가이드](/resources/svg-animation)
- [대규모 SVG 성능 엔지니어링](/resources/svg-performance-engineering)
