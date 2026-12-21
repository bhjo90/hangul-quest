# 출처

## 단어 자료

`words/1.json`~`words/6.json`의 단어, 발음, 태국어 대역어와 뜻풀이는 국립국어원 한국어기초사전(https://krdict.korean.go.kr)에서 가져왔다. 보기 단추에 들어가도록 태국어 대역어를 한두 낱말로 줄이거나 고친 곳이 있다. id가 `x`로 시작하는 단어(한국, 태국, 김밥 등)는 사전에 없어 직접 적었다. `words/2.json`부터는 사전의 초급 단어 전부와 중급에서 고른 단어이고, 태국어 뜻은 사전의 첫 대역어를 검수 없이 그대로 썼다. 단어에 붙인 이모지와 중급 단어 고르기는 언어 모델이 했다(고른 결과는 `tools/pack_rest.tsv`).

이 자료는 원본과 같은 조건인 크리에이티브 커먼즈 저작자표시-동일조건변경허락 2.0 대한민국 라이선스(CC BY-SA 2.0 KR, https://creativecommons.org/licenses/by-sa/2.0/kr/)로 배포한다.

`words/sentences.json`의 생존 문장과 태국어 뜻은 직접 썼다.

## 아바타 그림

`avatar/px/`의 도트 그림(몸, 머리, 옷, 신발, 모자, 장신구, 펫, 배경)은 이 앱을 위해 그림 생성 AI(OpenAI Codex CLI의 그림 생성 기능)로 새로 만든 것이다. 기존 게임이나 캐릭터의 그림을 가져오거나 본뜨지 않았다. 만드는 데 쓴 지시문은 `tools/avatar_items.tsv`와 `tools/avatar_gen.py`에 있다.
