import time

import cv2
from src.analytics.moment_analyzer import MomentAnalyzer
from src.api.serialization import save_clip_data, save_moment
from src.config import settings
from src.core.moment import Moment
from src.detection.yolo_detector import YoloDetector
from src.utils.time_utils import parse_timestamp
from src.video.annotator import FrameAnnotator
from src.video.clip_exporter import export_clip
from src.video.loader import VideoLoader

""" Known limitations:
 - if a moments shows almost only one team, KMeans splits that one team into two. A later improvement would be to fit the team model once per match.
 - Match clock does not necessarily match the video time. Kickoff could be at 3:20 in the video, and an inputted timestamp of 12:34 would be 15:54 in the video. 
   A later improvement would be to allow the user to input the kickoff time, and then all timestamps would be relative to that.
   
 - The clip JSON grows with the clip length (every frame, every player); trails are left out by default for that reason.
"""


def main() -> None:
    video_path = settings.INPUT_VIDEO
    output_dir = settings.OUTPUT_DIR / "moments" / video_path.stem

    loader = VideoLoader(video_path)
    annotator = FrameAnnotator()
    analyzer = MomentAnalyzer(
        detector=YoloDetector(),
        clip_seconds_before=settings.MOMENT_CLIP_SECONDS_BEFORE,
        clip_seconds_after=settings.MOMENT_CLIP_SECONDS_AFTER,
        warmup_seconds=settings.MOMENT_WARMUP_SECONDS,
        movement_seconds=settings.MOMENT_MOVEMENT_SECONDS,
        max_step_heights=settings.MOMENT_MAX_STEP_HEIGHTS,
        include_clip_trails=settings.MOMENT_CLIP_TRAILS,
    )

    try:
        for timestamp in settings.MOMENT_TIMESTAMPS:
            time_seconds = parse_timestamp(timestamp)
            start_time = time.perf_counter()
            analysis = analyzer.analyse(
                loader, Moment(time_seconds=time_seconds, label=timestamp)
            )
            analysis_seconds = time.perf_counter() - start_time

            # Thumbnail: key frame PNG + snapshot JSON
            json_path = save_moment(analysis.snapshot, analysis.key_frame, output_dir)
            if settings.MOMENT_DEBUG_IMAGES:
                debug_path = json_path.with_name(f"{json_path.stem}_debug.png")
                cv2.imwrite(
                    str(debug_path),
                    annotator.draw_moment(analysis.key_frame, analysis.snapshot),
                )

            # Clip: video + clip JSON
            clip_path = export_clip(
                loader,
                analysis.clip,
                json_path.with_name(f"{json_path.stem}_clip.mp4"),
                codec=settings.MOMENT_CLIP_CODEC,
            )
            clip_json_path = save_clip_data(analysis.clip, output_dir)

            frames_analysed = (
                analysis.clip.end_frame_index - analysis.clip.start_frame_index + 1
            )
            print(
                f"{timestamp}: {len(analysis.snapshot.players)} players at the key frame, "
                f"{len(analysis.clip.frames)} clip frames -> {clip_path.name}, {clip_json_path.name}"
            )
            print(
                f"Analysis time: {analysis_seconds:.2f} seconds"
                f"({analysis_seconds / frames_analysed:.3f} seconds per frame)"
            )

    except Exception as e:
        print(f"Error occurred while analyzing moments: {e}")
    finally:
        loader.close()


if __name__ == "__main__":
    main()
