import subprocess
from pathlib import Path

import imageio_ffmpeg


def convert_to_h264(input_path: Path, output_path: Path) -> Path:
    """
    Converts a video to H.264 in an MP4 container, which all browsers can play.

    Raises:
        RuntimeError: If ffmpeg fails.
    """
    command = [
        imageio_ffmpeg.get_ffmpeg_exe(),  # ffmpeg shipped with the imageio-ffmpeg package
        "-y",  # Overwrite the output if it exists
        "-loglevel",
        "error",
        "-i",
        str(input_path),
        "-c:v",
        "libx264",  # H.264
        "-pix_fmt",
        "yuv420p",  # Pixel format all browsers support
        "-preset",
        "fast",
        "-crf",
        "23",  # Quality (lower = better, larger file); 23 is ffmpeg's default
        "-movflags",
        "+faststart",  # Video info at the start, so playback starts immediately
        "-an",  # No audio
        str(output_path),
    ]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {input_path}: {result.stderr.strip()}")
    return output_path
