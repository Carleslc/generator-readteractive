import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import helpers, { result } from 'yeoman-test';
import {
  captureLog,
  generator,
  read,
  readteractiveFolder,
  withoutCommands,
} from './helpers.js';

function runBuild(answers) {
  const capture = captureLog();
  return helpers
    .run(generator('build'))
    .withAdapterOptions(capture.adapterOptions)
    .onTargetDirectory(readteractiveFolder)
    .withAnswers(answers)
    .then(() => capture);
}

describe('readteractive:build', () => {
  it('makes each format with its options', async () => {
    await runBuild({
      book: 'my-book',
      formats: ['html', 'pdf'],
      scroll: 'Keep all opened chapters available with scroll',
      printed: true,
      margin: '2cm',
    });

    assert.equal(
      read(result.cwd, 'make.log'),
      'html BOOK=my-book SCROLL=yes PRINTED= PDF_MARGIN=\n' +
        'pdf BOOK=my-book SCROLL= PRINTED=yes PDF_MARGIN=2cm\n',
    );
  });

  it('makes epub before mobi', async () => {
    const { output } = await runBuild({
      book: 'my-book',
      formats: ['mobi'],
      printed: false,
    });

    assert.match(output, /Mobi converts from epub format/);
    assert.equal(
      read(result.cwd, 'make.log'),
      'epub BOOK=my-book SCROLL= PRINTED=no PDF_MARGIN=\n' +
        'mobi BOOK=my-book SCROLL= PRINTED=no PDF_MARGIN=\n',
    );
  });

  it('builds html, pdf and epub by default', async () => {
    await runBuild({ book: 'my-book' });

    assert.match(
      read(result.cwd, 'make.log'),
      /^html .*\npdf .*PDF_MARGIN=3cm\nepub .*\n$/,
    );
  });

  it('tells when make is not installed', async () => {
    const { output } = await withoutCommands(() =>
      runBuild({ book: 'my-book', formats: ['html'] }),
    );

    assert.match(output, /Make is not available/);
  });
});
