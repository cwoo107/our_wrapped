import { describe, expect, it } from 'vitest';
import { BUNDLED_COVERS } from './bundledCovers';
import { coverUrls } from './index';

const files = Object.keys(import.meta.glob('../../public/covers/*.jpg')).map((p) => p.split('/').pop()!.replace('.jpg', ''));

describe('bundled covers', () => {
  it('lists exactly the files that ship', () => {
    expect([...BUNDLED_COVERS].sort()).toEqual(files.sort());
  });
  it('come first, by ISBN-13 or ISBN-10', () => {
    expect(coverUrls({ isbn: '9780802161543', coverId: 5 })[0]).toBe('/covers/9780802161543.jpg');
    expect(coverUrls({ isbn: '0802161545', coverId: null })[0]).toBe('/covers/9780802161543.jpg');
  });
  it('leave other books alone', () => {
    expect(coverUrls({ isbn: '9780765326355', coverId: null })).toEqual(['https://covers.openlibrary.org/b/isbn/9780765326355-M.jpg?default=false']);
  });
});
