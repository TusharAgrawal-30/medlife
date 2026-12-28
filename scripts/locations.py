"""Build an Indian city and PIN index from GeoNames cities5000.zip and IN.zip."""
import json
import statistics
import sys
import zipfile
from collections import defaultdict
from pathlib import Path


def rows(path, name):
    with zipfile.ZipFile(path) as archive, archive.open(name) as stream:
        for line in stream:
            yield line.decode().strip("\n").split("\t")


cities = {}
for row in sorted((r for r in rows(sys.argv[1], "cities5000.txt") if r[8] == "IN"),
                  key=lambda r: int(r[14]), reverse=True):
    for name in row[1:3] + row[3].split(","):
        if len(name) >= 3 and not name.isnumeric():
            cities.setdefault(name.lower(), [float(row[4]), float(row[5])])

pins = defaultdict(list)
for row in rows(sys.argv[2], "IN.txt"):
    if row[9] and row[10]:
        lat, lon = map(float, row[9:11])
        if 6 <= lat <= 38 and 68 <= lon <= 98:
            pins[row[1]].append((lat, lon))
assert len(pins) > 15000 and len(cities) > 2000
for pin, points in pins.items():
    cities[pin] = [round(statistics.median(axis), 5) for axis in zip(*points)]
Path("data/locations.json").write_text(json.dumps(cities, ensure_ascii=False, separators=(",", ":")))
