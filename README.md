# 6danmap

**告诉 Codex 你想学什么，把一个主题变成一套可以点开、练习、接着学的课程。**

```text
$6danmap 我想从零学摄影，目标是能在晚上拍清楚运动中的人。请用手机拍摄的例子讲解。
```

6danmap 是一个中文 [Codex Skill](https://developers.openai.com/codex/skills/)。Codex 组织课程和练习，内置脚本检查知识结构，生成一份可离线打开的 **互动 HTML** 和一份可编辑的 **Markdown 学习稿**。

## 安装

在 Codex 里发送下面这句话。

```text
请把 https://github.com/cowcow1tap/6danmap 仓库根目录的 Skill 安装到我的个人技能目录，名称为 6danmap。安装后检查是否能用 $6danmap 调用。
```

<details>
<summary>也可以用 Git 手动安装</summary>

在 macOS 或 Linux 的终端中运行

```sh
mkdir -p "$HOME/.agents/skills"
git clone https://github.com/cowcow1tap/6danmap.git "$HOME/.agents/skills/6danmap"
```

在 Windows PowerShell 中运行

```powershell
New-Item -ItemType Directory -Force -Path "$HOME/.agents/skills" | Out-Null
git clone https://github.com/cowcow1tap/6danmap.git "$HOME/.agents/skills/6danmap"
```

如果已经安装过，请更新原来的副本，避免安装两份同名 Skill。也可以[下载 ZIP](https://github.com/cowcow1tap/6danmap/archive/refs/heads/main.zip)，将解压后的文件夹改名为 `6danmap`，放进个人技能目录。确认 `SKILL.md` 直接位于 `6danmap` 下。

</details>

生成课程的环境需要能运行 Python 3，建议使用 3.9 或更高版本。渲染脚本只用标准库，无需安装第三方 Python 包。安装后输入 `$6danmap`，如果列表里还没有显示，重启 Codex 再试。

## 第一次使用

只给一个主题就能开始。也可以告诉它你会什么、想做到什么，或者提供自己的学习材料。

```text
$6danmap 我想系统学习天文学，请从零开始，告诉我第一课学什么。
```

```text
$6danmap 我会用 Excel 做简单表格，想学会分析每月销售额的变化。请用同一份虚构数据贯穿课程，每个阶段安排一道练习。
```

```text
$6danmap 参考我上传的讲义制作知识地图。保留讲义里的术语，用日常例子解释。请把补充内容和原文分开标注。
```

完成后，打开项目中「知识地图」文件夹里的 HTML，点 **开始学习**。如果你指定了输出位置，就到指定目录查看。

| 想解决的问题 | 打开哪个页面 | 可以怎么用 |
| --- | --- | --- |
| 这个领域有哪些部分？ | 知识地图 | 展开章节、专题和知识点，点名称进入完整课程。 |
| 某个概念到底是什么意思？ | 全部课程 | 搜课名或正文，读讲解、看例子、做练习，对照答案。 |
| 两个知识点为什么有关？ | 知识联系 | 先跟着案例走一遍，也可以打开完整关系图，点箭头读原因。 |
| 先学什么，怎样知道自己学会了？ | 学习计划 | 按阶段做任务，展开检查标准，完成后勾选。 |

学完一课后点 **标记为学完**，再点 **下一课**。入门课会按计划顺序出现，之后再学其余章节。课程和练习分别记录进度。手机上可以像展开目录一样逐层查看导图。

## 保存与分享

- 生成后的 HTML 内含课程、样式、脚本和字体，可直接用现代浏览器打开。查看外部参考链接需要联网。
- 浏览器允许时，学习进度保存在当前浏览器本地。更换设备、移动文件或清除浏览器数据后，进度可能无法延续。练习草稿只保留在当前页面会话，刷新前请自行保存重要答案。
- 分享 HTML 或 Markdown 前，请先检查其中的材料和个人信息。AI 生成的内容可能出错，重要结论请对照原始来源核实。

## 自定义与开发

如果你已经有符合[数据格式](references/format.md)的课程 JSON，可以在仓库根目录直接生成页面。下面的 `course.json` 指你自己准备的文件。

```sh
python3 scripts/render.py course.json --out output/my-map
```

输出为 `output/my-map.html` 和 `output/my-map.md`。脚本不会覆盖已有文件，重新生成时请换一个输出名。它会检查课程字段、层级、关系连通性和案例步骤，课程内容由你或 Codex 提供。

- [SKILL.md](SKILL.md) 说明如何设计课程、组织关联和安排学习顺序。
- [界面规范](references/dashboard.md) 说明四个页面的交互和适配要求。
- [assets](assets/) 存放网页模板、样式、交互脚本和字体。[scripts](scripts/) 存放校验、布局和渲染脚本。

## 作者与许可

作者为 **牛蛋Ai**（抖音）。项目代码、文档和模板采用 [MIT 许可证](LICENSE)。

[内嵌字体](assets/fonts.css) Bricolage Grotesque、DM Mono 和 Hanken Grotesk 保留各自的 SIL Open Font License 1.1。字体文件的版权声明和许可全文随样式一同提供。
