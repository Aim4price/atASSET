import { useEffect, useRef, useState } from 'react';
import styles from './home-opening.module.css';

// Each phrase occupies the original two subtitle rows. Reserve an empty row
// for shorter phrases so the wordmark, underline and logo stay still.
const messages = [
  { rows: ['Asset management software', 'built for South Africa.'], artwork: null },
  { rows: ['Build your digital', 'asset register.'], artwork: 'register' },
  { rows: ['Connect your accounting,', 'tracking and AI tools.'], artwork: 'integrations' },
  { rows: ['Share your asset records', 'with your business partners.'], artwork: 'share' },
  { rows: ['Colour in the details together.', ''], artwork: 'details' },
] as const;

export const openingArtworks = messages.flatMap(({ artwork }) => artwork ? [artwork] : []);
export const openingDescription = messages.map(({ rows }) => rows.join(' ').trim()).join(' ');

const typingSpeed = 45;
const readingTime = 1800;
const blankTime = 240;

// One extra tick between phrases clears the subtitle before typing resumes.
const messageStops = messages.reduce<number[]>((stops, { rows }) => {
  const previous = stops[stops.length - 1] ?? -1;
  stops.push(previous + 1 + rows[0].length + rows[1].length);
  return stops;
}, []);
// The last message gets its full reading time before the brand action appears.
export const openingLength = messageStops[messageStops.length - 1] + 1;
export const openingStops = [...messageStops, openingLength];

export function nextOpeningMessage(count: number, direction: -1 | 1) {
  if (direction === 1) return openingStops.findIndex(end => end > count);
  // Moving back selects the previous phrase, including while the current one types.
  const current = openingStops.findIndex(end => end >= count);
  return current - 1;
}

export function openingFrame(count: number) {
  let visible = count;
  for (const { rows, artwork } of messages) {
    const length = rows[0].length + rows[1].length;
    if (visible <= length) {
      const delay = visible === length ? readingTime : visible === 0 ? blankTime : typingSpeed;
      return { rows, artwork, visible, delay };
    }
    visible -= length + 1;
  }
  const { rows } = messages[messages.length - 1];
  return { rows, artwork: null, visible: rows.join('').length, delay: 0 };
}

const partners = [
  { name: 'Insurance', summary: 'See the cover and sum insured for each asset.', detail: 'Sum insured', icon: 'M12 3 20 6v5c0 5-3 8-8 11-5-3-8-6-8-11V6z M8.5 12l2.5 2.5 4.5-5', position: styles.insurance },
  { name: 'Finance', summary: 'See the finance agreement and outstanding balance.', detail: 'Outstanding balance', icon: 'M3 8l9-5 9 5v1H3z M5 19V12m5 7V12m4 7V12m5 7V12 M3 21h18', position: styles.finance },
  { name: 'Business & Suppliers', summary: 'See the parts and servicing recorded for each asset.', detail: 'Parts and servicing', icon: 'M14 5a6 6 0 0 0-7 7l-4 4a2.8 2.8 0 0 0 4 4l5-5a6 6 0 0 0 7-8l-3.5 3.5-3-3z', position: styles.suppliers },
  { name: 'Licence Renewal', summary: 'See which licences are due and when they expire.', detail: 'Expiry date', icon: 'M3 5h18v14H3z M6 9h7m-7 4h5 M18 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0z', position: styles.licence },
  { name: 'Accounting', summary: 'See the book value and accounting details for each asset.', detail: 'Book value', icon: 'M4 3h15v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z M7 3v14 M4 17h15 M10 7h6m-6 4h6', position: styles.accounting },
];

export default function HomePartnerViews({ focusHeading }: { focusHeading: boolean }) {
  const [selected, setSelected] = useState<string | null>(null);
  const description = selected === 'Owner overview'
    ? 'See your assets and the details your partners share in one register.'
    : partners.find(partner => partner.name === selected)?.summary
      ?? 'One asset register, with each partner’s expertise in one place.';
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus({ preventScroll: true });
  }, [focusHeading]);

  return (
    <div className={styles.opening} data-expanded="true">
      <div className={styles.copy}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.headline}>See your assets<br />through your<br /><em>partners’ eyes.</em></h2>
        <p className={styles.prompt} aria-live="polite">{description}</p>
      </div>

      <div className={styles.panel}>
        <svg className={styles.connections} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M42 48 C32 48 31 37 17 37 M58 48 C68 48 69 37 83 37 M42 54 C33 54 33 77 23 77 M58 54 C67 54 67 77 77 77" />
        </svg>
        <button type="button" className={styles.hub} aria-pressed={selected === 'Owner overview'} onClick={() => setSelected('Owner overview')}>
          <span className={styles.hubIcon} aria-hidden="true"><span className={styles.mark} /></span>
          <strong className={styles.caption}>Owner overview</strong>
        </button>

        <ul className={styles.partners} aria-label="Business partners">
          {partners.map(({ name, detail, icon, position }) => (
            <li key={name} className={position}>
              <button type="button" className={styles.option} aria-pressed={selected === name} onClick={() => setSelected(name)}>
                <span aria-hidden="true" className={styles.tile}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
                </span>
                <strong>{name}</strong>
                <span className={styles.detail}>{detail}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
