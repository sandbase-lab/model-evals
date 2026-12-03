[English](STRUCTURE.md) | 中文

# 目录结构

每个被评测的模型一个目录，只放最终结果：不按日期分目录，不放中间数据，不放草稿版本。

```
evals/<模型>/
├── README.md、README.zh-CN.md      结果和注意事项
├── report/                         只放最终版评测文章
├── works/<方向>/<Skill>/<版本>/
│   ├── index.html | drawing.svg    成品，可直接打开
│   ├── preview.mp4、poster.jpg     压缩预览和封面
│   └── info.json                   推理强度、耗时、token、费用、Skill 页面
├── comparisons/<主题>/             说明、summary.json，以及参与对比的其他模型作品
└── data/results.json               每个启动的任务一行，没交付的也在里面
showcase/<模型>/                    在线挑选页（GitHub Pages）
```

## 命名

- `<模型>`：正式发布名，例如 `minimax-m4`。测试时间写在 README 里，不放进目录名。
- `<方向>`：Skill 在 SandBase 上的用途分类（`interactive-3d`、`web-design` 等）；单文件任务用 `svg` 和 `webdev`。
- `<版本>`：`default`、`max`、`max-example-<n>`（指定主题）、`launch-brief`、`low`、`max-128k`。
- `<主题>`：对比的内容，例如 `3d-head-to-head`、`vs-reference`。

## 规则

- 每份说明都有中英文两版（`README.md`、`README.zh-CN.md`）。作品保持模型原样。
- git 里只放成品和成品需要加载的文件。原画质视频放到 SandBase CDN 的 `static.sandbase.ai/model-evals/<模型>/` 下，路径和仓库一致，并在 `info.json` 的 `original_video` 里写上链接。
- 不公开 Skill 源码、构建工具、评委原始记录、过程笔记、API key 和平台内部信息。
- 费用按模型标价计算，标价写在该模型的 README 里。

## 新增一个模型

1. 新建 `evals/<模型>/`，按上面的结构放文件。
2. 用中英文写好 README：测试时间、配置、结果表、注意事项。
3. 在顶层 `README.md` 和 `README.zh-CN.md` 的表格里各加一行。
4. 把原画质视频上传到 CDN，并写好 `data/original-videos.json`。
