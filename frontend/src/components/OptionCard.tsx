import styles from "./OptionCard.module.css";

interface OptionCardProps {
  title: string;
  description: string;
  disclaimer: string;
  onSelect: () => void;
}

export default function OptionCard({
  title,
  description,
  disclaimer,
  onSelect,
}: OptionCardProps) {
  return (
    <button type="button" className={styles.optionCard} onClick={onSelect}>
      <h2>{title}</h2>
      <p className={styles.optionDescription}>{description}</p>
      <p className={styles.optionDisclaimer}>{disclaimer}</p>
    </button>
  );
}
