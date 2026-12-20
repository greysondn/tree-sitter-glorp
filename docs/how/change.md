---
description: Edit the grammar, regenerate the parser and check it against Glorp's.
---

# Change the grammar

You need Node.js and a C compiler.

```powershell
npm install
```

The grammar is `grammar.js`. The layout tokens (the end of a line, and the start and end of an indented block) are in `src/scanner.c`, because indentation is not something a tree-sitter grammar can describe.

## Regenerate and test

`src/parser.c` is generated from `grammar.js` and is committed. After any change:

```powershell
npx tree-sitter generate
```

```powershell
npx tree-sitter test
```

The tests are in `test/corpus` (trees) and `test/highlight` (the highlight query).

## Compare with Glorp

This needs the `glorp` repository. From a virtual environment:

```powershell
pip install -e ".[core]" ruamel.yaml
```

```powershell
python tools/compare_with_glorp.py --glorp ../glorp
```

It reads every `.glorp` file in that repository, and every string in its tests that Glorp's parser accepts, with both kinds of line ending. Each has to parse without error, with every line in the block Glorp puts it in. It exits with 1 if one does not.

Run it when Glorp's lexer or parser changes. Nothing else will tell you the two have drifted apart.
