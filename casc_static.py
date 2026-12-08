"""Read-only reader for the Steam (static container) Diablo IV storage.

usage: python casc_static.py <Diablo IV dir> <out dir> <regex on virtual path>...
Matching files are written to <out dir>; the game folder is only ever opened 'rb'.
"""
import re
import struct
import sys
import zlib
from pathlib import Path


class Storage:
    def __init__(self, game_dir):
        self.data = Path(game_dir) / "Data"
        self.cfg = {}
        for line in (self.data / ".build.config").read_text().splitlines():
            if "=" in line and not line.startswith("#"):
                key, val = line.split("=", 1)
                self.cfg[key.strip()] = val.split()
        self.index_bits = int(self.cfg["key-layout-index-bits"][0])

    def _read_blob(self, ekey):
        hi = int.from_bytes(ekey[8:16], "big")
        pos = 56 - self.index_bits

        def take(bits):
            nonlocal pos
            pos -= bits
            return (hi >> pos) & ((1 << bits) - 1)

        layout = (hi >> pos) & ((1 << self.index_bits) - 1)
        spec = [int(x) for x in self.cfg[f"key-layout-{layout}"]] + [0]
        chunk, archive, offset = take(spec[0]), take(spec[1]), take(spec[2])
        flags = spec[3]
        folder = self.data / f"{chunk:03}"
        if spec[2] == 0:  # loose file, one blob per file
            names = [f"{archive:x}-child.dat", f"{archive:x}-payload.dat",
                     f"0x{archive:04x}-child.dat", f"0x{archive:04x}-payload.dat"]
            path = next(folder / n for n in names if (folder / n).exists())
            return decode(path.read_bytes(), allow_raw=True)
        path = folder / f"0x{archive:04x}-{'meta' if flags == 0 else 'payload'}.dat"
        with open(path, "rb") as f:
            f.seek(offset * (flags or 1))
            head = f.read(8)
            if head[:4] == b"BLTE":
                hsize = int.from_bytes(head[4:8], "big")
                table = f.read(hsize - 8)
                count = int.from_bytes(table[1:4], "big")
                body = sum(int.from_bytes(table[4 + i * 24:8 + i * 24], "big") for i in range(count))
                return decode(head + table + f.read(body))
            if head[:1] == b"\x78":
                f.seek(-len(head), 1)
                d, out = zlib.decompressobj(), []
                while not d.eof:
                    block = f.read(1 << 16)
                    if not block:
                        raise ValueError("truncated zlib blob")
                    out.append(d.decompress(block))
                return b"".join(out)
        raise ValueError(f"unrecognised blob header {head[:4]!r} in {path}")

    def read(self, spans):
        return b"".join(self._read_blob(k) for k in spans)

    def walk(self):
        """Yield (virtual path, [ekey, ...]) for every file in the VFS."""
        subdirs = {}
        for key, val in self.cfg.items():
            if re.fullmatch(r"vfs-(root|\d+)", key):
                ekey = bytes.fromhex(val[1])
                subdirs[ekey[:9]] = ekey
        yield from self._tvfs(bytes.fromhex(self.cfg["vfs-root"][1]), "", subdirs)

    def _tvfs(self, ekey, prefix, subdirs):
        blob = self._read_blob(ekey)
        if blob[:4] != b"TVFS":
            raise ValueError("not a TVFS manifest")
        ekey_size = blob[6]
        path_off, path_size, vfs_off, _, cft_off, cft_size = struct.unpack(">6I", blob[12:36])
        width = 1 if cft_size <= 0xFF else 2 if cft_size <= 0xFFFF else 3 if cft_size <= 0xFFFFFF else 4

        def entries(pos, end, base):
            current = base
            while pos < end:
                if blob[pos] == 0:
                    current += "/"
                    pos += 1
                if pos < end and blob[pos] != 0xFF:
                    n = blob[pos]
                    current += blob[pos + 1:pos + 1 + n].decode("utf-8", "replace")
                    pos += 1 + n
                if pos < end and blob[pos] == 0:
                    current += "/"
                    pos += 1
                if pos < end and blob[pos] == 0xFF:
                    value = int.from_bytes(blob[pos + 1:pos + 5], "big")
                    pos += 5
                    if value & 0x80000000:
                        size = (value & 0x7FFFFFFF) - 4
                        yield from entries(pos, pos + size, current)
                        pos += size
                    else:
                        yield current, value
                    current = base
                else:
                    current += "/"

        start, end = path_off, path_off + path_size
        if blob[start] == 0xFF and blob[start + 1] & 0x80:
            start += 5
        for name, offset in entries(start, end, ""):
            pos = vfs_off + offset
            count = blob[pos]
            if not 1 <= count <= 224:
                continue
            pos += 1
            spans = []
            for _ in range(count):
                cft = cft_off + int.from_bytes(blob[pos + 8:pos + 8 + width], "big")
                spans.append(blob[cft:cft + max(ekey_size, 16)])
                pos += 8 + width
            full = prefix + name.strip("/")
            sub = subdirs.get(spans[0][:9]) if count == 1 else None
            if sub:
                yield from self._tvfs(sub, full + "/", subdirs)
            else:
                yield full, spans


def decode(raw, allow_raw=False):
    """Decode one BLTE (or bare zlib) blob."""
    if raw[:4] == b"BLTE":
        hsize = int.from_bytes(raw[4:8], "big")
        count = int.from_bytes(raw[9:12], "big")
        pos, out = hsize, []
        for i in range(count):
            size = int.from_bytes(raw[12 + i * 24:16 + i * 24], "big")
            block = raw[pos:pos + size]
            pos += size
            if block[:1] == b"N":
                out.append(block[1:])
            elif block[:1] == b"Z":
                out.append(zlib.decompress(block[1:]))
            else:
                raise ValueError(f"unsupported BLTE block mode {block[:1]!r}")
        return b"".join(out)
    if raw[:1] == b"\x78":
        return zlib.decompress(raw)
    if allow_raw:
        return raw
    raise ValueError("unknown blob")


if __name__ == "__main__":
    game, out, patterns = sys.argv[1], Path(sys.argv[2]), [re.compile(p, re.I) for p in sys.argv[3:]]
    storage = Storage(game)
    out.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, spans in storage.walk():
        total += 1
        if any(p.search(name) for p in patterns):
            safe = re.sub(r"[^A-Za-z0-9._-]", "_", name)
            try:
                data = storage.read(spans)
            except Exception as exc:  # report and keep going
                print("FAILED", name, exc)
                continue
            (out / safe).write_bytes(data)
            print(name, len(spans), len(data))
    print("files in VFS:", total)
