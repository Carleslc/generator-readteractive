import fs from 'node:fs';
import chalk from 'chalk';
import { kebabCase } from 'lodash-es';
import * as books from '../../utils/books.js';
import ReadteractiveGenerator from '../../utils/generator.js';
import { farewell } from '../../utils/messages.js';

export default class ChapterGenerator extends ReadteractiveGenerator {
  async prompting() {
    const availableBooks = this.availableBooks();
    if (!availableBooks) return;

    this.log('Ok, the story must continue.');

    this.bookpath = null;
    this.isRename = false;
    this.hasChapters = true;

    const setBookPath = (props) => {
      this.bookpath = this.destinationPath(props.book);
      this.destinationRoot(this.bookpath);
    };

    const newChapter = (props) => {
      this.isRename = props.feature === 'Rename a chapter identifier';
      return !this.isRename;
    };

    const orderNotSpecified = (props) => !books.orderSpecified(props.id).isOrderGiven;

    const idFilter = (id, oldId) => {
      id = kebabCase(id);
      const { isOrderGiven, idParts } = books.orderSpecified(id);

      const getOrder = () => {
        if (oldId && !isOrderGiven) {
          const orderOld = books.orderSpecified(oldId);
          if (orderOld.isOrderGiven) {
            return orderOld.idParts[0];
          }
        }

        return isOrderGiven ? idParts[0] : books.chapterOrder(this.bookpath);
      };

      if (isOrderGiven && idParts.length > 1) {
        id = idParts[1];
      }

      if (isOrderGiven && idParts.length === 1) {
        return id;
      }

      return getOrder() + '-' + id;
    };

    const defaultId = (props) => idFilter(this.isRename ? props.old : props.title);

    const setBookPathAndRename = (props) => {
      setBookPath(props);

      if (this.isRename) {
        this.hasChapters = books.listChapters(this.bookpath).length > 0;

        if (!this.hasChapters) {
          this.log(chalk.red('This book has no chapters to rename.'));
        }

        return this.hasChapters;
      }

      return false;
    };

    this.chapter = await this.prompt([
      {
        type: 'select',
        name: 'feature',
        message: 'Select an option',
        choices: ['Create a new chapter', 'Rename a chapter identifier'],
        default: 'Create a new chapter',
        store: true,
      },
      {
        type: 'select',
        name: 'book',
        message: 'To what book does the chapter belong?',
        choices: availableBooks,
        store: true,
      },
      {
        type: 'input',
        name: 'title',
        when: newChapter,
        message: 'What is the title of your chapter?',
        default: 'My Chapter',
      },
      {
        type: 'select',
        name: 'old',
        when: setBookPathAndRename,
        message: 'Select the chapter to rename',
        choices: () => books.listChapters(this.bookpath),
      },
      {
        type: 'input',
        name: 'id',
        when: () => !this.isRename || this.hasChapters,
        message: 'Set a chapter identifier',
        default: defaultId,
        filter: kebabCase,
      },
      {
        type: 'confirm',
        name: 'order',
        message:
          'You have not specified a chapter order, do you want to add it automatically?',
        when: (props) => (!this.isRename || this.hasChapters) && orderNotSpecified(props),
        default: true,
      },
    ]);

    if (this.chapter.order) {
      this.chapter.id = idFilter(this.chapter.id, this.chapter.old);
    }
  }

  writing() {
    if (!this.chapter?.id) return;

    if (this.isRename) {
      this.renameChapter();
    } else {
      this.createChapter();
    }
  }

  createChapter() {
    const { id, title } = this.chapter;

    this.log(
      chalk.yellow(
        `I'll automatically create your chapter inside folder ${this.destinationPath(id)}.`,
      ),
    );

    this.renderTemplate('chapter.yml', `${id}/${id}.yml`, { title });
    this.renderTemplate('chapter.md', `${id}/${id}.md`, { id });
    this.copyTemplate('image.jpg', `${id}/image.jpg`);
  }

  renameChapter() {
    const { old, id } = this.chapter;

    if (old === id) return;

    const bookPath = this.destinationRoot();
    const newName = books.withoutOrder(id);
    const conflict = books
      .listChapters(bookPath)
      .find((chapter) => chapter !== old && books.withoutOrder(chapter) === newName);

    if (conflict) {
      this.log(chalk.red(`Cannot rename: chapter "${conflict}" already exists.`));
      return;
    }

    fs.renameSync(this.destinationPath(old), this.destinationPath(id));
    fs.renameSync(
      this.destinationPath(id, `${old}.yml`),
      this.destinationPath(id, `${id}.yml`),
    );
    fs.renameSync(
      this.destinationPath(id, `${old}.md`),
      this.destinationPath(id, `${id}.md`),
    );

    const newReference = books.withoutOrder(id);
    const oldReference = books.withoutOrder(old);
    this.log(
      chalk.yellow(
        `I'll update links on your chapters pointing to ${oldReference}, now will reference to ${newReference}.`,
      ),
    );

    const lines = books
      .renameLinks(bookPath, old, id)
      .flatMap(({ chapter, texts }) =>
        texts.map(
          (text) =>
            chalk.blue(`  ${chapter}: `) +
            chalk.dim(`"${text}"`) +
            ' -> ' +
            chalk.red.strikethrough(oldReference) +
            ' ' +
            chalk.bold(newReference),
        ),
      );

    for (const line of lines) this.log(line);
    if (lines.length === 0) this.log(chalk.dim('  No links to update.'));
  }

  end() {
    this.log(farewell);
  }
}
