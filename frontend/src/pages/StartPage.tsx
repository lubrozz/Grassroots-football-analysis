import OptionCard from "../components/OptionCard";
import styles from "./StartPage.module.css";

interface StartPageProps {
  onAnalyseTimestamps: () => void;
  onWatchVideo: () => void;
}

export default function StartPage({
  onAnalyseTimestamps,
  onWatchVideo,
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
      </div>
    </main>
  );
}
