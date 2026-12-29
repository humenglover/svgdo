# SVG 편집에 서버가 필요 없는 이유: 실시간 AST 파싱과 순수 프론트엔드 렌더링 아키텍처

몇 달 전, 동료가 SVG 아이콘을 편집하는 과정을 보게 되었습니다. 획 색상을 바꿀 때마다 파일을 온라인 편집기에 업로드하고, 서버 처리를 기다렸다가, 변경 사항을 적용한 뒤 결과를 다시 다운로드하고 있었습니다. 고작 `stroke="#ff0000"` 속성 하나를 수정하기 위해서였습니다.

그 장면을 계기로 SVGDO를 만들기 시작했습니다. 처음부터 거창한 프라이버시 철학을 내세우려던 것은 아닙니다. 단순한 속성 변경을 위해 매번 서버를 왕복하는 비효율이 너무 컸기 때문입니다. 하지만 파싱 엔진을 직접 구현해 나가면서, 이 문제가 단순한 번거로움을 넘어 아키텍처 전반에 걸친 비효율이라는 점을 확인했습니다.

---

## 1. 기존 온라인 SVG 편집기의 처리 구조

오늘날 많은 웹 서비스가 브라우저 메모리에 이미 올라와 있는 데이터를 텍스트로 직렬화하고, HTTP 헤더로 감싸 수백 킬로미터 떨어진 서버로 보냅니다. 그곳에서 XML 속성 하나만 수정한 뒤, 다시 같은 경로로 응답을 받아옵니다.

일반적인 온라인 SVG 편집기에서 일어나는 과정을 단계별로 살펴보겠습니다.

1단계: 직렬화와 패키징. 브라우저는 이미 메모리에 있는 SVG 문자열을 `multipart/form-data` 형식으로 감쌉니다. MIME 경계를 구성하고 콘텐츠를 인코딩하며 `Content-Length`를 계산해야 하므로, 4KB짜리 SVG에도 약 2~3KB의 오버헤드가 추가됩니다.

2단계: 네트워크 왕복. 패킷은 사용자 기기를 떠나 로컬 라우터, ISP 모뎀, 여러 백본 홉을 거쳐 데이터센터에 도달합니다. 광섬유의 양호한 조건에서도 네트워크 지연만 20~80ms가 발생하며, 서버가 다른 지역이나 대륙에 있다면 100~300ms가 추가로 걸립니다.

3단계: 서버 인프라 통과. 요청은 로드 밸런서(NGINX, HAProxy, AWS ALB 등)를 거쳐 애플리케이션 서버로 전달됩니다. 대기열이 있다면 기다려야 하고, 이후 HTTP 스트림을 읽어 `multipart/form-data`를 파싱하고 파일을 추출해야 비로소 SVG 처리를 시작합니다. 작업이 끝나면 응답을 다시 직렬화해 돌려보냅니다.

4단계: XML 파싱의 보안 위험. 설정이 미흡한 XML 파서는 XXE(XML 외부 엔티티) 공격의 경로가 됩니다. 실제로 `resolveEntities: true` 옵션이 켜진 파서를 사용하는 도구도 종종 보입니다. 이런 환경에서는 다음과 같은 입력이 들어올 수 있습니다.

```xml
<!DOCTYPE foo [
  <!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<svg>&xxe;</svg>
```

서버 파서가 이 엔티티를 해석하면 `/etc/passwd`의 내용이 응답으로 노출됩니다. 실제로 2018년에서 2023년 사이, 이미지 처리 서비스의 안전하지 않은 XML 처리와 관련된 CVE가 200건 이상 보고되었습니다. SVG를 서버로 업로드하는 모든 온라인 도구는 이런 보안 위험을 관리해야 합니다.

보안 문제를 제외하더라도 더 근본적인 비효율이 남아 있습니다. 바로 로컬 기기의 연산 자원을 쓰지 않는다는 점입니다. 최신 브라우저는 Chrome V8 같은 JIT 컴파일러, GPU 가속 렌더링, 멀티코어 Web Workers, 로컬 저장소 IndexedDB, 직접 파일 접근이 가능한 FileReader API를 모두 갖추고 있습니다. 충분히 로컬에서 `element.setAttribute('fill', '#ff0000')`를 실행할 수 있는데도 문자열을 외부 서버에 보내고 있는 셈입니다.

![복잡한 서버 구성을 풍자하는 밈 이미지](/content/images/this-is-fine-css.gif)
*`viewBox` 속성 하나를 수정하기 위해 3노드 Kubernetes 클러스터와 로드 밸런서, Redis, 메시지 큐까지 두는 구조는 불필요하게 복잡합니다.*

---

## 2. 순수 프론트엔드 아키텍처의 원칙

SVGDO는 단순한 전제에서 출발합니다. 데이터가 이미 브라우저에 있다면 모든 처리도 브라우저에서 끝내는 것입니다. 이런 제로 서버 구조(또는 물리적 프라이버시 아키텍처)는 세 가지 원칙을 따릅니다.

### 원칙 1: 물리적 격리를 통한 프라이버시 보장

처리의 100%가 브라우저 샌드박스 안에서 이루어지면, 프라이버시 보호는 약관상의 약속에 의존하지 않고 구조적으로 보장됩니다. 디자인 시안, 사내 아이콘, 출시 전 제품 목업이 기기의 RAM 밖으로 나가지 않습니다. 개발자 도구의 Network 탭을 열어 보면 외부 요청이 전혀 발생하지 않으며, 네트워크 연결을 끊어도 SVGDO는 동일하게 동작합니다.

애초에 데이터를 외부로 전송하는 네트워크 코드 자체가 없기 때문에, 의도치 않게 파일이 유출될 가능성이 없습니다.

### 원칙 2: 로컬 GPU 직접 활용

최신 브라우저는 모두 GPU 하드웨어 가속을 지원합니다. DOM의 SVG 요소 속성을 직접 변경하면 브라우저의 렌더링 엔진(Chrome의 Skia, Firefox의 WebRender, Safari의 Core Animation)이 영향을 받은 영역만 다시 계산해 VRAM에 반영합니다. 60FPS 기준 프레임당 예산인 16ms 안에 완료됩니다.

반면 서버-클라이언트 방식은 요청 전송, 대기, 비트맵 수신, 디코딩, `<canvas>` 그리기 또는 DOM 교체를 순서대로 거쳐야 하므로 작업 흐름이 끊깁니다.

### 원칙 3: 한계 비용 제로

서버에서 실행되는 모든 작업에는 CPU, 메모리, 대역폭, 스토리지 비용이 발생합니다. 이 비용은 결국 구독료나 사용량 제한 등으로 이어집니다.

SVGDO에서는 연산을 사용자의 CPU가, 렌더링을 사용자의 GPU가, 저장을 사용자의 디스크가 담당합니다. 서비스는 정적 코드를 한 번 제공할 뿐이므로 사용자가 늘어나도 서버의 한계 비용은 제로에 가깝습니다. 모든 신규 사용자가 자신의 하드웨어를 함께 가져오는 구조입니다.

![SVGDO 로컬 렌더링 프리뷰 화면](/content/images/articles/pictkit-local-rendering-preview.png)
*SVGDO 프리뷰 화면입니다. SVG 렌더링, 노드 하이라이트, 변환 그리드가 모두 로컬 GPU에서 처리되며 Network 탭은 비어 있습니다.*

---

## 3. 내부 구현 방식

원칙을 정리했으니 이제 실제 코드 수준에서 어떻게 동작하는지 살펴보겠습니다.

### 3.1 파싱 엔진: XML에서 AST까지 1밀리초 미만

SVGDO의 진입점은 FileReader API입니다. 사용자가 SVG 파일을 브라우저로 드래그하면 `drop` 이벤트를 가로채 내용을 `ArrayBuffer`로 직접 읽어 들입니다.

```javascript
const file = event.dataTransfer.files[0];
const reader = new FileReader();

reader.onload = (e) => {
  const rawBytes = new Uint8Array(e.target.result); // 이미 RAM에 있음
  const decoder = new TextDecoder('utf-8');
  const xmlString = decoder.decode(rawBytes);
  
  // 마법은 여기서 시작: 메인 스레드에서 동기식 파싱
  const ast = parseSVGToAST(xmlString);
  
  // 그런 다음에야 DOM을 건드림
  renderASTToDOM(ast);
};

reader.readAsArrayBuffer(file);
```

여기서 `readAsText` 대신 `readAsArrayBuffer`를 사용하는 이유가 있습니다. 문자 디코딩을 직접 제어하기 위해서입니다. 적지 않은 SVG 파일이 `<?xml version="1.0" encoding="ISO-8859-1"?>` 같은 인코딩 선언을 포함하고 있어 `readAsText`가 인코딩을 잘못 해석할 때가 있습니다. 원시 바이트로 읽어 들이면 디코딩 방식을 코드에서 명확히 결정할 수 있습니다.

핵심 함수인 `parseSVGToAST`는 XML을 문자 단위로 순회하며 추상 구문 트리(AST)를 만드는 재귀 하강 파서입니다. 정규 표현식을 이용한 구조 파싱은 재앙적 백트래킹을 유발하기 쉬우므로 사용하지 않고, 유한 상태 기계를 사용합니다.

렉서 코어의 단순화된 구조는 다음과 같습니다.

```javascript
function tokenize(xml) {
  const tokens = [];
  let pos = 0;
  
  while (pos < xml.length) {
    // 공백 소비
    if (/\s/.test(xml[pos])) {
      pos++;
      continue;
    }
    
    // 열기 태그 감지
    if (xml[pos] === '<') {
      pos++;
      
      // 주석인가? <!-- ... -->
      if (xml.slice(pos, pos + 3) === '!--') {
        const end = xml.indexOf('-->', pos);
        tokens.push({ type: 'COMMENT', value: xml.slice(pos + 3, end) });
        pos = end + 3;
        continue;
      }
      
      // 닫기 태그인가? </g>
      if (xml[pos] === '/') {
        pos++;
        const nameEnd = xml.indexOf('>', pos);
        tokens.push({ type: 'CLOSE_TAG', name: xml.slice(pos, nameEnd) });
        pos = nameEnd + 1;
        continue;
      }
      
      // 열기 태그: <path d="..." fill="..." />
      const nameEnd = xml.indexOf('>', pos);
      const fullTag = xml.slice(pos, nameEnd);
      const spaceIdx = fullTag.indexOf(' ');
      const name = spaceIdx === -1 ? fullTag : fullTag.slice(0, spaceIdx);
      
      const selfClosing = xml[nameEnd - 1] === '/';
      const attrs = parseAttributes(fullTag.slice(name.length));
      
      tokens.push({
        type: selfClosing ? 'SELF_CLOSING_TAG' : 'OPEN_TAG',
        name,
        attributes: attrs
      });
      
      pos = nameEnd + 1;
      continue;
    }
    
    // 태그 사이의 텍스트 콘텐츠
    const tagStart = xml.indexOf('<', pos);
    const text = xml.slice(pos, tagStart === -1 ? xml.length : tagStart);
    if (text.trim()) {
      tokens.push({ type: 'TEXT', value: text });
    }
    pos = tagStart === -1 ? xml.length : tagStart;
  }
  
  return tokens;
}
```

이 렉서는 일반적인 노트북 환경에서 5KB 내외의 SVG를 0.3ms 미만으로 처리합니다. 개발 과정에서 `performance.now()`로 반복 측정한 수치입니다. 서버 변수가 없으므로 마이크로 벤치마크도 비교적 정확하게 수행할 수 있습니다.

토큰화가 끝나면 파서가 AST를 구성합니다. 각 노드는 타입이 지정된 속성, 자식 요소, 그리고 원본 소스 내 위치 정보(오류 위치를 코드에 매핑하기 위한 메타데이터)를 담습니다.

```javascript
// 단순화된 AST 노드 구조
{
  type: 'element',
  tagName: 'path',
  attributes: {
    d: { type: 'path_data', value: 'M 10 10 L 20 20 ...' },
    fill: { type: 'color', value: '#ff0000' },
    stroke: { type: 'color', value: '#000000' },
    'stroke-width': { type: 'number', value: 2, unit: 'px' }
  },
  children: [],
  sourceLocation: { line: 247, column: 4, length: 156 },
  computedBBox: null  // 필요 시 계산
}
```

브라우저 내장 `DOMParser`를 그대로 쓰지 않고 별도 AST를 두는 이유는 세 가지입니다.

1. 오류 위치 제어. `DOMParser`는 잘못된 XML에 관대해 오류가 있어도 내부적으로 자동 수정을 시도하며, 때로 예상과 다른 결과를 만듭니다. 전용 파서는 몇 번째 줄, 몇 번째 열에서 문제가 발생했는지 정확히 보고합니다.

2. 원본 구조 보존. `DOMParser`는 속성 순서를 바꾸거나 공백을 제거하고 엔티티를 확장하는 등 XML을 정규화합니다. 원본 포맷을 유지하면서 편집해야 할 때는 이 동작이 문제가 됩니다. 자체 AST는 원본 데이터를 그대로 보존합니다.

3. 타입 기반 속성 관리. DOM 속성은 항상 문자열입니다. 반면 AST에서는 `stroke-width`를 단위가 포함된 숫자로, `fill`을 파싱된 색상(hex, rgb, hsl, 명명된 색상 지원)으로, `d`를 타입이 지정된 경로 명령 시퀀스로 관리합니다. 덕분에 의미 단위의 검증과 조작이 가능합니다.

![SVGDO 소스 코드와 AST 분할 보기](/content/images/articles/pictkit-ast-code-split.png)
*분할 화면 구성입니다. 왼쪽은 실시간 구문 강조가 적용된 SVG 소스 코드이고, 오른쪽은 파서가 생성한 AST 트리 구조입니다.*

### 3.2 속성 패널: 최소 단위의 DOM 업데이트

사용자가 SVG의 특정 노드를 클릭하면 엔진은 해당 좌표에 위치한 AST 요소를 찾습니다. 각 요소의 바운딩 박스를 대상으로 히트 테스트를 수행하며, viewBox를 사분면으로 나누는 단순 R-tree 공간 인덱스로 탐색 속도를 높입니다.

노드가 선택되면 Appearance 패널에 편집 가능한 속성이 표시됩니다. 속성 변경 처리는 다음과 같이 단순합니다.

```javascript
function updateNodeProperty(astNode, property, newValue) {
  // 1. 속성 유형에 대해 새 값 검증
  const validator = PROPERTY_VALIDATORS[property];
  if (validator && !validator(newValue)) {
    throw new Error(`${property}에 대한 유효하지 않은 값: ${newValue}`);
  }
  
  // 2. AST 업데이트 (진실의 원천)
  astNode.attributes[property].value = newValue;
  
  // 3. 영향을 받는 DOM 요소만 변경 — 나머지는 그대로
  const domElement = astNode._domRef;
  domElement.setAttribute(property, newValue);
  
  // 4. 브라우저가 나머지 처리: 영향받은 픽셀만 GPU 재페인트
  
  // 5. Undo 히스토리에 푸시
  undoManager.push({
    undo: () => updateNodeProperty(astNode, property, oldValue),
    redo: () => updateNodeProperty(astNode, property, newValue)
  });
}
```

핵심은 3단계의 `domElement.setAttribute(property, newValue)`입니다. 전체 DOM을 다시 만들거나 페이지 레이아웃을 무효화하지 않고, 전역 리플로우도 일으키지 않습니다. 렌더링 엔진은 변경된 페인트 속성만 감지해 국소 리페인트를 수행합니다.

그래서 불투명도 슬라이더를 0에서 1까지 드래그해도 프레임 드롭 없이 즉시 반영됩니다. 서버로 값을 보내 200ms를 기다린 뒤 비트맵을 받아 디코딩하는 방식과는 응답성 차이가 분명합니다.

![SVGDO 노드 속성 편집 화면](/content/images/articles/pictkit-node-property-manipulation.png)
*Appearance 패널에서 슬라이더나 컬러 피커를 조작하면 메인 스레드에서 처리되어 16ms 안에 GPU로 반영됩니다.*

### 3.3 아핀 변환: 3×3 행렬 연산

"90° 회전" 같은 버튼을 눌렀을 때 서버로 파일을 보내 ImageMagick이나 librsvg로 모든 좌표를 다시 계산하는 편집기가 많습니다. 하지만 2D 아핀 변환은 3×3 행렬 하나로 표현할 수 있습니다.

```
| a  c  e |
| b  d  f |
| 0  0  1 |
```

각 항의 의미는 다음과 같습니다.
- `a`, `d`: X 및 Y 방향 스케일
- `b`, `c`: 기울기(skew)
- `e`, `f`: X 및 Y 방향 이동

예를 들어 `transform="matrix(1.04, 0, 0, 1.04, 0.02, 45.20)"`은 104% 균일 스케일, 기울기 없음, X 이동 0.02px, Y 이동 45.20px를 뜻합니다.

중심점 (cx, cy)를 기준으로 점 (x, y)를 각도 θ만큼 회전하는 식은 다음과 같습니다.

```javascript
function rotatePoint(x, y, cx, cy, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  
  // 원점으로 이동, 회전, 다시 이동
  const dx = x - cx;
  const dy = y - cy;
  
  return {
    x: dx * cos - dy * sin + cx,
    y: dx * sin + dy * cos + cy
  };
}
```

다만 SVGDO에서는 경로의 모든 점을 일일이 회전하지 않습니다. 좌표가 수백 개만 되어도 비효율적이기 때문입니다. 대신 기존 변환 행렬 `T1`에 새 회전 행렬 `R`을 곱해 `R × T1`로 합성합니다.

```javascript
function composeMatrices(a, b) {
  // a와 b는 평면 배열로 저장된 3x3 행렬 [a,c,e, b,d,f, 0,0,1]
  return [
    a[0]*b[0] + a[1]*b[3] + a[2]*b[6],  // a
    a[0]*b[1] + a[1]*b[4] + a[2]*b[7],  // c  
    a[0]*b[2] + a[1]*b[5] + a[2]*b[8],  // e
    a[3]*b[0] + a[4]*b[3] + a[5]*b[6],  // b
    a[3]*b[1] + a[4]*b[4] + a[5]*b[7],  // d
    a[3]*b[2] + a[4]*b[5] + a[5]*b[8],  // f
    0, 0, 1
  ];
}
```

단순한 부동 소수점 곱셈 몇 번이면 CPU가 나노초 단위로 끝내는 연산입니다. 같은 곱셈을 서버에 요청해 왕복 지연을 감수할 이유가 없습니다.

자유 변형이나 원근 변환 같은 비아핀 변환의 경우에는 각 경로의 베지에 제어점에 변환을 직접 적용해 `d` 속성을 재구성합니다. 연산량이 조금 늘어나지만 수천 개 노드 수준의 SVG까지는 브라우저에서 무리 없이 처리됩니다.

### 3.4 래스터 내보내기: Canvas와 GPU 활용

SVG를 PNG나 WebP로 내보낼 때 기존 편집기는 대개 다음 순서를 거칩니다.

1. SVG를 서버로 전송
2. 서버에서 Headless Chrome(200~500MB RAM) 실행 또는 ImageMagick/librsvg 호출
3. 픽셀 버퍼로 렌더링
4. PNG/WebP로 인코딩
5. 결과를 스트리밍으로 응답

SVGDO에서는 이 과정을 브라우저에서 직접 처리합니다.

```javascript
async function exportToPNG(svgElement, scale = 2) {
  // 1. SVG를 Data URI로 직렬화
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  
  // 2. Image를 생성하고 SVG 로드
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  
  // 3. 목표 배율로 canvas에 그리기
  const canvas = document.createElement('canvas');
  const bbox = svgElement.getBBox();
  canvas.width = bbox.width * scale;
  canvas.height = bbox.height * scale;
  
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  
  // 4. GPU는 이미 drawImage()를 통해 래스터화 작업을 완료했습니다.
  //    이제 바이트를 추출하기만 하면 됩니다:
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  
  // 5. 정리
  URL.revokeObjectURL(url);
  
  return blob;
}
```

이 코드에서 눈여겨볼 부분은 네 가지입니다.

1. `ctx.drawImage()`는 GPU 파이프라인을 사용합니다. SVG를 canvas 2D 컨텍스트에 그릴 때 브라우저는 웹 페이지 렌더링과 같은 하드웨어 가속 경로(Chrome의 경우 Skia와 GPU)를 탑니다. 1000×1000 SVG를 2배 스케일로 래스터화하는 데 10ms가 채 걸리지 않습니다.

2. `canvas.toBlob()`은 비동기로 동작합니다. 내부적으로 PNG 압축 작업을 별도 스레드에 위임할 수 있어 메인 스레드 반응성이 유지됩니다.

3. MIME 타입과 품질 옵션을 브라우저에서 직접 지정할 수 있습니다. 외곽선이 선명한 그래픽은 PNG, 사진은 WebP, 호환성이 필요한 경우 JPEG로 모두 로컬에서 인코딩합니다.

4. 다운로드도 `<a>` 요소에 `href = URL.createObjectURL(blob)`과 `download = '내-파일.png'`를 지정한 뒤 `click()`을 호출하고 URL을 해제하면 끝납니다. 디스크에 저장되기 전까지 파일은 RAM 밖으로 나가지 않습니다.

![로컬 GPU 래스터화 성능에 대한 리액션 이미지](/content/images/mind-blown.gif)
*HTTP 요청이 가장 가까운 서버에 도착하는 것보다 로컬 GPU에서 2x/3x/4x 해상도로 래스터화하는 편이 훨씬 빠르며, 파일도 외부로 나가지 않습니다.*

---

## 4. 실제 성능 및 비용 측정

재현 가능한 환경에서 측정한 수치로 비교해 보겠습니다.

측정 환경: M1 MacBook Pro, 16GB RAM, Chrome 125, 600Mbps 대칭 광회선, AWS us-east-1 서버(동일 대륙).
테스트 SVG: `<path>` 요소 14개, 3중첩 `<g>` 그룹, 선형 그라데이션 1개를 포함한 4.7KB "스프링 롤" 아이콘.

### 테스트 1: 파일 열기 시간

| 지표 | 전통적 클라우드 편집기 | SVGDO |
|:---|:---|:---|
| TTFB (첫 바이트까지의 시간) | 0ms (파일이 이미 로컬에 있음) | 0ms (파일이 이미 로컬에 있음) |
| 네트워크 지연 | 800ms - 2.5s (서버 부하에 따라) | **0ms** (네트워크 없음, 서버 없음) |
| 파싱 시간 | 백엔드 의존 + 응답 직렬화 | 0.3ms (자체 파서) + 2ms (DOM 마운트) |
| **인터랙티브까지 총합** | **3-5초** | **< 50ms** |

단순한 몇십 퍼센트 개선이 아니라 60~100배 차이입니다. 사용자가 체감하기에 대기 시간이 사실상 사라집니다.

### 테스트 2: 편집 지연 (채우기 색상 변경)

컬러 피커에서 마우스를 놓은 시점부터 화면에 최종 색상이 반영되기까지의 시간입니다.

| 단계 | 클라우드 편집기 | SVGDO |
|:---|:---|:---|
| 네트워크 RTT | 80-150ms | 0ms |
| 서버 처리 | 50-200ms | 0ms |
| DOM 업데이트 | 응답 형식에 따라 다름 | **< 1ms** (`setAttribute`) |
| GPU 재페인트 | 8-16ms (데이터 수신 후) | **< 16ms** (즉시) |
| **체감 총합** | **200-500ms** | **즉시 (< 16ms)** |

200~500ms는 보통 사람이 동작을 즉각적으로 인지하는 100ms 기준을 넘습니다. 반면 SVGDO에서의 편집 지연은 네이티브 애플리케이션과 큰 차이가 없습니다.

### 테스트 3: 2배 PNG로 내보내기 (약 240KB 출력)

| 단계 | 클라우드 편집기 | SVGDO |
|:---|:---|:---|
| SVG 업로드 | 이미 서버에 있음 | 불필요 |
| 렌더링 | 1-3s (Headless Chrome 또는 librsvg) | **8ms** (canvas 통한 GPU) |
| PNG 압축 | 50-200ms | **15ms** (`canvas.toBlob`) |
| 다운로드 | 500ms - 2s (HTTP 스트리밍) | **< 1ms** (로컬 blob URL 생성) |
| **총합** | **2-5초** | **< 30ms** |

### 인프라 비용 비교

아키텍처를 결정할 때 빠뜨릴 수 없는 비용 지표입니다.

| 항목 | 클라우드 편집기 (월 1만 사용자) | SVGDO (무제한 사용자) |
|:---|:---|:---|
| 애플리케이션 서버 | $200-600/월 | **$0** |
| 로드 밸런서 | $30-80/월 | **$0** |
| 임시 스토리지 | $50-200/월 | **$0** |
| 송신 대역폭 | $100-500/월 | **$0 (초기 HTML/JS만)** |
| 사용자당 한계 비용 | 높음 | **완전히 제로** |

순수 프론트엔드 아키텍처는 속도와 보안 측면의 이점뿐 아니라 확장에 따른 서버 비용도 거의 발생하지 않습니다. 사용자가 각자의 CPU, GPU, RAM을 사용해 처리하므로 트래픽이 늘어도 백엔드 인프라 비용은 고정됩니다.

---

## 5. 이 아키텍처의 한계와 트레이드오프

모든 기술 선택에는 대가가 따릅니다. 100% 프론트엔드 구조 역시 분명한 비용이 있으므로 함께 짚고 넘어가야 합니다.

### 한계 1: 초기 번들 크기

SVG 파서, 행렬 변환 엔진, Undo 히스토리 관리자, 히트 테스트 모듈을 모두 클라이언트에 포함해야 하므로 서버에 처리를 넘기는 편집기보다 JavaScript 번들이 무겁습니다. 트리 셰이킹과 코드 분할로 파서를 파일 열기 시점에 지연 로딩하도록 최적화했지만, 초기 다운로드 크기는 여전히 더 큽니다.

대응 방향: 이 비용은 감수합니다. 한 번 캐시되는 200~300KB 번들이, 편집할 때마다 서버를 호출하는 100KB 번들보다 장기적으로 유리합니다. 두 번째 상호작용부터는 이미 로컬 처리가 앞서갑니다.

### 한계 2: 브라우저 샌드박스 한계

50MB짜리 SVG를 메인 스레드에서 UI 멈춤 없이 처리하기는 어렵습니다. 대용량 파일은 파싱을 Web Worker로 넘기고 렌더링을 청크 단위로 나누지만, 현실적으로 20MB를 넘는 파일부터는 브라우저 환경에서 부담이 커집니다.

대응 방향: 아이콘, 일러스트레이션, 웹 그래픽 등 일반적인 사용 사례의 99.7%는 1KB에서 2MB 사이입니다. 지적도(cadastral map) 같은 초대형 SVG를 다뤄야 한다면 타일 기반 렌더링을 갖춘 전용 도구가 적합하며, SVGDO는 그 영역을 목표로 삼지 않습니다.

### 한계 3: 크로스 브라우저 렌더링 차이

Firefox, Chrome, Safari는 폰트 안티에일리어싱, 색 공간 처리, `getBBox()` 반환값 등 SVG 구현에 미세한 차이가 있습니다. 이를 맞추기 위한 정규화 레이어를 따로 작성해야 했습니다.

대응 방향: Playwright 기반의 자동화 시각 회귀 테스트로 브라우저 간 스크린샷을 비교하고 있습니다. 완벽히 동일한 결과를 얻기는 어렵지만, 원격 서버 환경에서 브라우저별 차이를 디버깅하는 것보다는 유지보수가 수월합니다.

---

## 6. 정리: 처리 위치에 대한 합리적인 기준

기가바이트 단위의 데이터셋, 머신러닝 모델 학습, 수백 명의 동시 편집 상태 동기화처럼 서버가 반드시 필요한 영역은 분명히 존재합니다. 모든 연산을 로컬로 옮겨야 한다는 주장은 아닙니다.

다만 SVG 같은 텍스트 기반 벡터 파일을 단일 사용자가 편집할 때는 서버에 의존해야 할 기술적 이유가 거의 없습니다. "클라우드"라는 표현이 익숙해지면서 사용자 데이터를 외부로 보내고 수백 밀리초의 지연을 추가하며 인프라 비용까지 치르는 구조가 당연시되고 있지만, 다시 따져 볼 필요가 있습니다.

SVGDO가 지향하는 기준은 다섯 가지입니다.

- 코드는 데이터가 있는 곳에서 실행합니다.
- 프라이버시는 약관 문구가 아니라 시스템의 물리적 구조로 보장합니다.
- 성능은 서버 응답 시간이 아니라 프레임 예산 기준으로 측정합니다.
- 사용자가 각자의 하드웨어를 가져오는 확장 구조를 유지합니다.
- 로컬 기반의 즉각적인 반응성을 제공합니다.

반드시 SVGDO를 쓸 필요는 없습니다. 다른 프론트엔드 우선 도구도 많습니다. 다만 새로운 웹 애플리케이션을 설계할 때, 이 기능이 사용자 브라우저에서 실행 가능한지 먼저 확인해 보는 습관은 분명 도움이 됩니다. 가능하다면, 굳이 서버로 보낼 이유를 더 엄밀하게 검증해야 합니다.

---

*SVGDO의 소스 코드는 [GitHub](https://svgdo.com)에서 확인할 수 있습니다. 개선할 점이나 서버 측 처리가 더 적합하다고 생각되는 사례가 있다면 이슈나 PR로 의견을 남겨 주세요.*
