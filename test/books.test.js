import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import * as books from '../utils/books.js';
import { read, readteractiveFolder } from './helpers.js';

function tmpReadteractive() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readteractive-'));
  readteractiveFolder(dir);
  return dir;
}

describe('books', () => {
  it('splits the order of a chapter identifier', () => {
    assert.deepEqual(books.orderSpecified('3-the-river'), {
      isOrderGiven: true,
      idParts: ['3', 'the-river'],
    });
    assert.deepEqual(books.orderSpecified('The River'), {
      isOrderGiven: false,
      idParts: ['the-river'],
    });
    assert.equal(books.withoutOrder('3-the-river'), 'the-river');
    assert.equal(books.withoutOrder('river'), 'river');
  });

  it('lists the books and chapters of a Readteractive folder', () => {
    const dir = tmpReadteractive();
    const book = path.join(dir, 'my-book');

    assert.equal(books.isReadteractive(dir), true);
    assert.equal(books.isReadteractive(book), false);
    assert.deepEqual(books.list(dir), ['my-book']);
    assert.deepEqual(books.listChapters(book), ['0-intro', '1-forest', '2-cave']);
    assert.equal(books.chapterOrder(book), 3);
  });

  it('updates the links to a renamed chapter', () => {
    const book = path.join(tmpReadteractive(), 'my-book');

    const results = books.renameLinks(book, '2-cave', '2-grotto');

    assert.deepEqual(results, [{ chapter: '0-intro', texts: ['Enter'] }]);
    assert.equal(
      read(book, '0-intro/0-intro.md'),
      'Start.\n(Go to the forest -> [forest])\n(Enter -> [grotto])\n',
    );
  });
});
