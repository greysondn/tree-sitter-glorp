; Later patterns win, so the general come first.

(identifier) @variable

((identifier) @constant
    (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; "asm" and "reg" are names glorp gives a meaning to.
((identifier) @variable.builtin
    (#any-of? @variable.builtin "asm" "reg" "self"))

(attribute
    attribute: (identifier) @property)

(field_definition
    name: (identifier) @property)

(parameter
    name: (identifier) @variable.parameter)

; Functions, classes and types.

(function_definition
    name: (identifier) @function)

(call
    function: (identifier) @function.call)

(call
    function: (attribute
        attribute: (identifier) @function.call))

; An instruction is asm, a dot and its mnemonic.
(call
    function: (attribute
        object: (identifier) @variable.builtin
        attribute: (identifier) @function.builtin)
    (#eq? @variable.builtin "asm"))

(class_definition
    name: (identifier) @type)

(type
    name: (dotted_name
        (identifier) @type))

(decorator
    "@" @attribute
    name: (identifier) @attribute)

(label_statement
    name: (identifier) @label)

(goto_statement
    label: (identifier) @label)

; Literals and comments.

(number) @number

(decimal) @number.float

[
    (true)
    (false)
] @boolean

(string) @string

(doc_comment) @comment.documentation

(comment) @comment

; Words and signs.

[
    "Annotated"
    "as"
    "case"
    "class"
    "def"
    "do"
    "elif"
    "else"
    "for"
    "from"
    "goto"
    "if"
    "import"
    "label"
    "match"
    "pass"
    "return"
    "while"
] @keyword

[
    "and"
    "not"
    "or"
] @keyword.operator

[
    "!="
    "%"
    "&"
    "*"
    "+"
    "-"
    "->"
    "/"
    "<"
    "<<"
    "<="
    "="
    "=="
    ">"
    ">="
    ">>"
    "^"
    "|"
    "~"
] @operator

[
    "("
    ")"
    "["
    "]"
] @punctuation.bracket

[
    ","
    "."
    ":"
    ";"
] @punctuation.delimiter
