import OptionCard from "../components/OptionCard";
import styles from "./StartPage.module.css";

interface StartPageProps {
  onAnalyseTimestamps: () => void;
  onWatchVideo: () => void;
  onViewMoments: () => void;
}

export default function StartPage({
  onAnalyseTimestamps,
  onWatchVideo,
  onViewMoments,
}: StartPageProps) {
  return (
    <main className={styles.startPage}>
      <h1> What would you like to do? </h1>
      <div className={styles.optionCards}>
        <OptionCard
          title="Analyse Timestamps"
          description="Enter a list of timestamps to analyse."
          disclaimer="You can still watch the whole video, but only the added timestamps will be analysed. More timestamps can be added later."
          onSelect={onAnalyseTimestamps}
        />
        <OptionCard
          title="Watch Video"
          description="Watch the video without any processing."
          disclaimer="This is only the video, with no processing. Timestamps can still be noted and analysed later."
          onSelect={onWatchVideo}
        />
        <OptionCard
          title="Analysed Moments"
          description="Review moments that have already been analysed."
          disclaimer="Open a moment to watch its clip, see the players and draw on paused frames."
          onSelect={onViewMoments}
        />
      </div>
    </main>
  );
}
