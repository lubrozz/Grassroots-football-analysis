from pathlib import Path

from src.core.moment import MomentClip
from src.video.loader import VideoLoader
from src.video.transcode import convert_to_h264
from src.video.writer import VideoWriter


def export_clip(
    loader: VideoLoader,
    clip: MomentClip,
    output_path: Path,
    codec: str = "mp4v",
) -> Path:
    """
    Writes the clip's frames (without annotations) to a H.264 video file.

    The frames are read again from the video instead of being kept in memory during the analysis. 60s clip at 1080p would need several GB of RAM, which is not feasible for long videos with many moments.
    OpenCV writes a temporary raw video file first, then converts it to H.264 in an MP4 container, which all browsers can play.
    Args:
        loader (VideoLoader): The video loader instance.
        clip (MomentClip): The MomentClip containing the frames to export.
        output_path (Path): The path where the exported clip will be saved.
        codec (str, optional): The video codec to use for the exported clip. Defaults to "mp4v".

    Returns:
        Path - The path to the exported video clip.
    """
    raw_path = output_path.with_name(f"{output_path.stem}_raw.mp4")
    writer = VideoWriter(
        output_path=raw_path,
        frame_rate=clip.fps,
        frame_width=clip.frame_width,
        frame_height=clip.frame_height,
        codec=codec,
    )

    try:
        loader.seek(clip.start_frame_index)
        for _ in range(clip.start_frame_index, clip.end_frame_index + 1):
            frame = loader.read()
            if frame is None:
                break  # End of video
            writer.write(frame)
    finally:
        writer.close()

    convert_to_h264(raw_path, output_path)
    raw_path.unlink()  # Delete the raw file after conversion
    return output_path
