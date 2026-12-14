# CỬU THIÊN NGHỊCH MỆNH (九天逆命) — CANON 1.0 & BẢN THIẾT KẾ VERTICAL SLICE 3D

> *"Tiên không nhất định là thiện. Ma không nhất định là ác. Thiên mệnh không phải thứ không thể thay đổi."*  
> **Slogan:** *"Tiên định thiên mệnh, ma nghịch càn khôn. Một niệm thành tiên, một niệm diệt thiên."*

---

## 1. Khóa Quyết Định Canon 1.0 (Chốt từ World Bible 0.1 — Mục 16)

| Hạng mục | Quyết định Canon 1.0 đã khóa |
| :--- | :--- |
| **Tên dự án & Engine** | **`CuuThienNghichMenh`** — Unity **6.7 LTS (`6000.7.0f1`)**, **URP 3D**, PC trước → mở rộng Mobile sau |
| **Góc nhìn & Camera** | **Full 3D Góc nhìn Thứ 3** (xoay camera 360° mượt với Cinemachine 3.x, né đòn, khóa mục tiêu, ngự kiếm) |
| **1. Mở đầu** | **Mỗi trong 6 Xuất thân** (*Tán tu, Đệ tử thế gia, Cô nhi, Người bị truy sát, Hậu duệ cổ tộc, Người phàm*) có chuỗi mở đầu & cơ duyên NPC riêng |
| **2. Nguồn gốc sức mạnh** | **Tự khám phá qua cơ duyên** — người chơi mở dần bí mật Mảnh Hồn Nguyên, Kiếm thuật, Ma Đạo, Trận pháp & ký ức bị Thiên Đạo xóa |
| **3. Tình cảm & Quan hệ** | **Phát triển cả 2 tuyến:** NPC (hồ sơ 6 trục *Thiện cảm, Tin tưởng, Kính trọng, Oán hận, Nhân quả, Kỷ niệm*) và Người chơi (kết duyên, kết nghĩa, sư đồ) |
| **4. Mức độ khắc nghiệt** | **Kết hợp:** Cái chết cốt truyện & lựa chọn đạo đức để lại hậu quả thật; cái chết gameplay có cơ chế hồi sinh thân thiện với MMORPG |
| **5. Vai trò chiến đấu** | Chọn **1 trong 5 Vai trò ban đầu** (*Kiếm tu, Đao tu, Pháp tu, Thể tu, Linh tu*), sau đó **tự do phát triển** qua 6 Con đường tu luyện (*Tiên Đạo, Ma Đạo, Võ Đạo, Trận Đạo, Ngự Thú Đạo, Đan Đạo*) |

---

## 2. Art Bible 3D — Dark Xianxia (Áp dụng chuẩn `craft-game-floors`)

1. **Style Statement:** *Dark Xianxia 3D bán tả thực kết hợp phong cách phương Đông cổ đại: bóng đổ sâu lạnh dưới ánh trăng xanh, kiến trúc gỗ đá phong hóa, ánh lồng đèn hổ phách và luồng kiếm khí/huyết ấn phát sáng rực rỡ trên nền sương đêm.*
2. **Bảng màu chuẩn duy nhất (`CuuThienPalette.cs`):**
   - **Đất / Sàn đá (`FloorStone`):** `#232933` (Đá xanh Thanh Vân ẩm sương)
   - **Kiến trúc / Tường (`WallTimber`):** `#3A2D28` (Gỗ cổ trầm & mái ngói `#1C222B`)
   - **Nhân vật chính — Sắc chính (`HeroPrimary`):** `#D8CFC2` (Bạch y nhuốm bụi giang hồ)
   - **Nhân vật chính — Sắc phụ (`HeroSecondary`):** `#243447` (Huyền lam cổ áo & đai lưng)
   - **Cảnh vật / Thực vật (`PropJade`):** `#2E4A3E` (Trúc đêm & tùng cổ thụ)
   - **Bóng tối & Sương mù (`ShadowMist`):** `#101624` (Xanh đêm thẳm, tuyệt đối không dùng đen chết)
   - **Điểm nhấn Linh Lực / Lồng đèn (`AccentGold`):** `#F2AE30` (Hổ phách linh mạch & Lôi kiếp)
   - **Điểm nhấn Huyết Ấn / Ma Khí (`AccentCrimson`):** `#D9323B` (Huyết ấn Thanh Vân & Ma khí)
3. **Mood & Ánh sáng (Light Story):** *Ánh trăng lạnh (`#B8D0EC`, elevation `42°`) cắt chéo qua mái đình đổ bóng mềm, kết hợp ánh sáng môi trường Gradient (Trời xanh thẫm → Đường chân trời xám lam → Mặt đất nâu ấm), sương mù xanh đêm và điểm sáng ấm từ các trụ lồng đèn cổ + kết giới linh mạch phát sáng.*

---

## 3. Lộ Trình Sản Xuất 3D & Vertical Slice: "Thanh Vân Trấn – Huyết Ấn Thanh Vân"

```mermaid
flowchart LR
    S1["1. Tiền sản xuất (Canon 1.0 + 12 Thư mục Docs)"] --> S2["2. Prototype 3D (Di chuyển, Nhảy, Né, Combo 3D, Camera 360)"]
    S2 --> S3["3. Vertical Slice: Thanh Vân Trấn (3 Cảnh giới đầu + NV Huyết Ấn Thanh Vân)"]
    S3 --> S4["4. MMORPG Core (Server 20Hz, Sync 3D, Tổ đội, Giao dịch)"]
    S4 --> S5["5. Alpha (Mở rộng Nhân Giới – Vạn Tượng Đại Lục)"]
    S5 --> S6["6. Beta & Phát hành PC -> Mobile"]
```

### Nội dung có thể chơi được ngay trong Vertical Slice 3D (`ThanhVanTran.unity`)
1. **Không gian 3D Thanh Vân Trấn & Vùng Dã Ngoại:**
   - **Cổng Trấn & Quảng trường Thanh Vân** (trụ đèn lồng, mái đình cổ, dấu vết tàn sát, NPC **Tô Vân Ninh** và **Lạc Vô Trần**).
   - **Cầu Đá & Rừng Trúc Đêm** (vùng dã ngoại có bầy **Yêu Thú / Tu Sĩ Phản Đồ** tuần tra).
   - **Linh Mạch Dưới Lòng Trấn (Đàn Pháp Huyết Ấn)** — nơi ẩn náu của **Thủ Lĩnh Tông Môn (Boss)** bảo vệ linh mạch đang bị hút cạn!
2. **Chiến đấu Action 3D (5 Vai trò + Combo + Né + Khinh Công):**
   - `WASD` di chuyển theo hướng Camera 360° (giữ chuột phải xoay camera tự do, cuộn chuột zoom).
   - `Space` Nhảy / Khinh công • `Left Shift` Lướt né (Dash có bất tử ngắn) • `Click trái` Combo 3 nhịp có kiếm khí 3D • `Q / E / R` Kỹ năng theo Vai trò (*Kiếm tu / Đao tu / Pháp tu / Thể tu / Linh tu*).
3. **Tu luyện Mùa 1 (3 Cảnh Giới đầu + Thiên Kiếp):**
   - **Luyện Thể** (Sơ → Trung → Hậu → Đỉnh) → **Luyện Khí** → **Trúc Cơ**.
   - Khi đủ Linh Khí, bấm **`B` (Đột Phá)** sẽ kích hoạt **Lôi Kiếp 3D** (cột sét vàng giáng xuống, tăng mạnh Sinh Lực / Công / Khí Hải!).
4. **Nhiệm vụ Phân nhánh có hậu quả đạo đức — *Huyết Ấn Thanh Vân*:**
   - **Bước 1:** Đối thoại với **Tô Vân Ninh** tại quảng trường Thanh Vân Trấn.
   - **Bước 2:** Khám phá **3 Manh mối Huyết Ấn** (phát sáng đỏ) rải quanh trấn để phát hiện thủ phạm là nhóm tu sĩ Chính đạo.
   - **Bước 3:** Tiến vào Rừng Trúc & Đàn Pháp Linh Mạch hạ gục **Thủ Lĩnh Tông Môn (Boss)**.
   - **Bước 4:** Trở về đưa ra **1 trong 3 Lựa chọn định mệnh** (*Công khai chân tướng* / *Bắt tay Tông môn* / *Âm thầm giải quyết*) — hệ thống lập tức cập nhật **Hồ sơ Quan hệ 6 trục** của **Tô Vân Ninh**, danh vọng thế lực và mở phần thưởng kết thúc khác nhau!

---

## 4. Kiến Trúc 12 Thư Mục Dự Án (Đúng Mục 15.1 World Bible)

Toàn bộ tài liệu dự án sẽ được tổ chức tại `CuuThienNghichMenh/Docs/`:
`01_WORLD_BIBLE` · `02_LORE_CHARACTERS` · `03_FACTIONS` · `04_CULTIVATION` · `05_MAIN_STORY` · `06_QUEST_DESIGN` · `07_WORLD_MAPS` · `08_BOSS_ITEMS` · `09_GAME_SYSTEMS` · `10_ART_DIRECTION` · `11_SOUND_MUSIC` · `12_LIVE_OPERATIONS`.
