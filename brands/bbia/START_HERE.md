# START HERE — BBIA KV guideline v4

Bộ quy chuẩn thiết kế v4 của **BBIA** cho AI agent (Claude, Codex, Antigravity, AI local) và đội thiết kế: brand master, 33 dòng sản phẩm, 26 collection / edition.
File chính cho agent là Markdown + JSON + ảnh nén WebP (có alpha) + SVG vector trong thư mục này. Bản web tương tác dành cho người xem đặt cùng release/repo.

## Quy trình khi nhận yêu cầu thiết kế
1. **Tìm đúng unit:** `python3 find.py "<yêu cầu>"` (vd `"over glaze 14 maple syrup"`, `"glow tint watercolor 21"`, `"never die mascara power brown"`).
   Thêm `--json` nếu cần kết quả máy đọc. Không có Python: tra `INDEX.md` hoặc `llms.txt`.
   Nếu kết quả báo "Cũng gần" hoặc "chưa rõ dòng" → chọn đúng theo yêu cầu, hoặc hỏi lại người giao việc.
   Yêu cầu không nêu màu → hỏi lại; nếu buộc phải tự chọn, ghi rõ màu đã chọn trong báo cáo.
2. **Mở `BOARD.webp`** của unit (và của dòng) bằng công cụ xem ảnh — bắt buộc, trước khi dựng: đó là lettering,
   element, màu, sản phẩm và template thật. Thiết kế của bạn phải nhìn cùng một hệ với board.
3. **Chỉ đọc các file trong danh sách "Đọc theo thứ tự":** `brand/BRAND.md` → `LINE.md` → `COLLECTION.md`.
   Không đọc sản phẩm khác. Collection ghi đè dòng; dòng ghi đè brand. Biến thể (Mini, Slim…) đọc dòng gốc trước.
   Luật viết trong các file `.md` thắng template: template chỉ là ví dụ. Template khác luật → theo luật, ghi lại trong báo cáo.
4. **Bám Design Grid chuẩn & vị trí logo** trong `FORMATS.md` (lưới cột, margin, gutter, baseline 8 px, safe zone TikTok / Reels / Shorts, lưới profile 3:4, thumbnail YouTube, ảnh chính Shopee / Lazada / TikTok Shop) và `brand/BRAND.md` → "Vị trí logo theo khổ".
   - Mọi zone bám grid (cột & baseline 8 px); không chồng chéo ngoại trừ lớp có chủ đích (`L0`–`L4` ghi rõ thứ tự lớp).
   - Sàn TMĐT: yêu cầu 1:1 (hoặc 3:4) = ảnh chính / ảnh phụ sản phẩm (`ecommerce_main_1x1`). "Banner" không ghi khổ → hỏi lại khổ.
   - 16:9 (thumbnail YouTube): ở 1280×720 headline ≥ 80 px, chữ phụ ≥ 40 px, tối đa ~6 chữ; chừa góc dưới phải `[1552,896,1920,1080]` cho nhãn thời lượng.
   - 9:16: 6 cột trong content box `x 120–888, y 288–1248`; nếu bài TikTok có caption dài thì chữ chính ở trên `y=1104`.
5. **Dựng thiết kế từ template gần nhất** (`templates/*.html` của unit): sao chép ra thư mục làm việc của bạn, chỉ thay
   chữ / ảnh sản phẩm / màu shade; giữ hệ thống (font, lettering WebP/SVG, element, lưới). Render:
   `python3 tools/render.py <thiet_ke.html> <out.png> --unit <lines/… hoặc collections/…>`.
   Template luôn có `html{overflow:hidden;background:<màu nền>}` để tránh ô trắng góc dưới phải trên Chrome headless. Mở ảnh đã render và tự xem trước khi giao.
6. **Quy tắc đã được chủ duyệt chính thức (v4 — áp dụng cho mọi unit, cập nhật 26/11/2026):**
   - **Lettering & Vector (B4):** dùng file WebP alpha hoặc SVG thật trong `assets/`, không gõ lại bằng font; đúng phiên bản màu cho nền sáng/tối. SVG ghi rõ `original_vector` (trích từ `.ai`/`.pdf` gốc) hoặc `vectorized_from_png` (vector hoá tự động — kiểm lại nét trước khi in khổ lớn).
   - **Hệ đồ họa & Element tái sử dụng (v4):** đọc mục `Hệ đồ họa & Quy tắc Element` của từng unit trước khi trang trí; ưu tiên dùng file `.svg` / `.webp` sẵn có trong `assets/` (phân rõ nguồn: `hq_psd` = cắt từ PSD HQ, `bcpp_spec_vector` = vector dựng chuẩn theo spec HQ, `bcpp_designed_kit` = bộ đồ họa tái sử dụng BCPP thiết kế đồng bộ bảng màu unit). Giữ tách biệt tuyệt đối giữa `hince` (kiến trúc tối giản, tối đa 1–2 element) và `BBIA` (Swiss-Pop năng động, tối đa 2–3 element); không mượn element chiến dịch sang dòng khác.
   - **Font (B1, B2):** bộ font thay thế tiếng Việt trong `fonts/` đã được duyệt chính thức; chữ `BBIA` luôn viết HOA; đen logo chuẩn `#231815` theo guidebook;
   - riêng dòng CABBIT (`lage`): font DEMO (`NectarineDEMO`, `KlenderDEMO`) chỉ dùng WebP/SVG lettering đã cắt; chữ gõ dùng `Nunito ExtraBold` / `Comfortaa Bold`;
   - **Logo & vị trí (Q01, Q02, Q04, Q05):** tuân thủ `brand/BRAND.md` → "Vị trí logo theo khổ" (đã duyệt chính thức 9:16, 16:9, clearspace & kích thước tối thiểu). `hince` mặc định Color/White/Black, được phép phủ màu tiêu đề collection trên banner chiến dịch khi tương phản ≥ 3:1; `BBIA` mặc định đen `#231815` / trắng `#FFFFFF`, đỏ `#E44B55` chỉ nhấn đặc biệt trên nền trắng, ảnh SKU Shopee Mall giữ lockup `OFFICIAL STORE` giữa trên theo bộ đang chạy.
   - **Sàn TMĐT (Q03):** ảnh chính 1:1 cho Lazada áp dụng chung luật ảnh chính 1:1 của Shopee (cả hince và BBIA).
   - **Claim (B3):** **được dùng** các claim có trong thiết kế HQ gốc (BEST, Vegan, SPF, 48h, % kết quả test, hashtag…), dịch sát nghĩa sang tiếng Việt và đối chiếu cột `APPROVED CLAIMS` / `DO NOT SAY` trong catalog TSV; **không** tự bịa hoặc thêm claim không có trong nguồn HQ.
   - **Hình ảnh (B5):** **được dùng** cả ảnh người mẫu HQ, ảnh tạo bằng AI và ảnh BCPP chụp (giữ đúng ánh sáng, bảng màu và mood của brand/unit).
   - **Mã màu Hex (B6):** ưu tiên **HQ Guidebook / Brand Deck trước**, sau đó mới tới **file thiết kế HQ mới nhất** → bảng màu `LINE.md`.
   - **Danh sách màu, tên gọi & KOL (B7, B8, Q09):** chỉ dùng màu có trong catalog TSV (màu ngoài catalog đã ẩn khỏi kit). Tên dòng, series và tên màu viết đúng theo catalog TSV (không tự dịch tên màu gốc). **Lettering chiến dịch** (`RISE·SHINE·OPEN`, `MELTING MATTE`…) chỉ dùng cho bài của chiến dịch đó. **Không** nhắc/hiển thị tên hoặc handle KOL collab Hàn cũ (`Munjinabang`, `MYU / @seomyumyu`) trừ khi có xác nhận gia hạn hợp đồng.
   - **Bài evergreen, GWP & chính tả (Q11, Q12):** bài evergreen bỏ hẳn tag `'MỚI'`/mùa cũ/số màu cũ; luôn thay quà GWP/giá/ngày mở bán bằng thông tin đợt hiện tại; được giữ badge `BEST` nếu có trong nguồn HQ gốc. Luôn sửa lỗi chính tả rõ ràng từ file gốc và thống nhất nhãn mô tả tiếng Việt (`TRƯỚC/SAU`, `Da sáng/Trung bình/Tối màu`), giữ tiếng Anh cho tên dòng/shade/POINT theo catalog.
   - **Cỡ chữ & tương phản:** story headline ≥ 56 px, body ≥ 28 px, fine print ≥ 20 px; feed/vuông body ≥ 24 px, fine print ≥ 18 px; tương phản body ≥ 4.5:1, headline ≥ 3:1; không để badge/sticker/element đè chữ hay che mặt người; không phóng asset raster quá 1.2×.
   - **Cột `Nguồn` / `Nguồn đã học`:** các đường dẫn dạng `research/_psd/...`, `/Volumes/...` chỉ là metadata truy vết nguồn gốc thiết kế HQ, không phải file nằm trong kit; ảnh dùng để dựng thiết kế luôn nằm tại `assets/` (`.webp` / `.svg`) và `refs/` (`.webp`).

## Cấu trúc kit v4
- `find.py`, `index.json`, `INDEX.md`, `llms.txt` — tra cứu cho người & AI agent.
- `brand/` — logo (WebP + SVG vector gốc), vị trí logo theo khổ, hệ chữ, màu brand, ảnh.
- `lines/<id>/`, `collections/<id>/` — `LINE.md` / `COLLECTION.md` (đọc), `data.json` (máy đọc),
  `BOARD.webp`, `assets/` (WebP alpha + SVG vector), `refs/` (WebP q=80 ≤1600 px), `templates/` (HTML + WebP đã render).
- `fonts/` + `fonts/FONTS.md`, `FORMATS.md` + `_shared/FORMATS.json` (kèm Design Grid 8 px), `tools/render.py`.
