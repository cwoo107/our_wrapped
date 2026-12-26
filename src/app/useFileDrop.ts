import { useEffect, useRef, useState } from 'react';

/** Accept a file dropped anywhere on the page. Returns true while one is being dragged over it. */
export function useFileDrop(onFile: (f: File) => void): boolean {
  const [over, setOver] = useState(false);
  const cb = useRef(onFile);
  cb.current = onFile;
  useEffect(() => {
    let depth = 0;
    const hasFile = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth++;
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (hasFile(e) && --depth <= 0) {
        depth = 0;
        setOver(false);
      }
    };
    const overIt = (e: DragEvent) => {
      if (hasFile(e)) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      const f = e.dataTransfer!.files[0];
      if (f) cb.current(f);
    };
    addEventListener('dragenter', enter);
    addEventListener('dragleave', leave);
    addEventListener('dragover', overIt);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragenter', enter);
      removeEventListener('dragleave', leave);
      removeEventListener('dragover', overIt);
      removeEventListener('drop', drop);
    };
  }, []);
  return over;
}
