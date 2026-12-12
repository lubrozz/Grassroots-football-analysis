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