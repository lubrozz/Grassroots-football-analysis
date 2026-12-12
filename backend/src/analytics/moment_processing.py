from collections.abc import Callable
from pathlib import Path

import cv2
from src.analytics.moment_analyzer import MomentAnalysis, MomentAnalyzer
from src.analytics.moment_window import compute_moment_window
from src.api.serialization import save_clip_data, save_moment
from src.core.moment import Moment
from src.video.annotator import FrameAnnotator
from src.video.clip_exporter import export_clip
from src.video.loader import VideoLoader


def process_moment(
    analyzer: MomentAnalyzer,
    loader: VideoLoader,
    moment: Moment,
    output_dir: Path,
    clip_codec: str,
    annotator: FrameAnnotator | None = None,
    on_frame_done: Callable[[], None] | None = None,
) -> MomentAnalysis:
    """Analyses one moment and saves everything the frontend needs: the thumbnail (key frame PNG + snapshot JSON), the H.264 clip and the clip JSON.
        With an annotator, a debug PNG of the key frame is saved as well.

    Args:
        analyzer (MomentAnalyzer): _description_
        loader (VideoLoader): _description_
        moment (Moment): _description_
        output_dir (Path): _description_
        clip_codec (str): _description_
        annotator (FrameAnnotator | None, optional): _description_. Defaults to None.
        on_frame_done (Callable[[], None] | None, optional): _description_. Defaults to None.

    Returns:
        MomentAnalysis: Data of analyzed moment
    """
    analysis = analyzer.analyse(loader, moment, on_frame_done)

    json_path = save_moment(analysis.snapshot, analysis.key_frame, output_dir)
    if annotator is not None:
        debug_path = json_path.with_name(f"{json_path.stem}_debug.png")
        cv2.imwrite(
            str(debug_path),
            annotator.draw_moment(analysis.key_frame, analysis.snapshot),
        )

    export_clip(
        loader,
        analysis.clip,
        json_path.with_name(f"{json_path.stem}_clip.mp4"),
        codec=clip_codec,
    )
    save_clip_data(analysis.clip, output_dir)
    return analysis


def count_frames_to_analyse(
    moments: list[Moment],
    fps: float,
    frame_count: int,
    clip_seconds_before: float,
    clip_seconds_after: float,
    warmup_seconds: float,
) -> int:
    """Total number of frames the analysis of these moments will read (incl. warmup).

    Args:
        moments (list[Moment]): _description_
        fps (float): _description_
        frame_count (int): _description_
        clip_seconds_before (float): _description_
        clip_seconds_after (float): _description_
        warmup_seconds (float): _description_

    Returns:
        int: Number of frames
    """
    total = 0
    for moment in moments:
        window = compute_moment_window(
            moment.time_seconds,
            fps,
            frame_count,
            clip_seconds_before,
            clip_seconds_after,
            warmup_seconds,
        )
        total += window.clip_end - window.analysis_start + 1
    return total
