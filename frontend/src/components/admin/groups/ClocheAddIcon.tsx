/** Şef tabağı (servis kapağı) + köşede artı rozeti: "ürünleri gör veya ata" ikonu. */
export default function ClocheAddIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* kapak tutamağı */}
      <path d="M13 9.2h4" />
      <path d="M15 9.2V7.6" />
      {/* kubbe */}
      <path d="M4.5 21.5a10.5 10.5 0 0 1 21 0" />
      {/* parlama */}
      <path d="M9.4 16.4a6.4 6.4 0 0 1 3.4-3.2" strokeWidth={1.6} opacity={0.55} />
      {/* tabak */}
      <path d="M2.5 21.5h25" />
      <path d="M5 24.5h20" />
      {/* artı rozeti */}
      <circle cx="25" cy="8" r="5.6" fill="currentColor" stroke="none" className="cloche-plus-bg" />
      <path d="M25 5.6v4.8M22.6 8h4.8" stroke="var(--cloche-plus, #fff)" strokeWidth={1.8} />
    </svg>
  );
}
