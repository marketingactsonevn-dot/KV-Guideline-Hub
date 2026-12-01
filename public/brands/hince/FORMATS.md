# Khổ ảnh, Design Grid 8 px, safe zone & nền tảng (v4)

Nguồn và thông số máy đọc trong `_shared/FORMATS.json`.

## Design Grid chuẩn theo khổ (baseline 8 px)

| Khổ | Canvas | Cột × rộng | Gutter | Margin T/R/B/L | Baseline | Safe zone | Ghi chú |
|---|---|---|---|---|---|---|---|
| 1x1 | 1080×1080 | 12 × 60 px | 24 px | 48/48/48/48 px | 8 px | [136, 48, 944, 1032] | Cột 2–11 (x 132–948) khớp vùng an toàn lưới profile IG 3:4 (135–945). Ảnh chính TMĐT dùng toàn vùng 12 cột (margin 48 px). |
| 4x5 | 1080×1350 | 12 × 60 px | 24 px | 48/48/48/48 px | 8 px | [48, 48, 1032, 1302] | Margin trái/phải 48 px nằm trọn trong vùng hiển thị lưới IG 3:4 (cắt 34 px mỗi bên). Baseline 8 px (1350 ≈ 168×8 + 6). |
| 3x4 | 1080×1440 | 12 × 60 px | 24 px | 48/48/48/48 px | 8 px | [48, 48, 1032, 1392] | Hiển thị nguyên vẹn trên lưới profile IG 3:4 và ảnh phụ Shopee 3:4. Chiều cao 1440 = 180×8 px. |
| 9x16 | 1080×1920 | 6 × 108 px | 24 px | 288/192/672/120 px | 8 px | [120, 288, 888, 1248] | 6 cột bám trọn content box an toàn liên nền tảng (TikTok + Reels + Shorts). Trang trí được tràn tới lề ngoài 48 px; chữ chính caption dài TikTok giữ trên y=1104. |
| 16x9 | 1920×1080 | 12 × 112 px | 32 px | 64/112/64/112 px | 8 px | [112, 64, 1808, 1016] | Mọi thông số đều là bội số chính xác của 8 px. Lề an toàn ~6%; góc dưới phải [1552,896,1920,1080] chừa trống cho nhãn thời lượng YouTube. |
| detail | 1000×1600 | 12 × 62 px | 16 px | 48/40/48/40 px | 8 px | [40, 48, 960, 1552] | Lưới trang chi tiết sản phẩm (PDP/Description dọc hoặc spread ngang): giữ đúng tỉ lệ ảnh tham chiếu gốc, chia 12 cột 62 px, gutter 16 px, baseline 8 px. |

## Mục đích sử dụng từng khổ

| Khổ | Canvas | Dùng |
|---|---|---|
| 1x1 | 1080×1080 | IG/FB feed square, e-commerce main image, YouTube community |
| 4x5 | 1080×1350 | IG/FB feed portrait (ads 1440x1800) |
| 3x4 | 1080×1440 | IG organic post that must look whole on the profile grid; Shopee secondary images |
| 9x16 | 1080×1920 | TikTok, IG/FB Reels + Stories, YouTube Shorts, video covers |
| 16x9 | 1920×1080 | YouTube thumbnail (upload 1280x720 or 3840x2160), web banner |

## Safe zone 9:16 (px trên 1080×1920)

| Nền tảng | Trên | Dưới | Trái | Phải | Ghi chú |
|---|---|---|---|---|---|
| tiktok_infeed | 240 | 660 | 120 | 120 | third party, measured from TikTok's official template zip |
| meta_reels_stories | 269 | 672 | 65 | 65 | official (Meta ads guide, 14% / 35% / 6%) |
| youtube_shorts | 288 | 672 | 48 | 192 | official (Google Ads help, Shorts ads) |
| all_platforms | 288 | 672 | 120 | 192 | Title, product, key copy and logo sit inside content_box. Long TikTok captions: keep key copy above y=1108 (grid y=1104). |

**Quy tắc chung 9:16:** Title, product, key copy and logo sit inside content_box. Long TikTok captions: keep key copy above y=1108 (grid y=1104).

**Lưới profile:** A 9:16 cover keeps title + product inside y 288–1248, so it reads both full screen and on the grid.

**YouTube thumbnail:** Duration badge covers the bottom-right corner [1552,896,1920,1080] (8px grid); keep 6% margin; title readable at 320 px wide.

## Thumbnail dùng chung TikTok & Instagram (1 size duy nhất 1080×1920)

- **Quy tắc:** Xuất duy nhất 1 ảnh 1080×1920 (9:16) dùng chung TikTok và Instagram Reels. Mặt mẫu và sản phẩm nằm trọn trong khung lưới 3:4 (y 240–1680); chữ và logo nằm gọn trong hộp lõi x 120–888, y 424–1248 (bội số 8 px) để không bị cắt trên lưới 3:4/1:1 lẫn không bị UI TikTok/Reels che.
- **Khung lưới 3:4 chung (TikTok + IG):** `[0, 240, 1080, 1680]`
- **Vùng lõi an toàn chữ & logo:** `[120, 424, 888, 1248]`
- **Áp dụng cho hince:** Tham chiếu trực tiếp @hince_official & @hince_official_vn: ảnh dẫn dắt 90–100%, chữ cực tối giản bằng Constantia serif/italic hoặc nhãn micro tracked tinh tế — không dùng khung hộp cứng hay nhãn sale thô. Chọn đúng 1 trong 4 dạng bìa bên dưới theo mục đích bài.
- **Phân biệt kênh BCPP:** 
- **Template mẫu sẵn dùng:** `brand/templates/short_cover_tiktok_ig_9x16.html`

## Format & Template Giveaway (Phát động + Công bố kết quả)

- **Feed 3:4 (`1080×1440`):** Khổ Feed 3:4 chuẩn lưới profile Instagram & Facebook: visual tràn khung hoặc khung thẻ SNS tinh gọn, tối đa 3 cụm chữ ngắn trên ảnh.
- **Story / Reels 9:16 (`1080×1920`):** Khổ Story / Reels / TikTok 9:16: đặt toàn bộ cụm tiêu đề và ảnh chủ chốt trong vùng an toàn x 120–888, y 288–1248 (khung lưới 3:4 y 240–1680).
- **Template phát động:** `brand/templates/giveaway_announce_3x4.html` · `brand/templates/giveaway_announce_9x16.html`
- **Template công bố kết quả:** `brand/templates/giveaway_winner_3x4.html` · `brand/templates/giveaway_winner_9x16.html`

**Ảnh chính sàn TMĐT:**
- shopee: min [500, 500]; product_share 0.7; background white or plain; text avoid; notes/logo only top, sides or bottom-right; mall_logo top-left or top-right, ≤10% of area (official)
- tiktok_shop: min [600, 600]; product_share 0.6; background single colour, white preferred; text no sticker/watermark over the product (official (23/04/2026))
- lazada: rule Áp dụng chung luật ảnh chính 1:1 của Shopee (cả hince và BBIA) theo quyết định chủ [Q03] (26/11/2026). (owner-approved 26/11/2026 (Q03))
