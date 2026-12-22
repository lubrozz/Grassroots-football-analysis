"""The coach's list of players (name and shirt number), shared by all moments."""

from pathlib import Path

from pydantic import BaseModel, Field, field_validator
from src.api.storage import write_text_atomic


class SquadPlayer(BaseModel):
    """One player in the squad."""

    id: str  # Stays the same if the name or number is changed later
    name: str = Field(min_length=1, max_length=60)
    number: int | None = Field(default=None, ge=0, le=99)  # Shirt number, if known

    @field_validator("name")
    @classmethod
    def strip_name(cls, name: str) -> str:
        """Removes spaces around the name, and rejects a name of only spaces."""
        name = name.strip()
        if not name:
            raise ValueError("The name cannot be empty.")
        return name


class Squad(BaseModel):
    """All players the coach has entered."""

    players: list[SquadPlayer] = Field(default_factory=list)

    @field_validator("players")
    @classmethod
    def unique_ids(cls, players: list[SquadPlayer]) -> list[SquadPlayer]:
        """Two players with the same ID could not be told apart in the moments."""
        ids = [player.id for player in players]
        if len(ids) != len(set(ids)):
            raise ValueError("Every player needs a different ID.")
        return players


def load_squad(path: Path) -> Squad:
    """
    Reads the squad.

    Args:
        path (Path): The squad file.

    Returns:
        Squad: The saved squad, or an empty one if nothing is saved yet.
    """
    if not path.exists():
        return Squad()
    return Squad.model_validate_json(path.read_text())


def save_squad(path: Path, squad: Squad) -> None:
    """
    Writes the squad, replacing what was saved before.

    Args:
        path (Path): The squad file.
        squad (Squad): The squad to save.
    """
    write_text_atomic(path, squad.model_dump_json())
