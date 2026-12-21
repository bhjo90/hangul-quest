# Hangul Quest

태국어 화자가 한글과 한국어 기초 단어를 익히는 게임형 웹앱이다. 빌드 없이 `index.html`, `app.css`, `app.js`와 `words/` 자료만으로 돈다.

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

단어 자료를 다시 만들려면 한국어기초사전 JSON 전체를 받아 `tools/extract.py`로 초급·중급을 뽑은 뒤 `tools/build_words.py`를 돌린다. 자료 출처와 이용 조건은 `CREDITS.md`에 있다.
