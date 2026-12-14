using System;
using System.Collections.Generic;
using UnityEngine;

namespace CuuThien.Core
{
    public enum OriginType
    {
        TanTu,          // Tán tu — Tự do, tự tìm cơ duyên
        DeTuTheGia,     // Đệ tử thế gia — Tài nguyên & trách nhiệm gia tộc
        CoNhi,          // Cô nhi — Bí ẩn nguồn gốc & thân thế
        NguoiBiTruySat, // Người bị truy sát — Trốn chạy và báo thù
        HauDueCoToc,    // Hậu duệ cổ tộc — Huyết mạch & truyền thừa thất lạc
        NguoiPham       // Người phàm — Bắt đầu từ con số không
    }

    public enum CombatRole
    {
        KiemTu, // Kiếm tu — Sát thương đơn mục tiêu, cơ động
        DaoTu,  // Đao tu — Cận chiến, sát thương diện rộng
        PhapTu, // Pháp tu — Công kích tầm xa, nguyên tố
        TheTu,  // Thể tu — Chống chịu, áp sát
        LinhTu  // Linh tu — Triệu hồi, hỗ trợ, khống chế
    }

    public enum RealmMajor
    {
        LuyenThe = 0, // Hạ giới — Rèn thân thể, kinh mạch
        LuyenKhi = 1, // Hạ giới — Hấp thu linh khí, hình thành khí hải
        TrucCo   = 2, // Hạ giới — Khai mở linh đài
        KimDan   = 3  // Trung giới — Ngưng tụ Kim Đan (Đỉnh Mùa 1)
    }

    public enum RealmMinor { SoKy = 0, TrungKy = 1, HauKy = 2, DinhPhong = 3 }

    public enum HuyetAnStep
    {
        TalkToVanNinh = 0,   // Gặp Tô Vân Ninh tại Quảng trường Thanh Vân Trấn
        InvestigateClues = 1,// Điều tra 3 Manh mối Huyết Ấn
        DefeatSectBoss = 2,  // Hạ Thủ Lĩnh Tông Môn tại Đàn Pháp Linh Mạch
        MakeMoralChoice = 3, // Quay lại đối thoại Tô Vân Ninh chọn 1 trong 3 kết cục
        Completed = 4        // Hoàn thành chương mở đầu Thanh Vân Trấn
    }

    public enum MoralChoiceType
    {
        None = 0,
        ExposeTruth = 1,     // Công khai chân tướng
        AllyWithSect = 2,    // Bắt tay với Tông môn
        ResolveQuietly = 3   // Âm thầm giải quyết
    }

    /// <summary>
    /// Hồ sơ quan hệ NPC 6 trục chuẩn World Bible Mục 8.2.
    /// </summary>
    [Serializable]
    public class NpcRelationshipProfile
    {
        public string NpcName;
        public string Title;
        public int ThienCam = 10;   // Thiện cảm (-100..100)
        public int TinTuong = 5;    // Tin tưởng (-100..100)
        public int KinhTrong = 10;  // Kính trọng (-100..100)
        public int OanHan = 0;      // Oán hận (0..100)
        public int NhanQua = 15;    // Nhân quả (0..100)
        public List<string> KyNiem = new();
    }

    public static class CuuThienLore
    {
        public static string OriginName(OriginType o) => o switch
        {
            OriginType.TanTu => "Tán Tu",
            OriginType.DeTuTheGia => "Đệ Tử Thế Gia",
            OriginType.CoNhi => "Cô Nhi",
            OriginType.NguoiBiTruySat => "Người Bị Truy Sát",
            OriginType.HauDueCoToc => "Hậu Duệ Cổ Tộc",
            _ => "Người Phàm"
        };

        public static string OriginDesc(OriginType o) => o switch
        {
            OriginType.TanTu => "Tự do, không chỗ dựa, tự tìm cơ duyên giữa giang hồ.",
            OriginType.DeTuTheGia => "Có tài nguyên ban đầu nhưng gánh vác tranh đấu gia tộc.",
            OriginType.CoNhi => "Mang mảnh Hồn Nguyên mơ hồ, lần theo dấu vết thân thế.",
            OriginType.NguoiBiTruySat => "Sống sót sau vụ thảm sát, động lực sinh tồn và báo thù.",
            OriginType.HauDueCoToc => "Liên hệ huyết mạch cổ đại và truyền thừa bị thất lạc.",
            _ => "Bắt đầu từ hai bàn tay trắng, tự viết lại vận mệnh."
        };

        public static string RoleName(CombatRole r) => r switch
        {
            CombatRole.KiemTu => "Kiếm Tu",
            CombatRole.DaoTu => "Đao Tu",
            CombatRole.PhapTu => "Pháp Tu",
            CombatRole.TheTu => "Thể Tu",
            _ => "Linh Tu"
        };

        public static string RoleDesc(CombatRole r) => r switch
        {
            CombatRole.KiemTu => "Đơn mục tiêu sắc bén, thân pháp cơ động.",
            CombatRole.DaoTu => "Cận chiến mãnh liệt, quét diện rộng.",
            CombatRole.PhapTu => "Công kích linh lực tầm xa, bùng nổ nguyên tố.",
            CombatRole.TheTu => "Thân thể kiên cố, chống chịu và áp sát.",
            _ => "Linh lực khống chế, hỗ trợ và triệu hồi."
        };

        public static string FormatRealm(RealmMajor major, RealmMinor minor)
        {
            string m = major switch
            {
                RealmMajor.LuyenThe => "Luyện Thể",
                RealmMajor.LuyenKhi => "Luyện Khí",
                RealmMajor.TrucCo => "Trúc Cơ",
                _ => "Kim Đan"
            };
            string s = minor switch
            {
                RealmMinor.SoKy => "Sơ Kỳ",
                RealmMinor.TrungKy => "Trung Kỳ",
                RealmMinor.HauKy => "Hậu Kỳ",
                _ => "Đỉnh Phong"
            };
            return $"{m} • {s}";
        }

        public static int RequiredQiForStep(RealmMajor major, RealmMinor minor)
        {
            int idx = (int)major * 4 + (int)minor;
            return 100 + idx * 90;
        }
    }
}
