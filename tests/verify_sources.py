from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZipFile

source = Path(__file__).resolve().parents[1] / "source"
manifest_name = "MANIFEST-SHA256.json"
manifest_bytes = (source / manifest_name).read_bytes()
manifest = json.loads(manifest_bytes)
expected = set(manifest) | {manifest_name}
disk = {p.relative_to(source).as_posix() for p in source.rglob("*") if p.is_file()}
if expected != disk:
    raise SystemExit(f"FAIL | Source inventory differs: {sorted(expected.symmetric_difference(disk))}")
for name, digest in manifest.items():
    if sha256((source / name).read_bytes()).hexdigest() != digest:
        raise SystemExit(f"FAIL | Hash mismatch: {name}")
print(f"PASS | Preserved source manifest | {len(manifest)} SHA-256 entries")
if len(sys.argv) > 1:
    with ZipFile(sys.argv[1]) as archive:
        if archive.testzip() is not None:
            raise SystemExit("FAIL | ZIP CRC")
        members = {x.filename for x in archive.infolist() if not x.is_dir()}
        if members != expected:
            raise SystemExit("FAIL | ZIP inventory mismatch")
        for name in sorted(members):
            if (source / name).read_bytes() != archive.read(name):
                raise SystemExit(f"FAIL | ZIP byte comparison: {name}")
    print(f"PASS | Original ZIP byte comparison | all {len(expected)} files including the manifest")
