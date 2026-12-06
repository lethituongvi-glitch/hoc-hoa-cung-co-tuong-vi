import fitz, sys
src, outdir = sys.argv[1], sys.argv[2]
d = fitz.open(src)
jobs = [
    (0, 'Cấu tạo dùng cho Câu 2', 'fig-1-ethyl-acetate'),
    (1, 'Các mắt xích dùng cho Câu 18', 'fig-3-repeat-units'),
    (3, 'Hình 5.', 'fig-5-zn-cu-cell'),
]
for pno, key, fid in jobs:
    p = d[pno]
    cap = p.search_for(key)[0]
    # các dòng chữ nằm trên chú thích: lấy đáy của dòng gần nhất để chặn phía trên
    words = [w for w in p.get_text('words') if w[3] < cap.y0 - 1]
    prev_bottom = max(w[3] for w in words)
    rects = []
    for dr in p.get_drawings():
        r = dr['rect']
        if r.y1 <= cap.y0 + 1 and r.y0 >= prev_bottom - 1 and r.width < 500:
            rects.append(r)
    if not rects:
        print(fid, 'KHONG TIM THAY ban ve; prev_bottom', prev_bottom, 'cap', cap)
        continue
    u = rects[0]
    for r in rects[1:]:
        u |= r
    # gồm cả chữ nằm trong vùng hình (nhãn nguyên tố, vôn kế...)
    for w in p.get_text('words'):
        wr = fitz.Rect(w[:4])
        if wr.y0 >= prev_bottom - 1 and wr.y1 <= cap.y0 + 1 and wr.intersects(u + (-30, -10, 30, 10)):
            u |= wr
    clip = fitz.Rect(u.x0 - 8, u.y0 - 8, u.x1 + 8, min(u.y1 + 8, cap.y0 - 1))
    pix = p.get_pixmap(matrix=fitz.Matrix(3, 3), clip=clip, alpha=False)
    pix.save(f'{outdir}/{fid}.png')
    print(fid, 'ok', clip, pix.width, pix.height)
