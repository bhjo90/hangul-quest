# Hangul Quest

태국어 화자가 한글과 한국어 기초 단어를 익히는 게임형 웹앱이다. 빌드 없이 `index.html`, `app.css`, `app.js`와 `words/` 자료만으로 돈다.

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

아바타 그림은 `avatar/px/`에 있는 221칸짜리 투명 PNG 조각이고, `avatar/avatar.js`가 이를 순서대로 포개 그린다. 조각을 새로 만들려면 `tools/avatar_items.tsv`에 한 줄을 더하고 `python3 tools/avatar_gen.py all`(코덱스 CLI 필요)로 그림을 받은 뒤 `python3 tools/avatar_cut.py`로 오린다. 물건 이름과 값은 `avatar/avatar.js`의 목록에 적는다.

골드와 기록을 구글 시트에 남기고 칭찬 골드를 보내려면 `apps-script/Code.gs`를 시트에 붙여 웹 앱으로 배포하고 그 주소를 `config.js`에 넣는다. 칭찬은 `praise.html`에서 보낸다.

단어 자료를 다시 만들려면 한국어기초사전 JSON 전체를 받아 `tools/extract.py`로 초급·중급을 뽑은 뒤 `tools/build_words.py`를 돌린다. 자료 출처와 이용 조건은 `CREDITS.md`에 있다.
