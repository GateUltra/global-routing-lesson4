# Silicon Studio · Global Routing 04

[中文课堂](https://gateultra.github.io/global-routing-lesson4/?lang=zh) · [English lesson](https://gateultra.github.io/global-routing-lesson4/?lang=en) · [练习](https://gateultra.github.io/global-routing-lesson4/?lang=zh&view=practice) · [挑战](https://gateultra.github.io/global-routing-lesson4/?lang=zh&view=challenge)

**两种拐法，一份布线预算**  
适合第一次接触全局布线的大学生。先在欧拉与布鲁内尔的课堂比较两条等长路线，再接手一组真实布局上的布线任务。

## 在本机打开

完整解压到可读目录，Windows 双击 `START_PREVIEW.cmd`，保持命令窗口打开。也可以在本目录运行 `python -B serve_site.py`，用浏览器打开终端给出的网址。启动器只监听本机。请用 HTTP 访问，以便加载模块、字幕及音轨。课堂资源随包提供，外部参考链接需要联网。

以下参数接在本机网址的斜杠后。每次启动的端口可能不同。

| 入口 | 用途 |
| --- | --- |
| `?lang=zh` | 普通话课堂 |
| `?lang=en` | 英语课堂 |
| `?lang=zh&t=40` | 播放约 7 秒后，进入第一个课堂实验。请打开“遇到实验时暂停” |
| `?lang=zh&view=end` | 预览片尾的重看、练习、试试更难的 |
| `?lang=zh&view=practice` | 四道在图上完成的练习 |
| `?lang=zh&view=challenge` | 芯片布线挑战 |

## 课堂

- 5 章，11 段讲解，3 次实验。连续播放约 5 到 6 分钟，动手时间由学生自己决定。
- 自动暂停的题目答对后，等导师说完点评便会继续。选择“留在这里”可继续尝试。主动进入的实验由学生决定何时返回。关掉“遇到实验时暂停”可连续听完。
- 右侧可切换章节、讲稿和随画面变化的笔记。CC 可选中、英、法、德、西、日、韩或关闭。显式选过字幕后，即使更换配音也保留字幕选择。
- 合成配音采用英式 Ryan 与 Thomas、美式 Andrew 与 Brian、普通话云希与云健。印式英语采用 Prabhat 的两种语速和音高设置。角色为用户提供插图的教学改编，台词是原创课堂对白。
- 课堂由网页实时绘制，拖动进度条可以回到指定讲解。此包只提供互动版，未附带旧版 MP4 和其他课次。

## 两分钟演示

1. 在“还有空位吗？”中点击 (6, 2)，再点击 B (6, 5)。冲突出现在 (4, 2) 到 (5, 2)。依次尝试“线索”“指给我看”“示范路径”。扬声器可播放本关的语音提示，具体坐标由页面实时算出。
2. 切到 Tcl 脚本，查看刚画好的路线。点“新建路径”，按上下键在图上预览候选。选空闲的六步走法，按 Tab 补全，按 Ctrl + Enter 运行。也可以直接点击候选和“运行”。
3. 到“留一条通道”先让 N1 经 (11, 6) 到 B，再选择 N2 并直连到 B。此时总溢出为 4。选回 N1，改经 (5, 5) 到 B。十一格长度不变，总溢出变为 0。
4. 最后一关有四条网络。点“参考布线器”查看逐边回放和指标对照，点“我的方案”继续。参考搜索会尝试不同布线顺序，按溢出、长度和转弯数比较，结果不保证全局最优。

## 使用画板与脚本

手绘可从 A 拖到拐点再到 B，也可逐次点拐角、点 B。回拖会擦除走过的部分。按 Shift 拖动平移，Shift 加滚轮缩放。图上的斜纹是预订容量，红色虚线表示超额。“需求”可查看占用。可撤销、拆线或重置本关。关卡切换会开始该关的新尝试。

教学解释器仅接受少量符合 Tcl 字面量写法的自定义命令。下面是第二关的一个可行输入。

```tcl
select_net N1
route_path {{3 2} {3 5} {6 5}}
check_overflow
```

另有 `route_pattern HV`、`route_pattern VH` 和 `rip_up`。每行一条命令，坐标按列、行排列。若某行有错误，整次运行保留之前的布局。页面不会执行系统命令、完整 Tcl 程序或 OpenROAD。

## 数据、边界与源码

[OpenROAD GCD 测试设计](https://github.com/The-OpenROAD-Project/OpenROAD/blob/7a07fa67566137560de0f48518db67da69303a95/openroad/grt/test/gcd_sky130.def) 提供真实的单元布局、网络与端点。教学模型将端点投影到 12 列 × 10 行的网格，每条边容量设为 1，按网格步数计长。关卡的预留边和步数预算由课程设定。关卡通过仅代表符合本题模型，未做工艺、详细布线或时序验证。

- `site/` 是完整静态网站。入口为 `index.html`，课堂控制在 `studio.js`，讲解图在 `gr/`，练习在 `practice.js`。
- `site/challenge/` 中，`engine.js` 统一手绘与脚本的判定，`missions.js` 定义关卡，`board.js` 绘制布局，`editor.js` 生成补全，`bench.js` 负责指导与操作。
- `production/layout/README.md` 说明源文件、许可、坐标换算及复现步骤。`production/voice/` 随包附双语台词、点评和时长报告。配音再生成脚本与缓存单独保留在制作目录。
- 实际工具中的全局布线命令可查 [OpenROAD GRT](https://github.com/The-OpenROAD-Project/OpenROAD/blob/master/src/grt/README.md)。
