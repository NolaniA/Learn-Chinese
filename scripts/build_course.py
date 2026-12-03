from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
levels=[]
for lineno,line in enumerate((ROOT/'data/lessons.txt').read_text(encoding='utf-8').splitlines(),1):
    if not line.strip(): continue
    tag,raw=line[0],line[2:]
    try:
        if tag=='#':
            id,title,band,goal=raw.split('|'); level=dict(id=int(id),title=title,band=band,goal=goal,lessons=[]); levels.append(level)
        elif tag=='@':
            id,title,goal=raw.split('|'); lesson=dict(id=id,title=title,goal=goal,theory=[],vocab=[],examples=[],quiz=[],practice={}); level['lessons'].append(lesson)
        elif tag=='!': lesson['theory'].append(raw)
        elif tag in ('V','E'):
            zh,py,th=raw.split('|'); lesson['vocab' if tag=='V' else 'examples'].append(dict(zh=zh,py=py,th=th))
        elif tag=='Q':
            question,a,b,c,correct,why=raw.split('|'); lesson['quiz'].append(dict(question=question,options=[a,b,c],correct=int(correct)-1,why=why))
        elif tag=='P':
            task,rubric=raw.split('|'); lesson['practice']=dict(task=task,rubric=rubric.split('; '))
        else: raise ValueError('unknown tag')
    except Exception as e: raise ValueError(f'line {lineno}: {line}') from e
for level in levels:
    assert len(level['lessons'])==6
    for l in level['lessons']:
        assert len(l['vocab'])==5 and len(l['examples'])==2 and len(l['theory'])==2 and len(l['quiz'])==3 and l['practice']
        assert all(0<=q['correct']<len(q['options']) for q in l['quiz'])
(ROOT/'data/course.js').write_text('/* Generated from lessons.txt */\nglobalThis.COURSE = '+json.dumps(levels,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print(f'Generated {sum(len(l["lessons"]) for l in levels)} lessons.')
