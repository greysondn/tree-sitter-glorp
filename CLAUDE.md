# tree-sitter-glorp

The tree-sitter grammar for Glorp. Glorp itself is in the `glorp` repo,
checked out beside this one. Its lexer and parser (`src/glorp/lexparse`) are
what the language is. Where this grammar disagrees with them, the grammar is
wrong.

The standards are imported from the standards repo (`claude_standards`,
checked out beside this repo). Change them there, not here (ask the author
first).

@../claude_standards/coding-standards/CLAUDE.md
@../claude_standards/coding-standards/code-style.md
@../claude_standards/coding-standards/glorp.md
@../claude_standards/coding-standards/javascript.md
@../claude_standards/coding-standards/python.md
@../claude_standards/documentation/tone.md

## Documentation

The documentation site (`docs/` and `mkdocs.yaml`) is the only documentation.
`README.md` points at it. When you change the grammar, change its page in the
same commit.

## Glorp's rules

No game data: tests and examples use made-up code. See "The legal line" in
glorp's `docs/design.md`.
