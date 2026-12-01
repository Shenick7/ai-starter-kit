export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading categories">
      <div className="skel skel-title" />
      <div className="skel skel-line" />
      <div className="skel skel-line" />
      <div className="grid">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="skel skel-card" />)}
      </div>
    </div>
  );
}
