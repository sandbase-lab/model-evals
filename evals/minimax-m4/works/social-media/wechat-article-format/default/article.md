---
title: How to Read a Tide Table Before a Coastal Walk
date: 2026-12-01
---

# How to Read a Tide Table Before a Coastal Walk

A tide table looks like a spreadsheet someone forgot to finish: four numbers, two times, and a lot of water. But those numbers decide whether the causeway out to Saltmere Head is a path or a swim, and they are the cheapest safety gear you can carry. Here is how I read one in five minutes, plus the three checks I run before I leave the house.

## 1. What the columns mean

Every table gives you the same four things, whatever the layout: the date, the time of each high and low water, and the height of the water at that moment. Height is measured above chart datum, a level close to the lowest tide that ever happens. So `0.6 m` is a genuinely low tide and `4.4 m` is a big high one.

- **Time** is local clock time, already adjusted for daylight saving.
- **Height** is metres above chart datum, *not* above the sand in front of you.
- **Range** is high minus low. Under `2.0 m` is a neap tide, and neaps expose very little beach.
- **Slack** is the 20 to 40 minutes around high water when the current is weakest.

## 2. The three checks I run

1. Find the low water nearest my start time and write the height on the back of my hand.
2. Find the two times when the water crosses the height at which the route stops being walkable. Those two times are the real gates, not the low water itself.
3. Check the next high water. If it arrives before I am back on the mainland side, I change the plan, *not* the pace.

> The tide does not care how fit you are. Plan the route around the water, never the other way round.

### A worked example

Suppose the table for Marrow Bay on a Saturday reads like this.

| Water | Time | Height | Causeway |
|---|---|---|---|
| Low | 09:12 | 0.6 m | dry from 07:12 |
| High | 15:24 | 4.4 m | floods from 11:12 |
| Low | 21:36 | 0.6 m | too dark to use |

The causeway in this example is walkable below `1.5 m`, which leaves a window of about four hours, **07:12 to 11:12**, and not the whole day.

#### Why the gate is a time, not a height

Water climbs fastest in the middle third of the tide, so the last half metre arrives much quicker than the first. A height on its own tells you nothing about when to turn back; the clock does.

## 3. Plotting it on paper

A table is awkward to read on a windy beach, so I sketch the curve once at home. The chart below comes from the same numbers, and the shaded band is the window when the causeway is dry.

![Tide curve for Marrow Bay: low water 0.6 m at 09:12, high water 4.4 m at 15:24, causeway dry from 07:12 to 11:12](assets/tide-curve.png)

If you would rather have the numbers in a terminal, this one line is the whole model:

```sh
# h(t) for a semidiurnal tide: mean 2.5 m, amplitude 1.9 m, low water at 09:12
awk 'BEGIN{pi=3.14159265; for(h=0;h<=24;h+=0.5){t=h-9.2; printf "%05.2f h  %.2f m\n", h, 2.5-1.9*cos(2*pi*t/12.4)}}'
```

## 4. What I carry

- A printed table, because signal is patchy at the headland.
- A watch, not a phone clock, for the two gate times.
- A whistle and a small light, even on a two-hour walk.
- ~~A second pair of shoes~~ dry socks are the only luxury worth the weight.

---

Tide tables are published a year ahead and cost nothing to read. The [tide glossary](https://example.org/tide-glossary) explains chart datum and the spring and neap cycle in plain language, and the [coastal safety checklist](https://example.org/coastal-safety-checklist) is worth printing once and keeping in your bag. The long version of the causeway story is in [last month's field note](https://mp.weixin.qq.com/s/example-field-note).
