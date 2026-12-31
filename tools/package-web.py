"""Package SkywardJourney's built web distribution into skyward-journey-web.zip."""
import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
COVER = ROOT / "assets" / "cover.webp"
OUT = ROOT / "skyward-journey-web.zip"
REQUIRED_BAKED = ("baked/ch1.skyw", "baked/ch2.skyw", "baked/ch3.skyw")


def check_file(path: Path, label: str) -> None:
    if path.is_symlink():
        raise SystemExit(f"Refusing symlink: {label}")
    if not path.is_file() or path.stat().st_size == 0:
        raise SystemExit(f"Missing or empty required file: {label} ({path})")


def collect_dir(folder: Path, prefix: str) -> list[tuple[Path, str]]:
    if not folder.is_dir():
        raise SystemExit(f"Missing required directory: {folder}")
    items: list[tuple[Path, str]] = []
    for entry in sorted(folder.rglob("*")):
        if entry.is_symlink():
            raise SystemExit(f"Refusing symlink in {prefix}: {entry}")
        if entry.is_dir():
            continue
        if not entry.is_file() or entry.stat().st_size == 0:
            raise SystemExit(f"Empty or non-regular file in {prefix}: {entry}")
        rel = entry.relative_to(folder).as_posix()
        if any(part in ("", ".", "..") for part in rel.split("/")) or "\\" in rel:
            raise SystemExit(f"Unsafe archive path: {prefix}{rel}")
        items.append((entry, f"{prefix}{rel}"))
    return items


def main() -> None:
    index_html = DIST / "index.html"
    check_file(index_html, "dist/index.html")
    check_file(COVER, "assets/cover.webp")

    asset_entries = collect_dir(DIST / "assets", "assets/")
    baked_entries = collect_dir(DIST / "baked", "baked/")

    if not any(name.endswith(".js") for _, name in asset_entries):
        raise SystemExit("dist/assets/ contains no .js bundle")
    if not any(name.endswith(".css") for _, name in asset_entries):
        raise SystemExit("dist/assets/ contains no .css bundle")

    baked_names = {name for _, name in baked_entries}
    for req in REQUIRED_BAKED:
        if req not in baked_names:
            raise SystemExit(f"Missing required baked world pack: {req}")

    entries: list[tuple[Path, str, int]] = [
        (index_html, "index.html", ZIP_DEFLATED),
        (COVER, "cover.webp", ZIP_STORED),
        *((src, arc, ZIP_DEFLATED) for src, arc in asset_entries),
        *((src, arc, ZIP_STORED) for src, arc in baked_entries),
    ]

    tmp = OUT.with_suffix(".zip.tmp")
    try:
        with ZipFile(tmp, "w", allowZip64=False) as archive:
            for src, arc, method in entries:
                archive.write(src, arcname=arc, compress_type=method)
        tmp.replace(OUT)
    except Exception:
        if tmp.exists():
            tmp.unlink()
        raise

    digest = hashlib.sha256(OUT.read_bytes()).hexdigest()
    size_mb = OUT.stat().st_size / (1024 * 1024)
    print(f"Packaged {len(entries)} files into {OUT.name} ({size_mb:.2f} MiB)")
    print(f"SHA-256: {digest}")


if __name__ == "__main__":
    main()
