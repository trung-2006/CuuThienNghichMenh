using System;
using System.Collections.Generic;
using UnityEngine;

namespace CuuThien.Core
{
    public struct WorldNameplateInfo
    {
        public Transform Target;
        public string Title;
        public string Name;
        public Color TitleColor;
        public Color NameColor;
        public float HeightOffset;
        public float HpRatio;
        public bool ShowHpBar;
        public bool IsBoss;
    }

    public interface ICuuThienHero
    {
        string HeroName { get; }
        bool IsFemale { get; }
        OriginType Origin { get; }
        CombatRole CombatRole { get; }
        int AppearancePreset { get; set; }
        RealmMajor RealmMajor { get; }
        RealmMinor RealmMinor { get; }
        int MaxHp { get; }
        int CurrentHp { get; }
        float MaxMp { get; }
        float CurrentMp { get; }
        int CurrentQi { get; }
        int RequiredQi { get; }
        int BaseAttack { get; }
        int MeridianLevel { get; }
        int SilverGold { get; set; }
        int SectReputation { get; set; }
        bool InputBlockedByUi { get; set; }
        bool IsAlive { get; }
        bool CanBreakthrough { get; }
        bool HasSpiritSwordBuff { get; }
        float[] SkillCooldowns { get; }

        bool AutoBattle { get; set; }
        bool IsAutoNavigating { get; }
        string AutoNavLabel { get; }
        bool AutoRotateShowcase { get; set; }
        float ShowcaseYaw { get; set; }
        float ShowcaseZoom { get; set; }

        event Action<string, Color> OnNotice;
        event Action OnStatsUpdated;

        void ApplyCharacterConfig(string nameInput, bool female, OriginType chosenOrigin, CombatRole chosenRole, int preset = 0);
        void PreviewCharacterConfig(bool female, OriginType chosenOrigin, CombatRole chosenRole, int preset, bool playBurstVfx = true);
        void TriggerShowcaseSkillPreview();
        void SetShowcaseMode(bool enabled);
        void RebuildCharacterVisuals();
        void CycleCombatRole();
        void TryBasicAttack();
        void TryCastSkill(int idx);
        void TryBreakthrough();
        void AddCultivationRewards(int qi, int gold);
        void ApplyItemOrUpgrade(int addMaxHp, int addAtk, int healHp, float healMp, int addQi, bool incrementMeridian = false);
        void ActivateSpiritSwordBuff();
        void StartAutoNavigate(Vector2 targetPos, string label, bool autoInteractOnArrive = true);
        void StopAutoNavigate();
    }

    public interface ICuuThienWorld
    {
        ICuuThienHero HeroEntity { get; }
        HuyetAnStep QuestStep { get; }
        int CluesFound { get; }
        bool BossDefeated { get; }
        MoralChoiceType FinalChoice { get; }
        NpcRelationshipProfile ToVanNinhRelation { get; }
        string NearestInteractLabel { get; }

        event Action<string, string, bool> OnOpenDialogue;
        event Action<string, Color> OnWorldNotice;
        event Action OnQuestUpdated;

        void ApplyMoralChoice(MoralChoiceType choice);
        void RespawnHero();
        bool TryGetActiveQuestTarget(out Vector2 worldPos, out string targetName, out bool interactOnArrive);
        void TriggerNearestInteraction();
        void CollectNameplates(List<WorldNameplateInfo> output);
    }
}
