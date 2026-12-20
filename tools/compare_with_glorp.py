"""
Hold this grammar up against glorp's own parser.

Every .glorp file of the glorp repository, and every piece of text in its
tests that glorp's parser takes, has to parse here with no error, with each line in the block glorp puts
it in. Text that
glorp refuses and this grammar takes is only counted, as most of what glorp
refuses is a matter of meaning.

Run it from the repository's folder, after installing the grammar:

    python tools/compare_with_glorp.py --glorp ../glorp
"""

from pathlib import Path
from tree_sitter import Language
from tree_sitter import Node
from tree_sitter import Parser

import argparse
import ast
import sys
import textwrap

import tree_sitter_glorp

NAMESPACE = "compare"
"""
The namespace glorp's parser is told the text is in.
"""

PROCESSOR = "65816"
"""
The processor glorp's parser is told "asm" is.
"""


BODIES = ["function_body", "class_body", "block", "case_clause"]
"""
The nodes that hold what is indented one level further.
"""


def glorp_depths(source:str) -> dict[int, int]:
    """
    Find how deep in blocks glorp's lexer puts each line.

    Args:
        source: the text, which glorp takes

    Returns:
        the depth of each line that starts a statement, by line from 0
    """
    from glorp.lexparse.lexer import Lexer
    from glorp.lexparse.token import TokenType

    ret:dict[int, int] = {}
    depth:int = 0
    starts_line:bool = True

    for token in Lexer().tokenize(source):
        if (token.type == TokenType.INDENT):
            depth += 1
        elif (token.type == TokenType.DEDENT):
            depth -= 1
        elif (token.type == TokenType.NEWLINE):
            starts_line = True
        elif ((starts_line) and (token.type != TokenType.EOF)):
            ret[token.line - 1] = depth
            starts_line = False
        else:
            # The rest of a line is as deep as its start.
            pass

    return ret


def tree_depths(root:Node) -> dict[int, int]:
    """
    Find how deep in blocks this grammar puts each line.

    Args:
        root: the tree's root

    Returns:
        the depth of each line's first token, by line from 0
    """
    ret:dict[int, int] = {}
    pending:list[tuple[Node, int]] = [(root, 0)]

    # The nodes come off in the order of the text.
    while (len(pending) > 0):
        node, depth = pending.pop()

        if (node.type in BODIES):
            # The colon that opens a body is still on the header's line.
            depth += 1

        if ((node.child_count == 0) and (node.type != "comment")):
            ret.setdefault(node.start_point.row, depth)

        for child in reversed(node.children):
            pending.append((child, depth))

    return ret


def fault(parser:Parser, source:str) -> str:
    """
    Say what is wrong with how this grammar reads a text glorp takes.

    Args:
        parser: this grammar's parser
        source: the text

    Returns:
        what is wrong, or an empty string
    """
    ret:str = ""
    root = parser.parse(source.encode()).root_node

    if (root.has_error):
        ret = "does not parse"
    else:
        found = tree_depths(root)
        wrong = [
            line + 1
            for line, depth in glorp_depths(source).items()
            if (found.get(line) != depth)
        ]

        if (len(wrong) > 0):
            ret = f"lines {wrong[:5]} are in the wrong block"

    return ret


def windows_lines(source:str) -> str:
    """
    End every line of a text the way Windows does.

    Args:
        source: the text, with either line ending

    Returns:
        the text with CRLF line endings
    """
    ret:str = source.replace("\r\n", "\n").replace("\n", "\r\n")

    return ret


def glorp_takes(source:str) -> bool:
    """
    Say whether glorp's own lexer and parser accept a text.

    Args:
        source: the text

    Returns:
        whether they do
    """
    from glorp.lexparse.lexer import Lexer
    from glorp.lexparse.parser import Parser as GlorpParser

    ret:bool = True

    # Refusing is by raising, and the class of it varies.
    try:
        GlorpParser().parse(
            Lexer().tokenize(source),
            namespace=NAMESPACE,
            main_isa=PROCESSOR,
        )
    except Exception:
        ret = False

    return ret


def test_strings(folder:Path) -> list[tuple[str, str]]:
    """
    Gather the pieces of glorp text written in the strings of the tests.

    Args:
        folder: the tests' folder

    Returns:
        each piece, with where it was found
    """
    ret:list[tuple[str, str]] = []

    for path in sorted(folder.rglob("*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"))

        for node in ast.walk(tree):
            if (
                (isinstance(node, ast.Constant)) and
                (isinstance(node.value, str)) and
                ("\n" in node.value)
            ):
                ret.append((
                    textwrap.dedent(node.value),
                    f"{path.name}:{node.lineno}",
                ))

    return ret


def main() -> int:
    """
    Compare the two parsers and report where this grammar falls short.

    Returns:
        0 when everything glorp takes parses here, else 1
    """
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("--glorp", type=Path, required=True)
    arguments.add_argument(
        "--also",
        type=Path,
        nargs="*",
        default=[],
        help="more .glorp files that have to parse",
    )
    options = arguments.parse_args()

    sys.path.insert(0, str(options.glorp / "src"))
    parser = Parser(Language(tree_sitter_glorp.language()))

    # The files are taken to be right, and the strings are asked about.
    files = sorted(options.glorp.glob("examples/**/*.glorp"))
    files += sorted(options.glorp.glob("src/**/*.glorp"))
    files += options.also
    wanted = [(path.read_text(encoding="utf-8"), str(path)) for path in files]
    strings = test_strings(options.glorp / "tests")
    refused_but_taken = 0
    taken = 0

    for source, where in strings:
        if (glorp_takes(source)):
            wanted.append((source, where))
            taken += 1
        elif (not parser.parse(source.encode()).root_node.has_error):
            refused_but_taken += 1
        else:
            # Both refuse it, which is agreement.
            pass

    failures:int = 0

    # Each is read with both line endings.
    for source, where in wanted:
        found = (
            fault(parser, source) or
            fault(parser, windows_lines(source))
        )

        if (found != ""):
            print(f"{where}: {found}")
            failures += 1

    print(
        f"{len(files)} files and {taken} strings from the tests: " +
        f"{failures} read wrongly"
    )
    print(
        f"{refused_but_taken} strings that glorp refuses parse here"
    )

    return int(failures > 0)


if (__name__ == "__main__"):
    sys.exit(main())
