English | [中文](README.zh-CN.md)

# MiniMax M4 evaluation

Tested on [SandBase](https://www.sandbase.ai) in December 2026, before release (the model ran under a pre-release ID and was released as `minimax/minimax-m4`). Every work here is the model's original output, not edited by hand.

Browse and pick works: https://sandbase-lab.github.io/model-evals/showcase/minimax-m4/  
Full write-up (Chinese): [report/MiniMax-M4-评测.md](report/MiniMax-M4-评测.md)

## Results

**Skills on SandBase Agents.** The model gets one published Skill and a generic brief, follows the Skill's workflow and checks, and delivers a finished artifact.

| Setting | Delivered / launched | Median cost per work | Median time |
|---|---|---|---|
| Default reasoning effort | 206 / 291 | $0.43 | 23 min |
| Max reasoning effort | 33 / 40 | $0.40 | 20 min |
| Max effort, assigned subjects | 48 / 64 | $0.59 | 23 min |

**Single-file creative tasks (direct API).** At default effort with a 32K output cap, M4 delivered none of the 4 SVG drawings and none of the 4 web apps: it spent the whole budget reasoning. At max effort with a 128K cap it delivered all 8, using 40K to 129K tokens each. Long creative outputs need about 128K of output room.

**Comparisons**

| | Result |
|---|---|
| [3D head-to-head](comparisons/3d-head-to-head) | Same 10 Skills and brief. M4 beat Claude Opus 5.5 24 / 7 / 9 (win / tie / loss) and edged Gemini 4 Argon 18 / 5 / 13, at about 1/11 and 1/6 of their cost |
| [Versus official references](comparisons/vs-reference) | M4 output judged better than the Skill's published demo on 131 of 195 Skills, tied on 15 |
| [Core evals](comparisons/core-evals) | High effort matches max on accuracy with about 73% of the tokens; 26/26 on tool calling; all 4 needles found at 700K input tokens |
| [Text arena](comparisons/text-arena) | 10 open-ended prompts: Opus 31, M4 23, Argon 6 wins out of 40 |
| [Speed](comparisons/speed) | Median first token 2.2 s, 87 output tokens/s |

Judges are LLMs (GPT-6.2 Sol with Grok 4.7 or Gemini 4 Argon). Each comparison's README gives judge agreement and noise controls.

## Folders

- `works/<category>/<skill>/<variant>/`: the deliverable (`index.html` or `drawing.svg`), `preview.mp4`, `poster`, and `info.json` with time, tokens and cost. Variants: `default`, `max`, `max-example-<n>` (assigned subject), `launch-brief`, and for SVG and web apps `low` and `max-128k`.
- `comparisons/<topic>/`: README, `summary.json`, and the other models' works where they were compared.
- `data/results.json`: one row per launched task, including ones that did not deliver.
- `report/`: the final write-up (Markdown, HTML, PDF).

Costs are at list price: $0.80 input, $0.05 cached input, $3.10 output per million tokens. Original-quality videos: each work's `info.json` has an `original_video` link on `static.sandbase.ai`; the full list is in `data/original-videos.json`.
