# 한 명이 남는다

식구 수와 나이를 놓으면, AI가 권한 보드게임 가운데 모두 앉을 수 있는 것만 골라 저녁 차례를 짜 준다.

보드게임을 추천해 달라고 하면 AI는 재미있는 게임을 잘 알려 준다. 그런데 다빈치 코드도 스플렌더도 상자에는 네 명까지라고 적혀 있다. 다섯 식구가 앉으면 한 명이 남는다. 이 화면은 그 한 명을 먼저 본다.

## 만들면서 정한 것

**① 사람 수만 보면 모자랐다.**
딕싯은 여덟 명까지라 다섯 식구가 넉넉히 앉는다. 하지만 만 8세부터라 일곱 살 막내가 걸린다. 그래서 인원과 나이를 같이 보고, 못 앉는 까닭을 '한 명이 남는다'와 '만 8세부터'로 나눠 적었다.

**② 맞는 게임이 하나도 없는 집이 나온다.**
네 살이 낀 일곱 식구에게는 상자 44개 가운데 맞는 것이 없다. 목록을 비워 두지 않고 상을 하나 더 펴거나 막내를 어른과 한편으로 묶게 했다. 상을 나눌 때는 어린 쪽 상에도 어른이 한 명 앉는다.

**③ 게임 하나를 고르는 것으로는 저녁이 안 끝난다.**
15분짜리 하나로는 짧고, 셋을 고르면 언제 끝나는지 모른다. 30분, 1시간, 2시간 안에서 판을 바꾸는 5분까지 넣어 차례를 짜고 끝나는 시각을 적었다. 집에 없는 게임을 빼면 다음 것이 들어온다. '다 했다'를 누르면 다음번에는 안 해 본 게임부터 고른다.

## GenRank API를 쓴 곳

`GET /api/v2/questions/results?slugs=…&language=ko` 하나만 쓴다. 보드게임 질문 여덟 개를 한 번에 부르고, 하루 한도에서는 8건이 빠진다.

| 답에서 읽는 것 | 화면에서 하는 일 |
|---|---|
| `entities` | 어떤 게임을 몇 개의 답이 권했는지. 차례를 짤 때 많이 권한 것부터 담는다 |
| `response_text` | 권하면서 적은 인원. 상자와 다르면 게임 쪽에 어느 모델이 뭐라고 적었는지 쓴다 |
| `week_start` | 측정 주. 다른 주의 답은 섞지 않는다 |

질문: `board-games-families-kids-ko`, `baby-boardgames-best-general`, `baby-boardgames-best-toddler-boardgames`, `baby-boardgames-best-toddler-boardgames-2`, `baby-boardgames-transactional-toddler-boardgames`, `baby-boardgames-best-memory-games`, `baby-boardgames-best-educational-games`, `board-games-offer-value-price-ko`

인원은 그 게임 이름이 나온 줄부터 석 줄 안, 다른 게임이 나오기 전까지에서만 읽는다. '이름: 설명' 꼴이면 그 뒤로는 '인원'이라고 적은 줄만 본다. 처음에는 루핑루이 다음 줄에 있던 도블의 2~8명을 루핑루이 인원으로 읽었다. GenRank 질문 쪽의 답변 전문과 맞춰 보다 찾아서 고쳤다. 한 줄에 게임 둘이 같이 나오면 읽지 않는다. 놓치는 답은 있어도 남의 인원을 잘못 가져오지 않는 쪽을 골랐다.

키는 받을 때만 환경변수로 쓰고, 여는 사람의 브라우저는 GenRank를 부르지 않는다. 429와 503은 `Retry-After`만큼 쉬었다 다시 부르고, 401이나 하루 한도 소진이면 멈춘다. 새 주를 못 받으면 지난주 답으로 연다. 답 전문은 저장하지 않고 90자 안의 한 줄만 남긴다.

## 돌리기

Node 24 이상. 타입스크립트는 따로 바꾸지 않고 그대로 돌린다.

```
npm ci
GENRANK_API_KEY=내_키 npm run pull     # data/weeks/<주>.json
SITE_URL=https://내-주소/ npm run build # dist/
npm run serve                           # http://localhost:4710
npm test
```

GitHub에 올릴 때는 저장소 비밀값에 `GENRANK_API_KEY`를 넣고 Pages 소스를 GitHub Actions로 바꾼다. 화요일과 목요일에 새 주를 확인한다.

## 주소

`/` 상 차리기, `/p/<사람 수>/` 두 명부터 여덟 명까지, `/g/<게임>/` 게임마다, `/q/<질문>/` 질문마다. 식구 나이와 시간은 주소에 담겨서 보낸 사람과 받은 사람이 같은 상을 본다. 이름 같은 것은 묻지 않는다.

## 아직 모자란 것

- 상자를 확인한 게임이 44개다. 젠가나 우노처럼 아직 못 본 것은 지어내지 않고 첫 화면 아래에 이름만 적는다.
- 같은 이름이라도 판이 다르면 인원이 다르다. 상자 값은 코리아보드게임즈가 파는 판 기준이다.

## 출처

- [GenRank.com](https://www.genrank.com/ko-kr)
- 인원, 나이, 시간: [코리아보드게임즈](https://www.koreaboardgames.com) 상품 쪽. 게임마다 주소를 `data/boxes.json`에 적었다
- 글꼴: 도현, 고운돋움(SIL Open Font License, `fonts/`에 전문)
- 그림 만들기: [@resvg/resvg-js](https://github.com/yisibl/resvg-js)(MPL-2.0)
