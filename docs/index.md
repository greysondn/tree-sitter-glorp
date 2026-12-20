---
description: A tree-sitter grammar for Glorp.
---

# tree-sitter-glorp

A [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for Glorp, a language for editing and recompiling the code of classic games. It comes with a Python package, `tree_sitter_glorp`, and a highlight query.

## What it is for

A tree-sitter grammar turns source text into a syntax tree that other tools can read. The first intended reader is the API plugin of [mkdocs-lab-lattice](https://greysondn.github.io/mkdocs-lab-lattice/), so that doc comments in `.glorp` files can become API pages. The plugin reads Python today. A file in any other language is not documented incorrectly. It is not documented.

## Names

| Thing | Name |
| --- | --- |
| Package and repository | `tree-sitter-glorp` |
| Python module | `tree_sitter_glorp` |
| Grammar | `glorp` |
| Scope | `source.glorp` |

It is not on PyPI.

## Where to go

- [How](how/index.md): use it from Python, or change it.
- [Reference](reference/index.md): the nodes of the tree.
- [Why](why/index.md): why it exists beside Glorp's own parser.
