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
    <button type="button" className="option-card" onClick={onSelect}>
      <h2>{title}</h2>
      <p className="option-description">{description}</p>
      <p className="option-disclaimer">{disclaimer}</p>
    </button>
  );
}
