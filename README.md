# Hangul Quest

태국어 화자가 한글과 한국어 기초 단어를 익히는 게임형 웹앱이다. 빌드 없이 `index.html`, `app.css`, `app.js`와 `words/` 자료만으로 돈다.

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

아바타 그림은 `avatar/px/`에 있는 221칸짜리 투명 PNG 조각이고, `avatar/avatar.js`가 이를 순서대로 포개 그린다. 조각을 새로 만들려면 `tools/avatar_items.tsv`에 한 줄을 더하고 `python3 tools/avatar_gen.py all`(코덱스 CLI 필요)로 그림을 받은 뒤 `python3 tools/avatar_cut.py`로 오린다. 물건 이름과 값은 `avatar/avatar.js`의 목록에 적는다.

골드와 기록을 구글 시트에 남기고 칭찬 골드를 보내려면 `apps-script/Code.gs`와 `apps-script/history.js`를 시트의 스크립트 프로젝트에 함께 넣어 웹 앱으로 배포하고 그 주소를 `config.js`에 넣는다. 명령줄로 하려면 `apps-script/`에서 `clasp create-script --type sheets`, `clasp push`, `clasp create-deployment`를 차례로 돌린다(웹 앱 설정은 `apps-script/appsscript.json`에 있다). 스크립트를 고친 뒤에는 `clasp push`와 `clasp create-deployment -i <배포 ID>`로 같은 주소에 새 판을 올린다. 칭찬은 `praise.html`에서 보낸다. 같은 화면에서 관문 시험 상금을 '지급함'으로 표시한다. 시트에는 일별 기록, 주간 성적표, 백업, 칭찬, 관문, 뜻 신고 탭이 생긴다. 입국 날짜와 관문별 상금은 `config.js`에서 바꾼다.

기기를 바꾸기 전에는 ‘나’ 화면에서 복구 코드를 적어 둔다. 새 폰에서는 첫 닉네임 입력 화면의 ‘กู้คืนข้อมูลเดิม’으로 복구한다. 이미 두 기기에서 따로 공부했다면 각 백업과 일별 기록을 보관한 뒤 기기 ID로 대조한다. 닉네임만으로 자동 병합하지 않는다.

학습 날짜가 겹치지 않고 이전 폰에 별도 구매·칭찬·쉬기권·관문 정산이 없을 때는 관리자가 일별 행을 새 기기로 옮기고 백업 탭의 새 기기 E열에 이전 기록을 넣을 수 있다. 형식은 `tests/history.test.js`를 참고한다. `since`는 새 폰이 일별 기록을 다시 보낼 첫날이다. 앱과 서버는 동일한 이전 ID를 한 번만 적용한다. 새 폰의 동기화를 확인할 때까지 E열을 유지한다. 개인별 자료는 저장소에 올리지 않는다.

단어는 3,000개이고 `words/1.json`~`words/6.json`에 20개 묶음으로 들어 있다. 앱은 여섯 파일을 한꺼번에 받지 않고 배운 만큼만 차례로 받는다. 단어 자료를 다시 만들려면 한국어기초사전 JSON 전체를 받아 `tools/extract.py`로 초급·중급을 뽑은 뒤, 앞 300개는 `tools/build_words.py`(목록 `tools/pack1.txt`), 나머지 2,700개는 `tools/build_rest.py`(목록 `tools/pack_rest.tsv`)로 만든다. 자료 출처와 이용 조건은 `CREDITS.md`에 있다.
