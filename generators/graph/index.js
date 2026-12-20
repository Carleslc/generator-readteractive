import fs from 'node:fs';
import { join } from 'node:path';
import chalk from 'chalk';
import * as books from '../../utils/books.js';
import ReadteractiveGenerator from '../../utils/generator.js';
import { farewell } from '../../utils/messages.js';
import { readYaml } from '../../utils/yaml.js';

function extractLinks(bookpath, chapterId) {
  const mdPath = join(bookpath, chapterId, `${chapterId}.md`);
  try {
    const content = fs.readFileSync(mdPath, 'utf8');
    const links = [];
    // Matches Readteractive link syntax: (Text -> [chapter-id])
    const regex = /\(\s*([^)]*?)\s*->\s*\[\s*([^\]]*?)\s*\]\s*\)/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const text = match[1].trim();
      const target = match[2].trim();
      if (target) {
        links.push({ text, target });
      }
    }

    return links;
  } catch {
    return [];
  }
}

function resolveLink(link, chapters) {
  if (chapters.includes(link)) return link;
  const normalizedLink = books.withoutOrder(link);
  for (const chapter of chapters) {
    if (books.withoutOrder(chapter) === normalizedLink) return chapter;
  }

  return null;
}

function escapeLabel(str) {
  return str.replace(/"/g, '\\"');
}

function generateDotGraph({
  bookTitle,
  chapters,
  chapterTitles,
  chapterLinks,
  linkLabels,
}) {
  const lines = [];
  lines.push(`digraph "${escapeLabel(bookTitle)}" {`);
  lines.push('  rankdir=TB;');
  lines.push(
    '  node [shape=box, style="rounded,filled", fillcolor="#f0f0f0",' +
      ' fontname="Helvetica"];',
  );
  lines.push('  edge [color="#333333", fontname="Helvetica", fontsize=10];');
  lines.push('');

  for (const chapter of chapters) {
    const title = chapterTitles[chapter] || chapter;
    const label = `${escapeLabel(title)}\\n(${escapeLabel(chapter)})`;
    lines.push(`  "${escapeLabel(chapter)}" [label="${label}"];`);
  }

  lines.push('');

  for (const chapter of chapters) {
    const links = chapterLinks[chapter] || [];
    for (const link of links) {
      const texts = linkLabels[chapter] && linkLabels[chapter][link];
      const attrs =
        texts && texts.length > 0 ? ` [label="${escapeLabel(texts.join('\\n'))}"]` : '';
      lines.push(`  "${escapeLabel(chapter)}" -> "${escapeLabel(link)}"${attrs};`);
    }
  }

  lines.push('}');
  return lines.join('\n');
}

export default class GraphGenerator extends ReadteractiveGenerator {
  async prompting() {
    const availableBooks = this.availableBooks();
    if (!availableBooks) return;

    this.log("Ok, let's visualize the narrative branches graph.");

    this.graph = await this.prompt([
      {
        type: 'select',
        name: 'book',
        message: 'To what book does the chapter belong?',
        choices: availableBooks,
        store: true,
      },
    ]);
  }

  writing() {
    if (!this.graph) return;

    const bookpath = this.destinationPath(this.graph.book);
    const chapters = books.listChapters(bookpath);

    if (chapters.length === 0) {
      this.log(chalk.yellow('This book has no chapters yet.'));
      return;
    }

    // Sort chapters by order number
    chapters.sort((a, b) => {
      const orderA = books.orderSpecified(a);
      const orderB = books.orderSpecified(b);
      const numA = orderA.isOrderGiven ? parseInt(orderA.idParts[0], 10) : Infinity;
      const numB = orderB.isOrderGiven ? parseInt(orderB.idParts[0], 10) : Infinity;
      return numA - numB;
    });

    const meta = readYaml(join(bookpath, '_meta.yml'));
    const bookTitle = (meta && meta.title) || this.graph.book;

    const chapterTitles = {};
    const chapterLinks = {};
    const linkLabels = {};
    const unresolvedLinks = {};

    for (const chapter of chapters) {
      const chapterMeta = readYaml(join(bookpath, chapter, `${chapter}.yml`));
      chapterTitles[chapter] = (chapterMeta && chapterMeta.title) || chapter;

      const rawLinks = extractLinks(bookpath, chapter);
      const resolved = [];
      const labels = {};
      const unresolved = [];

      for (const link of rawLinks) {
        const target = resolveLink(link.target, chapters);
        if (target) {
          if (!labels[target]) {
            labels[target] = [];
            resolved.push(target);
          }

          labels[target].push(link.text);
        } else {
          unresolved.push(link.target);
        }
      }

      chapterLinks[chapter] = resolved;
      linkLabels[chapter] = labels;
      if (unresolved.length > 0) {
        unresolvedLinks[chapter] = [...new Set(unresolved)];
      }
    }

    // Display text representation
    this.log(chalk.blue.bold(`\nBook: ${bookTitle}`));
    this.log(chalk.blue(`Chapters: ${chapters.length}\n`));

    for (const chapter of chapters) {
      const title = chapterTitles[chapter];
      const links = chapterLinks[chapter];
      this.log(chalk.yellow(`  ${title}`) + chalk.dim(` (${chapter})`));
      if (links.length > 0) {
        for (const link of links) {
          const texts = linkLabels[chapter][link];
          const textInfo = texts.length > 0 ? chalk.dim(` "${texts.join('", "')}"`) : '';
          this.log(
            chalk.green(`    -> ${chapterTitles[link]}`) +
              textInfo +
              chalk.dim(` (${link})`),
          );
        }
      } else {
        this.log(chalk.dim('    (no links)'));
      }
    }

    // Show unresolved links
    const unresolvedChapters = Object.keys(unresolvedLinks);
    if (unresolvedChapters.length > 0) {
      this.log(chalk.red.bold('\nUnresolved links:'));
      for (const chapter of unresolvedChapters) {
        for (const link of unresolvedLinks[chapter]) {
          this.log(chalk.red(`  ${chapter} -> [${link}] (not found)`));
        }
      }
    }

    // Generate DOT file
    const dot = generateDotGraph({
      bookTitle,
      chapters,
      chapterTitles,
      chapterLinks,
      linkLabels,
    });
    const dotPath = join(bookpath, 'graph.dot');
    this.fs.write(dotPath, dot);
    this.log(chalk.blue(`\nGraph DOT file: ${dotPath}`));

    this.dotPath = dotPath;
    this.bookpath = bookpath;
  }

  async end() {
    if (!this.graph || !this.dotPath) {
      this.log(farewell);
      return;
    }

    const { dotPath } = this;
    const pngPath = join(this.bookpath, 'graph.png');
    const renderHint = chalk.blue(
      `You can render the DOT file manually:\n  dot -Tpng ${dotPath} -o ${pngPath}`,
    );

    const result = await this.spawn('dot', ['-Tpng', dotPath, '-o', pngPath], {
      reject: false,
    });

    if (!result.failed) {
      this.log(chalk.green(`Graph image rendered: ${pngPath}`));
    } else if (result.exitCode === undefined) {
      // Graphviz is not installed
      this.log(
        chalk.yellow(
          '\nInstall Graphviz to render the graph image: ' +
            'https://graphviz.org/download/',
        ),
      );
      this.log(renderHint);
    } else {
      this.log(chalk.yellow('Failed to render graph image.'));
      this.log(renderHint);
    }

    this.log(farewell);
  }
}
