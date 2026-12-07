// Tạo file Excel mẫu cho giáo viên: node tools/make-template.mjs
// Kết quả: public/mau-de-cuong.xlsx (web cho tải về ở trang giáo viên → Bộ đề).
import writeExcelFile from 'write-excel-file/node';

const head = (text) => ({ value: text, fontWeight: 'bold', backgroundColor: '#dbe7f7', wrap: true });
const row = (...cells) => cells.map((c) => (c === '' || c === undefined ? null : { value: c, wrap: true }));
const sheet = (name, widths, header, rows) => ({
  sheet: name,
  data: [header.map(head), ...rows],
  columns: widths.map((width) => ({ width })),
});

const guide = [
  ['HƯỚNG DẪN NHẬP ĐỀ CƯƠNG'],
  [''],
  ['1. Mỗi phần của đề nằm ở một sheet riêng: Phần I, Phần II, Phần III, Phần IV. Mỗi dòng là MỘT câu hỏi.'],
  ['2. Không đổi tên sheet và không đổi tên cột ở dòng đầu. Cột nào không cần thì để trống.'],
  ['3. Sheet "Thông tin": điền Tên đề và Năm học ở cột B.'],
  ['4. Công thức hóa học viết chữ thường, trang web tự tạo chỉ số dưới/trên: CH3COOCH3, H2SO4, Cu2+, Fe3+. Không cần ký hiệu đặc biệt.'],
  ['5. Phần I: điền 4 phương án A, B, C, D và Đáp án là một chữ cái A–D.'],
  ['6. Phần II: điền các ý a, b, c, d (tối thiểu 2 ý). Cột Đáp án ghi Đ hoặc S cho từng ý, cách nhau bằng dấu cách. Ví dụ: Đ S Đ Đ'],
  ['7. Phần III: Đáp án là một con số (dấu phẩy hoặc dấu chấm đều được). Sai số để trống thì trang tự tính theo số chữ số thập phân.'],
  ['8. Phần IV: điền Yêu cầu a (bắt buộc), Yêu cầu b (nếu có) và lời giải. Giáo viên chấm điểm tự luận trên trang giáo viên.'],
  ['9. Cột Bảng (nếu câu có bảng): dòng đầu là tiêu đề, các dòng sau là dữ liệu; các ô cách nhau bằng dấu |, các dòng cách nhau bằng Alt+Enter trong ô.'],
  ['10. Câu có hình minh họa: chưa hỗ trợ trong bản này. Hãy mô tả hình bằng chữ trong Đề bài.'],
  ['11. Sau khi nhập, vào trang giáo viên → Bộ đề → tải file lên. Trang sẽ báo lỗi theo từng sheet và dòng, rồi cho xem trước trước khi lưu.'],
  ['12. Hãy tự đọc lại đáp án và lời giải ở bước xem trước. Nếu nhờ AI chuyển từ PDF sang Excel, AI có thể sai.'],
].map(([t], i) => [i === 0 ? head(t) : { value: t, wrap: false }]);

const data = [
  { sheet: 'Hướng dẫn', data: guide, columns: [{ width: 140 }] },
  sheet('Thông tin', [16, 50], ['Tên đề', 'Đề cương Hóa học 12 – Học kì I'].slice(0, 2), [
    row('Năm học', '2026–2027'),
  ]),
  sheet(
    'Phần I',
    [8, 20, 44, 20, 20, 20, 20, 10, 50, 40],
    ['Số câu', 'Chủ đề', 'Đề bài', 'A', 'B', 'C', 'D', 'Đáp án', 'Lời giải', 'Bảng'],
    [
      row(1, 'Ester – Lipid', 'Công thức nào dưới đây là công thức của một ester?', 'CH3COOH', 'CH3COOCH3', 'CH3CHO', 'C2H5OH', 'B', 'CH3COOCH3 có nhóm –COO– nối hai gốc hydrocarbon (methyl acetate).'),
      row(
        2,
        'Pin điện và điện hóa',
        'Dựa vào bảng thế điện cực chuẩn, kim loại nào khử được ion Cu2+ trong dung dịch?',
        'Zn',
        'Ag',
        'Au',
        'Pt',
        'A',
        'Zn có thế điện cực chuẩn nhỏ hơn Cu nên khử được Cu2+.',
        'Cặp oxi hóa - khử | Thế điện cực chuẩn (V)\nZn2+/Zn | -0,76\nCu2+/Cu | 0,34\nAg+/Ag | 0,80',
      ),
    ],
  ),
  sheet(
    'Phần II',
    [8, 20, 40, 30, 30, 30, 30, 12, 30, 30, 30, 30, 40, 30],
    ['Số câu', 'Chủ đề', 'Đề bài', 'Ý a', 'Ý b', 'Ý c', 'Ý d', 'Đáp án', 'Giải thích ý a', 'Giải thích ý b', 'Giải thích ý c', 'Giải thích ý d', 'Lời giải', 'Bảng'],
    [
      row(
        1,
        'Ester – Lipid',
        'Cho các phát biểu về chất béo:',
        'Chất béo là trieste của glycerol với acid béo.',
        'Chất béo tan tốt trong nước.',
        'Thủy phân chất béo trong NaOH thu được xà phòng.',
        'Dầu thực vật chứa chủ yếu acid béo no.',
        'Đ S Đ S',
        'Đúng, đó là định nghĩa của chất béo.',
        'Sai, chất béo không tan trong nước.',
        'Đúng, đây là phản ứng xà phòng hóa.',
        'Sai, dầu thực vật chứa chủ yếu acid béo không no.',
      ),
    ],
  ),
  sheet(
    'Phần III',
    [8, 20, 50, 12, 12, 10, 50, 30],
    ['Số câu', 'Chủ đề', 'Đề bài', 'Đáp án', 'Đơn vị', 'Sai số', 'Lời giải', 'Bảng'],
    [
      row(
        1,
        'Pin điện và điện hóa',
        'Tính suất điện động chuẩn của pin Zn–Cu, biết E°(Zn2+/Zn) = -0,76 V và E°(Cu2+/Cu) = +0,34 V (làm tròn 2 chữ số thập phân).',
        '1,10',
        'V',
        '',
        'E° pin = 0,34 − (−0,76) = 1,10 V.',
      ),
    ],
  ),
  sheet(
    'Phần IV',
    [8, 20, 50, 36, 36, 36, 36, 30, 30],
    ['Số câu', 'Chủ đề', 'Đề bài', 'Yêu cầu a', 'Lời giải a', 'Yêu cầu b', 'Lời giải b', 'Lời giải chung', 'Bảng'],
    [
      row(
        1,
        'Ester – Lipid',
        'Đun nóng 0,1 mol ethyl acetate với dung dịch NaOH dư.',
        'Viết phương trình hóa học của phản ứng.',
        'CH3COOC2H5 + NaOH → CH3COONa + C2H5OH',
        'Tính khối lượng muối thu được.',
        'n(CH3COONa) = 0,1 mol → m = 0,1 × 82 = 8,2 g.',
      ),
    ],
  ),
];

await writeExcelFile(data).toFile('public/mau-de-cuong.xlsx');
console.log('Đã tạo public/mau-de-cuong.xlsx');
