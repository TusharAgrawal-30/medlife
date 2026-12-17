"""Refresh Indian product references from Kaggle's public dataset API."""
import ast
import csv
import gzip
import io
import json
import subprocess
import tempfile
import zipfile
from pathlib import Path

url = "https://www.kaggle.com/api/v1/datasets/download/rishgeeky/indian-pharmaceutical-products"
target = Path(".india-products.gz")

def products(archive):
    with zipfile.ZipFile(archive) as data:
        entry = data.getinfo("indian_pharmaceutical_products_clean.csv")
        if entry.file_size > 250_000_000:
            raise ValueError("Unexpected dataset size")
        with data.open(entry) as raw:
            for row in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig")):
                if row["is_discontinued"].lower() != "false":
                    continue
                name = row["brand_name"].strip()
                parts = ast.literal_eval(row["active_ingredients"] or "[]")
                ingredients = [p["full_description"].strip() for p in parts]
                if name and ingredients and all(ingredients):
                    yield [name, " + ".join(ingredients), row["manufacturer"].strip()]

def refresh(archive):
    rows = sorted(products(archive))
    if len(rows) < 10000:
        raise ValueError("Incomplete product feed")
    with tempfile.NamedTemporaryFile(dir=".", delete=False) as temp:
        temp.write(gzip.compress(json.dumps(rows,ensure_ascii=False).encode(),compresslevel=5))
    Path(temp.name).replace(target)
    print(len(rows), "Indian product references")

if __name__ == "__main__":
    with tempfile.TemporaryFile() as archive:
        subprocess.run(["curl","-fsSL","--proto","=https","--retry","2","--max-time","240",url],stdout=archive,check=True)
        refresh(archive)
