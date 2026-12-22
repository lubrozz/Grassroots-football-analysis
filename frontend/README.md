# Frontend – Grassroots Football Analysis

The web interface for the prototype. Coaches enter timestamps of moments from a
match, follow the analysis progress, and review each analysed moment as a clip
with the detected players drawn on paused frames.

Built with React 19, TypeScript and Vite. Styling uses CSS Modules
(`*.module.css`).

## Requirements

- **Node.js** 20.19+ or 22.12+ (required by Vite 8). Check with `node --version`.
- **The backend API** running on `http://localhost:8000` (see `backend/README.md`).

## Install

From the `frontend` folder:

```
npm install
```

Only needed the first time, and again when `package.json` changes.

## Run

The frontend needs the backend, so start both, each in its own terminal.

**1. Backend** (from `backend/`, with the virtual environment activated):

```
uvicorn src.api.app:app --reload
```

The API runs on http://localhost:8000. Its interactive documentation is at
http://localhost:8000/docs.

**2. Frontend** (from `frontend/`):

```
npm run dev
```

Open http://localhost:5173 in the browser.

The development server forwards every request starting with `/api` to the
backend (see `vite.config.ts`), so the frontend and backend do not need to know
each other's address.

## Which video is analysed

The backend analyses the video set in `backend/src/config/settings.py`
(`INPUT_VIDEO`, placed in `backend/data/input/`). Results are saved in
`backend/data/output/moments/<video name>/` and are shown on the moments page.

## Scripts

| Command           | What it does                                             |
| ----------------- | -------------------------------------------------------- |
| `npm run dev`     | Starts the development server with hot reload.           |
| `npm run build`   | Type-checks (`tsc -b`) and builds to `dist/`.            |
| `npm run lint`    | Runs ESLint.                                             |
| `npm run preview` | Serves the built `dist/` folder locally.                 |

## Structure

```
src/
├── App.tsx          Which page is shown (start, timestamps, processing, moments, clip)
├── api.ts           All calls to the backend
├── types.ts         Types mirroring the backend's dataclasses
├── pages/           One component per page
├── components/      Smaller reusable parts (cards, progress view)
├── hooks/           useAnalysisStatus: polls the analysis progress
└── utils/           Time formatting, clip frame maths, overlay drawing
```

## Troubleshooting

- **`http proxy error` / `ECONNREFUSED` in the terminal:** the backend is not
  running, or not on port 8000.
- **The moments page is empty:** no moments have been analysed yet for the video
  in `INPUT_VIDEO`.
- **Starting an analysis gives an error (409):** an analysis is already running.
  Only one runs at a time.
- **A running analysis disappears:** `--reload` restarts the backend when a
  Python file is saved, and running jobs are kept in memory only. Leave out
  `--reload` while analysing.
- **The video plays but does not jump to the moment:** the backend must answer
  range requests (FastAPI's `FileResponse` does). Check the browser's Network tab.