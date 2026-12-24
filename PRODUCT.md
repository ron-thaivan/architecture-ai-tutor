# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Architecture students working on a studio assignment. They paste or import a brief, then return across many long sessions to explore ideas, prepare for pin-ups and record critique. A professor demo walks the same paths students use.

## Product Purpose

A design-studio workspace that turns an assignment brief into ideas, studies and critique-ready work, with an AI tutor for questions and architecture exercises. Success: a student can move from brief to pin-up without losing work, and finds help without leaving the studio.

## Positioning

Organised around the studio process itself (Project, Explore, Finish) rather than a generic chat box: the tutor works from the student's own brief, notes and concepts.

## Operating Context

- Studio (`/studio`): Project, Explore and Finish groups, each with activities chosen from a dropdown. Drafts, reflections, attachments and exports are saved per owner.
- Chat with a Tutor (`/learning`), with architecture exercises at `/learning?course=architecture`.
- Architecture topics progress checklist (`/learning-bar`), also embedded in the sidebar.
- Profile (`/profile`): language, account, textbooks, appearance presets.
- Signed-out use is allowed; signing in saves chat history and progress.

## Capabilities and Constraints

- Frontend: Vite + React + TypeScript, deployed on Vercel; backend FastAPI on Render.
- AI features need a configured backend key; manual tools and notes work without one.
- Redesigns are visual only: every route, control, saved-work path and label behaviour must keep working (confirmed by the owner, December 2026).

## Brand Commitments

- Name: AI Tutor (Architecture AI Tutor).
- Visual reference chosen by the owner: Squarespace's Selene template. Minimal, monochrome warm taupe and cream; Squarespace-style scroll animations.
- Working pages stay cream for long reading and writing sessions; taupe frames the site (home, sidebar, footer).

## Evidence on Hand

- Model renders and photos in `frontend/public/`: `hero-ring-pavilion.webp` (Blender render, home hero), `board-pavilion.webp` (timber pavilion model), `model-screen.png`, `model-terrace.png`, `model-vault.png`, `study-pavilion.png`.
- No testimonials, user counts or institutional endorsements exist; none may be invented.

## Product Principles

1. The studio process leads; the AI supports it.
2. Never lose a student's work.
3. Keep instructions short; put optional context behind a disclosure.
4. The demo uses the same paths students use.
