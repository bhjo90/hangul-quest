import json,sys,glob,collections,os
def L(x): return x if isinstance(x,list) else ([x] if x is not None else [])
def feats(x):
    d=collections.defaultdict(list)
    for f in L(x.get('feat') if isinstance(x,dict) else None):
        if isinstance(f,dict) and 'att' in f: d[f['att']].append(f.get('val'))
    return d
out=[]
for fn in sorted(glob.glob(sys.argv[1]+'/*.json')):
    d=json.load(open(fn,encoding='utf-8'))
    for e in d['LexicalResource']['Lexicon']['LexicalEntry']:
        ef=feats(e)
        lv=(ef.get('vocabularyLevel') or ['없음'])[0]
        if lv not in ('초급','중급'): continue
        word=None
        for lm in L(e.get('Lemma')):
            f=feats(lm)
            if f.get('writtenForm'): word=f['writtenForm'][0]
        pron=None
        for wf in L(e.get('WordForm')):
            f=feats(wf)
            if f.get('type')==['발음'] or f.get('pronunciation'):
                if f.get('pronunciation') and not pron: pron=f['pronunciation'][0]
        senses=[]
        for se in L(e.get('Sense')):
            sf=feats(se)
            th=None;thd=None;en=None
            for q in L(se.get('Equivalent')):
                qf=feats(q)
                lang=(qf.get('language') or [''])[0]
                if lang=='타이어': th=(qf.get('lemma') or [None])[0]; thd=(qf.get('definition') or [None])[0]
                if lang=='영어': en=(qf.get('lemma') or [None])[0]
            exs=[]
            for x in L(se.get('SenseExample')):
                xf=feats(x)
                exs.append(((xf.get('type') or [''])[0],(xf.get('example') or [''])[0]))
            senses.append({'def':(sf.get('definition') or [''])[0],'th':th,'thd':thd,'en':en,'ex':exs[:8]})
        out.append({'id':e.get('val'),'w':word,'hn':(ef.get('homonym_number') or ['0'])[0],'pos':(ef.get('partOfSpeech') or [''])[0],'lv':lv,'unit':(ef.get('lexicalUnit') or [''])[0],'cat':ef.get('semanticCategory') or [],'subj':ef.get('subjectCategiory') or [],'pron':pron,'s':senses})
json.dump(out,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)
c=collections.Counter((o['lv'],o['pos']) for o in out)
print(len(out)); print(collections.Counter(o['lv'] for o in out)); print(c.most_common(30))
print(collections.Counter(o['unit'] for o in out))
