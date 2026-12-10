from src.analytics.moment_window import compute_moment_window

FPS = 60
FRAME_COUNT = 60 * 60 * 10  # 10 minutes


def test_window_in_the_middle_of_the_video() -> None:
    window = compute_moment_window(
        time_seconds=120.0,
        fps=FPS,
        frame_count=FRAME_COUNT,
        clip_seconds_before=30.0,
        clip_seconds_after=30.0,
        warmup_seconds=2.0,
    )

    assert window.key_index == 7200
    assert window.clip_start == 7200 - 1800
    assert window.clip_end == 7200 + 1800
    assert window.analysis_start == window.clip_start - 120  # 2 s warm-up


def test_window_is_clamped_at_the_start_and_end() -> None:
    early = compute_moment_window(10.0, FPS, FRAME_COUNT, 30.0, 30.0, 2.0)
    assert early.clip_start == 0
    assert early.analysis_start == 0

    late = compute_moment_window(599.0, FPS, FRAME_COUNT, 30.0, 30.0, 2.0)
    assert late.clip_end == FRAME_COUNT - 1


def test_timestamp_after_the_end_uses_the_last_frame() -> None:
    window = compute_moment_window(9999.0, FPS, FRAME_COUNT, 30.0, 30.0, 2.0)
    assert window.key_index == FRAME_COUNT - 1
