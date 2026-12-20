---
description: Glorp has a parser of its own, and this grammar reads the language again.
---

# Why a second parser

Glorp already has a lexer and parser, in `glorp.lexparse`. They define the language and they are what builds code.

They are written in Python, for Glorp. Editors and documentation tools that use tree-sitter cannot call them. They load a tree-sitter grammar, so the language has to be written down a second time in the form they load.

The cost is that the two can disagree. When they do, Glorp's parser is right and this grammar has a bug.

## What this grammar accepts that Glorp refuses

The grammar is meant to read everything Glorp reads. It does not try to refuse everything Glorp refuses, because a tool that shows or documents code is of little use if it gives up on a file over a rule of meaning. Some of what it lets through:

- a condition without its parentheses, such as `if a < 1:`;
- comparisons that chain, such as `a < b < c`;
- tabs as indentation;
- words Python reserves and Glorp does not use, such as `in` and `None`, as names;
- any decorator name, on anything that takes a decorator.

So a tree without errors means the text could be read. It does not mean the text is Glorp. Glorp will tell you that, at length.
