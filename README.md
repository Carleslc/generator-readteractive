# Readteractive Generator

![CLI](https://img.shields.io/badge/CLI-readteractive--generator-blue.svg)

A yeoman generator for scaffolding [Readteractive](https://github.com/Carleslc/Readteractive/) interactive books.

We provide a _command line interface_ to easily generate your project doing **scaffolding**, so you do not need to remember the syntax of each file and you can just **focus on writing**.

The [Readteractive structure](https://github.com/Carleslc/Readteractive/#readteractive-structure) and files can be automatically generated using this CLI for your custom book.

It also provides a tool for **visualization** of your book with current chapters and the links between them, so you can have a general overview of the **narrative branches** of your book.

<p align="center"><img src="http://yeoman.io/static/yeoman-character-sticker.51cef7e007.png" ></p>

## Installation

First, install [Yeoman](http://yeoman.io) and generator-readteractive using [npm](https://www.npmjs.com/) (we assume you have pre-installed [node.js](https://nodejs.org/) 22.18 or newer).

```bash
npm install -g yo
npm install -g generator-readteractive
```

> The generator requires `yo` 5 or newer. If you have an older `yo`, update it with `npm install -g yo`.

Then run the wizard inside the [Readteractive](https://github.com/Carleslc/Readteractive/#readteractive-structure) folder and it will guide you:

```bash
yo readteractive
```

## Features

### Book scaffolding

Generate a new book.

```
yo readteractive:book
```

### Chapter scaffolding

Generate a new chapter or rename an existing chapter identifier (updating all links on all referenced chapters).

```
yo readteractive:chapter
```

### Build your book

Building your book is easier with a wizard.

```
yo readteractive:build
```

### Graph visualization

Shows a graph of your book with current chapters and the links between them.

```
yo readteractive:graph
```

This displays the narrative branches in the terminal and generates a [Graphviz](https://graphviz.org/) DOT file (`graph.dot`). If Graphviz is installed, it also renders a `graph.png` image automatically.

> That's all! Enjoy!

## Development

The generators are ES modules built with [yeoman-generator](https://github.com/yeoman/generator) and tested with [yeoman-test](https://github.com/yeoman/yeoman-test) and the Node.js test runner.

```bash
npm install
npm test
```

To try your local changes with `yo`, link the package with `npm link` and run `yo readteractive` inside a Readteractive folder.
