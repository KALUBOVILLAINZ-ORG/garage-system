'use client';
import { useEffect, useState } from 'react';
import styles from './brand-loader.module.css';

/** Brand loading sequence, played on every full page load.
 *
 * 1. KALUBOVILLAINZ is rendered by the server, so it is on screen
 *    immediately and waits there while the page loads (subtle
 *    progress shimmer underneath).
 * 2. Once the window load event has fired (hydration is already
 *    done, because this effect is running) and the word has been
 *    readable for a minimum hold, it contracts to KV while
 *    AUTO CARE reveals inline after it — same line, same font,
 *    weight, size and colour: "KV AUTO CARE".
 * 3. The finished frame holds for 0.5s, then the overlay fades
 *    and the page opens.
 *
 * A maximum cap guarantees the loader can never get stuck on a
 * slow asset. Reduced motion gets a brief static KV AUTO CARE.
 * No session/storage skip: every full load plays the sequence. */
const WORD = 'KALUBOVILLAINZ';
const MIN_HOLD_MS = 650;
const MAX_WAIT_MS = 4000;
const MORPH_MS = 1120;
const FINAL_HOLD_MS = 500;
const LEAVE_MS = 360;
const REDUCED_HOLD_MS = 550;

type Phase = 'wait' | 'morph' | 'hold' | 'leave' | 'done';

export function BrandLoader() {
  const [phase, setPhase] = useState<Phase>('wait');

  useEffect(() => {
    // Static reduced-motion presentation is handled by CSS media
    // query from first paint; JS only shortens the hold.
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    const timers: ReturnType<typeof setTimeout>[] = [];
    let morphStarted = false;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const finish = () => {
      // Animation fully finished: hold the final frame 0.5s
      // before fading out to show the page.
      setPhase('hold');
      timers.push(setTimeout(() => {
        setPhase('leave');
        timers.push(setTimeout(() => setPhase('done'), LEAVE_MS));
      }, FINAL_HOLD_MS));
    };
    const morph = () => {
      if (morphStarted) return;
      morphStarted = true;
      if (isReduced) {
        timers.push(setTimeout(finish, REDUCED_HOLD_MS));
        return;
      }
      setPhase('morph');
      timers.push(setTimeout(finish, MORPH_MS));
    };
    const morphWhenReadable = () => {
      const elapsed = performance.now() - started;
      timers.push(setTimeout(morph, Math.max(0, MIN_HOLD_MS - elapsed)));
    };

    if (document.readyState === 'complete') {
      morphWhenReadable();
    } else {
      window.addEventListener('load', morphWhenReadable, { once: true });
      // Never stuck: morph anyway if an asset hangs.
      timers.push(setTimeout(morph, MAX_WAIT_MS));
    }

    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('load', morphWhenReadable);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (phase === 'leave' || phase === 'done') {
      document.body.style.overflow = '';
    }
  }, [phase]);

  if (phase === 'done') return null;
  return (
    <div
      className={`${styles.wrap} ${styles[phase]}`}
      data-loader-phase={phase}
      role="status"
      aria-label="Loading KV Auto Care"
    >
      <div className={styles.stage} aria-hidden="true">
        <span className={styles.line}>
          {WORD.split('').map((ch, i) => {
            const keep = ch === 'K' || ch === 'V';
            return (
              <span
                key={i}
                className={keep ? styles.keep : styles.mid}
                style={{ animationDelay: keep ? '0ms' : `${90 + i * 22}ms` }}
              >
                {ch}
              </span>
            );
          })}
          <span className={styles.autoCare}>AUTO CARE</span>
        </span>
      </div>
      <div className={styles.track} aria-hidden="true"><span className={styles.bar} /></div>
    </div>
  );
}
