import json
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from src.api.annotations import Annotations, load_annotations, save_annotations
from src.api.jobs import AnalysisJob, AnalysisJobManager
from src.api.squad import Squad, load_squad, save_squad
from src.config import settings
from src.core.moment import Moment
from src.utils.time_utils import parse_timestamp

MOMENTS_DIR = settings.OUTPUT_DIR / "moments" / settings.INPUT_VIDEO.stem

app = FastAPI(title="Grassroots Football Analysis")
jobs = AnalysisJobManager(settings.INPUT_VIDEO, MOMENTS_DIR)


class MomentRequest(BaseModel):
    timestamp: str  # As the coach wrote it, e.g. "28:18"
    title: str = ""


class AnalysisRequest(BaseModel):
    moments: list[MomentRequest]


class AnalysisStatus(BaseModel):
    id: str
    status: str  # "running", "done" or "failed"
    progress: float  # 0 to 1
    remaining_seconds: float | None
    error: str | None
    frame_indices: list[int]  # Key frames of the finished moments


@app.post("/api/analyses", status_code=202)
def start_analysis(request: AnalysisRequest) -> AnalysisStatus:
    """Starts analysing the given moments in the background.

    Args:
        request (AnalysisRequest): _description_

    Raises:
        HTTPException: _description_

    Returns:
        AnalysisStatus: _description_
    """
    if not request.moments:
        raise HTTPException(status_code=422, detail="Add at least one moment.")

    moments: list[Moment] = []
    for moment in request.moments:
        try:
            seconds = parse_timestamp(moment.timestamp)
        except ValueError as error:
            raise HTTPException(status_code=422, detail=str(error)) from None
        moments.append(
            Moment(time_seconds=seconds, label=moment.timestamp, title=moment.title)
        )

    try:
        job = jobs.start(moments)
    except RuntimeError as error:
        raise HTTPException(status_code=409, detail=str(error)) from None
    return _to_status(job)


@app.get("/api/analyses/{job_id}")
def get_analysis(job_id: str) -> AnalysisStatus:
    """Progress and estimated remaining time of an analysis.

    Args:
        job_id (str): _description_

    Raises:
        HTTPException: _description_

    Returns:
        AnalysisStatus: _description_
    """
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail=f"No analysis with id {job_id}")
    return _to_status(job)


def _to_status(job: AnalysisJob) -> AnalysisStatus:
    return AnalysisStatus(
        id=job.id,
        status=job.status,
        progress=job.progress,
        remaining_seconds=job.remaining_seconds if job.status == "running" else None,
        error=job.error,
        frame_indices=list(job.frame_indices),
    )


@app.get("/api/video")
def get_video() -> FileResponse:
    """The whole match video, for watching it and marking moments."""
    if not settings.INPUT_VIDEO.exists():
        raise HTTPException(
            status_code=404, detail=f"No video found at {settings.INPUT_VIDEO.name}"
        )
    return FileResponse(settings.INPUT_VIDEO, media_type="video/mp4")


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


@app.get("/api/moments/{frame_index}/annotations")
def get_annotations(frame_index: int) -> Annotations:
    """The coach's drawings on a moment. Empty if nothing is saved yet."""
    _moment_file(frame_index, ".json")  # 404 if the moment does not exist
    return load_annotations(_annotations_path(frame_index))


@app.put("/api/moments/{frame_index}/annotations")
def put_annotations(frame_index: int, annotations: Annotations) -> Annotations:
    """Replaces all drawings on a moment with the ones sent."""
    _moment_file(frame_index, ".json")  # 404 if the moment does not exist
    save_annotations(_annotations_path(frame_index), annotations)
    return annotations


@app.get("/api/squad")
def get_squad() -> Squad:
    """The coach's list of players. Empty if nothing is saved yet."""
    return load_squad(settings.SQUAD_FILE)


@app.put("/api/squad")
def put_squad(squad: Squad) -> Squad:
    """Replaces the list of players with the one sent."""
    save_squad(settings.SQUAD_FILE, squad)
    return squad


def _annotations_path(frame_index: int) -> Path:
    return MOMENTS_DIR / f"moment_{frame_index:06d}_annotations.json"


def _moment_file(frame_index: int, suffix: str) -> Path:
    path = MOMENTS_DIR / f"moment_{frame_index:06d}{suffix}"
    if not path.exists():
        raise HTTPException(
            status_code=404, detail=f"No {suffix} for moment at frame {frame_index}"
        )
    return path
