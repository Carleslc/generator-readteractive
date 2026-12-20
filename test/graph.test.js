import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import helpers, { result } from 'yeoman-test';
import {
  captureLog,
  generator,
  readteractiveFolder,
  withoutCommands,
} from './helpers.js';

const DOT = `digraph "My Book" {
  rankdir=TB;
  node [shape=box, style="rounded,filled", fillcolor="#f0f0f0", fontname="Helvetica"];
  edge [color="#333333", fontname="Helvetica", fontsize=10];

  "0-intro" [label="Intro\\n(0-intro)"];
  "1-forest" [label="Forest\\n(1-forest)"];
  "2-cave" [label="The \\"Cave\\"\\n(2-cave)"];

  "0-intro" -> "1-forest" [label="Go to the forest"];
  "0-intro" -> "2-cave" [label="Enter"];
  "1-forest" -> "0-intro" [label="Back"];
  "2-cave" -> "1-forest" [label="Out"];
}`;

function runGraph() {
  const capture = captureLog();
  return helpers
    .run(generator('graph'))
    .withAdapterOptions(capture.adapterOptions)
    .onTargetDirectory(readteractiveFolder)
    .withAnswers({ book: 'my-book' })
    .then(() => capture);
}

describe('readteractive:graph', () => {
  it('writes the graph of the chapters and shows it', async () => {
    const { output } = await runGraph();

    result.assertEqualsFileContent('my-book/graph.dot', DOT);
    assert.match(output, /Book: My Book\nChapters: 3/);
    assert.match(
      output,
      / {2}Intro \(0-intro\)\n {4}-> Forest "Go to the forest" \(1-forest\)/,
    );
    assert.match(output, /Unresolved links:\n {2}2-cave -> \[missing\] \(not found\)/);
  });

  it('suggests installing Graphviz when dot is not available', async () => {
    const { output } = await withoutCommands(runGraph);

    result.assertFile('my-book/graph.dot');
    assert.match(output, /Install Graphviz to render the graph image/);
    assert.match(output, /dot -Tpng .*graph\.dot -o .*graph\.png/);
  });
});
