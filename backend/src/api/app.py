import json
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from src.config import settings

MOMENTS_DIR = settings.OUTPUT_DIR / "moments" / settings.INPUT_VIDEO.stem

app = FastAPI(title="Grassroots Football Analysis")


@app.get("/api/moments")
def list_moments() -> list[dict]:
    """The snapshot (thumbnail data) of every analysed moment, ordered by time."""
    paths = sorted(MOMENTS_DIR.glob("moment_??????.json"))  # Not the *_clip.json files
    return [json.loads(path.read_text()) for path in paths]


@app.get("/api/moments/{frame_index}")
def get_moment(frame_index: int) -> dict:
    """The snapshot of one moment."""
    return json.loads(_moment_file(frame_index, ".json").read_text())


@app.get("/api/moments/{frame_index}/image")
def get_moment_image(frame_index: int) -> FileResponse:
    """The key frame of a moment as PNG (the thumbnail)."""
    return FileResponse(_moment_file(frame_index, ".png"), media_type="image/png")


@app.get("/api/moments/{frame_index}/clip")
def get_moment_clip(frame_index: int) -> FileResponse:
    """The clip around a moment as H.264 video."""
    return FileResponse(_moment_file(frame_index, "_clip.mp4"), media_type="video/mp4")


@app.get("/api/moments/{frame_index}/clip/data")
def get_moment_clip_data(frame_index: int) -> FileResponse:
    """The players in every frame of the clip, as JSON."""
    return FileResponse(
        _moment_file(frame_index, "_clip.json"), media_type="application/json"
    )


def _moment_file(frame_index: int, suffix: str) -> Path:
    path = MOMENTS_DIR / f"moment_{frame_index:06d}{suffix}"
    if not path.exists():
        raise HTTPException(
            status_code=404, detail=f"No {suffix} for moment at frame {frame_index}"
        )
    return path
