import type { Annotations, AnalysisStatus, MomentInput, MomentSnapshot, MomentClip, Squad } from "./types";

/** Starts analysing the moments in the backend */
export async function startAnalysis(moments:MomentInput[]): Promise<AnalysisStatus> {
    const response = await fetch("/api/analyses", {
        method: "POST", 
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            moments: moments.map(({timestamp, title}) => ({timestamp, title})),
        })
    });
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
    return response.json();
}

/** Current progress of an analysis */
export async function getAnalysis(id: string): Promise<AnalysisStatus> {
    const response = await fetch(`/api/analyses/${id}`);
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
    return response.json();
}

/** FastAPI puts the reason for an error in "detail". */
async function errorMessage(response: Response): Promise<string> {
    try {
        const body = await response.json();
        if (typeof body.detail === "string") return body.detail;
    } catch {
        // Not JSON; fall back to status code
    }
    return `request failed (HTTP ${response.status})`;
}

/** All analysed moments (thumbnail data), ordered by time. */
export async function getMoments(): Promise<MomentSnapshot[]> {
    const response = await fetch("/api/moments");
    if (!response.ok) {
        throw new Error(await errorMessage(response))
    }
    return response.json();
}

/** URL of a moment's key frame image, for use in <img src>. */
export function momentImageUrl(frameIndex: number): string {
    return `/api/moments/${frameIndex}/image`
}

/** URL of a moment's clip (H.264), for use in <video src>. */
export function momentClipUrl(frameIndex: number): string {
    return `/api/moments/${frameIndex}/clip`
}

/** The players in every frame of a moment's clip. */
export async function getClipData(frameIndex: number): Promise<MomentClip> {
    const response = await fetch(`/api/moments/${frameIndex}/clip/data`);
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
    return response.json();
}

/** Everything the coach has saved on a moment (empty if nothing is saved yet). */
export async function getAnnotations(frameIndex: number): Promise<Annotations> {
    const response = await fetch(`/api/moments/${frameIndex}/annotations`);
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
    return response.json();
}

/** Replaces everything saved on a moment. */
export async function saveAnnotations(frameIndex: number, annotations: Annotations): Promise<void> {
    const response = await fetch(`/api/moments/${frameIndex}/annotations`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(annotations),
    });
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
}

/** The coach's list of players (empty if nothing is saved yet). */
export async function getSquad(): Promise<Squad> {
    const response = await fetch("/api/squad");
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
    return response.json();
}

/** Replaces the saved list of players. */
export async function saveSquad(squad: Squad): Promise<void> {
    const response = await fetch("/api/squad", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(squad),
    });
    if (!response.ok) {
        throw new Error(await errorMessage(response));
    }
}

/** URL of the whole match video, for use in <video src>. */
export const MATCH_VIDEO_URL = "/api/video";