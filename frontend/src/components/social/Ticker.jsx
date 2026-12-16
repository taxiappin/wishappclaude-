/** Ink strip with the newest wishes scrolling past, as in the Shopy guide. Static if motion is reduced. */
export default function Ticker({ items }) {
  if (!items.length) return null;
  const row = items.slice(0, 8).map((t, i) => <span key={i} className="mx-4">NEW NEARBY · {t}</span>);
  return (
    <div className="-mx-4 overflow-hidden bg-[#1d1a3d] py-2.5 text-sm font-semibold whitespace-nowrap text-sun" aria-label="Newest wishes nearby" role="marquee">
      <div className="ticker-track">{row}{row}</div>
    </div>
  );
}
