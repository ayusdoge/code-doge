# Writing a lesson

One YAML file per lesson: `content/<stage id>/<lesson id>.yaml`. Look at `05-arrays-and-strings/two-pointers.yaml` for a finished one.

```yaml
title: Two pointers
minutes: 15                  # honest reading + doing time
summary: One plain sentence saying what the learner will be able to do.
parts:                       # optional: what goes in each part, by position from 0, and by id for exercises. Everything exactly once.
  - {title: Find the pair, ideas: [0, 1], examples: [0], mistakes: [0], quiz: [0], exercises: [pair-sum]}
                             # without it: the text, the examples and the quiz are one part each, and so is every exercise
en: |                        # Markdown, 250-600 words. Start headings at ##. Each heading is shown as its own step.
hi: |                        # The same lesson in Hinglish
examples:                    # 2-3, each runs on its own as shown
  - title: Find a pair in a sorted list
    note: One sentence saying what to watch for.
    stdin: "5\n7"            # only if the code calls input()
    code: |
    viz:                     # optional hints, keyed by variable name
      nums: {as: bars, pointers: [left, right]}
mistakes:                    # 2-4 real beginner mistakes, one sentence each
complexity:                  # leave out for stages 1-3
  - {what: Two-pointer scan, time: O(n), space: O(1)}
quiz:                        # 3-5
  - q: Markdown question
    code: |                  # optional
    options: [a, b, c, d]    # 3-4
    answer: 2                # position, counting from 0
    why: Why it is right, and why the tempting wrong one is wrong.
exercises:                   # 2-4, going from easy to harder
  - id: pair-with-sum        # unique inside the lesson
    title: Pair with sum
    level: easy              # easy, medium or hard
    prompt: |                # Markdown. Name the function, inputs, return value, one worked example, edge cases
    support: |               # optional code given to the learner, such as a Node class and helpers
    starter: |               # function header and `pass`, must not already pass
    tests:                   # at least 4, with edge cases. One is enough for a program without input
      - {call: "pair_sum([1, 3, 5], 8)", expect: "[1, 2]"}
      - {stdin: "Asha", stdout: "Hello Asha"}      # for programs that use print/input
    hints: [two or three, each giving a little more]
    solution: |
    explanation: Short reason the solution works, with its time and space cost.
```

## Visualizer

Every example must be watchable, so it needs to finish in **under 1200 steps** (aim for under 150: small inputs).
The visualizer picks a picture by itself: lists as boxes, lists of lists as a grid, dicts as tables,
objects with `next` as a linked list, objects with `left`/`right` as a tree, and objects with a `children` dict as a trie.
Integers named in `pointers` are drawn as arrows under the array. Use `viz` hints only to improve on that:

- `as: bars` for sorting and searching numbers
- `as: graph` for an adjacency dict or list such as `{0: [1, 2], 1: []}` or `{"A": [("B", 4)]}` or `{"A": {"B": 4}}`.
  Optional `current: node` (variable holding the node being visited) and `visited: seen` (a set, list or dict of visited nodes)
- `as: heap` to draw a list as a tree (heaps, segment trees). The root is index 0 with children `2i+1` and `2i+2`.
  Add `base: 1` if the root is index 1 with children `2i` and `2i+1`
- `as: grid`, and optional `row: r`, `col: c` naming the variables for the current cell
- `pointers: [i, j]` for array and bars views. Without it, arrows appear only for names the code uses as `nums[i]`

Node classes should use `val` (or `key`), `next`, `prev`, `left`, `right`, `children`.

## Style

- Original writing only. Never copy text or problem statements from another site. Classic problems are fine, told in your own words.
- Write for a first-year student in India who may be scared of this subject. Short sentences. Explain a term the first time it appears.
- Start from a concrete situation, then the idea, then the code, then when to use it and when not to. No pep talk, no filler, no emoji.
- Use only Python that earlier lessons have taught (order is in `curriculum.yaml`). `heapq`, `collections` and `math` are fine once introduced.
- Hinglish means natural spoken Hindi in Roman letters with technical words left in English, like a helpful senior explaining: "Agar sum chhota hai, toh left pointer ko aage badhao." Not Devanagari, and not English with two Hindi words. Address the reader as "tum". It must teach everything the English version teaches.
- Spread the correct quiz option across positions. Wrong options should be mistakes people really make.
- Every claim about output or cost must be true. Run it.
- YAML: use `|` blocks for code and Markdown. Quote any string that has `: `, `#`, `[`, `{` or starts with a special character.
- ```` ```python ```` blocks inside the text must be valid Python. If a block calls `print`, learners get a Run button for it, so it must work on its own. Mark it ```` ```python part ```` when it is only a piece of a program. Use ```` ```text ```` for diagrams and output.

## Checking

```bash
npm run check -- 05-arrays-and-strings                  # a stage
npm run check -- 05-arrays-and-strings/two-pointers     # one lesson
npm run check -- 05-arrays-and-strings --show           # also print what every example outputs
```
