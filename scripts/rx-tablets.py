"""Refresh the RxTerms reference after running npm run products."""
import gzip, json, re, sys, urllib.request
from pathlib import Path

url = "https://rxnav.nlm.nih.gov/REST/RxTerms/allconcepts.json"
source = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(url,timeout=45).read()
with gzip.open(".india-products.gz") as f:
    available = {row[1].lower().replace(" ", "").replace("(", "").replace(")", "") for row in json.load(f)}
terms = {}
for row in json.loads(source)["minConceptGroup"]["minConcept"]:
    match = re.fullmatch(r"([a-zA-Z]+) (\d+(?:\.\d+)?) MG Oral Tablet", row["fullName"])
    if match and row["termType"] == "SCD":
        name = match[1].lower() + " " + match[2] + "mg"
        if name.replace(" ", "") in available:
            terms.setdefault(name,set()).add(row["rxcui"])
unique = {key: next(iter(ids)) for key,ids in sorted(terms.items()) if len(ids)==1}
assert len(unique)>50
Path("src/services/rx-tablets.json").write_text(json.dumps(unique,indent=2)+"\n")
