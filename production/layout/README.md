# OpenROAD GCD 教学布局

## 原始设计

课堂使用 OpenROAD 全局布线回归测试中的 GCD 小型数字设计，工艺库为 SKY130 HS。这个实例的芯片边界约为 300 μm 见方。它是工具自带的物理版图测试样例，课堂不声称芯片已经流片或满足实际制造规则。

固定 OpenROAD 提交 `7a07fa67566137560de0f48518db67da69303a95`。本地原始文件与该提交中列出的 Git 对象逐一核对过。

| 本地文件 | 来源 | 原始 Git blob |
| --- | --- | --- |
| `gcd_sky130.def` | [GRT 回归输入](https://github.com/The-OpenROAD-Project/OpenROAD/blob/7a07fa67566137560de0f48518db67da69303a95/openroad/grt/test/gcd_sky130.def) | `281150c20d505bc9068fefd8cfb269e713da5fef` |
| `hs.lef` | [SkyWater HS 标准单元几何库](https://github.com/The-OpenROAD-Project/OpenROAD/blob/7a07fa67566137560de0f48518db67da69303a95/test/sky130hs/sky130_fd_sc_hs_merged.lef) | `6789e9e387e4ec52996341ff573c82d4fd83e8df` |
| `LICENSE` | [OpenROAD BSD 3-Clause 许可](https://github.com/The-OpenROAD-Project/OpenROAD/blob/7a07fa67566137560de0f48518db67da69303a95/LICENSE) | `6a5783c728349acbc7d558457294e69f691aa3fe` |

`hs.lef` 文件头标明 Copyright 2020 The SkyWater PDK Authors，采用 [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.txt)。两项许可全文及加工说明均在生成的网页模块开头，离线分发时请保留。

## 坐标与矩形

- DEF 规定每微米对应 1000 个数据库单位。芯片左下角是 (0, 0)，右上角是 (299.96, 300.13) μm。x 向右，y 向上。网页在渲染阶段转换成屏幕坐标。
- `rectangles.csv` 按 DEF 的 COMPONENTS 顺序列出实例名、LEF 型号、朝向、左下角、宽高及分类。1360 个已布局实例包含 817 个衬底接触单元、168 个去耦单元、35 个触发器、37 个缓冲器或反相器、303 个其余逻辑单元。类型索引依次为 0 至 4。该设计没有独立 SRAM 或其他大型宏。
- `contacts.csv` 记录提取的 246 条双端信号网的 492 个端点。顶层端口使用 DEF 的放置点，四个矩形坐标留空。实例引脚采用 LEF 中面积最大的接触矩形的中心作为代表点，面积并列时取文件中的第一个。这里没有做可布线接入点搜索。
- 这些 LEF 单元原点均为 (0, 0)。若单元左下角在 (x, y)，宽高为 w 和 h，局部点为 (u, v)，N 方向取 (x + u, y + v)，FN 翻转水平坐标，FS 翻转竖直坐标，S 两者都翻转。翻转时分别将 u、v 换为 w − u、h − v。
- DEF 的 411 条普通网络中，生成器取出恰有两个端点且标为 SIGNAL 的 246 条网络。A 为驱动端，B 为接收端。34 条涉及顶层端口。脚本依据 DEF 端口方向与 LEF 引脚方向统一排序，保留原始网名和端点标识。任何带方括号的网名在真正的 Tcl 中需要正确引用，例如 `{req_msg[25]}`。

## 教学网格

`projection.csv` 保留每条双端信号网的两个物理坐标、投影坐标和曼哈顿距离。网格由 12 列与 10 行组成。

```text
column = clamp(floor(x / 299.96 * 12), 0, 11)
row    = clamp(floor(y / 300.13 * 10), 0, 9)
```

例子 `_041_` 从 `_332_/Y` 的 (86.8875, 80.99) μm 出发，到 `_335_/B` 的 (155.8375, 151.615) μm，两点落在 (3, 2) 和 (6, 5)。136 条网的两端投影在同一格，另有 110 条需要跨格。格距仅用于课堂计数，横向和纵向实际物理距离不同。

实际布局决定单元与引脚位置，任务选择、网格、容量、已有预约和布线路径由教学模型定义。单元矩形本身不代表上方金属层全部禁布。此提取器没有运行工业布线、时序或设计规则验证。

## 离线复现

在本目录运行 `python -B extract.py`。只用 Python 3 标准库。脚本首先核对四个输入的 SHA-256，然后校验坐标范围、朝向、唯一驱动端、输出规模及示例网，重新生成三个 CSV 和 `../../site/challenge/chip.js`。它只支持此固定测试文件的语法子集。生成模块的 SHA-256 为 `80c402de86800448c0d62ce7dcdd7f8cd17b7c367874145bbf9fad14b1c817c4`。
