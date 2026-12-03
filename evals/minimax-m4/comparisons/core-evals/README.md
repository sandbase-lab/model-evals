English | [中文](README.zh-CN.md)

# Core evals

Direct API, scored by code.

- **Reasoning effort** (16 math and coding items × 2 runs, 128K cap, MiniMax M4): correct out of 32 — low 28, medium 29, high 30, max 30. Mean output tokens 1980 / 2910 / 3067 / 4207. High matches max with about 73% of the tokens.
- **Quick eval** (27 items × 3 runs): MiniMax M4 26 / 26 / 25, Gemini 4 Argon 27 / 25 / 27, Claude Opus 5.5 23 / 23 / 23.
- **Tool calling** (13 multi-turn scenarios × 2): MiniMax M4 26/26; Argon 24/26 (deleted a whole project directory without asking); Opus 24/26 (declined a delete the user had confirmed).
- **Long context** (4 needles in filler text): MiniMax M4 4/4 at up to 700K input tokens; Opus 4/4 up to 569K; Argon 4/4 up to 176K.
- **Hallucination** (15 questions × 2, 7 about things that do not exist): all three models were right on every one; too easy to separate them.

Numbers in `summary.json`.
