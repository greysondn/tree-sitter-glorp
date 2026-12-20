---
description: A tree-sitter grammar for Glorp.
---

# tree-sitter-glorp

A [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for Glorp, a language for editing and recompiling the code of classic games.

!!! warning "Not written yet"
    This repository holds its documentation site and no grammar. There is nothing to install.

## What it is for

A tree-sitter grammar turns source text into a syntax tree that other tools can read. The first intended reader is the API plugin of [mkdocs-lab-lattice](https://greysondn.github.io/mkdocs-lab-lattice/), so that doc comments in `.glorp` files can become API pages. The plugin reads Python today. A file in any other language is not documented incorrectly. It is not documented.

## Names

| Thing | Name |
| --- | --- |
| Package and repository | `tree-sitter-glorp` |
| Python module | `tree_sitter_glorp` |
| Grammar | `glorp` |

## Where to go

- [How](how/index.md): how to work on this repository.
- [Why](why/index.md): why it exists beside Glorp's own parser.
