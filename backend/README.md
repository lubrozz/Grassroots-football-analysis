# Backend – Grassroots Football Analysis

The Python part of the prototype: the computer vision pipeline that analyses
moments of a match, and the REST API the frontend uses.

For a quick start of the whole prototype, see the [root README](../README.md).

## Requirements

- **Python 3.12**
- The packages in `requirements.txt` (PyTorch, Ultralytics YOLO, OpenCV,
  Supervision, scikit-learn, FastAPI, ...)

## Setup

From the `backend` folder:

**Windows (PowerShell)**
```
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```
In Command Prompt, activate with `.venv\Scripts\activate.bat`.

**macOS / Linux**
```
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Running

### The API (used by the frontend)

```
uvicorn src.api.app:app
```

The API runs on http://localhost:8000, with interactive documentation at
http://localhost:8000/docs.

During development, `--reload` restarts the server when a Python file is
saved. Leave it out while an analysis is running: analysis jobs are kept in
memory and are lost on a restart.

### Analysing moments from the command line

```
python analyse_moments.py
```

Analyses the moments listed in `MOMENT_TIMESTAMPS` in `settings.py` and saves
the results where the frontend finds them.

### Measuring processing time

```
python benchmark_moments.py --device cpu
python benchmark_moments.py --device cuda --runs 3
```

Analyses the moments in `MOMENT_TIMESTAMPS` several times and reports the time
split into detection, the rest of the analysis, clip export and saving. Results
are printed and saved as JSON in `data/output/benchmarks/`. The analysed
moments themselves are written to a temporary folder and not kept.

### Full-match pipeline (earlier version)

```
python main.py
```

The pipeline from before the moment-based design (versions V1–V9 in the
thesis): it analyses the whole video and writes an annotated copy to
`data/output/`. This takes many hours for a full match.

### Tests

```
pip install pytest
python -m pytest
```

## Settings

All settings are in `src/config/settings.py`. The most relevant:

| Setting | Meaning |
|---|---|
| `INPUT_VIDEO` | The match video, placed in `data/input/` |
| `MOMENT_TIMESTAMPS` | Moments for `analyse_moments.py` and the benchmark |
| `MOMENT_CLIP_SECONDS_BEFORE` / `_AFTER` | Length of each moment (30 s each) |
| `MOMENT_WARMUP_SECONDS` | Extra seconds analysed before the clip, so the tracker has started |
| `MOMENT_CLIP_TRAILS` | Include player trails in the clip data |
| `YOLO_MODEL` | Model weights in `models/` (`yolov8s.pt`) |
| `YOLO_IMAGE_SIZE` | Image size used for detection (1280) |
| `PERSON_CONFIDENCE_THRESHOLD` | Minimum confidence for a person detection |
| `CMC_ENABLED` | Camera motion compensation for the tracker |

## Folders

```
src/
├── analytics/   Moment analysis, team classification, movement
├── api/         FastAPI app, background jobs, annotations, squad, saving
├── config/      settings.py
├── core/        Data classes (detections, tracks, moments, ...)
├── detection/   YOLO detector
├── tracking/    ByteTrack wrapper, camera motion estimation, tracking statistics
├── utils/       Timestamps, bounding boxes
└── video/       Reading, writing, exporting and converting video
data/
├── input/       Match videos (not in Git)
└── output/      Analysed moments, annotations, squad, benchmarks (not in Git)
models/          YOLO weights
tests/           Unit tests
```

### Output of an analysed moment

For each moment, the files are named after the key frame, e.g.
`moment_050898`, in `data/output/moments/<video name>/`:

| File | Content |
|---|---|
| `moment_XXXXXX.json` / `.png` | Snapshot of the key frame (used as thumbnail) |
| `moment_XXXXXX_clip.mp4` | The clip, 30 s before and after the timestamp (H.264) |
| `moment_XXXXXX_clip.json` | The players in every frame of the clip |
| `moment_XXXXXX_annotations.json` | The coach's drawings, team corrections and names |
| `moment_XXXXXX_debug.png` | Optional debug image (`MOMENT_DEBUG_IMAGES`) |

The squad is saved once for all moments in `data/output/squad.json`.

## Running on a GPU

Processing is about three times faster with an NVIDIA GPU. The default
`requirements.txt` installs PyTorch without GPU support, so use a separate
environment:

```
python -m venv .venv-gpu
.venv-gpu\Scripts\Activate.ps1
pip install -r requirements.txt
pip uninstall -y torch torchvision
pip install torch==2.7.1 torchvision==0.22.1 --index-url https://download.pytorch.org/whl/cu126
```

Check that PyTorch can use the GPU:
```
python -c "import torch; print(torch.__version__, torch.cuda.is_available(), torch.cuda.get_arch_list())"
```
It should print `True`, and the list should contain your GPU's architecture
(e.g. `sm_61` for a GTX 10-series card). The versions above are older on
purpose: newer PyTorch CUDA builds no longer support GTX 10-series cards. For
newer GPUs, the current version from pytorch.org works as well.

The API and `analyse_moments.py` use the GPU automatically when PyTorch can
see one.
