# Flattens GPOS pair kerning (including extension lookups) into a small JSON
# keyed by character pairs, because opentype.js cannot read extension lookups.
import json, sys
from fontTools.ttLib import TTFont

def pair_values(font):
    gpos = font['GPOS'].table
    kern_lookups = set()
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'kern':
            kern_lookups.update(fr.Feature.LookupListIndex)
    out = {}
    for li in sorted(kern_lookups):
        lk = gpos.LookupList.Lookup[li]
        subs = lk.SubTable
        if lk.LookupType == 9:
            subs = [s.ExtSubTable for s in subs]
        for st in subs:
            if st.LookupType != 2 if hasattr(st, 'LookupType') else False:
                continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for i, g1 in enumerate(cov):
                    for pvr in st.PairSet[i].PairValueRecord:
                        v = pvr.Value1.XAdvance if pvr.Value1 is not None and hasattr(pvr.Value1, 'XAdvance') else 0
                        if v and (g1, pvr.SecondGlyph) not in out:
                            out[(g1, pvr.SecondGlyph)] = v
            elif st.Format == 2:
                cd1 = st.ClassDef1.classDefs if st.ClassDef1 else {}
                cd2 = st.ClassDef2.classDefs if st.ClassDef2 else {}
                yield_pairs = (st, cov, cd1, cd2)
                out.setdefault('__fmt2__', []).append(yield_pairs)
    return out

def kern_for(font, chars):
    cmap = font.getBestCmap()
    glyphs = {c: cmap.get(ord(c)) for c in chars if cmap.get(ord(c))}
    pv = pair_values(font)
    fmt2 = pv.pop('__fmt2__', [])
    res = {}
    for a, ga in glyphs.items():
        for b, gb in glyphs.items():
            v = pv.get((ga, gb))
            if v is None:
                for st, cov, cd1, cd2 in fmt2:
                    if ga not in cov:
                        continue
                    c1 = cd1.get(ga, 0)
                    c2 = cd2.get(gb, 0)
                    rec = st.Class1Record[c1].Class2Record[c2]
                    val = rec.Value1.XAdvance if rec.Value1 is not None and hasattr(rec.Value1, 'XAdvance') else 0
                    if val:
                        v = val
                        break
            if v:
                res[a + b] = v
    return res

chars = ''.join(chr(c) for c in range(32, 127)) + 'äöåÄÖÅéü’‘“”–°×'
for path in sys.argv[1:]:
    f = TTFont(path)
    k = kern_for(f, chars)
    out = path.replace('.woff', '.kern.json')
    json.dump(k, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(path, len(k), 'pairs', 'AV', k.get('AV'), 'To', k.get('To'), 'Ti', k.get('Ti'))
