---
description: Glorp has a parser of its own, and this grammar reads the language again.
---

# Why a second parser

Glorp already has a lexer and parser, in `glorp.lexparse`. They define the language and they are what builds code.

They are written in Python, for Glorp. Editors and documentation tools that use tree-sitter cannot call them. They load a tree-sitter grammar, so the language has to be written down a second time in the form they load.

The cost is that the two can disagree. When they do, Glorp's parser is right and this grammar has a bug.
