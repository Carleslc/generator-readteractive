import { fileURLToPath } from 'node:url';
import chalk from 'chalk';
import yosay from 'yosay';
import ReadteractiveGenerator from '../../utils/generator.js';

const FEATURES = {
  'Create a new book': 'book',
  'Create or rename a chapter': 'chapter',
  'Build a book': 'build',
  'Book graph': 'graph',
};

export default class AppGenerator extends ReadteractiveGenerator {
  async prompting() {
    this.log(yosay("Let's scaffold some " + chalk.red('Readteractive') + ' books!'));

    const { feature } = await this.prompt([
      {
        type: 'select',
        name: 'feature',
        message: 'What do you want to do?',
        choices: Object.keys(FEATURES),
        store: true,
      },
    ]);

    const subgenerator = FEATURES[feature] ?? 'graph';

    await this.composeWith(
      fileURLToPath(new URL(`../${subgenerator}/index.js`, import.meta.url)),
    );
  }
}
