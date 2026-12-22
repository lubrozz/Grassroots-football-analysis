from pathlib import Path

import pytest
from pydantic import ValidationError
from src.api.squad import Squad, load_squad, save_squad

MADS = {"id": "p1", "name": "Mads", "number": 7}


def test_missing_file_gives_an_empty_squad(tmp_path: Path) -> None:
    assert load_squad(tmp_path / "squad.json").players == []


def test_save_and_load_keep_the_players(tmp_path: Path) -> None:
    path = tmp_path / "squad.json"
    save_squad(
        path, Squad.model_validate({"players": [MADS, {"id": "p2", "name": "Ali"}]})
    )

    players = load_squad(path).players

    assert [(p.name, p.number) for p in players] == [("Mads", 7), ("Ali", None)]


def test_spaces_around_the_name_are_removed() -> None:
    squad = Squad.model_validate({"players": [{**MADS, "name": "  Mads  "}]})

    assert squad.players[0].name == "Mads"


@pytest.mark.parametrize("name", ["", "   "])
def test_empty_name_is_rejected(name: str) -> None:
    with pytest.raises(ValidationError):
        Squad.model_validate({"players": [{**MADS, "name": name}]})


@pytest.mark.parametrize("number", [-1, 100])
def test_shirt_number_must_be_0_to_99(number: int) -> None:
    with pytest.raises(ValidationError):
        Squad.model_validate({"players": [{**MADS, "number": number}]})


def test_two_players_with_the_same_id_are_rejected() -> None:
    with pytest.raises(ValidationError):
        Squad.model_validate({"players": [MADS, {**MADS, "name": "Other"}]})
