import json
from pathlib import Path

import pytest
from pydantic import ValidationError
from src.api.annotations import Annotations, load_annotations, save_annotations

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

    loaded = load_annotations(path)

    assert len(loaded.drawings) == 1
    assert loaded.drawings[0].from_ == (10.0, 20.0)
    assert loaded.drawings[0].to == (110.0, 80.0)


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
