import fitz, sys
d = fitz.open(sys.argv[1])
for pno, key in [(0,'Cấu tạo dùng cho Câu 2'),(1,'Các mắt xích dùng cho Câu 18'),(3,'Hình 5.')]:
    p = d[pno]
    hits = p.search_for(key)
    print('PAGE', pno+1, key, hits[:1], 'page', p.rect)
    dr = p.get_drawings()
    print(' drawings', len(dr))
    imgs = p.get_image_info()
    print(' images', [i['bbox'] for i in imgs])
