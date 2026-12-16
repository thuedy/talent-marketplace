import { describe, expect, it } from 'vitest';
import { checkSourceFile } from '../projectSource';

describe('checkSourceFile', () => {
  it.each([
    [{ name: 'CV.PDF', type: '', size: 1000 }, 'pdf'],
    [{ name: 'notes.md', type: '', size: 1000 }, 'text'],
    [{ name: 'notes.txt', type: 'text/plain', size: 1000 }, 'text'],
  ])('accepts %o', (file, kind) => expect(checkSourceFile(file)).toEqual({ kind }));

  it('refuses a PDF over the upload limit', () => {
    expect(checkSourceFile({ name: 'cv.pdf', type: 'application/pdf', size: 3_000_000 })).toHaveProperty('problem');
  });

  it('refuses a Word file, with a way out', () => {
    expect(checkSourceFile({ name: 'cv.docx', type: 'application/vnd.openxmlformats', size: 100 })).toEqual({
      problem: 'cv.docx can’t be read here. Use a PDF, a text file, or paste the text.',
    });
  });
});
