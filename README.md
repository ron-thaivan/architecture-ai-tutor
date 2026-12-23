# Architecture AI Tutor

A student-focused design studio workspace for turning an assignment brief into ideas, studies, and critique-ready work.

Developed by **Ronald Thaivan** as an architecture-focused extension of a collaborative AI Tutor project. This repository brings the architecture work together on its own default branch while retaining the original project's history and attribution.

## What it does

- **Project:** paste or import an assignment PDF, review requirements, work through a guided project tutor, or ask for help with a specific design issue.
- **Explore:** sketch through Site, Light, Movement, and Form exercises; develop and compare concepts; collect references and notes; generate exploratory concept images with AI.
- **Finish:** track requirements and milestones, prepare for pin-ups, record critique feedback, and export project notes.
- **Learn:** use the chat interface with architecture starter questions, or switch to architecture lessons on site analysis, circulation, scale, spatial organization, zoning and safety, accessibility, and lighting.

The interface is warm taupe, cream, and dark ink ([DESIGN.md](DESIGN.md) has the full guide). Activities are grouped into Project, Explore, and Finish, with expandable guidance to reduce visual clutter.

## Try a walkthrough

1. Open `/studio` and enter a project name and assignment brief.
2. Use **Project → Review requirements** for AI analysis, or explore the manual tools without an API key.
3. In **Explore → Exercises**, choose one or more lenses and open a prompt to sketch or write a response.
4. Add concept cards and references; use **Generate images** when AI is configured.
5. Use **Finish** to plan deliverables, record critique notes, and export your work.
6. Open `/learning` for chat, or choose **Architecture exercises** there for independent lessons.

## Local setup

Prerequisites: Node.js 22.12+ (Node 24 recommended), Python 3.12+, and Git.

```bash
git clone https://github.com/ron-thaivan/architecture-ai-tutor.git
cd architecture-ai-tutor
```

### Backend

```bash
cd backend
python -m venv .venv
```

Activate the environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Then install the packages, copy `.env.example` to `.env`, and start the server:

```bash
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

If you prefer Conda, `conda env create -f environment.yml` from the main folder installs the same packages.

For live AI features, set `OPENAI_API_KEY` in `backend/.env`. AI answers cost money. Never commit your key or put it in a frontend setting.

### Frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/studio`. The website finds your backend on port 8000 by itself. To use another address, or to turn on sign-in, copy `frontend/.env.example` to `frontend/.env.local` and change it there.

### Sign-in and saved chats (optional)

Both need outside accounts; the site works without them. [docs/firebase.md](docs/firebase.md) has the steps.

## What needs AI?

Manual exercises, concept cards, reference notes, planning, and exports work without an AI key. PDF text extraction needs the backend. Assignment analysis, AI tutoring, and image generation need the backend and a configured provider key. Images are exploratory, not construction drawings or verified designs.

Project notes are saved in the browser; they are not automatically synced between devices. Export important work. Code and accessibility topics support learning and source research, not compliance approval.

## Technology

React 19 · TypeScript · Vite · Python · FastAPI · OpenAI API

The inherited application also contains a math textbook tutor, an automatic grader and a gradebook. Parts of that code are still here, but the architecture site does not link to them. [docs/README.md](docs/README.md) says which documents cover which part.

## Limits on AI use

Visitors can use the tutor without signing in, so the backend limits how many AI calls each visitor and the whole site can make. The defaults and how to change them are in `backend/.env.example`. Counts are kept in memory, so a restart sets them back to zero.

## Putting it online

The backend can serve the website too: run `npm run build` in `frontend/`, then start the backend. If you host them separately, `frontend/vercel.json` decides where the website sends its `/api` requests. **It still points at the original group project's server. Change it to your own backend before you publish.** Then set `TRUSTED_PROXY_HOPS` on the backend, or every signed-out visitor shares one AI allowance.

To share the pages without a backend, run `npm run build:preview` in `frontend/` and publish the `dist-preview` folder.

## Checks

GitHub runs these on every pull request. To run them yourself:

```bash
cd frontend
npm run lint
npm run test:run
npm run build
```

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest
```

No test calls the real AI service unless you ask for it with `python -m pytest -m integration`, which costs money.

## Credits and license

Based on the collaborative [AI Tutor project](https://github.com/itsronathan/AI_tutor), with architecture work carried forward from `codex/studio-brainstorm-starter`. Ronald Thaivan developed the architecture extension with AI-assisted coding and feedback from an architecture student.

The original project is imported as a single baseline commit; the architecture development commits are preserved individually. Original authorship is credited here and in the license. The original MIT copyright notice, **Copyright (c) 2025 JinBoatus1**, remains in [LICENSE](LICENSE). This is a student prototype, not an official RPI product.
