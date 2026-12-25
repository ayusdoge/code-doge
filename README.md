# Code Doge

Learn Python and data structures from your first `print` to max flow, and watch your own code run one line at a time. It is free, needs no login, and runs Python inside the browser.

![The front page, where a small program plays one line at a time](docs/front-page.jpg)

![The path page, where 96 lessons are stones on a winding trail and Doge sits on the next one](docs/screenshot.jpg)

![Watching bubble sort one line at a time](docs/visualizer.jpg)

![Guess first asks what a variable will be before showing it](docs/guess.jpg)

## What it does

- **Front page:** new visitors watch a small program run, then start the first lesson. No account is needed
- **Path:** 96 lessons in 14 stages, each in English and Hinglish, in four short steps: learn, try it, quiz, practise. The text shows one idea at a time, with code you can run in place
- **Doge:** our own drawing, inspired by the doge meme. He walks the trail with you, cheers when you are right and gets bonked when you are not. Treats and a week tracker help you keep going
- **Quiz:** one question at a time, with an answer at once. A missed question comes back at the end, and again tomorrow
- **Code tiles:** in the first three stages, build a program by tapping its lines into order. Python runs the result against the same tests
- **Python runner:** edit and run code in the page, stop endless loops, get plain-language help for errors
- **Visualizer:** step through any code, not only the examples. It draws lists, pointers, grids, linked lists, trees, tries, graphs and the call stack, and fills in a dry-run table
- **Guess first:** the visualizer stops and asks what happens next before it shows you
- **Share:** turn any code into a link that opens in the visualizer. The code travels inside the link, so no server is needed
- **Daily challenge:** one small puzzle a day, with a result card to post
- **Fix the bug:** 30 broken programs to repair
- **Where do I start?** a short quiz for people who already know some Python
- **Race:** two algorithms on the same data, with every compare and write counted
- **Exam mode:** timed questions by topic, with your weak spots at the end
- **Exercises:** checked by tests that show what was expected, with hints and solutions
- **Practice:** 424 extra problems with search and filters
- **Revise:** quiz questions come back after 1, 3, 7, 16 and 35 days
- **Progress:** saved in your browser, with a backup file you can download

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development. Restart it after editing lessons |
| `npm run build` | Makes the finished site in `dist/` |
| `npm run check` | Runs every lesson's examples and solutions. Add a stage, such as `-- 12-graphs`, to check one |
| `npm test` | Tests the Python runner and draws every step of every example |

## How it works

| Part | Where |
|---|---|
| Lessons, one YAML file each | `content/`, with the format in `content/FORMAT.md` and the order in `content/curriculum.yaml` |
| Python code that runs, checks and traces the learner's program | `src/python/harness.py` |
| Web worker that holds Pyodide | `src/python/worker.ts`, `src/python/client.ts` |
| Drawings | `src/components/drawings.tsx` |
| Lesson trail | `src/components/Trail.tsx` |
| Doge | `src/components/dogeDrawing.ts`. The page, the app icon and the result card all use this one drawing |
| What Doge says | `src/words.ts` |
| Colours and type, with what each colour means | the top of `src/styles.css` |
| Pages | `src/views/`, with the front page in `About.tsx` |
| Front page program | `src/demo.ts`, tested against real Python |
| Sharing preview and app icons | made from `scripts/pictures.html` |
| Text and pictures for listing sites | `docs/listing/` |

Python runs in a web worker. Pressing Stop ends that worker and starts a new one, which is why an endless loop cannot freeze the page. The lesson checker loads the same `harness.py`, so lessons are tested with the Python that learners use.

## Put it online

`npm run build` makes a plain static site in `dist/`, which any host can serve. `vercel.json` has the settings for Vercel. On another host, set `SITE_URL` to the full address before building, so that chat apps can show the preview picture.

## Limits

- `input()` reads from a box you fill in before running.
- The visualizer shows the first 1,200 steps, so use small inputs.
- Only Python's standard library is included.
- Tests check answers, not speed, apart from a 10-second limit.
- Progress stays in one browser. Use the backup file to move it.

## Credits

- Practice problems: [MBPP](https://github.com/google-research/google-research/tree/master/mbpp) by Austin et al., Google Research, 2021, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: converted to a new format, grouped by topic, and three problems left out.
- Python in the browser: [Pyodide](https://pyodide.org) (MPL 2.0)
- Editor: [CodeMirror](https://codemirror.net) (MIT)
- Doge's voice and sound effects: made with [elevenlabs.io](https://elevenlabs.io) on its free plan, which does not allow commercial use. If Code Doge ever earns money, record them again on a paid plan or remove `public/sounds/`.
- Typefaces: Anek Latin by Ek Type and Atkinson Hyperlegible (both SIL Open Font License)

The lessons and their exercises were written for this project with the help of AI agents, checked automatically, and reviewed by separate agents. If you find a mistake, edit the lesson file and run `npm run check`.
