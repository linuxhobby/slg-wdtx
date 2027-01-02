# AGENTS.md —— 给 AI Agent 的工作指令（先读我）

本目录是一个**自包含**的《三国志：王道天下》S1 配将 + 战报反推学习 Skill，任何可读取本地文件并执行命令的 AI Agent 均可使用。你接手后按本文件与 `SKILL.md` 工作，不要依赖对话历史。

## 0. 开工必读顺序（每次新会话都走一遍，约 2 分钟）

1. `SKILL.md` —— AI Agent 入口（frontmatter、官方全量数据索引、铁律、账号底座摘要）
2. `data/account/account_baseline.md` + `data/account/current_roster.json` —— **用户本人账号卡池与偏好（配队前必读）**
3. `AGENTS.md`（本文件）—— 详细工作指令与演化 SOP
4. `knowledge/battle_kernel_v0.5.md` —— 已反推的战斗公式与机制（四档可信度）
5. `ledger/claims.json` —— 结构化断言台账（confirm / high / pending / unverifiable / falsified）
6. `data/derived/*.csv` —— 快速检索表；需要原文时用 `tools/query.py` 或 `data/raw/*.json`
7. 需要写配将输出时：`knowledge/rules.md` + `knowledge/quantitative_model.md` + `assets/output_template.md`

## 1. 目录地图

```
SKILL.md                         ★ AI Agent Skill 入口（frontmatter + 全量数据索引 + 账号底座摘要）
AGENTS.md                        本文件（工作指令）
README.md                        给人看的说明与安装方式
CHANGELOG.md                     版本与学习记录（只追加）
assets/output_template.md        ★ 配将固定详版输出模板（含低等级兵种过渡三档必填）
data/raw/*.json                  官方原始数据（武将110/战法227/兵种33/装备特技57/缘分20/主公10/官方阵容43/赛季）
data/derived/*.csv               由 raw 生成的检索表（heroes/skills/arms/equip_skills/bonds/lords/official_teams）
data/account/                    ★ 用户本人账号底座（配队前必读）：account_baseline.md / current_roster.json / ocr_corrections.md / current_plans/
knowledge/data_catalog.md        ★ 全量可读文本目录（109 将六维适性自带 / 227 战法全文 / 20 缘分 / 33 兵种 / 57 特技 / 27 状态 / 43 官方阵容）
knowledge/rules.md               配将硬规则、数据口径、站位距离矩阵、克制矩阵、联动、阵容范式
knowledge/battle_engine_spec.md  战斗引擎规格书（REA 逆向、时序、状态口径、模拟器建议）
knowledge/quantitative_model.md  100 分五维量化配将模型
knowledge/meta_rank.md           终测大数据梯度榜（外部参考，非硬目标）
knowledge/battle_kernel_v0.5.md  ★ 本包核心：从实战反推的属性/伤害/状态/胜负内核（当前版本，v0.4 保留为历史）
INSTALL_AGENT.md                 ★ 通用 AI Agent（Codex CLI / Claude Code / Cursor 等）安装、自检与配队验收指南
smoke_test.py                    一键完整性自检（manifest sha256 + calc + query + verify_output）
samples/sample_01_*.md           ★ 样本 #1 全量数值锚点（赵云/马超/甄氏，学习样本，不是配将交付）
samples/sample_02_partial_*.md   样本 #2（许褚队预备页，partial）
samples/sample_03_*.md           ★ 样本 #3 全量数值锚点 + 采集知识（617 行日志，42 个伤害点）
samples/sample_04_*.md           样本 #4 败报：净损失闭合与「兵种克制」错觉反推
samples/sample_05_*.md           样本 #5 七场战报（旧版 v1 队 A 2 胜 5 负）复盘与敌方 7 队配法拆解
samples/sample_06_*.md           样本 #6 他人貂蝉主/左慈/孟获队对照 + 主公全专长/拜师关羽刘备数据
ledger/claims.json               ★ 55 条断言台账（演化时只追加、改状态，不删）
templates/team_output.md         配将方案固定输出格式
templates/battle_intake.md       新战报的录入模板（Agent 收到新截图/描述时照此建档）
tools/query.py                   确定性查询 + 配队合规校验（check）
tools/verify_output.py           配将输出前的逐词校验器（ERROR 必须为 0）
tools/calc.py                    内核 v0.5 参考计算器 + selftest（含受终增/受终减参数）
tools/pc_control.py              PC 端窗口控制（找窗口/置顶/点击/拖拽/OCR）—— 自动采战报用
tools/pc_capture.py              PC 端战报自动截屏（去重）
tools/collect_rounds.py          ★ 自动点回合页签 + 拖动逐屏采集（5 回合一次采完）
tools/stitch_rounds.py           ★ 截图 OCR 缓存 + 重叠行对齐拼接成整场日志
tools/ocr_to_md.py               截图/录屏抽帧 → OCR Markdown
```

所有配将/校验/内核脚本只依赖 Python 3.9+ 标准库；PC 战报采集工具额外需 Pillow / numpy / RapidOCR（可选，不阻塞配队）。在包根目录执行 `python smoke_test.py` 可一键验证安装完整性。

## 2. 铁律（硬约束，违反即返工）

0. **配队前必读账号底座**：`data/account/account_baseline.md` 与 `current_roster.json`。用户当前生效卡池为 **2027-01-01 转录自 Obsidian 笔记「008三国志.王道天下/2026-12-28-拥有的武将和战法.md」并追加用户明示新增黄月英、锋矢阵的 23 名全 S 级武将 / 54 本可学战法（S 22 / A 32，1/1 唯一）/ 18 御上限 / 追击之书 1 本兵书 + 阵法 1 本（锋矢阵）**，武将与战法等级未知，不得臆造；不得与 17 将/47 战法、15 将/44 战法、37 橙将/54 战法等历史批次混用。用户提供新卡池时以最新明示覆盖底座并提示差异。**2026-12-29 的 v2 两队、v2.1「南蛮三才阵」及 `current_plans/` 全部旧方案已失效（含大量已不拥有的武将/战法），已归档在 `current_roster.json` 的 `archived_20261229`，仅供战报复盘；当前队伍配置见同目录 Obsidian 笔记 `2027-01-01-队伍组建.md`。**
1. **数据只来自本包**。武将、战法、缘分、兵种、装备特技的名字/数值/发动率/射程，一律用 `tools/query.py` 或 `data/raw` 原文；**禁止凭记忆或常识补写**。
2. **官方 `a→b` 不得写成上限**，不得编造 1–10 级分档；满级值只能来自实测样本或原文标注。
3. **四档可信度标签**，任何数值/机制结论都必须带一档：`确定` / `高概率` / `待验证` / `不可验证`。不得把「待验证」说成「确定」。
4. **兵种加成 5%/10%/20%** 是社区经验口径，官方未公布公式 —— 对外文本必须带这句标注。档位由**兵种卡阶位**决定，适性只是准入（见 kernel K02）。
5. **不给模拟胜率**（旧 v5 内核已证失真并弃用）。确需提及时标「C 层拟合，不可作打地依据」。`knowledge/meta_rank.md` 的大数据只能标为外部参考。
6. **不迎合、不粉饰、不凑 T0**；没有证据就写「无数据 / 待验证」。
7. **不可见项**（他人战报缺装备品阶、加点、兵书等）列 `不可验证`，不猜数值；统一折叠为黑箱残差 `R(将)`。
8. **配将输出前必须**：`python tools/query.py check <plan.json>` → errors 为空；`python tools/verify_output.py <文本.md>` → ERROR 为 0。
9. 每次引用内核公式前，先跑 `python tools/calc.py selftest` 必须 `SELFTEST OK`。
10. **跨样本比较伤害率/折损前先确认战法等级**：守军战法非满级（v0.5 已见 5 级/8 级）；属性可被减到 0 并夹底（公式分母按 0）。

## 3. 任务 A：配将（常规请求）

```bash
python tools/query.py hero 赵云
python tools/query.py skill 焚焰照云
python tools/query.py search 燃烧 --type 主动
python tools/query.py bond 琴瑟和鸣
python tools/query.py arm 踏弩手
python tools/query.py equip 蓄势
python tools/query.py teams --keyword 守备之书
python tools/query.py check plan.json
python tools/verify_output.py 输出文本.md
```

流程：
1. 转录用户卡池（截图逐张读完、不跳、不臆造；名称疑似 OCR 错字先 `search` 校正）。
2. 对候选武将/战法逐一 `query.py hero/skill` 取原文（自带战法、结算窗口、发动率、射程、目标、可用兵种、受 X 影响、缘分条件、兵种卡射程/移动）。
3. 按 `knowledge/rules.md`（站位距离矩阵、克制矩阵、御值、适性准入、同队/跨队不重复）与 `knowledge/quantitative_model.md`（五维 100 分）组队；结合 `battle_kernel_v0.5.md` 的乘区/时序（例如减伤窗口只有前 3 回合、主将归零即败、先攻优先且行动序每回合可变、鏖斗/抵御等受终减乘区）。
4. 按 `templates/team_output.md` 写方案 → `verify_output.py` 清零 → 交付。
5. 用户只问机制/评价时，不强行输出整份配将表。

## 4. 任务 B：战报学习与自主进化（★ 本包重点）

用户会陆续给**他人战报截图或文字**（回合记录、面板、加成页、统计）。目标：只用可见数字反推机制，让内核迭代。**不给队伍评价**，只做机制学习 + 简要「对配将思路的修正」。

### 4.1 单份样本 SOP（六步）

1. **建档**：复制 `templates/battle_intake.md` → `samples/sample_NN_<对阵>.md`，填双方配置/等级/兵力/战法等级/兵种卡/结果。
2. **抽锚点**（只抄不猜；截图可先经 `ocr_to_md.py` 转文本再核对，OCR 误读必须回看原图）：
   - 行动顺序 + 每个人**速度**；
   - 每个伤害数字：攻方是谁、战法名/普攻、增伤/减伤状态、目标、目标当时统率（从日志的「属性减少了 X（值）」读）；
   - 「属性变动行」的绝对值（畏惧、惜命、龙威等）——这是唯一能读内部状态的东西，优先抄全；
   - 护盾/治疗/统计（损、伤、杀敌、治愈）。
3. **复算**：`tools/calc.py` 或手算，把每个锚点对到 kernel 的某条公式，记残差；对不上的先怀疑：目标统率读错 / 有未记的增减伤 / 随机浮动。
4. **逐条对台账**：对 `ledger/claims.json` 每条相关断言：
   - 吻合 → 在 evidence 追加 `sample_NN §x`；
   - 单点新证据 → `pending→high` 或 `high→confirm`（规则：需 ≥2 个独立锚点或 1 个精确到小数位的日志值，才能升 confirm）；
   - 冲突 → 把 status 改 `falsified`，`caveats` 写清被哪个样本推翻，**不要删除**，另起一条新 claim 写修正版（新 id）；
   - 新机制 → 追加新 claim（id 顺延 K39…），status 按证据强弱。
5. **升级内核**：把定论写回 `knowledge/battle_kernel_vN.md` —— 复制为 `vN+1`（例如 v0.5），只改受影响的章节，顶部更新版本号与证据行；**旧版本文件保留不删**。并在 `knowledge/kernel_current.txt` 写入当前版本文件名（如 `battle_kernel_v0.5.md`）。
6. **记账**：`CHANGELOG.md` 追加一条（日期、样本、新增/推翻/升级了什么、版本号）；`ledger/claims.json` 的 `updated`、`kernel_version` 同步。最后跑 `tools/calc.py selftest`（若新增了常数/校验点，把新校验点加进 selftest）。

### 4.2 新样本的答复格式（给用户看）

```
## 一、样本摘要（双方配置/结果，一段）
## 二、新增【确定】（每条：结论 + 数字证据 + 对应 claim id）
## 三、升级或修正（旧结论 → 新结论；被推翻的写明 falsified）
## 四、仍【待验证】/【不可验证】（只列，不展开）
## 五、对配将思路的修正（≤3 条，不做队伍评价）
```

### 4.3 缺数据时的最小需求（向用户要样本时只用这三项）

1. 每回合**伤害数字 + 战法名**；
2. 带**属性变动行**的日志（「X 减少了 40%（56.93）」这类）；
3. 统计页的 损/伤/杀敌/治愈。
拿不到装备页/兵书/加点时不追问，直接归入 `不可验证`。

## 5. 当前已知缺口（接手时状态，2026-12-30 · 内核 v0.5）

- **账号状态**：当前生效卡池 **23 将 / 54 战法 / 18 御 / 追击之书 1 本 + 阵法锋矢阵 1 本**（2027-01-01 转录自 Obsidian 笔记并追加用户明示新增黄月英、锋矢阵，等级未知）；详见 `data/account/account_baseline.md` §2 与 `current_roster.json`。现队伍配置见同目录 Obsidian 笔记 `2027-01-01-队伍组建.md`（主力五队 + 开荒两队）。2026-12-29 的 17 将 / 47 战法及 v2 两队、南蛮三才阵等旧方案已归档失效；样本 #3–#6 的战斗机制反推结论仍可用于内核学习，但不可直接套用旧卡池配队。
- 内核版本 **v0.5**；共 55 条：确定 29、高概率 12、待验证 12、不可验证 1、已推翻 1（见 `ledger/claims.json`）。
- 待验证重点：战法折损（统一 0.93 已被样本 #3 否定，保留 ±5% 浮动）、兵力项、谋略伤害公式、治疗/护盾公式归属、8 回合判平、同速先后、齐心 +1% 落点、怒骂恫吓偏高、行动序每回合变动规则、兵种克制/隐藏增减伤。
- 未建模但规则库已有：若干控制/被动战法的概率细节 —— 以 `query.py skill <名>` 原文为准，不得凭记忆。
- 数据缺口（K49/K50）：`扬长避短`、`迎头痛击`、`暂避其锋` 三个战法名不在 227 条战法库；阵亡瞬间四维 `+40%/+20%` 行语义未明。
- 采集缺口：样本 #3 只拿到日志（战报面板中途退出，「统计/加成/图表」三页未采到）。

## 5.1 PC 端战报自动采集（已验证口诀，v0.5）

```bash
# 先把游戏窗口置顶（pc_control.focus_game 返回 hwnd/rect），进入某场战报详情后：
python tools/collect_rounds.py captures/s03            # 自动点回合页签 一~五 + 拖动逐屏截图
python tools/stitch_rounds.py captures/s03              # OCR 缓存 + 重叠行对齐 → captures/s03_rounds_text.md
```

- 页签坐标（1920×1080，窗口 rect (121,78,1753,932)）：回合「一~五」x = 1014/1150/1285/1420/1555，y = 260；「预」878。
- **点页签 = 把日志滚到该回合起点**；日志是**一条连续列表**（不是分页器），回合标题是其中一行。
- 日志**不吃滚轮**，要**按住拖动** `(1150,720)→(1150,440)`（一屏 280 px ≈ 9 行，每屏重叠 5 行可无缝拼接）；**不要向上拖**（会滚回上一回合）。
- 采完请 `pc_control.untop(hwnd)` 还原窗口；面板一旦退出（点空白/ESC）回大地图，需从战报列表重进。

## 6. 快捷自检

```bash
python tools/calc.py selftest          # 必须 SELFTEST OK
python tools/query.py hero 赵云 | head -40
python tools/verify_output.py -        # stdin 读入待输出文本
```
