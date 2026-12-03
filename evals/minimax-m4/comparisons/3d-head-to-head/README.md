English | [中文](README.zh-CN.md)

# 3D head-to-head

10 interactive-3D Skills. MiniMax M4, Claude Opus 5.5 and Gemini 4 Argon each get the same Skill package and the same brief.

Delivered: MiniMax M4 10/10, Claude Opus 5.5 10/10, Gemini 4 Argon 9/10.

| Pair | First wins | Ties | Second wins |
|---|---|---|---|
| MiniMax M4 vs Claude Opus 5.5 | 24 | 7 | 9 |
| MiniMax M4 vs Gemini 4 Argon | 18 | 5 | 13 |
| Claude Opus 5.5 vs Gemini 4 Argon | 9 | 9 | 18 |

Two judges (GPT-6.2 Sol and Grok 4.7), each pair in both A/B orders. MiniMax M4 clearly beats Opus; against Argon it is slightly ahead, and the two judges disagree there (GPT 8 to 8, Grok 10 to 5).

| Mean score, 1 to 10 | Completeness | Visual craft | Motion | Skill fit |
|---|---|---|---|---|
| MiniMax M4 | 8.74 | 8.46 | 7.28 | 8.26 |
| Claude Opus 5.5 | 8.54 | 8.17 | 7.29 | 7.99 |
| Gemini 4 Argon | 8.51 | 8.31 | 7.01 | 8.11 |

| Cost and time | Total | Per Skill | Median minutes |
|---|---|---|---|
| MiniMax M4 | $2.94 | $0.29 | 14 |
| Claude Opus 5.5 | $31.78 | $3.18 | 14 |
| Gemini 4 Argon | $18.17 | $1.65 | 5 |

**Reliability.** Same-output noise controls: 7 of 8 ties. The judges agree on 54% of verdicts; the winner stays the same after swapping order 73% of the time. Read the overall trend, not single Skills.

**Caveats.** The Skill template fixes each scene, so outputs look alike and many results are close. Argon delivered complete single-file pages but skipped the Skill's own checks. Opus and Argon cost is the billed total for the run divided by launches. Small sample: 10 Skills.

Files: `summary.json`, `overview.jpg` (one row per Skill: MiniMax M4, Opus, Argon), `works/<model>/<skill>/`. MiniMax M4's works are in `../../works/interactive-3d/<skill>/default/`.
