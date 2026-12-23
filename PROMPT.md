# Build prompt: DryRun

DryRun is a working name. A "dry run" is tracing code by hand in a notebook, which is what this app does for you.

## Goal

Build a free web app that takes a complete beginner from `print("hello")` to advanced algorithms in Python.
A learner reads a short lesson, runs the code, watches it execute step by step, answers a quiz, and solves checked exercises, all on one site with no login.

**For:** first-year students in India who are new to programming or new to DSA.

**What makes it different:** the visualizer works on *the learner's own code*, not only on canned animations, and every lesson can be read in English or Hinglish.

## Hard rules

1. It costs nothing to run: no paid APIs, no server, no database. Python runs inside the browser.
2. No secrets are needed. If a key is ever added, it stays on a server and in `.env`, never in git.
3. Original lessons and exercises only. Outside problems come only from openly licensed sources, with credit. Nothing is copied from LeetCode, GeeksforGeeks or similar sites.
4. Nothing is published, pushed or paid for without Ayush saying yes.
5. No lesson ships until every solution has passed its tests in the same Python that learners use.

## Features

| Area | What the learner gets |
|---|---|
| Roadmap | 14 stages in order, with progress on each and a "continue" button |
| Lessons | English and Hinglish text, runnable examples, common mistakes, time and space costs |
| Python runner | Editor, input box, output, a Stop button for endless loops, plain-language help for errors |
| Visualizer | Step forward and back through any code: current line, variables, call stack, arrays with pointers, linked lists, trees, graphs, grids, and a dry-run table |
| Exercises | Tests that show input, expected and actual result, then hints, then the solution |
| Quizzes | Each answer is explained. Wrong ones return later in Revise |
| Practice bank | Several hundred extra Python problems from the open MBPP dataset (Google Research, CC BY 4.0) |
| Revise | Spaced repetition of quiz questions, plus a Big-O sheet |
| Progress | Saved in the browser, daily streak, backup file to export and import |

## Curriculum

1. First steps in Python: printing, variables, input, operators, strings
2. Decisions and loops
3. Functions and collections: lists, tuples, sets, dictionaries, classes
4. Measuring code: what DSA is, Big-O time and space
5. Arrays and strings: two pointers, sliding window, prefix sums, Kadane, matrices
6. Recursion and backtracking
7. Searching and sorting
8. Linked lists, stacks and queues
9. Hashing
10. Trees and tries
11. Heaps and greedy
12. Graphs: BFS, DFS, shortest paths, topological sort, union-find, spanning trees
13. Dynamic programming
14. Advanced: bits, number theory, string matching, segment and Fenwick trees, strongly connected components, bitmask DP, max flow

## Technology

React, TypeScript, Vite, Pyodide in a web worker, CodeMirror. Lessons are YAML files, so they can be edited without touching the app.

## How the agents work

**Main agent** owns the design, the app, the lesson format, the checker, and the final decision on everything.

**Writer agents** each write two stages. A writer edits only its own stage folders and must pass the automatic checker before handing over.

**Reviewer agents** did not write what they review. They read lessons as a beginner would, look for wrong facts, wrong quiz answers, weak tests and unclear Hinglish, and fix what they find.

**The automatic checker** runs in Pyodide and fails if:
- a lesson is missing a part or has a bad quiz answer number
- an example crashes or cannot be visualized
- a solution fails any of its tests
- the unfinished starter code already passes the tests

## Done means

- All 14 stages are readable, runnable and pass the checker
- A person can go through a lesson from start to finish in a real browser, on a laptop and on a phone
- An endless loop can be stopped without reloading the page
- Progress is still there after a reload
- The README has a screenshot, setup steps and credits for the sources
