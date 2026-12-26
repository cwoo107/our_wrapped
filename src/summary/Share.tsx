import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Grain, KineticText, Label, plain, themeStyle, useSize } from '../kit';
import { encodeShare, type Wrapped } from '../lib';
import { widthEm } from '../kit/fitTitle';
import { canShareFiles, copyText, download, loadRenderer, POSTER, renderPoster } from './exportPoster';
import { LibraryPoster } from './LibraryPoster';
import { NumbersPoster, posterBooks, ShelfPoster } from './Posters';
import s from './Share.module.css';

const POSTERS = [
  { id: 'numbers', name: 'The numbers', Poster: NumbersPoster },
  { id: 'top-shelf', name: 'The shelf', Poster: ShelfPoster },
  { id: 'library-card', name: 'The library card', Poster: LibraryPoster },
];
const spring = { type: 'spring', stiffness: 260, damping: 26 } as const;

type Status = { kind: 'idle' | 'busy' | 'note' | 'error'; text?: string };

export interface ShareProps {
  w: Wrapped;
  own: boolean;
  onReplay(): void;
  onRestart(): void;
}

export function Share({ w, own, onReplay, onRestart }: ShareProps) {
  const [sel, setSel] = useState(0);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [stage, size] = useSize<HTMLDivElement>();
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const files = useRef<Record<string, File>>({});
  const swipe = useRef<number | null>(null);
  const shareable = useMemo(() => matchMedia('(pointer: coarse)').matches && canShareFiles(), []);
  const books = useMemo(() => posterBooks(w), [w]);

  useEffect(() => void (files.current = {}), [w]);
  useEffect(() => {
    const id = setTimeout(() => void loadRenderer().catch(() => undefined), 2500);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 4000);
    return () => clearTimeout(id);
  }, [copied]);

  const pick = (i: number) => {
    setSel((i + POSTERS.length) % POSTERS.length);
    setStatus({ kind: 'idle' });
  };

  const make = async (): Promise<File> => {
    const { id } = POSTERS[sel];
    if (!files.current[id]) {
      const blob = await renderPoster(nodes.current[sel]!, books);
      const who = w.name.normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'reader';
      files.current[id] = new File([blob], `${who}-${w.year}-${id}.png`, { type: 'image/png' });
    }
    return files.current[id];
  };

  const run = async (how: 'save' | 'share') => {
    if (status.kind === 'busy') return;
    setStatus({ kind: 'busy', text: 'Printing your poster.' });
    try {
      const file = await make();
      if (how === 'share') {
        try {
          await navigator.share({ files: [file] });
          return setStatus({ kind: 'idle' });
        } catch (e) {
          const name = e instanceof DOMException ? e.name : '';
          if (name === 'AbortError') return setStatus({ kind: 'idle' });
          // The tap expired while the image was printing. It is ready now, so a second tap is instant.
          if (name === 'NotAllowedError') return setStatus({ kind: 'note', text: 'The poster is ready. Tap Share once more.' });
        }
      }
      download(file, file.name);
      setStatus({ kind: 'note', text: `Saved as ${file.name}.` });
    } catch {
      setStatus({ kind: 'error', text: 'The poster would not print in this browser. A screenshot of it works too.' });
    }
  };

  const copy = async () => {
    const url = `${location.origin}${location.pathname}#w=${encodeShare(w)}`;
    const ok = await copyText(url);
    setCopied(ok);
    setLink(ok ? null : url);
  };

  const scale = size.h ? Math.min(size.h / POSTER.h, (size.w * 0.86) / POSTER.w) : 0;
  const pw = POSTER.w * scale;
  const busy = status.kind === 'busy';
  const headline = own ? `${plain(w.name)},\nthat was\n*${w.year}.*` : `${plain(w.name)}’s\n*${w.year}.*`;
  const first = `${w.name}${own ? ',' : '’s'}`;
  // Percent of the text column at which the longest line fits.
  const headSize = Math.min((100 / widthEm(first)) * 0.92, own ? 25.5 : 27);

  const save = <Button size="l" variant={shareable || !own ? 'outline' : 'solid'} onClick={() => void run('save')} disabled={busy}>{busy && !shareable ? 'Printing' : 'Save image'}</Button>;
  return (
    <section className={`${s.share} themed`} style={themeStyle({ bg: 'var(--marigold)', fg: 'var(--ink)', accent: 'var(--tomato)', accent2: 'var(--cobalt)' })}>
      <header className={s.top}>
        <Label>Reading Wrapped</Label>
        <button type="button" className={`t-label ${s.replay}`} onClick={onReplay}>Replay the story</button>
      </header>

      <div className={s.words}>
        <KineticText as="h1" className={`t-display ${s.headline}`} text={headline} by="letter" effect="rise" stagger={0.022} emphasis="italic" style={{ fontSize: `min(${headSize.toFixed(2)}cqw, 21svh)` }} />
        {own ? (
          <p className="t-body">Three posters, all yours. Pick one and put it where people can see it.</p>
        ) : (
          <div className={s.guest}>
            <p className="t-body">This is somebody else’s reading year. If you keep a Goodreads account, you have one of your own.</p>
            <Button size="l" onClick={onRestart}>Make your own</Button>
          </div>
        )}
      </div>

      <div
        ref={stage}
        className={s.stage}
        onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - (swipe.current ?? 0);
          if (Math.abs(d) > 40) pick(sel + (d < 0 ? 1 : -1));
        }}
      >
        {POSTERS.map(({ id, name, Poster }, i) => {
          const at = (i - sel + POSTERS.length) % POSTERS.length; // 0 front, 1 right, 2 left
          const front = at === 0;
          return (
            <motion.div
              key={id}
              className={s.print}
              style={{ width: pw, height: POSTER.h * scale, marginLeft: -pw / 2, zIndex: front ? 3 : 1 }}
              initial={false}
              animate={front ? { x: 0, y: 0, rotate: 0, scale: 1 } : { x: pw * (at === 1 ? 0.4 : -0.4), y: 0, rotate: at === 1 ? 7 : -7, scale: 0.86 }}
              transition={spring}
            >
              <div className={s.scaled} style={{ transform: `scale(${scale})` }} role="img" aria-label={`${name} poster`} aria-hidden={!front}>
                <div aria-hidden ref={(el) => void (nodes.current[i] = el)}>
                  <Poster w={w} />
                </div>
              </div>
              {!front && <button type="button" className={s.bring} tabIndex={-1} aria-label={`Show the poster: ${name}`} onClick={() => pick(i)} />}
            </motion.div>
          );
        })}
      </div>

      <div className={s.desk}>
        <div className={s.picker} role="group" aria-label="Choose a poster">
          {POSTERS.map((p, i) => (
            <button key={p.id} type="button" aria-pressed={i === sel} onClick={() => pick(i)}>{p.name}</button>
          ))}
        </div>
        <div className={s.actions}>
          {shareable && <Button size="l" variant={own ? 'solid' : 'outline'} onClick={() => void run('share')} disabled={busy}>{busy ? 'Printing' : 'Share'}</Button>}
          {save}
          <Button size="l" variant="outline" onClick={() => void copy()} className={copied ? s.copied : ''}>{copied ? 'Link copied' : 'Copy link'}</Button>
        </div>
        <p className={s.status} role="status">{copied ? 'Link copied. ' : ''}{status.text}</p>
        {link && (
          <label className={s.manual}>
            <span>The browser blocked the clipboard. Copy it from here:</span>
            <input readOnly value={link} onFocus={(e) => e.target.select()} autoFocus />
          </label>
        )}
        <p className={s.honest}>The link itself contains {own ? 'your' : `${w.name}’s`} book list and stats for {w.year}. Nothing is stored on a server.</p>
      </div>
      <Grain />
    </section>
  );
}
