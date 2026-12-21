"""앞 300개(words/1.json) 뒤에 이어질 단어 묶음을 만든다. 한국어기초사전의 초급 전부와, 고른 중급을 쓴다.

사용: python3 tools/build_rest.py <krdict_mid.json>

tools/pack_rest.tsv 한 줄은 '사전 id <탭> 등급 <탭> 점수 <탭> 이모지'다. 초급은 전부 넣으므로 점수가 '-'이고,
중급은 "한국에 막 온 십대가 집·학교·가게·길에서 마주칠 말인가"를 언어 모델이 매긴 점수(3 거의 날마다, 2 주마다)다.
중급은 생활 범주에 고르게 나눠, 전체가 TOTAL개가 되는 만큼만 점수 높은 것부터 쓴다.
순서: 범주마다 20개 묶음을 만들고 범주를 돌아가며 하나씩 낸다. 20개가 안 되는 나머지는 '여러 가지' 묶음에 모은다.
태국어 뜻은 사전의 첫 대역어를 그대로 쓰고 검수하지 않는다.
"""
import collections
import json
import sys

from build_words import short_th

TOTAL = 2700      # 이 스크립트가 만드는 단어 수(앞 300개와 합쳐 3,000개)
PER_PACK = 27     # 파일 하나에 넣는 묶음 수
BAD_POS = {"조사", "어미", "접사", "품사 없음", "보조 동사", "보조 형용사"}

# (한국어 이름, 태국어 이름, 이모지, 사전 의미 범주의 앞머리들, 중급을 한 바퀴에 몇 개 뽑나). 위에서부터 먼저 맞는 범주에 넣는다.
GROUPS = [
    ("음식", "อาหาร", "🍚", ["식생활"], 2),
    ("학교", "โรงเรียน", "🏫", ["교육"], 2),
    ("길과 탈것", "การเดินทาง", "🚌", ["사회 생활 > 교통", "개념 > 위치", "개념 > 지역", "주생활 > 주거 지역"], 2),
    ("집", "บ้าน", "🏠", ["주생활"], 2),
    ("몸과 건강", "ร่างกายและสุขภาพ", "💪", ["인간 > 신체", "인간 > 용모", "인간 > 감각", "인간 > 체력", "인간 > 생리", "삶 > 병", "삶 > 치료", "삶 > 약품"], 2),
    ("마음", "ความรู้สึก", "💗", ["인간 > 감정", "인간 > 성격", "인간 > 태도"], 2),
    ("사람과 생활", "คนและชีวิต", "👪", ["삶 > 일상", "삶 > 친족", "삶 > 삶의", "삶 > 가족", "사회 생활 > 인간관계", "인간 > 사람의 종류", "사회 생활 > 직업", "사회 생활 > 직위", "사회 생활 > 직장", "개념 > 인칭"], 2),
    ("때", "เวลา", "⏰", ["개념 > 시간", "개념 > 빈도", "개념 > 순서"], 1),
    ("옷", "เสื้อผ้า", "👗", ["의생활"], 2),
    ("말과 연락", "การพูดคุย", "💬", ["사회 생활 > 통신", "사회 생활 > 소통", "사회 생활 > 매체", "사회 생활 > 언어", "사회 생활 > 말", "인간 > 소리", "개념 > 의문", "개념 > 접속", "개념 > 지시"], 2),
    ("돈과 가게", "เงินและร้านค้า", "🛒", ["경제 생활"], 2),
    ("놀이와 문화", "งานอดิเรก", "🎮", ["삶 > 여가", "문화", "스포츠"], 2),
    ("자연", "ธรรมชาติ", "🌳", ["자연", "동식물"], 2),
    ("수와 양", "จำนวน", "🔢", ["개념 > 수", "개념 > 세는", "개념 > 양"], 1),
    ("모양과 느낌", "ลักษณะ", "🎨", ["개념 > 모양", "개념 > 색깔", "개념 > 성질", "개념 > 정도", "개념 > 온도", "개념 > 밝기", "개념 > 속도"], 1),
    ("생각과 일", "ความคิดและงาน", "💡", [], 1),   # 나머지 전부
]
MIXED = ("여러 가지", "รวมมิตร", "🧺")


def group_of(e):
    cat = (e["cat"] or ["-"])[0]
    for i, g in enumerate(GROUPS):
        if any(cat.startswith(p) for p in g[3]):
            return i
    return len(GROUPS) - 1


def main(src):
    entries = {e["id"]: e for e in json.load(open(src, encoding="utf-8"))}
    p1 = json.load(open("words/1.json", encoding="utf-8"))
    seen = {(w["k"], w["t"]) for b in p1["bundles"] for w in b["words"]}
    used = collections.Counter(b["ko"].rstrip(" 0123456789") for b in p1["bundles"])
    pools = {"초급": collections.defaultdict(list), "중급": collections.defaultdict(list)}
    for line in open("tools/pack_rest.tsv", encoding="utf-8"):
        f = line.rstrip("\n").split("\t")
        e = entries.get(f[0])
        if not e or e["pos"] in BAD_POS or not e["s"] or not e["s"][0]["th"]:
            continue
        s = e["s"][0]
        w = {"id": e["id"], "k": e["w"], "p": (e["pron"] or e["w"]).split(",")[0].strip(), "t": short_th(s["th"]),
             "d": (s["thd"] or "").strip(), "e": f[3].strip(), "pos": e["pos"]}
        if not w["t"] or (w["k"], w["t"]) in seen:
            continue
        seen.add((w["k"], w["t"]))
        pools[f[1]][group_of(e)].append((-(int(f[2]) if f[2].isdigit() else 0), (e["cat"] or ["-"])[0], len(pools[f[1]][group_of(e)]), w))

    n_el = sum(len(v) for v in pools["초급"].values())
    need = TOTAL - n_el
    # 중급: 범주를 돌아가며 점수 높은 것부터 뽑는다.
    for v in pools["중급"].values():
        v.sort(key=lambda x: (x[0], x[2]))
    picked, took = collections.defaultdict(list), 0
    while took < need:
        before = took
        for gi, g in enumerate(GROUPS):
            for _ in range(g[4]):
                rest = pools["중급"][gi]
                if rest and took < need:
                    picked[gi].append(rest.pop(0))
                    took += 1
        if took == before:
            sys.exit("중급 후보가 모자란다: %d개 더 필요" % (need - took))

    bundles, tail = [], []

    def emit(src_pools):
        chunks = []
        for gi in range(len(GROUPS)):
            ws = [x[3] for x in sorted(src_pools.get(gi, []), key=lambda x: (x[1], x[2]))]   # 범주 안에서는 작은 범주끼리 모은다.
            full = len(ws) // 20 * 20
            chunks.append([ws[i:i + 20] for i in range(0, full, 20)])
            tail.extend(ws[full:])
        for r in range(max(len(c) for c in chunks)):
            for gi, c in enumerate(chunks):
                if r < len(c):
                    add(GROUPS[gi], c[r])
        while len(tail) >= 20:
            add(MIXED, tail[:20])
            del tail[:20]

    def add(g, ws):
        used[g[0]] += 1
        bundles.append({"th": "%s %d" % (g[1], used[g[0]]), "ko": "%s %d" % (g[0], used[g[0]]), "e": g[2], "words": ws})

    emit(pools["초급"])
    emit(picked)
    if tail:
        sys.exit("단어가 %d개 남았다(전체가 20의 배수가 아님)" % len(tail))
    n = 0
    for i in range(0, len(bundles), PER_PACK):
        n += 1
        json.dump({"source": p1["source"], "bundles": bundles[i:i + PER_PACK]}, open("words/%d.json" % (n + 1), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("초급 %d개 + 중급 %d개 = %d개, 묶음 %d개, 파일 %d개(words/2.json ~ words/%d.json)" % (n_el, took, n_el + took, len(bundles), n, n + 1))
    print("이모지 붙은 단어 %d개" % sum(1 for b in bundles for w in b["words"] if w["e"]))
    print("중급 범주별:", ", ".join("%s %d" % (GROUPS[gi][0], len(v)) for gi, v in sorted(picked.items())))
    print("묶음 순서:", " | ".join(b["ko"] for b in bundles))


if __name__ == "__main__":
    main(sys.argv[1])
