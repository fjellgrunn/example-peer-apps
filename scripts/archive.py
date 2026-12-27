"""Build the offline ZIP with stable names, permissions, order and timestamps."""

from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

folder = Path(".build/quickstarts")
target = folder.with_name("fjell-peer-quickstarts-docs-2026-12-27.zip")
if len(list(folder.glob("*.html"))) != 6:
    raise SystemExit("Run npm run build first")
with ZipFile(target, "w", ZIP_DEFLATED) as archive:
    for file in sorted(folder.rglob("*")):
        if file.is_symlink():
            raise ValueError("No symlinks in offline builds")
        if file.is_file():
            name = "fjell-peer-quickstarts/" + file.relative_to(folder).as_posix()
            info = ZipInfo(name, date_time=(2026, 12, 26, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, file.read_bytes(), compress_type=ZIP_DEFLATED)
print(sha256(target.read_bytes()).hexdigest(), target)
