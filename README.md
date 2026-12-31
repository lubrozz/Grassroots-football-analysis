# Grassroots Football Analysis

Prototype developed for the master's thesis *Democratising grassroots football
analytics* (IT University of Copenhagen, 2027).

Coaches mark moments in a match recording, either by typing the timestamps they
noted during the match or by pausing the match video. The backend analyses one
minute around each moment: it detects and tracks the players, assigns them to
teams and estimates their movement. In the web interface, the coach can then
review each moment, draw on paused frames, correct teams, give players names and
export frames as images.

The version handed in with the thesis is tagged `v1.0-handin`.

## Contents

```
backend/    Python: computer vision pipeline and REST API (FastAPI)
frontend/   Web interface (React, TypeScript, Vite)
```

More details are in [backend/README.md](backend/README.md) and
[frontend/README.md](frontend/README.md).

## Requirements

- **Python 3.12**
- **Node.js 20.19+ or 22.12+**
- About 5 GB of free disk space (mostly for PyTorch)

The YOLO model weights are included in `backend/models/`, so nothing has to be
downloaded apart from the Python and Node packages. A GPU is not needed; see
[Running on a GPU](backend/README.md#running-on-a-gpu) for faster processing.

## Quick start

You need two terminals: one for the backend and one for the frontend.

### 1. Backend

From the `backend` folder:

**Windows (PowerShell)**
```
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn src.api.app:app
```

**macOS / Linux**
```
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn src.api.app:app
```

The API now runs on http://localhost:8000. Leave this terminal open.

### 2. Frontend

From the `frontend` folder, in a second terminal:
```
npm install
npm run dev
```

Open http://localhost:5173 in a browser.

## The match video

The video that is analysed is set in `backend/src/config/settings.py`:

```python
INPUT_VIDEO = INPUT_DIR / "match-excerpt.mp4"
```

In the handed-in version, the video is already placed in `backend/data/input/`.
It is not in the GitHub repository, as the footage shows players who are minors.
To use another video, place it in `backend/data/input/` and change the file name
in `settings.py`. The browser can only play H.264 videos (most recordings are).

## Trying it out

1. **Analysed moments** on the start page shows moments that have already been
   analysed and are included in the hand-in, so the clip page can be tried
   without waiting.
2. Open a moment. Pause the video and try:
   - clicking a player to select them, correcting their team or giving them a
     name (add players on the **Squad** page first),
   - the drawing tools (arrow, line, area, and **Players**, which connects
     players and follows them on every frame),
   - the movement arrows and trails,
   - **Export frame (PNG)**.
3. To analyse new moments, use **Analyse Timestamps** or **Watch Video** on the
   start page. Example timestamps in the included video:

   | Timestamp | What happens |
   |-----------|--------------|
   | `MM:SS`   | *describe the situation* |
   | `MM:SS`   | *describe the situation* |

   Each moment includes 30 seconds before and after the timestamp, so choose
   timestamps at least 30 seconds from the start and end of the video.

**Processing takes time:** about 9 minutes per moment on a CPU, and about
3 minutes with a dedicated GPU. The progress page shows an estimate. Only one
analysis runs at a time.

## Tests

From the `backend` folder, with the virtual environment activated:
```
pip install pytest
python -m pytest
```

## Troubleshooting

- **`http proxy error` / `ECONNREFUSED` in the frontend terminal:** the backend
  is not running, or not on port 8000.
- **The match video page shows an error:** the file in `INPUT_VIDEO` does not
  exist, or is not an H.264 video.
- **The moments page is empty:** no moments have been analysed for the video set
  in `INPUT_VIDEO` (results are stored per video name).
- **`ModuleNotFoundError` when starting the backend:** the virtual environment is
  not activated, or `pip install -r requirements.txt` was not run in it.
- **Starting an analysis gives an error (409):** an analysis is already running.

## Data and privacy

Match footage, analysis results, the squad list and the coach's annotations are
stored only on the computer running the backend, in `backend/data/`. This folder
is excluded from Git.
