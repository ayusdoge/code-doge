# Code Doge

Learn Python and data structures from your first `print` to max flow, and watch your own code run one line at a time. It is free, runs Python inside the browser, and works without an account. Signing in with Google saves your progress across devices.

**Try it: [code-doge.vercel.app](https://code-doge.vercel.app)**

![The front page, where a small program plays one line at a time](docs/front-page.jpg)

![The path page, where 96 lessons are stones on a winding trail and Doge sits on the next one](docs/screenshot.jpg)

![The code editor, suggesting what a list can do](docs/editor.jpg)

![Watching bubble sort one line at a time](docs/visualizer.jpg)

![A profile, with Doge in the clothes he got from the shop](docs/profile.jpg)

![Guess first asks what a variable will be before showing it](docs/guess.jpg)

## What it does

- **Front page:** new visitors watch a small program run, then start the first lesson. No account is needed
- **Path:** 96 lessons in 14 stages, each in English and Hinglish, cut into parts of a few minutes that each end with XP and a good place to stop. The text shows one idea at a time, with code you can run in place
- **Pages for search engines:** every lesson can also be read as a plain page under `/learn`, in both languages, with a sitemap
- **Doge:** our own drawing, inspired by the doge meme. He walks the trail with you, cheers when you are right and gets bonked when you are not. XP and a week tracker help you keep going
- **Quiz:** one question at a time, with an answer at once. A missed question comes back at the end, and again tomorrow
- **Code tiles:** in the first three stages, build a program by tapping its lines into order. Drag a line to move it, or drop it on another to swap them. Python runs the result against the same tests
- **Code editor:** works like VS Code. It suggests names, methods and whole blocks as you type, Tab writes the suggestion, and the usual shortcuts work. The suggestions are made in the browser by simple rules, with no AI service, and never give away an exercise. The Playground holds several files
- **Doge explains your error:** points at the line, says what went wrong in English or Hinglish, and shows how the line could look. Over 60 common mistakes are tested against real Python
- **Python runner:** run code in the page and stop endless loops
- **Visualizer:** step through any code, not only the examples. It draws lists, pointers, grids, linked lists, trees, tries, graphs and the call stack, and fills in a dry-run table
- **Guess first:** the visualizer stops and asks what happens next before it shows you
- **Share:** turn any code into a link that opens in the visualizer. The code travels inside the link, so no server is needed
- **Daily challenge:** one small puzzle a day, with a result card to post
- **Challenge a friend:** five questions in a link. Your friend gets the same ones, and their result comes back in another link. No server and no account needed
- **Fix the bug:** 30 broken programs to repair
- **Where do I start?** a short quiz for people who already know some Python
- **Race:** two algorithms on the same data, with every compare and write counted
- **Exam mode:** timed questions by topic, with your weak spots at the end
- **Exercises:** checked by tests that show what was expected, with hints and solutions
- **Practice:** 424 extra problems with search and filters
- **Revise:** quiz questions come back after 1, 3, 7, 16 and 35 days
- **Progress:** saved in your browser, with a backup file you can download
- **Doge coins:** every lesson, stage and daily puzzle earns a chest to open. Spend the coins on streak freezes and on clothes for Doge, who then wears them on every page. A redeem code in the shop gives coins too. Coins are never sold
- **Daily quests:** three small ones a day, each worth 10 coins, and 20 more for all three
- **Collar tags:** 16 badges for Doge's collar
- **Pictures to share:** a streak card, and a certificate for every finished stage
- **Offline:** install it on a phone, press Save for offline on the profile page, and every lesson and Python itself work without internet
- **Profile:** your name, streak, XP, the last seven days, your next goals and your settings
- **Colours:** light, dark, or the same as your device. The sun or moon at the top switches them
- **Friends (needs an account):** swap a friend code, accept each other, and compare streaks and XP for the week. Friends never see your email or your code
- **Daily reminder:** pick a time, and your own calendar reminds you every day. No account needed
- **Accounts (optional):** sign in with Google and your progress follows you to other devices. What you did before signing in comes along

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
| `npx firebase-tools emulators:exec --only auth,firestore --project demo-doge "node scripts/rules.mjs"` | Checks who can read and write what in the database. Needs Java 25 or newer |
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
| Google sign-in and saving to an account | `src/account.ts` decides when to save, `src/cloud.ts` talks to Firebase, `src/merge.ts` joins two devices' progress |
| Redeem codes | `src/codes.ts` holds a hash of each code. `npm run code -- 1000 friends` makes a new one worth 1000 coins. Keep the code itself out of this project |
| Coins, chests, shop prices, streaks and freezes | `src/coins.ts`. A balance is never stored: it is opened chests minus purchases, so two devices can join their progress |
| Friends | `src/friends.ts` |
| Editor | `src/components/CodeBox.tsx`, with suggestions in `codeHelp.ts` and what they know about Python in `src/python/words.ts` |
| Error help | `src/python/errors.ts` |
| Quests, collar tags, challenges | `src/quests.ts`, `src/badges.ts`, `src/challenge.ts` |
| Working offline | `src/sw.js`, filled in by `vite.config.ts` during a build, and `src/offline.ts` |
| Loading screen | `index.html`, with Doge added by `vite.config.ts` |
| Who may read what in the database | `firestore.rules`, and `database.rules.json` for the online count and feedback |
| The feedback box | `src/components/Feedback.tsx` and `src/feedback.ts` |
| People online now | `src/online.ts` and `src/presence.ts` |
| Counting visits | `src/visits.ts` |
| The sign-in pop-up after a finished lesson | `src/components/Welcome.tsx`. After "Not now" it waits three days |
| Adding to the home screen | `src/components/AddHome.tsx`. Android and computers show their own question, iPhones get the steps |
| The daily reminder | `src/reminder.ts` and `src/components/Remind.tsx`. `api/reminder.ts` is a small Vercel function that sends the calendar file |
| Text and pictures for listing sites | `docs/listing/` |

Python runs in a web worker. Pressing Stop ends that worker and starts a new one, which is why an endless loop cannot freeze the page. The lesson checker loads the same `harness.py`, so lessons are tested with the Python that learners use.

## Switch on accounts

Accounts use [Firebase](https://firebase.google.com) on its free Spark plan, which needs no bank card. Until you do this, the app works without a sign-in button.

1. Open the [Firebase console](https://console.firebase.google.com), create a project named `code-doge`, and turn Google Analytics off when it asks.
2. Open **Authentication**, press **Get started**, choose **Google**, switch it on, pick your support email and save.
3. Open **Firestore Database**, press **Create database**, choose the location `asia-south1 (Mumbai)` and start in **production mode**. The location cannot be changed later.
4. In Firestore's **Rules** tab, replace everything with the contents of `firestore.rules` and press **Publish**. These rules keep progress private and show a profile only to accepted friends, so do not skip this. **Publish them again whenever `firestore.rules` changes.**
5. In **Project settings**, under **Your apps**, press the web icon `</>`, name it Code Doge and register it.
6. For the "people online now" number and the feedback box, open **Realtime Database**, press **Create database**, choose **Singapore** and start in **locked mode**. In its **Rules** tab, replace everything with the contents of `database.rules.json` and press **Publish**. Without this step the number does not show and feedback cannot be sent. Read feedback in its **Data** tab, under `feedback`. The free plan counts up to 100 people at once.
7. Copy `.env.example` to `.env`, fill in the four values Firebase shows, and restart `npm run dev`.

When the site is online, add its address in Authentication, Settings, **Authorized domains**, and add the same four values to the host's environment variables.

These four values are not secrets: every visitor's browser receives them, and the rules are what protect the data. Never put a Firebase *service account* key in this project.

The free plan allows [20,000 saves and 50,000 reads a day](https://firebase.google.com/pricing) (checked December 2026). The app saves about 20 seconds after a change to stay inside that. If the limit is reached, progress stays in the browser and goes to the account later.

To try accounts without a real project, run `npx firebase-tools emulators:start --project demo-doge` (needs Java 25 or newer) and `VITE_FIREBASE_EMULATOR=1 npm run dev` with any four values in `.env`.

## Put it online

`npm run build` makes a plain static site in `dist/`, which any host can serve. `vercel.json` has the settings for Vercel, which rebuilds the live site after every push to `main`. `npm run dev` has no offline mode, so test that with `npm run build && npm run preview`. On another host, set `SITE_URL` to the full address before building, so that chat apps can show the preview picture.

## Safety

- **Code from a link** is treated as code from a stranger. Python runs in a worker that has no network and no storage, and whatever the program says is shown as plain text, never as HTML (`Said` in `src/components/Markdown.tsx`).
- **`vercel.json` sends a Content Security Policy**, so the browser refuses scripts and connections that are not on its list. `npm run preview` sends the same one. After changing the small script in `index.html`, `npm test` prints the hash to put there. A Firebase project with another name needs its own address under `frame-src`.
- **The database** checks every write in `firestore.rules`: who you are, which fields, and how large. `scripts/rules.mjs` attacks it as a stranger, a friend and a third person.
- **The online count** is open to visitors without an account, so someone could make the number wrong. It lives in a separate database that holds nothing about anyone, so nothing else is at risk. Feedback goes there too: anyone can send up to 1,000 characters, and nobody can read it from the site.
- **Too many requests:** Vercel blocks floods by itself. Someone with an account can still use up the free daily limit of Firebase. Saving then waits until the next day, and progress stays in the browser.

Found a hole? Please tell [@ayusdoge](https://github.com/ayusdoge) privately first, and do not post the details in a public issue.

## Limits

- `input()` reads from a box you fill in before running.
- The visualizer shows the first 1,200 steps, so use small inputs.
- Only Python's standard library is included.
- Tests check answers, not speed, apart from a 10-second limit.
- XP, streaks and coins are counted in the learner's own browser, so someone who edits their saved data can cheat. Do not give prizes for them.
- Without signing in, progress stays in one browser. Use the backup file to move it.

## Licence

The code is under the [MIT licence](LICENSE). The practice problems and the sounds in `public/sounds/` are not: they keep the terms listed below. The app shows these credits on its Credits page, because their licences ask for it.

## Credits

- Practice problems: [MBPP](https://github.com/google-research/google-research/tree/master/mbpp) by Austin et al., Google Research, 2021, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: converted to a new format, grouped by topic, and three problems left out.
- Python in the browser: [Pyodide](https://pyodide.org) (MPL 2.0)
- Editor: [CodeMirror](https://codemirror.net) (MIT)
- Doge's voice and sound effects: made with [elevenlabs.io](https://elevenlabs.io) on its free plan, which does not allow commercial use. If Code Doge ever earns money, record them again on a paid plan or remove `public/sounds/`.
- Typefaces: Anek Latin by Ek Type and Atkinson Hyperlegible (both SIL Open Font License)

The lessons and their exercises were written for this project with the help of AI agents, checked automatically, and reviewed by separate agents. If you find a mistake, edit the lesson file and run `npm run check`.
