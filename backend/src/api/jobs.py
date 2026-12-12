import threading
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

from src.analytics.moment_analyzer import MomentAnalyzer
from src.analytics.moment_processing import count_frames_to_analyse, process_moment
from src.config import settings
from src.core.moment import Moment
from src.detection.yolo_detector import YoloDetector
from src.video.loader import VideoLoader

JobStatus = Literal["running", "done", "failed"]


@dataclass
class AnalysisJob:
    """One run of the moment analysis, started from the frontend."""

    id: str
    moments: list[Moment]
    total_frames: int
    frames_done: int = 0
    status: JobStatus = "running"
    error: str | None = None
    frame_indices: list[int] = field(
        default_factory=list
    )  # Key frame per finished moment
    started_at: float = field(default_factory=time.perf_counter)

    @property
    def progress(self) -> float:
        return self.frames_done / self.total_frames if self.total_frames else 1.0

    @property
    def remaining_seconds(self) -> float:
        """Measured speed once frames are done; before that, the configured estimate.

        Returns:
            float: seconds of remaining frames.
        """
        remaining_frames = self.total_frames - self.frames_done
        if self.frames_done == 0:
            return remaining_frames * settings.MOMENT_SECONDS_PER_FRAME_ESTIMATE
        seconds_per_frame = (time.perf_counter() - self.started_at) / self.frames_done
        return remaining_frames * seconds_per_frame


class AnalysisJobManager:
    """Runs one analysis at a time in a background thread and keeps track of it."""

    def __init__(
        self,
        video_path: Path,
        output_dir: Path,
        detector_factory: Callable[[], YoloDetector] = YoloDetector,
    ):
        self._video_path = video_path
        self._output_dir = output_dir
        self._detector_factory = detector_factory
        self._jobs: dict[str, AnalysisJob] = {}
        self._lock = threading.Lock()

    def start(self, moments: list[Moment]) -> AnalysisJob:
        """Starts analysing the moments in the background. Only one job runs at a time.

        Args:
            moments (list[Moment]): _description_

        Returns:
            AnalysisJob: _description_
        """
        with self._lock:
            if any(job.status == "running" for job in self._jobs.values()):
                raise RuntimeError("An analysis is already running.")

            loader = VideoLoader(self._video_path)
            metadata = loader.metadata
            loader.close()

            job = AnalysisJob(
                id=uuid.uuid4().hex,
                moments=moments,
                total_frames=count_frames_to_analyse(
                    moments,
                    metadata.fps,
                    metadata.frame_count,
                    settings.MOMENT_CLIP_SECONDS_BEFORE,
                    settings.MOMENT_CLIP_SECONDS_AFTER,
                    settings.MOMENT_WARMUP_SECONDS,
                ),
            )
            self._jobs[job.id] = job

        threading.Thread(target=self._run, args=(job,), daemon=True).start()
        return job

    def get(self, job_id: str) -> AnalysisJob | None:
        return self._jobs.get(job_id)

    # Private helpers
    def _run(self, job: AnalysisJob) -> None:
        """Runs in the background thread.

        Args:
            job (AnalysisJob): _description_
        """
        loader = VideoLoader(self._video_path)
        try:
            analyzer = MomentAnalyzer(
                detector=self._detector_factory(),
                clip_seconds_before=settings.MOMENT_CLIP_SECONDS_BEFORE,
                clip_seconds_after=settings.MOMENT_CLIP_SECONDS_AFTER,
                warmup_seconds=settings.MOMENT_WARMUP_SECONDS,
                movement_seconds=settings.MOMENT_MOVEMENT_SECONDS,
                max_step_heights=settings.MOMENT_MAX_STEP_HEIGHTS,
                include_clip_trails=settings.MOMENT_CLIP_TRAILS,
            )

            def on_frame_done() -> None:
                job.frames_done += 1

            for moment in job.moments:
                analysis = process_moment(
                    analyzer,
                    loader,
                    moment,
                    self._output_dir,
                    clip_codec=settings.MOMENT_CLIP_CODEC,
                    on_frame_done=on_frame_done,
                )
                job.frame_indices.append(analysis.snapshot.frame_index)

            job.status = "done"

        except Exception as error:
            job.error = str(error)
            job.status = "failed"
        finally:
            loader.close()
