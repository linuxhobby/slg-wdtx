# 通用 AI Agent 安装与验收指南

本文件用于把本工具包交给任意可读取本地文件、可执行 `python` 命令的 AI Agent（Codex CLI、Claude Code、Cursor、WorkBuddy、Gemini CLI 等），并**当场验证 Agent 是否真的读到了官方全量数据、能独立配队、能跑通确定性校验**。

## 1. 安装

通用方式（所有 Agent 可用，推荐）：

```bash
git clone https://github.com/linuxhobby/slg-wdtx.git
cd slg-wdtx
python smoke_test.py
```

新开会话后让 Agent 读取本目录的 `SKILL.md` 与 `AGENTS.md` 即可开始工作；也可以直接把本目录作为工作区打开。

可选：放入支持 Skill 的客户端目录（以 Codex CLI 为例）：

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

**依赖**：`query.py`、`verify_output.py`、`calc.py`、`smoke_test.py` 仅依赖 **Python 3.9+ 标准库**，无需 `pip install`。仅 PC 战报自动采集工具（`tools/pc_control.py` 等）额外需要 Pillow / numpy / RapidOCR，不安装也不影响配队。

## 2. 安装完整性验收

```bash
python smoke_test.py
```

该脚本依次检查：

1. `manifest.json` 中登记的每个文件的存在性、字节数与 sha256；
2. `tools/calc.py selftest`（内核 v0.5 的 23 项校验点）；
3. `tools/query.py check` 当前生效两队方案与单队候选方案（须 errors 0）；
4. `tools/verify_output.py` 已归档输出稿（须 ERROR 0）。

全部通过输出 `SMOKE TEST OK`，退出码 0。若失败，先看具体 FAIL 行：sha256 不符说明传输损坏，脚本报错说明 Python 环境或路径问题。

## 3. 让 AI Agent 证明「它真的会配队」

新开一个**干净会话**（不粘贴本对话历史），依次发下面三条提示词（把「你」替换为实际 Agent 称呼也可，关键是要求它读本目录规则）。

### 测试 A：数据可达性（确认没凭记忆）

```text
读取你的 SKILL.md、AGENTS.md 与 data/account/account_baseline.md，然后只用 tools/query.py 回答：
1) 黄盖自带战法名、类型、发动率、射程、目标与完整原文；
2) 我当前账号卡池的武将数、战法数、御值上限与战法等级分布；
3) 「英雄美人」缘分的成员与效果原文。
把 query.py 的原始输出要点贴出来，不要概括改写数值。
```

合格标准：黄盖自带为 `苦肉计（被动·100%·射6·单体）`，卡池为 **23 将 / 54 战法（S 22 / A 32）/ 18 御 / 追击之书 1 本 + 阵法锋矢阵 1 本**（等级未知），英雄美人为孙策＋大乔、全队武力速度 +10。若答成 17 将 / 47 战法或 15 将 / 44 战法，说明读到了历史批次或过时描述。

### 测试 B：独立配队（核心验收）

```text
不参考任何对话历史，严格按你的 SKILL.md 与 AGENTS.md 工作：
用我当前 23 将 / 54 战法卡池，只配 1 队，面向 PVP 连穿，不考虑其他队伍适配、不考虑武将等级与统御值上限，不规定必须用哪个武将或战法。
必须先选输出类型与节奏、再定控制与反控、补射程站位、最后补兵书与缘分；按 assets/output_template.md 的固定详版格式输出，含低等级兵种过渡三档与五维量化评分、最大扣分项、提分动作。
输出前必须执行 python tools/query.py check <你写的plan.json> 与 python tools/verify_output.py <你的输出.md>，把校验结论写在答复开头，ERROR 必须清零。
不得把「规则合规」说成「实战最强」，不得编造官方没有的战法数值。
```

合格标准：

- 答复开头给出 `query.py check` 与 `verify_output.py` 的实际结果，ERROR 为 0；
- 所有战法名、元数据括号 `（类型·发动率%·射N·目标）`、`a→b` 区间与官方库一致；
- 6 本可学战法无重复且都在 54 本卡池内，兵书条件与站位射程覆盖核对无误；
- 含三档兵种过渡与五维打分，并主动说明短板与未验伤边界；
- 不强称「唯一最强」。

### 测试 C：战报反推（验证演化能力）

```text
我给你一份战报结果页数字：我方黄忠杀17541疗0、法正杀361疗0、陈到杀7408疗1336，初始24300剩余0；敌方主公杀3406疗8058、马云騄杀2073疗4287、赵云杀20157疗0，初始26393剩余13418。
按你的样本 #4 口径先校验净损失闭合，再分析为什么输，并按 templates/battle_intake.md 给我一份可归档的战报学习条目。
```

合格标准：能算出 `我方净损 24300 = 25636 − 1336`、`敌方净损 12975 ≈ 25310 − 12345`，指出治疗差 9.24 倍与移动触发链不被割裂/断粮打断，而非泛泛说「兵力不足」或「兵种被克」。

## 4. 常见排错

| 现象 | 原因 | 处理 |
|---|---|---|
| Agent 没按本包规则工作 | 新会话未读取规则文件，或客户端未识别 `SKILL.md` | 明确让它读取本目录的 `SKILL.md` 与 `AGENTS.md`；支持 Skills 的客户端确认目录放在对应 skills 路径 |
| `smoke_test.py` 报 sha256 不符 | 文件传输/解压损坏 | 重新 clone 或重新解压 |
| `query.py` 报找不到 `data/raw` | 在错误的工作目录执行 | 先 `cd` 到本包根目录再运行 |
| Agent 说出 17 将 / 47 战法或 15 将 / 44 战法 | 读到了历史批次文档或旧缓存 | 让它以 `data/account/current_roster.json` 与 `account_baseline.md` §2 为准 |
| PC 采集脚本报缺 Pillow / RapidOCR | 可选依赖未安装 | 配队不需要；如需采集再 `pip install pillow numpy rapidocr-onnxruntime` |

## 5. 隐私提示

`data/account/` 内含用户本人账号的武将/战法卡池、现配置与战报学习记录，并非公开游戏资料。若要把本仓库设为 public，请确认是否愿意公开这些账号数据；否则建议保持 private。
