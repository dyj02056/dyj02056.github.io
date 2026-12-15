"""이력서 PDF -> src/assets/projects/<slug>/ 에 스크린샷(shot-N.png)과 구조도(structure.png) 추출.

사용: python -I scripts/extract-assets.py <pdf경로>
- 금지 문자열은 저장소에 두지 않는다: .privacy-blocklist(또는 환경변수 PRIVACY_BLOCKLIST, 줄바꿈 구분)에서 읽는다.
- 구조도 렌더링 전에 해당 쪽의 금지 문자열 영역을 redact 처리한다(팀원 실명은 "팀원"으로 대체).
- 증명사진(1쪽 이미지)은 추출하지 않는다.
"""
import os
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "assets" / "projects"

# slug -> [(쪽, 쪽 안 임베드 이미지 순번)] ; 1-based. 리스트 순서가 shot-N 의 N.
SHOTS = {
    "ai-input-protection-gateway": [(7, 1), (7, 2)],
    "login-watchdog": [(9, 1), (9, 2)],
    "wifi-traffic": [(11, 1), (11, 2)],
    "multitude-llm": [(13, 1)],
    "local-llm-build": [(14, 1)],
    "ai-chatbot-widget": [(15, 1), (15, 2)],
    "doc-chatbot": [(16, 1)],
}

# login-watchdog 구조도는 임베드 이미지(8쪽 1번)
STRUCTURE_EMBEDDED = {"login-watchdog": (8, 1)}

# 나머지 구조도: slug -> (쪽, Rect(x0, y0, x1, y1)) in PDF points. 2x 렌더링을 눈으로 보고 정함.
STRUCTURE_CLIPS = {
    "ai-input-protection-gateway": (6, pymupdf.Rect(28, 250, 568, 455)),
    "wifi-traffic": (10, pymupdf.Rect(28, 278, 568, 448)),
    "multitude-llm": (12, pymupdf.Rect(28, 249, 568, 382)),
    "local-llm-build": (14, pymupdf.Rect(28, 250, 568, 380)),
    "ai-chatbot-widget": (15, pymupdf.Rect(28, 238, 568, 424)),
    "doc-chatbot": (16, pymupdf.Rect(28, 251, 568, 445)),
}
ZOOM = 3
NAME_PAGE = 10  # 팀원 실명이 텍스트 레이어로 존재해야 하는 쪽(양성 대조)


def load_blocklist():
    env = os.environ.get("PRIVACY_BLOCKLIST")
    if env:
        items = env.splitlines()
    else:
        items = (ROOT / ".privacy-blocklist").read_text(encoding="utf-8").splitlines()
    return [s.strip() for s in items if s.strip()]


def save_embedded(doc, page_no, idx, dest):
    xref = doc[page_no - 1].get_images(full=True)[idx - 1][0]
    pix = pymupdf.Pixmap(doc, xref)
    if pix.alpha or pix.colorspace is None or pix.colorspace.n not in (1, 3):
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    info = doc[page_no - 1].get_images(full=True)[idx - 1]
    smask = info[1]
    if smask:
        pix = pymupdf.Pixmap(pix, pymupdf.Pixmap(doc, smask))
    dest.parent.mkdir(parents=True, exist_ok=True)
    pix.save(str(dest))
    return pix.width, pix.height


def redact_page(page, blocklist, counts, name_idx):
    """페이지의 금지 문자열 영역을 redact. 실명 항목(name_idx)은 '팀원'으로 대체."""
    for i, b in enumerate(blocklist):
        is_name = i in name_idx
        rects = []
        for r in page.search_for(b):
            if is_name:  # '팀원(실명)' 처럼 한 단어면 단어 전체를 '팀원' 하나로
                for w in page.get_text("words"):
                    wr = pymupdf.Rect(w[:4])
                    if wr.contains(r.tl) and b in w[4]:
                        r = wr
                        break
            rects.append(r)
        counts[i] = counts.get(i, 0) + len(rects)
        for r in rects:
            if is_name:
                page.add_redact_annot(r, text="팀원", fontname="korea", fontsize=11,
                                      fill=(1, 1, 1), align=pymupdf.TEXT_ALIGN_LEFT)
            else:
                page.add_redact_annot(r, fill=(1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)


def main(pdf_path):
    blocklist = load_blocklist()
    doc = pymupdf.open(pdf_path)

    # 1) 스크린샷·임베드 구조도 (원본 픽셀 그대로)
    for slug, shots in SHOTS.items():
        for n, (pg, idx) in enumerate(shots, 1):
            w, h = save_embedded(doc, pg, idx, OUT / slug / f"shot-{n}.png")
            print(f"{slug}/shot-{n}.png {w}x{h}")
    for slug, (pg, idx) in STRUCTURE_EMBEDDED.items():
        w, h = save_embedded(doc, pg, idx, OUT / slug / "structure.png")
        print(f"{slug}/structure.png {w}x{h} (embedded)")

    # 2) 팀원 실명 항목 식별: NAME_PAGE 쪽 텍스트 레이어에서 찾아지는 항목 = 실명
    name_page = doc[NAME_PAGE - 1]
    name_idx = {i for i, b in enumerate(blocklist) if name_page.search_for(b)}
    if not name_idx:
        sys.exit(f"FAIL: {NAME_PAGE}쪽에서 팀원 실명 항목이 0건(텍스트 레이어 확인 필요)")

    # 3) redact 후 구조도 렌더링
    counts = {}
    pages = sorted({pg for pg, _ in STRUCTURE_CLIPS.values()})
    for pg in pages:
        redact_page(doc[pg - 1], blocklist, counts, name_idx)
    print("redaction hits by blocklist index:", {i: counts.get(i, 0) for i in range(len(blocklist))})
    if not any(counts.get(i, 0) >= 1 for i in name_idx):
        sys.exit("FAIL: 실명 redaction 0건")

    for slug, (pg, rect) in STRUCTURE_CLIPS.items():
        page = doc[pg - 1]
        left = page.get_text(clip=rect)
        bad = [i for i, b in enumerate(blocklist) if b in left]
        assert not bad, f"{slug}: 금지 문자열 잔존 index={bad}"
        pix = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), clip=rect)
        dest = OUT / slug / "structure.png"
        dest.parent.mkdir(parents=True, exist_ok=True)
        pix.save(str(dest))
        print(f"{slug}/structure.png {pix.width}x{pix.height} (p{pg} clip)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python -I scripts/extract-assets.py <pdf>")
    main(sys.argv[1])
