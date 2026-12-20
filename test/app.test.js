import { describe, it } from 'node:test';
import helpers, { result } from 'yeoman-test';
import { generator, readteractiveFolder } from './helpers.js';

describe('readteractive:app', () => {
  it('composes with the book generator', async () => {
    await helpers.run(generator('app')).withAnswers({
      feature: 'Create a new book',
      title: 'The Great Book',
    });

    result.assertFile(['the-great-book/_meta.yml', 'the-great-book/cover.png']);
  });

  it('composes with the chapter generator', async () => {
    await helpers
      .run(generator('app'))
      .onTargetDirectory(readteractiveFolder)
      .withAnswers({
        feature: 'Create or rename a chapter',
        book: 'my-book',
        title: 'The River',
      });

    result.assertFile('my-book/3-the-river/3-the-river.md');
  });

  it('composes with the graph generator', async () => {
    await helpers
      .run(generator('app'))
      .onTargetDirectory(readteractiveFolder)
      .withAnswers({ feature: 'Book graph', book: 'my-book' });

    result.assertFile('my-book/graph.dot');
  });
});
