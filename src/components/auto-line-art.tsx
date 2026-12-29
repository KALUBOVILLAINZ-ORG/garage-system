import styles from './auto-line-art.module.css';

/** Original decorative automobile blueprint line art. Purely visual:
 * aria-hidden, no external assets, pointer-events none. */
export function AutoLineArt() {
  return (
    <svg className={styles.art} viewBox="0 0 1200 520" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {/* blueprint grid */}
        {Array.from({ length: 13 }, (_, i) => (
          <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="520" opacity="0.35" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 104} x2="1200" y2={i * 104} opacity="0.35" />
        ))}
        {/* car silhouette */}
        <path d="M120 360 C180 350 230 344 300 338 L390 258 C420 232 470 220 545 218 L760 218 C835 220 885 244 940 292 L1010 330 C1060 338 1090 348 1100 360 L1096 392 C1094 404 1084 410 1068 410 L990 410 A78 78 0 0 0 834 410 L430 410 A78 78 0 0 0 274 410 L150 410 C132 410 122 402 120 388 Z" />
        <path d="M410 330 L490 252 L620 248 L620 330 M650 248 L760 250 C820 254 868 282 912 330 L650 330" />
        <path d="M300 338 L940 338 M620 248 L620 410" opacity="0.7" />
        {/* wheels */}
        <circle cx="352" cy="410" r="62" /><circle cx="352" cy="410" r="34" /><circle cx="352" cy="410" r="8" />
        <circle cx="912" cy="410" r="62" /><circle cx="912" cy="410" r="34" /><circle cx="912" cy="410" r="8" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a}>
            <line x1="352" y1="410" x2={352 + 34 * Math.cos((a * Math.PI) / 180)} y2={410 + 34 * Math.sin((a * Math.PI) / 180)} />
            <line x1="912" y1="410" x2={912 + 34 * Math.cos((a * Math.PI) / 180)} y2={410 + 34 * Math.sin((a * Math.PI) / 180)} />
          </g>
        ))}
        {/* gear + road */}
        <circle cx="1050" cy="120" r="54" /><circle cx="1050" cy="120" r="22" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={1050 + 54 * Math.cos(a)} y1={120 + 54 * Math.sin(a)} x2={1050 + 72 * Math.cos(a)} y2={120 + 72 * Math.sin(a)} />;
        })}
        <path d="M40 478 H1160" strokeDasharray="36 24" />
        <path d="M40 500 H1160" opacity="0.6" />
      </g>
    </svg>
  );
}
