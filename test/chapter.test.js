import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import helpers, { result } from 'yeoman-test';
import {
  captureLog,
  generator,
  read,
  readteractiveFolder,
  writeFiles,
} from './helpers.js';

const newChapter = { feature: 'Create a new chapter', book: 'my-book' };
const renameChapter = { feature: 'Rename a chapter identifier', book: 'my-book' };

function runChapter(answers, { fixture = readteractiveFolder } = {}) {
  const capture = captureLog();
  const context = helpers
    .run(generator('chapter'))
    .withAdapterOptions(capture.adapterOptions)
    .onTargetDirectory(fixture)
    .withAnswers(answers);
  return context.then(() => capture);
}

describe('readteractive:chapter', () => {
  describe('new chapter', () => {
    it('numbers the chapter after the last one', async () => {
      await runChapter({ ...newChapter, title: 'The River' });

      result.assertEqualsFileContent(
        'my-book/3-the-river/3-the-river.yml',
        'title: The River',
      );
      result.assertFileContent(
        'my-book/3-the-river/3-the-river.md',
        '![Peaceful Waterfall](3-the-river/image.jpg',
      );
      result.assertFile('my-book/3-the-river/image.jpg');
    });

    it('adds the order to an identifier without it', async () => {
      await runChapter({ ...newChapter, title: 'X', id: 'lake', order: true });

      result.assertFile('my-book/3-lake/3-lake.md');
    });

    it('keeps an identifier without order when asked', async () => {
      await runChapter({ ...newChapter, title: 'X', id: 'lake', order: false });

      result.assertFile('my-book/lake/lake.md');
      result.assertNoFile('my-book/3-lake/3-lake.md');
    });

    it('keeps the order given in the identifier', async () => {
      await runChapter({ ...newChapter, title: 'X', id: '7 Lake' });

      result.assertFile('my-book/7-lake/7-lake.md');
    });

    it('starts at 0 in a book without chapters', async () => {
      await runChapter(
        { ...newChapter, title: 'Prologue' },
        {
          fixture: (dir) =>
            writeFiles(dir, {
              makefile: '',
              'process_book.py': '',
              'my-book/_meta.yml': 'title: My Book\n',
            }),
        },
      );

      result.assertFile('my-book/0-prologue/0-prologue.md');
    });
  });

  describe('rename', () => {
    it('renames the chapter, keeping its order, and updates the links to it', async () => {
      const { output } = await runChapter({
        ...renameChapter,
        old: '1-forest',
        id: 'woods',
        order: true,
      });
      const book = path.join(result.cwd, 'my-book');

      assert.equal(fs.existsSync(path.join(book, '1-forest')), false);
      assert.equal(read(book, '1-woods/1-woods.md'), 'Trees.\n(Back -> [intro])\n');
      assert.equal(read(book, '1-woods/1-woods.yml'), 'title: Forest\n');
      assert.equal(
        read(book, '0-intro/0-intro.md'),
        'Start.\n(Go to the forest -> [woods])\n(Enter -> [2-cave])\n',
      );
      assert.equal(
        read(book, '2-cave/2-cave.md'),
        'Dark.\n(Nowhere -> [missing])\n(Out -> [woods])\n',
      );
      assert.match(output, /0-intro: "Go to the forest" -> forest woods/);
      assert.match(output, /2-cave: "Out" -> forest woods/);
    });

    it('does not rename to the name of another chapter', async () => {
      const { output } = await runChapter({
        ...renameChapter,
        old: '1-forest',
        id: '5-cave',
        order: false,
      });
      const book = path.join(result.cwd, 'my-book');

      assert.match(output, /Cannot rename: chapter "2-cave" already exists\./);
      assert.equal(fs.existsSync(path.join(book, '1-forest/1-forest.md')), true);
      assert.equal(fs.existsSync(path.join(book, '5-cave')), false);
    });

    it('tells when the book has no chapters to rename', async () => {
      const { output } = await runChapter(renameChapter, {
        fixture: (dir) =>
          writeFiles(dir, {
            makefile: '',
            'process_book.py': '',
            'my-book/_meta.yml': '',
          }),
      });

      assert.match(output, /This book has no chapters to rename\./);
    });
  });

  it('does nothing outside a Readteractive folder', async () => {
    const { output } = await runChapter(newChapter, { fixture: () => {} });

    assert.match(output, /You are not in Readteractive folder!/);
    assert.deepEqual(fs.readdirSync(result.cwd), []);
  });

  it('does nothing in a Readteractive folder without books', async () => {
    const { output } = await runChapter(newChapter, {
      fixture: (dir) => writeFiles(dir, { makefile: '', 'process_book.py': '' }),
    });

    assert.match(output, /There are no Readteractive books available in folder/);
  });
});
