import Generator from 'yeoman-generator';
import chalk from 'chalk';
import * as books from './books.js';

/**
 * Base class of the Readteractive generators.
 */
export default class ReadteractiveGenerator extends Generator {
  constructor(args, options, features) {
    super(args, options, {
      // Only the methods named as a priority (prompting, writing, end...) are tasks,
      // so the generators can have helper methods
      tasksMatchingPriority: true,
      // Templates read only their data, as will be the default of the next yeoman-generator major
      templateContext: 'throw',
      ...features,
    });
  }

  /**
   * Books of the Readteractive folder at the destination root.
   *
   * @returns {string[] | undefined} the books, or undefined (after logging why) when
   * the destination is not a Readteractive folder or it has no books.
   */
  availableBooks() {
    const root = this.destinationRoot();

    if (!books.isReadteractive(root)) {
      this.log(chalk.red('You are not in Readteractive folder!'));
      return undefined;
    }

    const availableBooks = books.list(root);

    if (availableBooks.length === 0) {
      this.log(
        chalk.red(`There are no Readteractive books available in folder ${root}!`),
      );
      return undefined;
    }

    return availableBooks;
  }
}
