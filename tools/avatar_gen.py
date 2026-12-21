"""도트 아바타 물건 그림을 코덱스 그림 생성(편집)으로 만든다.
사용: python3 tools/avatar_gen.py <바탕 그림 이름> <새 그림 이름> "<더할 물건 설명>"   한 장
      python3 tools/avatar_gen.py all [이름 앞머리]                                목록(avatar_items.tsv)에서 아직 없는 것 전부
바탕 그림에 물건 하나만 더한 그림을 avatar/gen/<새 그림 이름>.png로 받는다. 바탕과의 차이만 오려 내는 일은 avatar_cut.py가 한다."""
import subprocess, sys, pathlib
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEN = ROOT / "avatar" / "gen"
HEAD = "Use your image generation tool in EDIT mode with the attached image as the input image, and save the result as {name}.png in the current directory. Do not write drawing code. Reply with the saved path only.\n\nEdit instruction: this image is a paper-doll base for a dress-up game. Keep everything exactly the same: canvas size, character position and scale, pose, head, ears, body, everything the character already wears, outline style, chibi pixel-art style, and the flat pure green (#00FF00) background. "
ITEM = "ADD ONLY this one item, drawn in the same chibi pixel-art style with the same pixel size, the same dark tinted outlines and soft 3-tone pixel shading:\n\n{item}\n\nDo not add, move or change anything else. No ground shadow, no text, no letters, no border."
FACE = "CHANGE ONLY the facial expression (eyes, eyebrows, mouth, blush), drawn in the same style with the same eye color:\n\n{item}\n\nThe head shape, ears, skin, body and clothes stay identical. Do not add anything else. No text, no border."

BG = "Use your image generation tool to create ONE square image and save it as {name}.png in the current directory. Do not write drawing code. Reply with the saved path only.\n\nImage: a pixel-art background scene for a 2D dress-up game, with the chunky pixel size and soft 3-tone shading of classic 2D side-scrolling MMORPG town maps, dark tinted outlines, crisp square pixels, no blur. Scene: {item} Composition: eye-level front view; a flat walkable ground strip across the bottom fifth of the image where a character will stand in the center; the center of the image is kept calm and uncluttered so a character placed there reads clearly. No people, no characters, no animals, no text, no letters, no logos, no border."

def gen(base, name, item):
    bg = name.startswith("bg_")
    prompt = (BG if bg else HEAD + (FACE if name.startswith("face_") else ITEM)).format(name=name, item=item)
    r = subprocess.run(["codex", "exec", "--disable", "hooks", "--skip-git-repo-check", "--sandbox", "workspace-write"] + ([] if bg else ["-i", f"{base}.png"]) + ["-"],
                       input=prompt, text=True, capture_output=True, cwd=GEN)
    ok = (GEN / f"{name}.png").exists()
    print(name, "OK" if ok else "FAIL " + r.stdout[-300:], flush=True)

if sys.argv[1] == "all":
    pre = sys.argv[2] if len(sys.argv) > 2 else ""
    rows = [l.split("\t") for l in (ROOT / "tools" / "avatar_items.tsv").read_text(encoding="utf-8").splitlines() if l.strip()]
    todo = [r for r in rows if r[1].startswith(pre) and not (GEN / f"{r[1]}.png").exists() and (r[0] == "-" or (GEN / f"{r[0]}.png").exists())]
    with ThreadPoolExecutor(5) as ex: list(ex.map(lambda r: gen(*r), todo))
else:
    gen(*sys.argv[1:4])
