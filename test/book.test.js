import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import helpers, { result } from 'yeoman-test';
import { generator } from './helpers.js';

const answers = {
  author: 'Ana',
  title: 'The Great Book',
  language: 'Spanish',
  description: 'A story',
};

describe('readteractive:book', () => {
  it('creates the book in a folder named as its identifier', async () => {
    await helpers.run(generator('book')).withAnswers(answers);

    result.assertEqualsFileContent(
      'the-great-book/_meta.yml',
      'title: The Great Book\nauthor: Ana\nlanguage: es\ncover-image: cover.png\ndescription: A story',
    );
    result.assertFile('the-great-book/cover.png');
  });

  it('uses the identifier given as kebab case', async () => {
    await helpers.run(generator('book')).withAnswers({ ...answers, id: 'My Custom ID' });

    result.assertFile(['my-custom-id/_meta.yml', 'my-custom-id/cover.png']);
  });

  it('creates the book in place when the folder is already named as its identifier', async () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'readteractive-'));
    await helpers
      .run(generator('book'))
      .inDir(path.join(parent, 'the-great-book'))
      .withAnswers(answers);

    result.assertFile(['_meta.yml', 'cover.png']);
    result.assertNoFile('the-great-book/_meta.yml');
  });

  it('suggests default answers', async () => {
    await helpers.run(generator('book')).withAnswers({});

    result.assertFileContent(
      'my-book/_meta.yml',
      /^title: My Book\nauthor: Author\nlanguage: en\n/,
    );
  });
});
