from dataclasses import dataclass

from src.core.video_boundingBox import BoundingBox


@dataclass(frozen=True)
class Moment:
    """
    Represents a moment in time with an associated label.

    Attributes:
        time_seconds: float
        label: str
    """

    time_seconds: float
    label: str = ""
    title: str = ""


@dataclass(frozen=True)
class PlayerSnapshot:
    """
    One player at the moment's key frame

    """

    track_id: int
    team: int | None
    bounding_box: BoundingBox
    foot_position: tuple[float, float]  # (x, y) in key-frame pixels
    movement: tuple[float, float] | None  # Pixels per second, camera motion removed
    trail: list[tuple[float, float]]  # Foot positions in key-frame pixels, newest first


@dataclass(frozen=True)
class MomentSnapshot:
    """
    Everything that the frontend needs to draw a moment

    Attributes:
        moment: Moment

    """

    moment: Moment
    frame_index: int
    frame_width: int
    frame_height: int
    players: list[PlayerSnapshot]


@dataclass(frozen=True)
class ClipFrame:
    """
    A single frame in a moment clip, with the frame index and the bounding boxes of all players in that frame.

    Attributes:
        frame_index: int
        players: list[PlayerSnapshot] - PlayerSnapshot is reused for every clip frame.
    """

    frame_index: int
    players: list[PlayerSnapshot]


@dataclass(frozen=True)
class MomentClip:
    """
    A clip of frames around a moment, with the frame index and the bounding boxes of all players in each frame.
    Everything needed to draw a moment clip in the frontend.

    Attributes:
        moment: Moment
        fps: float
        frame_width: int
        frame_height: int
        key_frame_index: int
        start_frame_index: int
        end_frame_index: int
        frames: list[ClipFrame]
    """

    moment: Moment
    fps: float
    frame_width: int
    frame_height: int
    key_frame_index: int
    start_frame_index: int
    end_frame_index: int
    frames: list[ClipFrame]
