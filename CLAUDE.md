# VPLAT 홈페이지 작업 규칙

## 중요: main = 실제 서비스

`main` 브랜치는 Vercel을 통해 **실제 홈페이지(vplat.co.kr)에 자동 배포**된다.
`main`에 푸시하면 바로 라이브가 바뀐다.

## 말로 하는 명령

### "최신으로 받아줘"

1. 커밋하지 않은 수정이 있으면 **멈추고 알려준다.** (임의로 stash하거나 버리지 않는다)
2. 수정이 없으면 GitHub에서 최신 내용을 받는다.
3. 작업 중이던 브랜치가 있으면 그 브랜치로 간다. 없으면 `main`에서 새 브랜치를 만든다.
4. 마지막 작업 내용을 **한 줄로** 알려준다.

### "저장하고 올려줘"

1. 바뀐 내용을 **요약해서 보여준다.**
2. 지금 브랜치에 커밋하고 푸시한다.
3. 지금 브랜치가 `main`이면 **새 브랜치를 만들어서** 올린다. (`main`에 직접 올리지 않는다)

### "배포해줘"

지금 브랜치를 `main`에 합치고 푸시한다.
→ 이때 실제 홈페이지(vplat.co.kr)가 바로 바뀐다.

## 중요: 루트의 .html 은 자동 생성물이다

페이지가 6개로 나뉘면서 조립 방식으로 바뀌었다.

```
src/partials/head.html     ← 메타·구조화 데이터·CSS (모든 페이지 공통)
src/partials/header.html   ← 내비
src/partials/footer.html   ← 푸터·스크립트
src/pages/{home,service,about,news,price,contact}.html   ← 각 페이지 내용

              ↓  node build.mjs

/index.html /service.html /about.html /news.html /price.html /contact.html
```

- **고칠 때는 `src/` 안을 고치고 `node build.mjs` 를 돌린다.**
- 루트의 `.html` 을 직접 고치면 다음 조립 때 사라진다.
- 내비·푸터·메타를 바꿀 때는 `src/partials/` 한 곳만 고치면 6개 페이지에 모두 반영된다.
- 페이지 제목·설명·정식주소(canonical)와 요금제 FAQ 문구는 `build.mjs` 안에 있다.
  FAQ는 화면(`src/pages/price.html`)과 구조화 데이터(`build.mjs`) 두 곳을 **함께** 고쳐야 한다.
- 주소는 `/service` 처럼 쓴다. `vercel.json` 의 `cleanUrls` 가 `.html` 을 떼준다.

## 항상 지키는 규칙

- **"배포해줘"라고 하기 전에는 `main`에 커밋하거나 푸시하지 않는다.**
- **커밋 전에 `node build.mjs` 를 돌려 루트 `.html` 을 최신으로 맞춘다.**
- **비밀번호나 API 키는 커밋하지 않는다. 공개 저장소다.**
- **답변은 한국어로 한다.**
