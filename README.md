# NIYAMR Full-Stack Assignment - Completed Solution

**What this project does**

This is a complete solution for the "NIYAMR AI – 48-Hour Full-Stack Developer Assignment" (assignment file: NIYAMR_Fullstack_Assignment.pdf). fileciteturn0file0

It provides:
- A simple frontend (static HTML/JS) where a user can upload a PDF and enter 3 rules.
- A Node.js backend that extracts text from the PDF and checks each rule using:
  - OpenAI (if `OPENAI_API_KEY` is set), or
  - a local heuristic fallback (works without any API key).

**Project structure**

- /backend - Node.js Express backend
  - index.js - main server
  - package.json - dependencies & start script
- /frontend - Static single-page UI
  - index.html, app.js, style.css
- README.md - this file
- screenshot.png - one mock screenshot of the UI
- NIYAMR_fullstack_solution.zip - packaged project (created in /mnt/data)

**How to run (quick)**

1. Start backend:
```bash
cd backend
npm install
# optionally set API key:
export OPENAI_API_KEY="sk-..."
# start server
npm start
```

2. Open frontend:
- You can open `frontend/index.html` directly in your browser, or serve it from a static server (e.g. `npx http-server frontend`).
- The frontend expects the backend at `http://localhost:4300`. If your backend is hosted elsewhere, edit `frontend/app.js` and change the `backend` variable.

**Notes**
- If you set `OPENAI_API_KEY`, the backend will attempt to call the OpenAI Chat Completions endpoint for higher-quality checks. The code expects a JSON response from the model (status, evidence, reasoning, confidence). See `backend/index.js`.
- If you don't set an API key, the backend runs a heuristic fallback and still returns PASS/FAIL + evidence + reasoning + confidence.

**Files created automatically by this assistant**
This package was generated programmatically and saved to `/mnt/data/NIYAMR_fullstack_solution.zip`. You can download it and push to GitHub as your submission.

**One screenshot**
A mock screenshot (`screenshot.png`) is included showing the UI.

Good luck with the submission! If you want, I can:
- Convert this into a ready-to-upload GitHub repository (I can prepare `git init` output, `.gitignore`, etc.)
- Replace the heuristic with a different fallback logic
- Add Dockerfile / GitHub Actions to run tests / CI