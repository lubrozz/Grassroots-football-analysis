import { useEffect, useState } from "react";
import { getAnalysis } from "../api";
import type { AnalysisStatus } from "../types";

/** Asks the backend for the analysis status every `intervalMS` milliseconds. */
export function useAnalysisStatus(jobId: string, intervalMs = 2000) {
    const [status, setStatus] = useState<AnalysisStatus | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false; // Ignore answers that arrive after the page is gone

        async function poll() {
            try {
                const latest = await getAnalysis(jobId)
                if (!cancelled) setStatus(latest);
            } catch (err) {
                if (!cancelled) setError(err instanceof Error ? err.message : String(err));
            }
        }

        poll();
        const timer = setInterval(poll, intervalMs);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [jobId, intervalMs]);

    return {status, error};
}