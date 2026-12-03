English | [中文](STRUCTURE.zh-CN.md)

# Layout

One folder per evaluated model. Keep it to final results: no per-day folders, no intermediate data, no draft versions.

```
evals/<model>/
├── README.md, README.zh-CN.md      results and caveats
├── report/                         the final write-up only
├── works/<category>/<skill>/<variant>/
│   ├── index.html | drawing.svg    the deliverable; open it directly
│   ├── preview.mp4, poster.jpg     compressed preview and still
│   └── info.json                   reasoning effort, minutes, tokens, cost, Skill page
├── comparisons/<topic>/            README, summary.json, and other models' works if compared
└── data/results.json               one row per launched task, including ones that did not deliver
showcase/<model>/                   browsable picker page (GitHub Pages)
```

## Names

- `<model>`: the public release name, e.g. `minimax-m4`. The test month goes in the README, not in folder names.
- `<category>`: the Skill's use case on SandBase (`interactive-3d`, `web-design`, …), or `svg` / `webdev` for single-file tasks.
- `<variant>`: `default`, `max`, `max-example-<n>` (assigned subject), `launch-brief`, `low`, `max-128k`.
- `<topic>`: what is compared, e.g. `3d-head-to-head`, `vs-reference`.

## Rules

- Every doc has an English and a Chinese version (`README.md`, `README.zh-CN.md`). Works stay as the model made them.
- Only the deliverable and files it loads go into git. Original-quality videos go to the SandBase CDN under `static.sandbase.ai/model-evals/<model>/` with the same paths as in the repo; link them from `info.json` → `original_video`.
- Never publish Skill source, build tools, raw judge records, process notes, API keys or platform internals.
- Costs are at the model's list price, stated in its README.

## Adding a model

1. Create `evals/<model>/` with the folders above.
2. Write its README in both languages: test month, settings, results table, caveats.
3. Add a row to the tables in the top-level `README.md` and `README.zh-CN.md`.
4. Upload original videos to the CDN and write `data/original-videos.json`.
