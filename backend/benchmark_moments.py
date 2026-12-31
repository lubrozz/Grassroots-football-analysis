"""
Measures how long it takes to analyse the moments in settings.MOMENT_TIMESTAMPS.

Each moment is analysed several times, and the time is split into detection
(YOLO), the rest of the analysis (tracking, camera motion, teams, movement) and
the export of the clip. The results are printed and saved as JSON, together
with the hardware and settings used, so runs on different machines can be compared.

Usage (from backend/):
    python benchmark_moments.py --device cpu
    python benchmark_moments.py --device cuda --runs 3
"""

import argparse
import json
import os
import platform
import statistics
import tempfile
import time
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path

import numpy as np
import psutil
import torch
import ultralytics
from src.analytics.moment_analyzer import MomentAnalyzer
from src.api.serialization import save_clip_data, save_moment
from src.config import settings
from src.core.moment import Moment
from src.detection.yolo_detector import YoloDetector
from src.utils.time_utils import parse_timestamp
from src.video.clip_exporter import export_clip
from src.video.loader import VideoLoader


class TimedYoloDetector(YoloDetector):
    """A YoloDetector that also adds up how long detection takes."""

    def __init__(self, device: str | None) -> None:
        super().__init__(device=device)
        self.calls = 0
        self.seconds = 0.0

    def detect(self, frame: np.ndarray):
        start = time.perf_counter()
        detections = super().detect(frame)
        self.seconds += time.perf_counter() - start
        self.calls += 1
        return detections

    def reset(self) -> None:
        self.calls = 0
        self.seconds = 0.0


@dataclass
class MomentTiming:
    """The measured times of one analysis of one moment, in seconds."""

    timestamp: str
    run: int
    frames: int  # Frames read and analysed, including the warm-up frames
    detection: float  # YOLO
    other_analysis: float  # Tracking, camera motion, teams, movement
    clip_export: float  # Writing the clip and converting it to H.264
    saving: float  # Snapshot, PNG and clip JSON
    total: float

    @property
    def seconds_per_frame(self) -> float:
        return self.total / self.frames


def system_info(device: str) -> dict:
    """The hardware and software the benchmark ran on."""
    info = {
        "date": datetime.now().isoformat(timespec="seconds"),
        "device": device,
        "os": platform.platform(),
        "cpu": platform.processor() or platform.machine(),
        "cpu_cores_logical": os.cpu_count(),
        "ram_gb": round(psutil.virtual_memory().total / 1024**3, 1),
        "python": platform.python_version(),
        "torch": torch.__version__,
        "ultralytics": ultralytics.__version__,
        "cuda_available": torch.cuda.is_available(),
    }
    if device == "cuda":
        info["gpu"] = torch.cuda.get_device_name(0)
    return info


def benchmark_moment(
    analyzer: MomentAnalyzer,
    detector: TimedYoloDetector,
    loader: VideoLoader,
    timestamp: str,
    run: int,
    output_dir: Path,
) -> MomentTiming:
    """Analyses one moment like process_moment does, timing each step."""
    moment = Moment(time_seconds=parse_timestamp(timestamp), label=timestamp)
    detector.reset()

    start = time.perf_counter()
    analysis = analyzer.analyse(loader, moment)
    analysed = time.perf_counter()
    json_path = save_moment(analysis.snapshot, analysis.key_frame, output_dir)
    save_clip_data(analysis.clip, output_dir)
    saved = time.perf_counter()
    export_clip(
        loader,
        analysis.clip,
        json_path.with_name(f"{json_path.stem}_clip.mp4"),
        codec=settings.MOMENT_CLIP_CODEC,
    )
    exported = time.perf_counter()

    return MomentTiming(
        timestamp=timestamp,
        run=run,
        frames=detector.calls,
        detection=detector.seconds,
        other_analysis=(analysed - start) - detector.seconds,
        clip_export=exported - saved,
        saving=saved - analysed,
        total=exported - start,
    )


def print_summary(timings: list[MomentTiming]) -> None:
    """Median per moment over all runs, as a table that can be copied."""
    print()
    print(
        f"{'Moment':>8} {'Frames':>7} {'Detect':>8} {'Other':>8} {'Export':>8} "
        f"{'Save':>6} {'Total':>8} {'s/frame':>8} {'fps':>6}"
    )
    for timestamp in dict.fromkeys(t.timestamp for t in timings):
        runs = [t for t in timings if t.timestamp == timestamp]

        def median(field: str) -> float:
            return statistics.median(getattr(t, field) for t in runs)

        per_frame = statistics.median(t.seconds_per_frame for t in runs)
        print(
            f"{timestamp:>8} {runs[0].frames:>7} {median('detection'):>7.1f}s "
            f"{median('other_analysis'):>7.1f}s {median('clip_export'):>7.1f}s "
            f"{median('saving'):>5.1f}s {median('total'):>7.1f}s "
            f"{per_frame:>8.3f} {1 / per_frame:>6.2f}"
        )
    print(f"\nMedian of {len({t.run for t in timings})} runs per moment.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[1])
    parser.add_argument("--device", choices=["cpu", "cuda"], default="cpu")
    parser.add_argument("--runs", type=int, default=3, help="Analyses per moment")
    args = parser.parse_args()

    if args.device == "cuda" and not torch.cuda.is_available():
        raise SystemExit(
            "CUDA is not available: PyTorch was installed without GPU support, "
            "or the GPU is not supported by this PyTorch version."
        )

    info = system_info(args.device)
    print(json.dumps(info, indent=2))

    start = time.perf_counter()
    detector = TimedYoloDetector(device=args.device)
    loader = VideoLoader(settings.INPUT_VIDEO)
    # The first detection loads the model onto the device; it is not part of a moment
    first_frame = loader.read()
    if first_frame is None:
        raise SystemExit(f"Could not read {settings.INPUT_VIDEO}")
    detector.detect(first_frame)
    model_load_seconds = time.perf_counter() - start
    print(f"\nModel loaded and warmed up in {model_load_seconds:.1f} s")

    analyzer = MomentAnalyzer(
        detector=detector,
        clip_seconds_before=settings.MOMENT_CLIP_SECONDS_BEFORE,
        clip_seconds_after=settings.MOMENT_CLIP_SECONDS_AFTER,
        warmup_seconds=settings.MOMENT_WARMUP_SECONDS,
        movement_seconds=settings.MOMENT_MOVEMENT_SECONDS,
        max_step_heights=settings.MOMENT_MAX_STEP_HEIGHTS,
        include_clip_trails=settings.MOMENT_CLIP_TRAILS,
    )

    timings: list[MomentTiming] = []
    try:
        # Results go to a temporary folder, so the real analysed moments are not replaced
        with tempfile.TemporaryDirectory() as temporary:
            for run in range(1, args.runs + 1):
                for timestamp in settings.MOMENT_TIMESTAMPS:
                    timing = benchmark_moment(
                        analyzer, detector, loader, timestamp, run, Path(temporary)
                    )
                    timings.append(timing)
                    print(
                        f"Run {run}, {timestamp}: {timing.total:.1f} s "
                        f"({timing.seconds_per_frame:.3f} s/frame)"
                    )
    finally:
        loader.close()

    print_summary(timings)

    metadata = loader.metadata
    result = {
        "system": info,
        "settings": {
            "video": settings.INPUT_VIDEO.name,
            "resolution": f"{metadata.width}x{metadata.height}",
            "fps": metadata.fps,
            "model": Path(settings.YOLO_MODEL).name,
            "image_size": settings.YOLO_IMAGE_SIZE,
            "clip_seconds": settings.MOMENT_CLIP_SECONDS_BEFORE
            + settings.MOMENT_CLIP_SECONDS_AFTER,
            "warmup_seconds": settings.MOMENT_WARMUP_SECONDS,
        },
        "model_load_seconds": model_load_seconds,
        "timings": [
            asdict(t) | {"seconds_per_frame": t.seconds_per_frame} for t in timings
        ],
    }
    output_dir = settings.OUTPUT_DIR / "benchmarks"
    output_dir.mkdir(parents=True, exist_ok=True)
    path = output_dir / f"benchmark_{args.device}_{datetime.now():%Y%m%d_%H%M%S}.json"
    path.write_text(json.dumps(result, indent=2))
    print(f"Saved to {path}")


if __name__ == "__main__":
    main()
