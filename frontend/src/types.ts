export interface MomentInput {
    id: string // Only for React's list keys
    timestamp: string // As the coach typed it, e.g. "27:12"
    seconds: number
    title: string
}

export interface AnalysisStatus {
    id: string
    status: "running" | "done" | "failed"
    progress: number // 0 or 1
    remaining_seconds: number | null
    error: string | null
    frame_indices: number[] // Key frames of the finished moments
}

// Mirror the dataclasses in backend/src/core/moment.py
export interface BoundingBox {
    x: number
    y: number
    width: number
    height: number
}

export interface PlayerSnapshot {
    track_id: number
    team: number | null
    bounding_box: BoundingBox
    foot_position: [number, number]
    movement: [number, number] | null // Pixels per second, camera motion removed
    trail: [number, number][]
}

export interface Moment {
    time_seconds: number
    label: string // The timestamp as the coach wrote it
    title?: string // Missing in moments analysed before titles existed
}

export interface MomentSnapshot {
    moment: Moment
    frame_index: number
    frame_width: number
    frame_height: number
    players: PlayerSnapshot[]
}

export interface ClipFrame {
    frame_index: number
    players: PlayerSnapshot[]
}

export interface MomentClip {
    moment: Moment
    fps: number
    frame_width: number
    frame_height: number
    key_frame_index: number
    start_frame_index: number // First frame of the clip video (video time 0)
    end_frame_index: number
    frames: ClipFrame[]
}

// Drawings the coach adds on a paused frame (coordinates in video pixels)
export type ShapeKind = "arrow" | "line" | "area"

/** A shape dragged from one point to another. For an area, the points are opposite corners. */
export interface ShapeDrawing {
    id: string
    kind: ShapeKind
    frame_index: number // The frame the drawing belongs to
    from: [number, number]
    to: [number, number]
}

export type Drawing = ShapeDrawing // Other kinds of drawings (e.g. text) are added here later

// Mirrors Annotations in backend/src/api/annotations.py
export interface Annotations {
    drawings: Drawing[]
}