import chalk from 'chalk';
import ReadteractiveGenerator from '../../utils/generator.js';
import { farewell } from '../../utils/messages.js';

const SCROLL_CHOICE = 'Keep all opened chapters available with scroll';

function validateMargin(margin) {
  if (!/^\d+(cm|in)$/.test(margin)) {
    return 'Incorrect format (digit followed by cm or in)';
  }

  return true;
}

function yesNo(bool) {
  return bool ? 'yes' : 'no';
}

const hasFormat = (format) => (props) => props.formats.includes(format);
const html = hasFormat('html');
const pdf = hasFormat('pdf');
const epub = hasFormat('epub');
const mobi = hasFormat('mobi');
const isPrintable = (props) => pdf(props) || epub(props) || mobi(props);

export default class BuildGenerator extends ReadteractiveGenerator {
  async prompting() {
    const availableBooks = this.availableBooks();
    if (!availableBooks) return;

    this.log(
      chalk.blue(
        'If this is your first book remember to have installed Python 3, Make and Pandoc and if you want to build Kindle MOBI e-books install Kindlegen too.\nCancel with Ctrl+C',
      ),
    );
    this.log("Ok, let's build your awesome book.");

    this.build = await this.prompt([
      {
        type: 'select',
        name: 'book',
        message: 'What book do you want to build?',
        choices: availableBooks,
        store: true,
      },
      {
        type: 'checkbox',
        name: 'formats',
        message: 'In which formats are you interested?',
        choices: ['html', 'pdf', 'epub', 'mobi'],
        default: ['html', 'pdf', 'epub'],
        store: true,
      },
      {
        type: 'select',
        name: 'scroll',
        when: html,
        message: 'Which showing chapters way do you prefer for HTML format?',
        choices: ['Show only the current chapter and hide others', SCROLL_CHOICE],
        store: true,
      },
      {
        type: 'confirm',
        name: 'printed',
        when: isPrintable,
        message: 'Will you print this book?',
        default: false,
      },
      {
        type: 'input',
        name: 'margin',
        when: pdf,
        message: 'How much margin do you want for PDF format?',
        default: '3cm',
        validate: validateMargin,
        store: true,
      },
    ]);

    if (mobi(this.build) && !epub(this.build)) {
      this.log(
        chalk.yellow("Mobi converts from epub format, so I'll build epub format first."),
      );
      this.build.formats.unshift('epub');
    }
  }

  /**
   * Arguments of `make` to build the book in a format.
   */
  makeArgs(format) {
    const args = [format];

    const append = (option, value, formats) => {
      if (value !== undefined && (formats === undefined || formats.includes(format))) {
        args.push(`${option}=${value}`);
      }
    };

    append('BOOK', this.build.book);
    append('SCROLL', yesNo(this.build.scroll === SCROLL_CHOICE), ['html']);
    append('PRINTED', yesNo(this.build.printed), ['pdf', 'epub', 'mobi']);
    append('PDF_MARGIN', this.build.margin, ['pdf']);

    return args;
  }

  async writing() {
    if (!this.build) return;

    for (const format of this.build.formats) {
      this.log(chalk.blue(`Building ${chalk.blue.bold(format)}`));

      // Spawned in the Readteractive folder (the destination root), with its output in the terminal
      const result = await this.spawn('make', this.makeArgs(format), {
        reject: false,
        stdio: 'inherit',
      });

      if (result.failed) {
        this.log(
          chalk.yellow(
            result.exitCode === undefined
              ? 'Make is not available, install it to build your book.'
              : 'Warnings or errors detected.',
          ),
        );
      }
    }
  }

  end() {
    this.log(farewell);
  }
}
