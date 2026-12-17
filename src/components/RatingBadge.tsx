// RatingBadge.tsx (#38) - "★ 4.3 (27)" on the Home tiles and the Menu page,
// or "New" when a restaurant has no ratings yet.

type Props = {
  average: number | null; // e.g. 4.3; null = no ratings yet
  count: number; // how many ratings
};

function RatingBadge({ average, count }: Props) {
  if (average === null || count === 0) {
    return <span className="tag tag-new-rating">✨ New</span>;
  }
  return (
    <span className="tag tag-rating" title={`${count} ratings`}>
      ★ {average.toFixed(1)} ({count})
    </span>
  );
}

export default RatingBadge;
