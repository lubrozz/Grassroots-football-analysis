/**
 * Converts "12:43", "1:02:05" or "12:43.5" to seconds, like parse_timestamp in the backend.
 * Returns null if the text is not a valid [h:]mm:ss timestamp
 * @param timestamp String in the form [h:]mm:ss
 * @returns null if not a valid timestamp. Else a parsed timestamp
 */
export function parseTimestamp(timestamp: string): number | null {
    const parts = timestamp.trim().split(':')
    if (parts.length < 2 || parts.length > 3) return null

    const numbers = parts.map(Number)
    if (numbers.some((n) => Number.isNaN(n) || n < 0)) return null

    const seconds = numbers[numbers.length - 1]
    if (seconds >= 60) return null

    return numbers.reduce((total, n) => total * 60 + n, 0)
}

/** Formats a duration for display, e.g. 125 -> "about 2 min" 
 * @param seconds seconds in number
 * @returns Text such as "less than a minute" or "about xx min".
*/
export function formatDuration(seconds: number): string {
    if (seconds < 60) return 'less than a minute'
    return `about ${Math.round(seconds / 60)} min`
}

/** Formats seconds as a timestamp, e.g. 1698 -> "28:18", 5099 -> "1:24:59" */
export function formatTimestamp(totalSeconds: number): string {
    const whole = Math.floor(totalSeconds)
    const hours = Math.floor(whole / 3600)
    const minutes = Math.floor((whole % 3600) / 60)
    const seconds = whole % 60
    const pad = (n: number) => String(n).padStart(2, '0')
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`
}