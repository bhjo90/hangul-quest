"""한국어기초사전에서 뽑은 자료(extract.py 결과)와 묶음 목록(pack1.txt)으로 words/<번호>.json을 만든다.

사용: python3 tools/build_words.py <krdict_mid.json> tools/pack1.txt words/1.json

단어 한 줄은 '단어 | 이모지 | 실마리 | 태국어 뜻 | 발음'이다. 발음 칸은 사전에 없는 말에만 적는다. 실마리는 동음이의어나 여러 뜻 가운데
하나를 고르는 글자로, 그 뜻의 영어·태국어 대역어나 한국어 뜻풀이에 들어 있으면 된다.
태국어 뜻을 직접 적으면 사전의 대역어 대신 그것을 쓴다.
"""
import json
import re
import sys


def short_th(s):
    """사전의 태국어 대역어에서 보기 단추에 넣을 짧은 뜻을 고른다."""
    parts = [p.strip() for p in re.split(r"[,;]", s or "") if p.strip()]
    if not parts:
        return ""
    # 사전은 친족어 따위를 '소리 옮김 : 뜻'으로 적는다. 뜻만 쓴다.
    return parts[0].split(" : ")[-1].strip()


def pick(entries, word, hint):
    cands = [e for e in entries if e["w"] == word]
    cands.sort(key=lambda e: (e["lv"] != "초급", int(e["hn"] or 0)))
    if not cands:
        return None, None, "사전에 없음"
    if hint:
        h = hint.lower()
        # 대역어가 실마리로 시작하는 뜻을 먼저, 그다음 대역어·뜻풀이에 실마리가 든 뜻을 찾는다.
        for test in (
            lambda s: any(p.strip().lower() == h for f in (s["en"], s["th"]) for p in re.split(r"[,;]", f or "")),
            lambda s: h in (s["en"] or "").lower() or h in (s["th"] or "") or h in s["def"],
        ):
            for e in cands:
                for i, s in enumerate(e["s"]):
                    if test(s):
                        return e, i, ""
        # 실마리가 품사 이름이면 그 품사의 첫 뜻을 쓴다.
        for e in cands:
            if e["pos"] == hint:
                return e, 0, ""
        return cands[0], 0, "실마리 '%s'에 맞는 뜻이 없음" % hint
    note = ""
    first = [e for e in cands if e["lv"] == cands[0]["lv"]]
    if len(first) > 1:
        note = "동음이의어 %d개, 첫째를 씀" % len(first)
    return cands[0], 0, note


def main(src, spec, out):
    entries = json.load(open(src, encoding="utf-8"))
    bundles, cur, report, seen = [], None, [], {}
    for line in open(spec, encoding="utf-8"):
        line = line.strip()
        if not line or (line.startswith("#") and not line.startswith("##")):
            continue
        if line.startswith("##"):
            th, ko, emo = [x.strip() for x in line[2:].split("/")]
            cur = {"th": th, "ko": ko, "e": emo, "words": []}
            bundles.append(cur)
            continue
        f = [x.strip() for x in line.split("|")] + ["", "", "", ""]
        word, emo, hint, over, pron = f[0], f[1], f[2], f[3], f[4]
        if pron:
            # 사전에 없는 말: 태국어 뜻과 발음을 목록에서 직접 받는다.
            cur["words"].append({"id": "x" + word, "k": word, "p": pron, "t": over, "d": "", "e": emo, "pos": "명사"})
            report.append("%-6s 직접  %-28s" % (word, over))
            continue
        e, i, note = pick(entries, word, hint)
        if e is None:
            report.append("!! %s: %s" % (word, note))
            continue
        s = e["s"][i]
        wid = e["id"] + ("" if i == 0 else "." + str(i + 1))
        if wid in seen:
            report.append("!! %s: %s와 같은 항목을 또 골랐음" % (word, seen[wid]))
        seen[wid] = word
        th = over or short_th(s["th"])
        if not th:
            report.append("!! %s: 태국어 뜻이 비었음" % word)
        cur["words"].append({
            "id": wid,
            "k": word,
            "p": (e["pron"] or word).split(",")[0].strip(),
            "t": th,
            "d": (s["thd"] or "").strip(),
            "e": emo,
            "pos": e["pos"],
        })
        report.append("%-6s %-4s %-3s %-28s | %s%s" % (word, e["lv"], e["pos"][:3], th, (s["en"] or "")[:30], ("   <-- " + note) if note else ""))
    json.dump({
        "source": "국립국어원 한국어기초사전 (https://krdict.korean.go.kr), CC BY-SA 2.0 KR",
        "bundles": bundles,
    }, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("\n".join(report))
    print("묶음 %d개, 단어 %d개" % (len(bundles), sum(len(b["words"]) for b in bundles)))
    for b in bundles:
        if len(b["words"]) != 20:
            print("!! 묶음 '%s'의 단어가 %d개" % (b["ko"], len(b["words"])))


if __name__ == "__main__":
    main(*sys.argv[1:4])
