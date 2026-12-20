import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

export const generator = (name) =>
  fileURLToPath(new URL(`../generators/${name}/index.js`, import.meta.url));

/**
 * A makefile that logs the targets made and their variables to make.log
 */
const MAKEFILE = ['html', 'pdf', 'epub', 'mobi']
  .map(
    (target) =>
      `${target}:\n\t@echo "${target} BOOK=$(BOOK) SCROLL=$(SCROLL) PRINTED=$(PRINTED) PDF_MARGIN=$(PDF_MARGIN)" >> make.log\n`,
  )
  .join('\n');

export function writeFiles(dir, files) {
  for (const [file, contents] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), contents);
  }
}

/**
 * A Readteractive folder with a book (my-book) of three linked chapters.
 */
export function readteractiveFolder(dir) {
  writeFiles(dir, {
    makefile: MAKEFILE,
    'process_book.py': '',
    'my-book/_meta.yml': 'title: My Book\nauthor: Ana\n',
    'my-book/0-intro/0-intro.yml': 'title: Intro\n',
    'my-book/0-intro/0-intro.md':
      'Start.\n(Go to the forest -> [forest])\n(Enter -> [2-cave])\n',
    'my-book/1-forest/1-forest.yml': 'title: Forest\n',
    'my-book/1-forest/1-forest.md': 'Trees.\n(Back -> [intro])\n',
    'my-book/2-cave/2-cave.yml': 'title: "The \\"Cave\\""\n',
    'my-book/2-cave/2-cave.md': 'Dark.\n(Nowhere -> [missing])\n(Out -> [1-forest])\n',
  });
}

export const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8');

/**
 * Runs `fn` with an empty PATH, to simulate that the commands the generators spawn
 * (make, dot) are not installed.
 */
export async function withoutCommands(fn) {
  const { PATH } = process.env;
  process.env.PATH = '';
  try {
    return await fn();
  } finally {
    process.env.PATH = PATH;
  }
}

/**
 * Options of the test adapter that keep what the generators log, without colors.
 * The test adapter logs with spies made by `spyFactory`, so these spies record the messages.
 */
export function captureLog() {
  const messages = [];
  const spyFactory =
    ({ returns } = {}) =>
    (...args) => {
      messages.push(args.join(' '));
      return returns;
    };
  return {
    adapterOptions: { spyFactory },
    get output() {
      return stripVTControlCharacters(messages.join('\n'));
    },
  };
}
