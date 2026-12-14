# HƯỚNG DẪN XUẤT & THẢ FILE MÔ HÌNH 3D (.FBX / .GLB) VÀO UNITY — CỬU THIÊN NGHỊCH MỆNH

Dự án đã được lắp sẵn hệ thống **tự động nhận diện, chuẩn hóa chiều cao (`1.85m` cho Hero/NPC, `2.85m` cho Boss), căn chân chạm sàn `y = 0` và gắn VFX chiêu thức 3D** tại `ExternalModelLoader3D.cs` & `CuuThienModelImporter.cs`.

---

## Bước 1 — Lấy ảnh đơn từng nhân vật (đã cắt sẵn 23 file)
Toàn bộ 23 nhân vật từ 6 bảng Concept Art đã được cắt thành **ảnh đơn 1 nhân vật/file** (tối ưu cho **Meshy.ai**, **Tripo3D**, **Hyper3D Rodin**, hoặc dựng tay trong **Blender**) tại:
- `Docs/10_ART_DIRECTION/3D_Export_Refs/`

## Bước 2 — Xuất file `.fbx` (khuyên dùng, Unity nhận trực tiếp) hoặc `.glb`
- **Nếu dùng Meshy / Tripo3D / Rodin:**
  1. Tải 1 ảnh đơn từ `Docs/10_ART_DIRECTION/3D_Export_Refs/` (ví dụ `Hero_KiemTu_Nam.png`).
  2. Tạo mô hình 3D (chọn **T-Pose / A-Pose** + **Auto-Rig Humanoid** nếu có).
  3. Xuất định dạng **`.fbx`** (kèm Texture nhúng — *Embed Textures*). *(Nếu bạn chỉ có `.glb`, mở Blender → `Import glTF 2.0` → `Export FBX` với `Path Mode: Copy` + bật biểu tượng nhúng texture, hoặc cài thêm gói `com.unity.cloud.gltfast` trong Unity Package Manager).*

## Bước 3 — Thả đúng tên vào 3 thư mục cắm-là-chạy (không cần sửa code!)

### 1. 10 Nhân vật người chơi (`Assets/Resources/Models3D/Heroes/`)
| File thả vào | Vai trò & Giới tính |
| :--- | :--- |
| `Hero_KiemTu_Nam.fbx` / `Hero_KiemTu_Nu.fbx` | Kiếm Tu (Nam / Nữ) |
| `Hero_DaoTu_Nam.fbx` / `Hero_DaoTu_Nu.fbx` | Đao Tu (Nam / Nữ) |
| `Hero_PhapTu_Nam.fbx` / `Hero_PhapTu_Nu.fbx` | Pháp Tu (Nam / Nữ) |
| `Hero_TheTu_Nam.fbx` / `Hero_TheTu_Nu.fbx` | Thể Tu (Nam / Nữ) |
| `Hero_LinhTu_Nam.fbx` / `Hero_LinhTu_Nu.fbx` | Linh Tu (Nam / Nữ) |

### 2. Dàn NPC & Phản diện (`Assets/Resources/Models3D/NPCs/`)
- `NPC_ToVanNinh.fbx`, `NPC_LacVoTran.fbx`, `NPC_MacUyen.fbx`, `NPC_HuyetY.fbx`
- `NPC_CuuU.fbx`, `NPC_ThienCoTu.fbx`, `NPC_LongThuong.fbx`
- `Boss_VoThien.fbx`, `Boss_TanHonMaDe.fbx`

### 3. Quái vật & Boss 4 cấp (`Assets/Resources/Models3D/Monsters/`)
- `Mob_MaThuTrucLam.fbx`
- `Boss_ThuLinhHuyenThien.fbx`
- `Boss_CoThanBiCanh.fbx`
- `WorldBoss_CoLongHonNguyen.fbx`

## Bước 4 — Kiểm tra trong Unity Editor
- Mở menu **`CuuThien → 3D Models → Kiem Tra Danh Sach File 3D (.fbx / .glb)`** để xem danh sách slot nào đã nạp thành công, sau đó bấm **`CuuThien → Build Windows PC`**.
- Ngay khi có file, game tự thay khối dự phòng bằng mô hình 3D thật cả trên **bệ xoay 360° Tạo Nhân Vật** lẫn **ngoài bản đồ Thanh Vân Trấn**, đồng thời dòng trạng thái dưới chân dung sẽ chuyển xanh: **`3D: Đã nạp Hero_...`**.
