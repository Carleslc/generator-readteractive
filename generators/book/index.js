import path from 'node:path';
import chalk from 'chalk';
import ISO6391 from 'iso-639-1';
import { kebabCase } from 'lodash-es';
import ReadteractiveGenerator from '../../utils/generator.js';
import { farewell } from '../../utils/messages.js';

export default class BookGenerator extends ReadteractiveGenerator {
  async prompting() {
    this.log("Ok, let's create a new amazing book.");

    this.book = await this.prompt([
      {
        type: 'input',
        name: 'author',
        message: 'What is your name?',
        default: 'Author',
        store: true,
      },
      {
        type: 'input',
        name: 'title',
        message: 'What is the title of your book?',
        default: 'My Book',
      },
      {
        type: 'input',
        name: 'id',
        message: 'Set a book identifier',
        default: (answers) => kebabCase(answers.title),
        filter: kebabCase,
      },
      {
        type: 'select',
        name: 'language',
        message: 'Select the book language',
        choices: ISO6391.getAllNames(),
        default: 'English',
        store: true,
      },
      {
        type: 'input',
        name: 'description',
        message: 'Give a fancy description to your book',
        default: 'My description',
      },
    ]);
  }

  writing() {
    if (path.basename(this.destinationRoot()) !== this.book.id) {
      this.log(
        `I'll automatically create your book inside a folder named ${this.book.id}.`,
      );
      this.destinationRoot(this.destinationPath(this.book.id));
    }

    this.renderTemplate('_meta.yml', '_meta.yml', {
      title: this.book.title,
      author: this.book.author,
      language: ISO6391.getCode(this.book.language),
      description: this.book.description,
    });

    this.copyTemplate('cover.png', 'cover.png');
  }

  end() {
    this.log(
      chalk.blue(
        'If this is your first book remember to install Python 3, Make and Pandoc',
      ),
    );
    this.log(chalk.blue('Build with: ') + chalk.bold.blue('yo readteractive:build'));
    this.log(farewell);
  }
}
