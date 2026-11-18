// PositionEquiv (§7.8): "about AMC 10 #14". Always says "about", because it is a median over years.
interface Props {
  text: string;
}

export default function PositionEquiv({ text }: Props) {
  if (!text) return null;
  return <span class="pequiv">{text}</span>;
}
