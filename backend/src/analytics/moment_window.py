from dataclasses import dataclass


@dataclass(frozen=True)
class MomentWindow:
    """
    The frame ranges around a moment. Analysis starts earlier than the clip, so tracking and movement are already warmed up at the first frame of the clip.

    Args:
        analysis_start (int): The first frame that is analysed (clip start - seconds_before).
        clip_start (int): The first frame of the clip the user sees.
        key_index (int): The frame of the timestamp itself.
        clip_end (int): The last frame of the clip (inclusive).
    """

    analysis_start: int
    clip_start: int
    key_index: int
    clip_end: int


def compute_moment_window(
    time_seconds: float,
    fps: float,
    frame_count: int,
    clip_seconds_before: float,
    clip_seconds_after: float,
    warmup_seconds: float,
) -> MomentWindow:
    """
    Computes the frame ranges for a moment based on the given parameters.

    Args:
        time_seconds (float): The timestamp of the moment in seconds.
        fps (float): The frames per second of the video.
        frame_count (int): The total number of frames in the video.
        clip_seconds_before (float): The number of seconds before the moment to include in the clip.
        clip_seconds_after (float): The number of seconds after the moment to include in the clip.
        warmup_seconds (float): The number of seconds before the clip to start analysis for tracking and movement.

    Returns:
        MomentWindow: A dataclass containing the computed frame ranges for analysis and clip.
    """
    last_index = frame_count - 1
    key_index = min(max(0, int(round(time_seconds * fps))), last_index)
    clip_start = max(0, key_index - int(clip_seconds_before * fps))
    clip_end = min(last_index, key_index + int(clip_seconds_after * fps))
    analysis_start = max(0, clip_start - int(warmup_seconds * fps))

    return MomentWindow(
        analysis_start=analysis_start,
        clip_start=clip_start,
        key_index=key_index,
        clip_end=clip_end,
    )
