/** Câu lệnh giáo viên dán cho AI (Claude, ChatGPT…) khi nhờ chuyển đề cương PDF/Word sang file Excel mẫu. */
export const AI_PROMPT = `Tôi gửi kèm (1) file đề cương Hóa học dạng PDF/Word và (2) file Excel mẫu "mau-de-cuong.xlsx".
Hãy chuyển TOÀN BỘ câu hỏi trong đề cương vào file Excel mẫu, giữ đúng tên sheet và tên cột ở dòng đầu, rồi trả lại file .xlsx.

Quy tắc:
- Mỗi phần một sheet (Phần I, II, III, IV); mỗi dòng là một câu hỏi. Điền Tên đề và Năm học vào sheet "Thông tin".
- Công thức hóa học viết chữ thường, không dùng ký hiệu đặc biệt: CH3COOCH3, H2SO4, Cu2+, Fe3+.
- Phần I: 4 phương án vào cột A, B, C, D; cột Đáp án chỉ một chữ cái A–D.
- Phần II: các ý vào cột Ý a, Ý b, Ý c, Ý d; cột Đáp án ghi Đ hoặc S cho từng ý, cách nhau bằng dấu cách (ví dụ: Đ S Đ Đ). Giải thích từng ý vào cột "Giải thích ý ...".
- Phần III: cột Đáp án là một con số, cột Đơn vị nếu có.
- Phần IV: Yêu cầu a, Yêu cầu b và lời giải tương ứng.
- Cột Chủ đề: ghi tên chủ đề của câu (ví dụ: Ester – Lipid).
- Câu có bảng: ghi vào cột Bảng, dòng đầu là tiêu đề, các ô cách nhau bằng dấu |, mỗi dòng xuống hàng trong ô.
- Câu có hình: mô tả hình bằng chữ trong Đề bài.
- QUAN TRỌNG: nếu đề cương không có đáp án hoặc lời giải thì để trống ô đó, KHÔNG tự suy đoán đáp án. Cuối cùng liệt kê những câu còn thiếu đáp án.`;
