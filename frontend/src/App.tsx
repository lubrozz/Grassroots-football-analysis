import StartPage from "./pages/StartPage";
import "./App.css";
import ProcessingView from "./components/ProcessingView";
import AnalyseMomentsPage from "./pages/AnalyseMomentsPage";
import MomentListPage from "./pages/MomentListPage";
import type { MomentInput } from "./types";
import { useCallback, useState } from "react";
import { startAnalysis } from "./api";

type View =
  | "start"
  | "timestamps"
  | "processing"
  | "moments"
  | "clip"
  | "watch";

export default function App() {
  const [view, setView] = useState<View>("start");
  const [moments, setMoments] = useState<MomentInput[]>([]);
  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<number | null>(null);

  async function handleStart(selected: MomentInput[]) {
    const job = await startAnalysis(selected);
    setMoments(selected);
    setJobId(job.id);
    setView("processing");
  }

  // useCallback keeps the same function between renders, so ProcessingView's
  // effect does not run again just because App re-rendered
  const handleDone = useCallback(() => setView("moments"), []);

  if (view === "timestamps") {
    return <AnalyseMomentsPage onStart={handleStart} />;
  }
  if (view === "processing" && jobId !== null) {
    return (
      <ProcessingView
        jobId={jobId}
        momentCount={moments.length}
        onDone={handleDone}
        onBack={() => setView("timestamps")}
      />
    );
  }
  if (view === "moments") {
    return (
      <MomentListPage
        onSelect={(frameIndex) => {
          setSelectedFrame(frameIndex);
          setView("clip");
        }}
        onAnalyseMore={() => setView("timestamps")}
      />
    );
  }
  if (view === "clip" && selectedFrame !== null) {
    return (
      <Placeholder
        title={`Clip of moment at frame ${selectedFrame}`}
        onBack={() => setView("moments")}
      />
    );
  }
  if (view === "watch") {
    return <Placeholder title="Watch video" onBack={() => setView("start")} />;
  }

  return (
    <StartPage
      onAnalyseTimestamps={() => setView("timestamps")}
      onWatchVideo={() => setView("watch")}
    />
  );
}

// temp until real pages are implemented
function Placeholder({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <main className="placeholder">
      <h1>{title}</h1>
      <p>
        {" "}
        This page is not yet implemented. Please go back to the start page.
      </p>
      <button type="button" onClick={onBack}>
        Back
      </button>
    </main>
  );
}
