import re, json, sys
txt = open(sys.argv[1], encoding='utf-8').read()
start = txt.index('Câu 1. Công thức nào')
end = txt.index('Phần II. Trắc nghiệm đúng')
body = txt[start:end]
body = re.sub(r'\n=====PAGE \d+=====\n', '\n', body)
body = re.sub(r'Đề cương ôn tập kiểm tra cuối Học kì I – Hóa học 12 \|\s+\d+\n', '', body)
body = body.replace('\u00ad', '-').replace('\u00a0', ' ')
lines = [l.strip() for l in body.split('\n')]
lines = [l for l in lines if l]
blocks, cur = [], None
for l in lines:
    m = re.match(r'Câu (\d+)\. ?(.*)', l)
    if m:
        cur = {'n': int(m.group(1)), 'lines': [m.group(2)]}
        blocks.append(cur)
    else:
        cur['lines'].append(l)
topics = {}
def topic(n):
    if n <= 5: return 'ester-lipid'
    if n <= 10 or n in (16,): return 'carbohydrate'
    if n in (11,12,13,14,15): return 'nitrogen'
    if n <= 23: return 'polymer'
    return 'electrochem'
out = []
for b in blocks:
    n = b['n']; ls = b['lines']
    ans_i = next(i for i,l in enumerate(ls) if l.startswith('Đáp án:'))
    pre = ls[:ans_i]
    expl_lines = ls[ans_i:]
    expl = ' '.join(expl_lines)
    m = re.match(r'Đáp án: ([ABCD])\. (.*)', expl)
    correct, explanation = m.group(1), m.group(2)
    # tách options
    if n == 28:
        stem = ' '.join(pre[:pre.index('Phương án')])
        out.append(dict(n=n, stem=stem, options=None, correct=correct, explanation=explanation, topic=topic(n)))
        continue
    oi = [i for i,l in enumerate(pre) if re.match(r'^[ABCD]\. ', l)]
    first = oi[0]
    head = pre[:first]
    figure_caption = None
    stem_lines = []
    for l in head:
        if l.startswith('Cấu tạo dùng') or l.startswith('Các mắt xích dùng'):
            figure_caption = l
        else:
            stem_lines.append(l)
    opts = []
    for k,i in enumerate(oi):
        j = oi[k+1] if k+1 < len(oi) else len(pre)
        t = ' '.join(pre[i:j])
        opts.append((t[0], t[3:].strip()))
    out.append(dict(n=n, stem=' '.join(stem_lines), options=opts, correct=correct, explanation=explanation, topic=topic(n), fig=figure_caption))
assert len(out) == 30, len(out)
def q(s): return json.dumps(s, ensure_ascii=False)
res = ["import type { McqSingleQuestion } from '../types';", "", "export const part1Questions: McqSingleQuestion[] = ["]
for o in out:
    n = o['n']
    res.append("  {")
    res.append(f"    id: 'I-{n:02d}',")
    res.append("    section: 'I',")
    res.append(f"    number: {n},")
    res.append(f"    type: 'mcq_single',")
    res.append(f"    topic: '{o['topic']}',")
    res.append(f"    stem: {q(o['stem'])},")
    if n == 2:
        res.append("    figure: { id: 'fig-1-ethyl-acetate', caption: 'Hình 1. Cấu tạo dùng cho Câu 2.', description: 'Công thức khung của ethyl acetate (xem file PDF đề cương, Hình 1).', assetRequired: true },")
    if n == 18:
        res.append("    figure: { id: 'fig-3-repeat-units', caption: 'Hình 3. Các mắt xích dùng cho Câu 18.', description: 'Mắt xích của PE, PVC và PP (xem file PDF đề cương, Hình 3).', assetRequired: true },")
    if n == 28:
        res.append("    table: {")
        res.append("      headers: ['Phương án', 'Tại anode', 'Tại cathode'],")
        res.append("      rows: [")
        for r in [['A','Fe → Fe2+ + 2e−','Cu2+ + 2e− → Cu'],['B','Fe2+ + 2e− → Fe','Cu → Cu2+ + 2e−'],['C','Cu → Cu2+ + 2e−','Fe2+ + 2e− → Fe'],['D','Cu2+ + 2e− → Cu','Fe → Fe2+ + 2e−']]:
            res.append(f"        {q(r)},")
        res.append("      ],")
        res.append("    },")
        res.append("    options: [{ key: 'A', text: 'Phương án A' }, { key: 'B', text: 'Phương án B' }, { key: 'C', text: 'Phương án C' }, { key: 'D', text: 'Phương án D' }],")
    else:
        res.append("    options: [")
        for k,t in o['options']:
            res.append(f"      {{ key: '{k}', text: {q(t)} }},")
        res.append("    ],")
    res.append(f"    correct: '{o['correct']}',")
    res.append(f"    explanation: {q(o['explanation'])},")
    res.append("  },")
res.append("];")
open('src/features/questions/fixtures/hoa12-hk1.part1.ts','w',encoding='utf-8').write('\n'.join(res)+'\n')
for o in out: print(o['n'], o['topic'], o['correct'], o['stem'][:60])
