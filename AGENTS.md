# Architecture AI Tutor

This is the guide for anyone, person or AI, who changes this project. If something here no longer matches the code, fix this file in the same change.

| Topic | Where |
| --- | --- |
| What the product is, and who it is for | [PRODUCT.md](PRODUCT.md) |
| How it should look | [DESIGN.md](DESIGN.md) |
| How to install and run it | [README.md](README.md) |
| How the Studio works in detail | [docs/studio-brainstorm.md](docs/studio-brainstorm.md) |
| Sign-in and saved chats | [docs/firebase.md](docs/firebase.md) |
| Every backend setting | `backend/.env.example` |

## Project shortcuts

When the user uses one of these shortcuts, delegate that task to the named project agent.
If the client cannot invoke a custom role, follow its instructions from `.codex/agents/<name>.toml` in the current chat.

| Short prompt | Agent |
| --- | --- |
| “Studio polish” followed by the student's feedback | `studio_design` |
| “Open the demo” or “Walk me through the demo” | `demo_runner` |
| “Test the tutor” followed by the feature or error | `tutor_qa` |
| “Push these changes” or “Give me recent commit links” | `github_release` |

## Rules

- Never lose a student's saved work. Drafts, reflections, attachments and exports must survive every change.
- Never commit secrets. `OPENAI_API_KEY` belongs in `backend/.env` or the host's settings. Keep keys out of frontend settings, logs, commits and chat.
- Real AI calls cost money. Use mocked answers unless the owner agrees to a live test.
- Never push to `main`. Work on a branch, open a draft pull request, and let the owner merge.
- Ask before deleting data, rewriting git history, changing who can sign in, or changing where the site is hosted.
- Do not invent testimonials, user counts or endorsements.
- This repository is public. Describe an unfixed security problem to the owner in chat, not in a commit, issue or pull request.

## Working with student feedback

- Treat each round of feedback as a focused change. A request to rename a tab changes its visible labels. Preserve the destination, behavior, and saved work unless the user asks to change them.
- Keep the professor demo on the same paths students use. Verify it by walking through the actual sidebar, activity picker, and controls.
- Keep instructions short. Put optional context behind an existing disclosure when possible.
- Write messages for students, not developers. Say what happened and what to do next. Technical details go to the server log.

## Where things are

**Pages** are set up in `frontend/src/App.tsx`. Each page loads separately, so import a page there only with `lazy`.

- **Studio** (`/studio`): `StudioBrainstorm.tsx` maps Project, Explore, and Finish to their activities. Each group’s dropdown shows only its own activities. The activities are in `frontend/src/studio/`.
- **Chat with a Tutor** (`/learning`): `LearningModel.tsx`. The architecture exercises are at `/learning?course=architecture`. The sidebar opens `/learning`; check navigation from Studio as well as direct links.
- **Learning Progress** (`/learning-bar`, and in the sidebar) and **My profile** (`/profile`).

**Looks.** `frontend/src/SiteTheme.css` loads last and sets every color, typeface and surface. Older style sheets below it still supply layout. For a visual change:

- Start in `SiteTheme.css` and use its `--site-*` values instead of new color codes. The profile page offers six page backgrounds, two of them dark, and they work by replacing those values.
- Keep the order of the style sheets in `App.tsx`. They override each other.
- Leave the home page headline alone unless asked.
- For a shared panel change, check the assignment brief in Project, Exercises in Explore, and the requirements checklist in Finish.

**Backend** (`backend/`):

- `studio_routes.py` and `studio_inspiration.py` answer the Studio, `architecture_chat.py` answers the chat, and `api_routes.py` holds the rest.
- `deps.py` holds the OpenAI connection. Use its `create_chat_completion` for text: it counts the call against the AI limits and turns a failure into a sentence for students. `studio_inspiration.py` does the same for images.
- `usage_limits.py` caps AI use for each visitor and the whole site. A new kind of AI call must run its `charge` first, or it can be used without limit.
- `chat_history.py` saves the chats of signed-in students. A student must never be able to reach another student's data; `test_chat_history.py` checks this.

Some code belongs to the original math tutor and is not linked from the site. [docs/README.md](docs/README.md) lists it.

## Run and check

- From `frontend/`, run `npm run dev`. Studio opens at `http://127.0.0.1:5173/studio`. Requests go to `http://127.0.0.1:8000` unless `frontend/.env.local` says otherwise.
- From `backend/`, run `python -m uvicorn main:app --reload --port 8000` in the project environment (on Windows, `.\.venv\Scripts\python.exe`).
- Studio exercises and saved notes work without a key. **Check AI connection** checks the setup only and costs nothing.

GitHub runs the checks below on every pull request (`.github/workflows/checks.yml`). They must all pass. Fix the cause of a failure; do not skip or loosen a test.

| Folder | Command | Checks |
| --- | --- | --- |
| `frontend/` | `npm run lint` | code problems |
| `frontend/` | `npm run test:run` | all tests; add a file name to run one |
| `frontend/` | `npm run build` | types and the production build |
| `backend/` | `python -m pytest` | all tests, with no OpenAI calls (`pip install -r requirements-dev.txt` first) |

Add a test that fails without your fix. For a visual or navigation change, also open the page at 1440 px and 390 px wide, and check the user's example. Report which checks actually ran.

To measure the quality of AI answers, `python -m evals simulate-evaluate --smoke` in `backend/` plays student conversations and scores them. It makes real, paid calls, and its scenarios still cover only the math tutor.

## Publishing

- Check the current branch, remote, and pending diff before committing. Some checkouts have pointed to the original group repository. The project is [ron-thaivan/architecture-ai-tutor](https://github.com/ron-thaivan/architecture-ai-tutor).
- Base the commit on the current history and stage only the requested changes. A separate worktree can preserve unrelated local edits.
- Use one small pull request for each topic.
- After pushing, verify the commit on the intended remote branch and give the user a direct GitHub commit link.
- To share the pages without a backend, run `npm run build:preview` in `frontend/` and publish the `dist-preview` folder.
