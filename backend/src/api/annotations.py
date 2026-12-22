"""The coach's drawings on a moment, saved as JSON next to the moment's other files."""

from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, Field


class ShapeDrawing(BaseModel):
    """
    A shape dragged from one point to another on one frame of the clip.
    For an area, the two points are opposite corners. Coordinates are in video pixels.
    """

    id: str
    kind: Literal["arrow", "line", "area"]
    frame_index: int
    # "from" is a Python keyword, so the field is called from_ in Python
    # and "from" in JSON, matching the frontend
    from_: tuple[float, float] = Field(alias="from")
    to: tuple[float, float]


class PlayerShapeDrawing(BaseModel):
    """
    Lines between players: a line for two players, a filled shape for three or more.
    Stored by track ID instead of position, so it follows the players on every frame.
    """

    id: str
    kind: Literal["players"]
    track_ids: list[int] = Field(min_length=2)


# "kind" tells Pydantic which of the models a drawing in the JSON is
Drawing = Annotated[ShapeDrawing | PlayerShapeDrawing, Field(discriminator="kind")]


class Annotations(BaseModel):
    """Everything the coach has added to one moment."""

    drawings: list[Drawing] = Field(default_factory=list)
    # Corrections of the automatic team assignment: track ID -> team 0 or 1,
    # or None for someone who is not a player (e.g. a referee)
    team_overrides: dict[int, Literal[0, 1] | None] = Field(default_factory=dict)


def load_annotations(path: Path) -> Annotations:
    """
    Reads the annotations of a moment.

    Args:
        path (Path): The moment's annotations file.

    Returns:
        Annotations: The saved annotations, or empty ones if nothing is saved yet.
    """
    if not path.exists():
        return Annotations()
    return Annotations.model_validate_json(path.read_text())


def save_annotations(path: Path, annotations: Annotations) -> None:
    """
    Writes the annotations of a moment, replacing what was saved before.

    The file is written under a temporary name first and then renamed. Renaming
    replaces the old file in one step, so a crash halfway never leaves a broken file.

    Args:
        path (Path): The moment's annotations file.
        annotations (Annotations): The annotations to save.
    """
    temporary = path.with_suffix(".tmp")
    temporary.write_text(annotations.model_dump_json(by_alias=True))
    temporary.replace(path)
