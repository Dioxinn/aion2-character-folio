# AION 2 Character Folio

Character Folio helps AION 2 Global players decide **which piece to reroll, which line to replace, and which results to keep**. It reads your equipped gear from the public armory. The class guide shows what other players use. The inspector estimates your next roll when the item and its rules are supported.

**[Download v1.3.0 Index for Windows](https://github.com/Dioxinn/aion2-character-folio/raw/refs/heads/downloads-v1.3.0/Aion2CharacterFolio.exe)** · [Classic](https://github.com/Dioxinn/aion2-character-folio/raw/refs/heads/downloads-v1.3.0/Aion2CharacterFolioClassic.exe) · [Searchable roll audit](https://github.com/Dioxinn/aion2-character-folio/raw/refs/heads/downloads-v1.3.0/AION2_Roll_Audit_v1.3.0.html) · [Changelog](CHANGELOG.md) · [SHA-256](https://github.com/Dioxinn/aion2-character-folio/blob/downloads-v1.3.0/SHA256SUMS.txt)

Open either executable on 64-bit Windows with the Microsoft Edge WebView2 Runtime installed. Enter your character name, choose your Global region, and select the result on your server. First launch starts with an empty roster. The **Dark mode** switch follows your system appearance until you choose a theme.

## Which build should I use?

The v1.3.0 Windows packages are on the [versioned downloads branch](https://github.com/Dioxinn/aion2-character-folio/tree/downloads-v1.3.0). Use the direct links above for this version.

Choose **Index** if you're starting fresh. Choose **Classic** if you want to keep the equipment recommendations from v1.1.0. Both builds share a local profile and include the same Season 2 review and updated Arcana data. Older profiles do not record which build you used.

| Build | Windows download | Automatic Soul Binding recommendations |
| --- | --- | --- |
| **Index** | `Aion2CharacterFolio.exe` | December 7 snapshot with Kisk and Aion2Index sharing the ranked Korean component |
| Classic | `Aion2CharacterFolioClassic.exe` | v1.1.0 snapshot with Kisk supplying the ranked Korean component |

## What's new in v1.3.0

Open **Browse Season 2 class guides** from the start screen or jump to an equipped item from its inspector. The guide works without a character lookup.

- **Check a roll.** A line can belong to a Global slot even when the Global usage sample has no entry for it. The target picker uses the item's available effects. A missing Global observation alone no longer disables a valid target.
- **Check the evidence.** The guide explains its confidence in each comparison. A close cutoff, a small sample or disagreement between regions can make the preferred line unstable.
- **Compare Arcana.** Review cards, attached skills and set combinations across all nine classes, including Scales and Brawler.

The **Reference data** menu changes the guide view. Browsing the new equipment comparison leaves your automatic equipment rankings and saved custom priorities intact.

## Read your equipment at a glance

The **Character board** shows your weapons, armor, accessories, runes and Arcana around your character’s level, class and combat power. Select a piece to see its enchantment, breakthrough progress, and equipped Soul Binding effects. The item details also show main stats and socket contents when the armory reports them. **Ideal Lines** counts how many of the effects preferred by your selected ranking are already on the item.

![Character board for an example Cleric, with Dawnwatch Gauntlets selected and their equipped effects visible in the right panel.](docs/screenshots/character-board.png)

*The four screenshots illustrate an earlier interface using a fictional Cleric and example gear. Your percentages depend on the item and ranking you choose.*

## Decide what counts as a successful reroll

Open **Inspect reroll** on a piece of equipment. Select the line you would replace, choose the effect you want most, and add any alternatives you would keep. The two percentages answer different questions about the same roll.

| On the example gauntlets | What the number means |
| --- | --- |
| **Target chance · 4.82%** | The chance of rolling **Critical Hit** on the next attempt. |
| **Any acceptable · 16.72%** | The chance of rolling **any one** of Critical Hit, Attack, Combat Speed, Earth’s Grace, Empyrean Lord’s Grace or Perfect Chance. |

![Reroll inspector with Accuracy selected for replacement, Critical Hit as the primary target, five alternatives and both calculated odds.](docs/screenshots/reroll-inspector.png)

The example model recommends replacing **Accuracy**. To see how it reached that decision, expand **Ideal roll rankings** to review the preferred effects or **Effects and odds for this item** to compare each effect’s base chance with its chance on your current piece. The calculation excludes every effect already on the item for the current draw, including the outgoing line. After you roll in-game, refresh your gear to calculate from the new set of effects.

## Pick the next piece to work on

**Upgrade path** compares eligible pieces by the chance that one reroll will add a missing ideal line. Each row shows the proposed outgoing effect, the replacements worth keeping, and their combined chance. Select an item name to open its inspector with that plan loaded.

In the example loadout, the shield comes first at **24.69%**, followed by the mace at **22.56%** and the gauntlets at **16.72%**. Use those odds when your goal is to gain a preferred line in one attempt. Estimating a damage or combat-power increase would require a separate calculation.

![Upgrade path with the shield, mace and gauntlets ranked first through third and the suggested replacement effects for each item.](docs/screenshots/upgrade-path.png)

## Choose what “ideal” means for your build

The **Class guide** covers Assassin, Brawler, Chanter, Cleric, Gladiator, Ranger, Sorcerer, Spiritmaster and Templar. Browse **Soul Bind**, **Manastones**, **Arcana**, or **Skills & traits**, then filter by class, sample, and slot or skill.

### Soul Binding and protection

The [December 18 comparison](reference/usage-v1.3.json) includes **843 Global and 457 KR/TW** NotMeter character entries. Brawler accounts for 43 of the Global entries. All eight returning Global classes still include snapshots from before the [December 16 patch](https://aion2.plaync.com/en-us/board/update/view?articleId=6b224500b91033e0fd9468f2). The ranked Index equipment sample contains 1,915 entries. The later Dec 18 pass matched 1,009 existing values and added four more. The remaining 902 retain their earlier readings. The [earlier Season 2 preview](reference/season2.json) remains available as a historical reference.

Each of three components contributes one third of a Soul Binding score.

1. NotMeter Global PvE usage.
2. NotMeter KR/TW PvE usage.
3. Ranked Korean PvE usage. The Index model averages the available Kisk and Aion2Index percentages for that slot and effect. If only one reports a value, it supplies the full third. Classic uses Kisk.

If an entire component is missing, the formula assigns it zero points. The missing value still means **unknown**. An observed 0% is a separate result. Standard comparisons rank Global-observed effects in the slot pool and use six preferred lines, or four on bracelets. A preferred line stays protected even below 30%. A line outside those picks also stays protected at 30% or above. The actual item's capacity and your pins can change the plan.

### Reading confidence

Confidence describes the evidence for a ranking. The inspector calculates the chance of obtaining an effect separately.

| Indicator | What can trigger it |
| --- | --- |
| Low | No matching Global template or Global observation, fewer than 50 Global players, a Global versus KR/TW difference of at least 40 percentage points, or a ranking cutoff within 1.67 points |
| Moderate | No low-confidence flag, but incomplete regional coverage, fewer than 50 KR/TW players, a mixed-patch Global sample, conflicting supplemental evidence or a Soul Binding score within half a point of 30% |
| High | None of the checks above raised a concern |

For equipment, the cutoff compares the last preferred line with the next eligible one. For Arcana it compares the two leading Global-observed choices. The indicator explains uncertainty without changing your pins or adding votes to the score.

### Arcana Consensus

Cards and set combinations split the score equally between NotMeter Global and KR/TW. For example, the December 18 Cleric samples show Scales of Punishment at 39% Global and 83% KR/TW. Their average is **61%**. Aion2Index's [Global top 250](https://aion2index.com/classes/cleric) ranks characters by combat power and serves as a separate comparison.

Attached skills use the three-component calculation when the card slot has ranked Korean skill data. With no comparable ranked list for that slot, they use the two regional guides equally. Kisk's Scales entries repeated Chalice values for all nine classes, so Folio excludes that duplicate. Global-observed choices appear first. See the [card-specific skill lists](reference/cards-v1.3.json) for Chalice, Parchment, Compass, Bell, Mirror and Scales.

### Which rolls differ by region?

The [roll audit](reference/pools-v1.3.json) compares 13 standard slot templates. It covers 255 Global slot and stat pairs, 32 sampled Global items and 251 KR/TW pairs. The Korean lists matched the Soul Binding tooltips for one Taiwan item per slot. Among these templates, 14 pairs appear only in KR/TW and 18 only in Global. Each row links to the Taiwan sample. An em dash means no difference on that side.

| Slot | In the KR/TW template only | In the Global template only |
| --- | --- | --- |
| [Main hand](https://tw.ncsoft.com/aion2/info/item?detail=item_110130045_0_0) | — | — |
| [Off-hand](https://tw.ncsoft.com/aion2/info/item?detail=item_115030045_0_0) | — | — |
| [Helmet](https://tw.ncsoft.com/aion2/info/item?detail=item_210330040_0_0) | Endurance Penetration | Weapon Damage Tolerance |
| [Shoulder](https://tw.ncsoft.com/aion2/info/item?detail=item_210430040_0_0) | Attack increase, Endurance | Double Chance, Perfect Resist |
| [Torso](https://tw.ncsoft.com/aion2/info/item?detail=item_210130040_0_0) | Double Chance, Endurance | Perfect Chance, Weapon Damage Tolerance |
| [Pants](https://tw.ncsoft.com/aion2/info/item?detail=item_210230040_0_0) | Defense increase | Multi-hit Resist |
| [Gloves](https://tw.ncsoft.com/aion2/info/item?detail=item_210530040_0_0) | Double Resist | Multi-hit Resist |
| [Boots](https://tw.ncsoft.com/aion2/info/item?detail=item_210630040_0_0) | Endurance | Endurance Penetration |
| [Cape](https://tw.ncsoft.com/aion2/info/item?detail=item_210730040_0_0) | Perfect Chance, Regeneration | Endurance, Endurance Penetration |
| [Necklace](https://tw.ncsoft.com/aion2/info/item?detail=item_310130040_0_0) | Attack increase | Combat Speed, Might, Precision |
| [Earring](https://tw.ncsoft.com/aion2/info/item?detail=item_310230040_0_0) | Perfect Chance | Might, Move Speed, Precision |
| [Ring](https://tw.ncsoft.com/aion2/info/item?detail=item_310330040_0_0) | — | Might, Precision |
| [Bracelet](https://tw.ncsoft.com/aion2/info/item?detail=item_310430041_0_0) | Space [Israphel], Time [Siel] | — |

On the Taiwan item page, select the question mark beside **靈魂刻印** to view its Soul Binding lines. These tooltips confirm the listed effects. The audit uses Korea's disclosures for initial weights. Taiwan's roll probabilities remain unverified. Item variants can have different lines and capacities, and other catalog items were checked at the template level. A Heroic label alone never establishes a seventh line. Where Global roll rules remain unverified, compare equipped effects manually and leave the odds unresolved.

The Global weights in the audit describe the stat pool after selecting a stat roll. Korean initial weights can include a skill branch. Neither set by itself establishes an item's Sync probabilities. Folio treats Restoration and Regeneration as names for the same effect.

![Cleric glove guide comparing Global, Korea/Taiwan, Kisk and Consensus usage for individual stat and skill lines.](docs/screenshots/class-guide.png)

To follow a particular source, change **Suggested Reroll Model** in the inspector. To tailor it to your build, open **Ideal roll rankings → Create Custom Ranking**, name the ranking, and pin your effects in priority order. Consensus fills the remaining places. You can copy a ranking between matching ring, earring or bracelet slots, then edit each copy independently. The upgrade path can use one model across your loadout or each slot’s saved ranking.

## Switching characters and refreshing gear

**Quick switch** reopens a saved character with their last successful gear pull. **Gear pulled** shows the age of that snapshot. Use **Refresh gear** after an in-game change, or enable **Auto-refresh every 10 min** for the active character. If a refresh fails, you can keep planning from the last successful pull.

## Privacy and network use

The first launch opens with an empty roster. A search sends the entered name and region to the official armory. Selecting or refreshing a character requests their public profile and equipment, and portraits and item images may load from game CDNs. Quick switch restores previously fetched gear on the same PC.

The desktop host keeps roster data in IndexedDB and settings in the private WebView2 profile under `%LOCALAPPDATA%\Aion2CharacterFolio\Profile`. **Remove Saved Character** removes a roster entry. GitHub receives no gameplay or roster data from the app. Contributors should use invented examples for bug reports and redact screenshots.

## Building from source

Use Windows x64, Windows PowerShell 5.1 or later, Python 3.9 or later, and the Windows .NET Framework 4.x C# compiler. Run one of these commands from the source directory.

```powershell
.\build.ps1 -Baseline v1.1.0      # Classic
.\build.ps1 -Baseline IndexPreview # Index (default)
```

Both commands write the same local executable name. Save a copy before switching builds if you need both.

The build prepares the bundled class and item tables, downloads WebView2 SDK 1.0.1264.42 from NuGet on the first build, verifies the hashes of its three components, and writes `build\Aion2CharacterFolio.exe`. The runtime is a separate Windows prerequisite. [Microsoft WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)

For an offline build, pass `-SdkDirectory` with the extracted SDK. Place the two managed DLLs in `lib\net45\` or in its root and the x64 loader in `runtimes\win-x64\native\`. Use `-Python` to select a Python executable. All generated files stay under `build\`.

## Project map

| Location | Purpose |
| --- | --- |
| `desktop/Desktop.cs` | Windows host, embedded asset handling and allowlisted armory requests |
| `web/ui/` and `web/index.html` | Character search, gear inspector, quick switching and class guides |
| `web/engine/engine.js` | Imprint capacity and probability calculations |
| `web/engine/consensus.js` | Regional scoring, card comparisons, confidence checks and source context |
| `reference/` | Editable aggregate class statistics and item pool weights |
| `prepare.py` and `build.ps1` | Assemble the reference tables and compile the desktop executable |
| `tests/` | First-run, search, calculation and local-save regression checks using invented inputs |

### Running the interface checks

The data and capacity tests require Node.js and Python. Test each build after preparing its data.

```powershell
python prepare.py --baseline v1.1.0
node tests/season2.cjs
node tests/audit.cjs
python prepare.py --baseline IndexPreview
node tests/season2.cjs
node tests/audit.cjs
node tests/imprint-capacity.cjs
```

For the interface checks, use Chrome and Playwright.

```powershell
python prepare.py
npm install --no-save --package-lock=false playwright@1.62.1
node tests/first-run.cjs
```

The test intercepts armory requests and creates a temporary browser profile. It checks empty onboarding, a lookup with invented data, reroll recommendations, model switching, all nine classes, persistence across reloads, and recovery after a failed refresh.

## Licensing and sources

The original application code, build scripts, tests and documentation use the [MIT License](LICENSE). The bundled fonts use the [SIL Open Font License](web/ui/fonts/OFL.txt). The separate WebView2 SDK carries its [Microsoft license](licenses/WebView2.txt).

AION 2 is a game by NCSOFT. Character Folio is an independent fan project. Game names and third-party materials belong to their respective owners. The usage tables are bundled snapshots. Refreshing a character retrieves their equipment, while the reference tables stay at the dates shipped with the build.

| Source | How Folio uses it |
| --- | --- |
| [NotMeter](https://notmeter.com/?view=setup-guide), [Kisk](https://kisk.app/scoring), [Aion2Index](https://aion2index.com) | Regional PvE samples and ranked Korean data. Index Upgrades percentages come from the Korean PvE comparison. Its source review date records when the pages were checked. The underlying sample date is unknown. |
| [CielUI](https://cielui.com/stats/engrave) and [GamersTogether (aion2.gamerstogether.cz)](https://aion2.gamerstogether.cz/en/soul-bind/cleric/) | Direct Korean PvE slot checks and selected supplemental observations. Both Kisk and GamersTogether draw on CielUI. Repeated figures receive no additional vote. |
| [AionFlex](https://aionflex.gg/builds/cleric) and [Shugo.GG](https://shugo.gg/builds/cleric) | Hard-content results by equipment family or skill anywhere on gear, and mixed PvE/PvP slot comparisons, respectively. |
| [Aion 2 Maps](https://aion2maps.com/guides/), [MetaBot](https://metabot.gg/en/aion-2/methodology), [AION2 Hive](https://aion2.bnshive.com/gl/en-us/stats/equipment/soulbind) | Class guides, item and skill details, and distributions of stat entries across classes. |
| [Aion2.gg](https://aion2.gg/tools/soul-imprint), [AION2 Hub](https://aion2hub.com/database/items/110920011), [Questlog](https://questlog.gg/aion-2/en/db/item/110920011) and [NCSOFT probability disclosures](https://probability.plaync.com/aion2/view?probCategoryId=68f1fb1657c8986afe4405ef) | Equipment templates, item capacities and regional roll tables. |

The [supplemental source records](reference/sources.json) include scope, dates and links. They help explain disagreements and illustrate how a missing observation could affect a score. They have no automatic voting weight.
