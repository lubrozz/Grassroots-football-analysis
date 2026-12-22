"""Small helpers for the JSON files the API saves."""

from pathlib import Path


def write_text_atomic(path: Path, text: str) -> None:
    """
    Writes a text file so it is never left half-written.

    The text goes to a temporary file first, which is then renamed over the old
    file. Renaming replaces the file in one step, so a crash while writing keeps
    the old file intact.

    Args:
        path (Path): The file to write.
        text (str): The new content.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(text)
    temporary.replace(path)
