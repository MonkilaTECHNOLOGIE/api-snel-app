"""Extract selected data rows from the legacy phpMyAdmin MySQL dump."""
import json, re, sys

source = sys.argv[1]
target = sys.argv[2]
sql = open(source, encoding="utf-8").read()
# Include every legacy table except user tables, which can contain plaintext passwords.
tables = ["abonnes", "abonne_recepteur", "avenue", "cabines", "couter", "cvs", "departs", "direction", "dkx", "feeder", "feeder_cat", "feeder_trocons", "mode_operatoire", "mode_operatoire_detail", "mode_operatoire_executed", "mode_operatoire_feeder", "msibstalation", "msibstalation_caracteristique", "panne_cable", "panne_feeder", "pertubation_depart", "perturbations", "perturbations_sous_station", "recepteur", "releve", "s/s_30kv", "sous_station"]

def parse_value(v):
    v=v.strip()
    if v.upper()=="NULL": return None
    if v.startswith("'") and v.endswith("'"):
        v=v[1:-1]
        return re.sub(r"\\([\\'\"nrtbZ])", lambda m: {"n":"\n","r":"\r","t":"\t","b":"\b","Z":"\x1a"}.get(m.group(1),m.group(1)), v)
    try: return int(v)
    except ValueError:
        try: return float(v)
        except ValueError: return v

def tuples(text):
    rows=[]; i=0
    while i<len(text):
        if text[i]!='(': i+=1; continue
        i+=1; fields=[]; start=i; quoted=False; escaped=False; depth=0
        while i<len(text):
            c=text[i]
            if escaped: escaped=False
            elif c=='\\' and quoted: escaped=True
            elif c=="'": quoted=not quoted
            elif not quoted and c=='(': depth+=1
            elif not quoted and c==')':
                if depth==0:
                    fields.append(parse_value(text[start:i])); rows.append(fields); i+=1; break
                depth-=1
            elif not quoted and depth==0 and c==',': fields.append(parse_value(text[start:i])); start=i+1
            i+=1
    return rows

out={}
for table in tables:
    cm=re.search(r"CREATE TABLE IF NOT EXISTS `"+re.escape(table)+r"` \((.*?)\) ENGINE=",sql,re.S)
    inserts=list(re.finditer(r"INSERT INTO `"+re.escape(table)+r"`(?:\s*\((.*?)\))?\s*VALUES\s*(.*?);",sql,re.S))
    if not cm or not inserts: continue
    cols=re.findall(r"^\s*`([^`]+)`\s+",cm.group(1),re.M)
    out[table]=[]
    for im in inserts:
        rowcols=re.findall(r"`([^`]+)`",im.group(1)) if im.group(1) else cols
        out[table].extend({k:v for k,v in zip(rowcols,row) if k != "image"} for row in tuples(im.group(2)))
with open(target,"w",encoding="utf-8") as f: json.dump(out,f,ensure_ascii=False,separators=(",",":"))
print("Tables exported:", ", ".join(f"{k}={len(v)}" for k,v in out.items()))
