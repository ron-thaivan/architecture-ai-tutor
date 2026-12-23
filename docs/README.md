# Documents

## The architecture site

- [../README.md](../README.md): install, run and publish
- [../AGENTS.md](../AGENTS.md): how to change the project
- [../PRODUCT.md](../PRODUCT.md) and [../DESIGN.md](../DESIGN.md): what it is and how it looks
- [studio-brainstorm.md](studio-brainstorm.md): how the Studio works
- [firebase.md](firebase.md): sign-in and saved chats

## The original math tutor

These describe the group project that this site grew from. They are kept for its history and may not match the code.

- [wiki/User-Guide.md](wiki/User-Guide.md), `learning-mode-*.md`: the textbook chat
- [grade-tracker-design.md](grade-tracker-design.md): the gradebook
- [agent-eval-workflow-design.md](agent-eval-workflow-design.md): the design of `backend/evals/`, which still works
- [git-workflow-guide.md](git-workflow-guide.md): the group's git routine (in Chinese)
- `superpowers/`: plans and designs for single features

Code from that project that the site does not link to:

- the automatic grader: `backend/AutoGrader/`, `frontend/src/AutoGrader.tsx`
- the gradebook: `backend/grade*.py`, `frontend/src/Grades.tsx`
- practice questions, the induction guide and the notes for the FOCS math book: `frontend/src/practice/`, `frontend/src/guide/`, `frontend/src/data/focs*`

The FOCS book itself is not in this project. The old math chat works without it, but shows no book pages.

Signed-in students can still upload a textbook on their profile page and chat about it.
