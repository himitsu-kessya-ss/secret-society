// battles-data.js
const battleEvents = [
    {
        eventName: "勢力内戦（2026年9月20日開催）",
        battles: [
            {
                roundName: "大会概要",
                url: "./勢力内戦260920/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./勢力内戦260920/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./勢力内戦260920/1-100.html",
                description: "前半戦"
            },
            {
                roundName: "戦闘ログ (101〜200ターン)",
                url: "./勢力内戦260920/101-200.html",
                description: "後半戦"
            }
        ]
    },
    {
        eventName: "関係者限定団体戦（2026年10月24日開催）",
        battles: [
            {
                roundName: "大会概要",
                url: "./関係者限定団体戦261024/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./関係者限定団体戦261024/summary.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./関係者限定団体戦261024/1-100.html",
                description: "戦闘詳細"
            }
        ]
    },
    {
        eventName: "関係者限定団体戦（2026年10月25日開催）",
        battles: [
            {
                roundName: "大会概要",
                url: "./関係者限定団体戦261025/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./関係者限定団体戦261025/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./関係者限定団体戦261025/1-100.html",
                description: "戦闘詳細"
            },
            {
                roundName: "戦闘ログ (101〜200ターン)",
                url: "./関係者限定団体戦261025/101-200.html",
                description: "戦闘詳細"
            }
        ]
    },
    {
        eventName: "勢力内戦（近距離カップ🏆）261101",
        battles: [
            {
                roundName: "大会概要",
                url: "./勢力内戦（近距離カップ🏆）261101/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./勢力内戦（近距離カップ🏆）261101/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./勢力内戦（近距離カップ🏆）261101/1-100.html",
                description: "戦闘詳細"
            },
            {
                roundName: "戦闘ログ (101〜200ターン)",
                url: "./勢力内戦（近距離カップ🏆）261101/101-200.html",
                description: "戦闘詳細"
            },
            {
                roundName: "短編ストーリー",
                url: "./勢力内戦（近距離カップ🏆）261101/novel.html",
                description: "Created by Gemini"
            }
        ]
    },
    {
        eventName: "勢力内戦（中距離カップ🏆）261128",
        battles: [
            {
                roundName: "大会概要",
                url: "./勢力内戦（中距離カップ🏆）261128/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./勢力内戦（中距離カップ🏆）261128/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./勢力内戦（中距離カップ🏆）261128/1-100.html",
                description: "戦闘詳細"
            },
            {
                roundName: "短編ストーリー",
                url: "./勢力内戦（中距離カップ🏆）261128/novel.html",
                description: "Created by Gemini"
            }
        ]
    },
    {
        eventName: "定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-",
        battles: [
            {
                roundName: "大会概要",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/1-100.html",
                description: "戦闘詳細"
            },
            {
                roundName: "戦闘ログ (101〜200ターン)",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/101-200.html",
                description: "戦闘詳細"
            },
            {
                roundName: "戦闘ログ (201〜300ターン)",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/201-300.html",
                description: "戦闘詳細"
            },
            {
                roundName: "戦闘ログ (301〜400ターン)",
                url: "./定期勢力戦 12月 / Regular Faction Battle：Stardust vs -SecretSociety-/301-400.html",
                description: "戦闘詳細"
            }
        ]
    },
    {
        eventName: "定期勢力戦 12月 / Regular Faction Battle：N.C.Creators vs -SecretSociety-",
        battles: [
            {
                roundName: "大会概要",
                url: "./定期勢力戦 12月 / Regular Faction Battle：N.C.Creators vs -SecretSociety-/summary.html",
                description: "レギュなど大会概要"
            },
            {
                roundName: "大会結果まとめ",
                url: "./定期勢力戦 12月 / Regular Faction Battle：N.C.Creators vs -SecretSociety-/result.html",
                description: "勝敗やスコアなどの結果データ"
            },
            {
                roundName: "戦闘ログ (1〜100ターン)",
                url: "./定期勢力戦 12月 / Regular Faction Battle：N.C.Creators vs -SecretSociety-/1-100.html",
                description: "戦闘詳細"
            }
        ]
    }
];
