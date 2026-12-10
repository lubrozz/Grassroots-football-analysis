# Considerations for later

## Processing
- Analysis time: ~0.31 s per frame on CPU (GTX 1070 PC, PyTorch without CUDA,
  PC in normal use). ±30 s clip at ~30 fps ≈ 9.5 min per moment;
  a full 90-min match would be ≈ 14 h.
- Possible speed-ups: GPU (CUDA PyTorch; check GTX 1070/Pascal support),
  analysing every 2nd frame, shorter clips, running in the background.

## Data size
- Clip JSON (every frame, every player) is several MB per moment: [find the size on disk].
- Swagger UI (/docs) crashes on the clip data endpoint; the endpoint itself works (200 OK).
- Possible fixes: round coordinates to 1 decimal, GZipMiddleware in FastAPI.
- Trails are left out of clip frames by default (MOMENT_CLIP_TRAILS) to limit size.

## Team colours
- Debug image colours are hard-coded (white/green), even for other kits.
- Fix: use the classifier's team_colours (LAB → BGR) and include them in the JSON,
  so the debug image and the frontend show the real kit colours.

## Known limitations (also in analyse_moments.py)
- Team model fitted per moment; a moment with mostly one team can be split wrongly.
- Match clock ≠ video time (kickoff offset not handled).
- Some movement arrows wrong when the box shrinks during overlap (fix discussed, not applied).