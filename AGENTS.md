# Architecture AI Tutor

## Project shortcuts

When the user uses one of these shortcuts, delegate that task to the named project agent.
If the client cannot invoke a custom role, follow its instructions from `.codex/agents/<name>.toml` in the current chat.

| Short prompt | Agent |
| --- | --- |
| “Studio polish” followed by the student's feedback | `studio_design` |
| “Open the demo” or “Walk me through the demo” | `demo_runner` |
| “Test the tutor” followed by the feature or error | `tutor_qa` |
| “Push these changes” or “Give me recent commit links” | `github_release` |

## Working with student feedback

- Treat each round of feedback as a focused change. A request to rename a tab changes its visible labels. Preserve the destination, behavior, and saved work unless the user asks to change them.
- Keep the professor demo on the same paths students use. Verify it by walking through the actual sidebar, activity picker, and controls.
- Keep instructions short. Put optional context behind an existing disclosure when possible.

## Studio and Study

- `frontend/src/StudioBrainstorm.tsx` maps Project, Explore, and Finish to their activities. Each group’s dropdown should show only its own activities.
- Implement activity changes in `frontend/src/studio/`. Preserve project drafts, reflections, attachments, and exports when changing how students access them.
- For Studio styling, start in `frontend/src/PinupBoard.css`. Reuse the warm beige paper, dark ink, and existing bold Times New Roman. Scope Studio changes to the board.
- For a shared panel change, check the assignment brief in Project, Exercises in Explore, and the requirements checklist in Finish. Check nested controls against their backgrounds.
- The sidebar’s **Chat with a Tutor** opens `/learning`. The architecture exercises are available at `/learning?course=architecture`. Check navigation from Studio as well as direct links.

## Run and verify locally

- From `frontend/`, run `npm run dev`. Studio normally opens at `http://127.0.0.1:5173/studio`.
- From `backend/`, run `.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000` on Windows with the project environment installed.
- Keep `OPENAI_API_KEY` in the backend environment. Keep credentials out of frontend variables, logs, commits, and chat.
- Studio exercises and saved notes work without a key. **Check AI connection** checks backend configuration. A live generation tests provider access and may incur a charge.
- From `frontend/`, use `npm run test:run -- <test-file>` for an affected flow and `npm run build` to check the production build. From `backend/`, run the relevant tests with `python -m pytest <test-file>` in the project environment.
- For visual or navigation changes, open the local app and verify the user’s example. Report which checks actually ran.

## Publishing

- Check the current branch, remote, and pending diff before committing. This checkout has pointed to the original group repository.
- The standalone project is [ron-thaivan/architecture-ai-tutor](https://github.com/ron-thaivan/architecture-ai-tutor). When publishing there, base the commit on its current history and stage the requested changes. A separate worktree can preserve unrelated local edits.
- After pushing, verify the commit on the intended remote branch and give the user a direct GitHub commit link.
