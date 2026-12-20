---
description: Install the package and read a syntax tree.
---

# Parse Glorp from Python

The package is built from source when it is installed, so you need Python 3.10 or newer and a C compiler. On Windows that is the one in Visual Studio or its Build Tools.

```powershell
pip install "tree-sitter>=0.25" git+https://github.com/greysondn/tree-sitter-glorp.git
```

```python
from tree_sitter import Language
from tree_sitter import Parser

import tree_sitter_glorp

parser = Parser(Language(tree_sitter_glorp.language()))
tree = parser.parse(b"def wait():\n    pass\n")

print(tree.root_node)
```

`tree.root_node.has_error` says whether any of the text could not be read. tree-sitter returns a tree either way, so a file full of nonsense is parsed successfully, with errors.

The highlight query is `tree_sitter_glorp.HIGHLIGHTS_QUERY`.
