# 《三国志：王道天下》S1 · 通用 AI Agent 自包含配将工具包（v2.1）

把本仓库交给任意可读取本地文件并能执行命令的 AI Agent（Codex CLI、Claude Code、Cursor、WorkBuddy、Gemini CLI 等均可），即可让它在**完全没有对话历史、不联网、不依赖外部文件**的情况下，按官方全量数据配将、评估队伍、反推战斗公式，并持续吃后续战报进化。

> **一句话验证**：进入目录运行 `python smoke_test.py`，看到 `SMOKE TEST OK` 即代表数据与脚本完整可用；再把 `INSTALL_AGENT.md` 里的测试提示词发给你的 AI Agent，即可检验它能否独立配队。

## 一、安装方式（任意 AI Agent）

本仓库不依赖特定模型或平台，只要 AI Agent 能读取本地 Markdown 指令并执行 `python` 命令即可使用。

**方式 A：克隆到任意目录（推荐，通用）**

```bash
git clone https://github.com/linuxhobby/slg-wdtx.git
cd slg-wdtx
python smoke_test.py
```

新开一个会话，对 AI Agent 说「读取本仓库的 `SKILL.md` 与 `AGENTS.md` 开始工作」即可。Claude Code、Cursor、WorkBuddy 等客户端可直接把本目录作为工作区或规则目录打开。

**方式 B：放入支持 Skill 的客户端目录（示例：Codex CLI）**

```bash
mkdir -p ~/.codex/skills
git clone https://github.com/linuxhobby/slg-wdtx.git ~/.codex/skills/sgzwdtx-skill
cd ~/.codex/skills/sgzwdtx-skill
python smoke_test.py
```

Windows PowerShell：

```powershell
New-Item -ItemType Directory -Force "$HOME\.codex\skills" | Out-Null
git clone https://github.com/linuxhobby/slg-wdtx.git "$HOME\.codex\skills\sgzwdtx-skill"
cd "$HOME\.codex\skills\sgzwdtx-skill"
python smoke_test.py
```

其他支持 Skills 的客户端按其规则把目录放到对应 skills 路径即可；不识别 `SKILL.md` 的客户端，直接让 Agent 读取 `SKILL.md` 与 `AGENTS.md` 同样有效。

**方式 C：直接复制文件夹 / ZIP 解压**

复制本目录或解压发布包到任意位置即可，不依赖 git。

## 二、为什么 AI Agent 不会「不知道武将/战法信息」

本包把**全部游戏内静态数据**打进去，且是官方原始 JSON 全文（非摘要），另有 117 KB 全量可读文本目录：

| 数据 | 数量 | 位置 | 包含字段 |
|---|---|---|---|
| 武将 | 110 | `data/raw/sgzwdtx-hero-XZuure.json` | 御值、阵营、性别、品质、枪骑盾弓器适性、六维与成长、射程/移动、自带战法全文、缘分、主公专长 |
| 战法 | 227 | `data/raw/sgzwdtx-skill-AaDnTZ.json` | 自带 118 + 可学 109；类型、品质、发动率、射程、目标、可用兵种、效果标签、**Lv1→满级官方全文** |
| 兵种卡 | 33 | `data/raw/sgzwdtx-arm-zoUMtw.json` | 1/2/3 阶、属性、两条特性名与全文 |
| 装备特技 | 57 | `data/raw/sgzwdtx-equip-skill-fqEUYH.json` | 部位、效果、满值、NPC 侧标记 |
| 缘分 | 20 | `data/raw/sgzwdtx-yuanfen-RbWdoX.json` | 成员名单、触发人数、效果原文 |
| 主公专长 | 10 | `data/raw/sgzwdtx-zhugong-HwFFpK.json` | 10 个专长的自带战法与 50 级属性面板 |
| 官方阵容 | 43 | `data/raw/sgzwdtx_khteam_data.json`、`sgzwdtx_teamgroup_data.json` | 官方模板与分组 |
| 赛季 / 设置 | 2 / — | `data/raw/sgzwdtx-season-nndBHu.json`、`settings.json` | — |
| 全量可读目录 | 117 KB | `knowledge/data_catalog.md` | 109 将六维适性自带、227 战法全文、20 缘分、33 兵种、57 特技、27 状态、43 官方阵容 |
| 快速 CSV | 7 张 | `data/derived/*.csv` | heroes / skills / arms / equip_skills / bonds / lords / official_teams |

同时打包了**用户本人账号底座**（`data/account/`）：**23 将 / 54 战法 / 18 御上限 / 追击之书 1 本 + 阵法锋矢阵 1 本**（2027-01-01 转录自 Obsidian 笔记并追加用户明示新增黄月英、锋矢阵，等级未知）、OCR 校正表、用户偏好与纠错红线，以及 2026-12-29 历史批次的完整归档、现配置与战报诊断、v2 两队与单队主推候选等。因此 AI Agent 一开口就知道「这个账号有什么、该按哪套规则配、哪些批次不能混用」。

## 三、其他内置能力

- **战斗内核 v0.5**（`knowledge/battle_kernel_v0.5.md`）：属性链、士气乘区、受终增/受终减、鏖斗锁定、抵御、属性夹底 0、待验证清单。
- **配将硬规则**（`knowledge/rules.md`）与**五维量化评分模型**（`knowledge/quantitative_model.md`，S25/F25/V20/T15/C15）。
- **终测梯度榜**（`knowledge/meta_rank.md`）：标注「终测／隆中测试，非公测 S1 实时」。
- **断言台账 55 条**（`ledger/claims.json`）：确定 29 / 高概率 12 / 待验证 12 / 不可验证 1 / 已推翻 1，演化时只追加改状态不删。
- **确定性工具**（`tools/`）：`query.py`（查询 + 合规 `check`）、`verify_output.py`（逐词校验）、`calc.py`（内核计算器 + 23 项 selftest）、PC 战报自动采集五件套（可选依赖 Pillow / numpy / RapidOCR，不阻塞配队）。
- **固定详版输出模板**（`assets/output_template.md` = `templates/team_output.md`）：武将表、战法表、装备特技、低等级兵种过渡三档必填、六段分析、WARN 归类。
- **实战样本 6 份**（`samples/`）：#3 为用户本人账号 617 行日志、42 个伤害点；#4 净损失闭合；#5 七场连败复盘与敌方 7 队配法拆解；#6 他人貂蝉主队对照与主公全专长/拜师数据。
- **当前方案与历史分析**（`data/account/current_plans/`）：v2 生效两队、黄盖单队、南蛮三才阵、拜师、孙策、反骑、陈到队升级、震慑应对等。
- **一键自检**（`smoke_test.py`）：校验 `manifest.json` 全量 sha256 + `calc.py selftest` + `query.py check` + `verify_output.py`。

## 四、快速自检（在仓库根目录执行）

```bash
python smoke_test.py
```

单项复跑：

```bash
python tools/calc.py selftest
python tools/query.py hero 许褚
python tools/query.py check data/account/current_plans/plan_15h_44s_3t.json
python tools/query.py check data/account/current_plans/plan_best_single_team.json
python tools/verify_output.py data/account/current_plans/answer_best_single_team.md
```

预期：`SELFTEST OK`；两个 `check` 均 errors 0 / warnings 0；`verify_output.py` ERROR 0（WARN 为机制词与自定队名的白名单盲区，非错名）。

## 五、使用约定（给 AI Agent）

1. 每次新会话先读 `SKILL.md` → `data/account/account_baseline.md` → `AGENTS.md`。
2. 当前生效卡池为 **23 将 / 54 战法 / 18 御**（2027-01-01 Obsidian 笔记转录并追加黄月英、锋矢阵），不得与历史批次混用；用户发新卡池时以最新明示覆盖底座并提示差异。
3. 配将输出前必须双校验，校验结论写在答复开头；`verify_output.py` ERROR 必须为 0。
4. 不擅自执行继承、下阵、改游戏配置；不把「规则合规」说成「实战最强」；未指定对手时须列出同级替代与验伤需求。
5. 用户发新战报时按 `templates/battle_intake.md` 建档，并以「净损失 = 敌方累计杀 − 我方累计疗」先校验转录，再追加 `ledger/claims.json`。

完整的安装验收与测试提示词见 `INSTALL_AGENT.md`。

## 六、网页版与 GitHub Pages 部署

`web/` 是纯静态前端（无框架、无 CDN、无后端），代码已按 ES 模块拆分为 `app.js`（入口与事件绑定）与 `js/{constants,state,data,validator,modals,render,actions}.js`，包含四个页面：

- **账号卡池**：23 将 / 54 战法（S 22 / A 32）。顶部显示收集时间与「收集时间轴」（来自 `meta.timeline`）；武将卡显示阵营徽记（魏蓝 / 蜀绿 / 吴红 / 群金褐 / 主朱红，女主公按拜师赵云显示蜀）、御值、自带或当前专长（与御同款鎏金标签）、已拥有标记、来源与获得日期提示；适性标签按优橙 / 良紫 / 凡蓝 / 无灰配色；战法按 S 橙 / A 紫分区，名称与徽标同色，字体已放大。
- **配队工作台**：与 `tools/query.py check` 同口径的实时合规校验（御值 ≤18、战法 1/1 唯一、兵书条件、适性准入、射程覆盖、缘分与齐心），可导出 `plan.json`。
- **全量图鉴**：110 将 / 227 战法 / 33 兵种 / 20 缘分 / 57 特技 / 10 主公专长；已拥有条目带标记，点击查看官方全文与主公当前资料。
- **规则速查**：数据口径、兵种与站位、配队硬约束、部署说明。

账号数据约定：`data/account/current_roster.json` 中每个武将/战法条目带 `acquired_at`（获知日期，未知为 `null`，页面显示「获得日期待补录」）与 `source`（来源）；`meta.timeline` 维护收集时间轴事件，`meta.additions` 维护批次内追加记录。新增卡池条目时补齐这两项即可自动显示在卡池卡片与详情弹窗中。

数据更新后先重建静态数据：

```bash
python tools/build_web_data.py   # 生成 web/data/game.json 与 web/data/roster.json
python smoke_test.py
```

本地预览（不要直接双击 `file://` 打开，浏览器会拦截 `fetch`）：

```bash
python3 -m http.server 8765 --directory web
# 打开 http://localhost:8765/
```

部署到 GitHub Pages（二选一）：

1. **推荐：GitHub Actions 自动部署** —— 仓库 `Settings → Pages → Build and deployment → Source` 选 **GitHub Actions**；推送到 `main` 后 `.github/workflows/deploy.yml` 会自动重建 `web/data/` 并发布，地址形如 `https://<用户名>.github.io/<仓库名>/`。
2. **免工作流** —— `Settings → Pages → Source` 选 **Deploy from a branch**，`branch = main`、`folder = /web`；每次更新卡池后需把重建后的 `web/data/*.json` 一并提交。

**隐私提示**：网页包含当前账号卡池（23 将 / 54 战法）、来源与获得日期记录；若仓库设为 public，这些内容也会公开。介意请使用私有仓库（GitHub Pages 需 Pro/Enterprise 或内部可见性方案），或只部署官方图鉴数据。
