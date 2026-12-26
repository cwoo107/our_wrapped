import type { Archetype } from '../../lib';
import { ArchetypeEmblem, EMBLEM_IDS } from './ArchetypeEmblem';
import styles from './ArchetypeCard.module.css';

export interface ArchetypeCardProps {
  archetype: Archetype;
  name: string;
  year: number;
  /** Any CSS width. Height follows; see CARD_RATIO. */
  width: number | string;
}

/** Width over height. */
export const CARD_RATIO = 100 / 178;

/** What has been printed on the card so far, for the scene. The static card is ALL_PRINTED. */
export const ALL_PRINTED = 7;

/** "The Time Traveler" is set as a small "The Time" over a large "Traveler". */
function splitName(name: string): [string, string] {
  const at = name.lastIndexOf(' ');
  return at < 0 ? ['', name] : [name.slice(0, at), name.slice(at + 1)];
}

/**
 * The reader's library card. Self-contained and still: everything inside is sized from its own
 * width (cqw), with no animation, no ids and no external images, so it can sit on any field, be
 * repeated, and be exported with html-to-image.
 */
export function ArchetypeCard(props: ArchetypeCardProps) {
  return <CardFace {...props} />;
}

/**
 * The card with its ink applied in steps: 1 emblem, 2 name, 3 tagline and description, 4 to 6 the
 * three entries, 7 the streak. Without `printed` everything is there and nothing moves.
 */
export function CardFace({ archetype: a, name, year, width, printed }: ArchetypeCardProps & { printed?: number }) {
  const [lead, main] = splitName(a.name);
  const size = Math.min(22, 90 / [...main].reduce((w, ch) => w + (/[iltrf']/.test(ch) ? 0.42 : /[MWmwOC]/.test(ch) ? 0.82 : 0.585), 0));
  const ink = (step: number, kind: string) => (printed === undefined ? '' : printed >= step ? styles[kind] : styles.blank);
  return (
    <article className={styles.card} style={{ width }} aria-label={`Reader's card for ${name}, ${year}: ${a.name}`}>
      <div className={styles.inner}>
        <header className={styles.head}>
          <span>Reader’s card</span>
          <span className={styles.hole} />
          <span>No. {EMBLEM_IDS.indexOf(a.id) + 1} of {EMBLEM_IDS.length}</span>
        </header>
        <div className={styles.issued}>
          <span className={styles.field}>Name</span>
          <span className={styles.typed}>{name}</span>
          <span className={styles.field}>Year</span>
          <span className={styles.typed}>{year}</span>
        </div>
        <div className={styles.top}>
          <ArchetypeEmblem id={a.id} className={`${styles.emblem} ${ink(1, 'press')}`} />
          <div className={styles.aside}>
            <p className={`${styles.tagline} ${a.tagline.length > 34 ? styles.long : ''} ${ink(3, 'fade')}`}>{a.tagline}</p>
            <div className={styles.streakBox}>
              <p className={`${styles.streak} ${ink(7, 'stamp')}`}>
                {a.secondary ? <>with a streak of <b>{a.secondary.replace(/^The /, 'the ')}</b></> : <>no runner-up <b>Undiluted</b></>}
              </p>
            </div>
          </div>
        </div>
        <div className={styles.nameBox}>
          <h3 className={`${styles.name} ${ink(2, 'thud')}`}>
            {lead && <span className={styles.lead}>{lead} </span>}
            <span className={styles.main} style={{ fontSize: `${size.toFixed(2)}cqw` }}>{main}</span>
          </h3>
        </div>
        <p className={`${styles.description} ${ink(3, 'fade')}`}>{a.description}</p>
        <ul className={styles.grid}>
          {a.traits.slice(0, 3).map((t, i) => (
            <li key={i}>
              <span className={`${styles.entry} ${ink(4 + i, 'stamp')}`}>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
