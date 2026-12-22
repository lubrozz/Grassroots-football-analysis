import json
from pathlib import Path

import pytest
from pydantic import ValidationError
from src.api.annotations import (
    Annotations,
    PlayerShapeDrawing,
    ShapeDrawing,
    load_annotations,
    save_annotations,
)

ARROW = {
    "id": "a1",
    "kind": "arrow",
    "frame_index": 1200,
    "from": [10.0, 20.0],
    "to": [110.0, 80.0],
}


def test_missing_file_gives_no_drawings(tmp_path: Path) -> None:
    assert load_annotations(tmp_path / "missing.json").drawings == []


def test_save_and_load_keep_the_drawings(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    save_annotations(path, Annotations.model_validate({"drawings": [ARROW]}))

    loaded = load_annotations(path).drawings[0]

    assert isinstance(loaded, ShapeDrawing)
    assert loaded.from_ == (10.0, 20.0)
    assert loaded.to == (110.0, 80.0)


def test_saved_file_uses_from_like_the_frontend(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    save_annotations(path, Annotations.model_validate({"drawings": [ARROW]}))

    saved = json.loads(path.read_text())

    assert saved["drawings"][0]["from"] == [10.0, 20.0]
    assert "from_" not in saved["drawings"][0]


def test_saving_again_replaces_the_drawings(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    save_annotations(path, Annotations.model_validate({"drawings": [ARROW]}))
    save_annotations(path, Annotations())

    assert load_annotations(path).drawings == []
    assert not path.with_suffix(".tmp").exists()  # The temporary file is renamed away


def test_unknown_drawing_kind_is_rejected() -> None:
    with pytest.raises(ValidationError):
        Annotations.model_validate({"drawings": [{**ARROW, "kind": "circle"}]})


@pytest.mark.parametrize("kind", ["arrow", "line", "area"])
def test_every_shape_kind_is_accepted(kind: str) -> None:
    annotations = Annotations.model_validate({"drawings": [{**ARROW, "kind": kind}]})

    assert annotations.drawings[0].kind == kind


PLAYERS = {"id": "p1", "kind": "players", "track_ids": [4, 9, 12]}


def test_kind_decides_which_drawing_model_is_used() -> None:
    annotations = Annotations.model_validate({"drawings": [ARROW, PLAYERS]})

    assert isinstance(annotations.drawings[0], ShapeDrawing)
    assert isinstance(annotations.drawings[1], PlayerShapeDrawing)


def test_player_shape_needs_at_least_two_players() -> None:
    with pytest.raises(ValidationError):
        Annotations.model_validate({"drawings": [{**PLAYERS, "track_ids": [4]}]})


def test_player_shape_survives_save_and_load(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    save_annotations(path, Annotations.model_validate({"drawings": [PLAYERS]}))

    loaded = load_annotations(path).drawings[0]

    assert isinstance(loaded, PlayerShapeDrawing)
    assert loaded.track_ids == [4, 9, 12]


def test_team_overrides_survive_save_and_load(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    annotations = Annotations.model_validate({"team_overrides": {"4": 1, "9": None}})
    save_annotations(path, annotations)

    loaded = load_annotations(path)

    # JSON keys are always text; Pydantic turns them back into track IDs
    assert loaded.team_overrides == {4: 1, 9: None}


def test_files_saved_before_team_overrides_still_load(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    path.write_text(json.dumps({"drawings": [ARROW]}))

    assert load_annotations(path).team_overrides == {}


def test_only_teams_0_and_1_are_allowed() -> None:
    with pytest.raises(ValidationError):
        Annotations.model_validate({"team_overrides": {"4": 2}})


def test_player_names_survive_save_and_load(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    # Tracks 4 and 17 are the same player after an ID switch
    annotations = Annotations.model_validate({"player_names": {"4": "p1", "17": "p1"}})
    save_annotations(path, annotations)

    assert load_annotations(path).player_names == {4: "p1", 17: "p1"}


def test_files_saved_before_player_names_still_load(tmp_path: Path) -> None:
    path = tmp_path / "moment_001200_annotations.json"
    path.write_text(json.dumps({"drawings": [], "team_overrides": {"4": 1}}))

    assert load_annotations(path).player_names == {}
