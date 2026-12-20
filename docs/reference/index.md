---
description: The nodes of the tree and their fields.
---

# Reference

The root is `source_file`. A node's fields are the names a query or a program asks for. `src/node-types.json` in the repository has the whole list.

## Definitions

| Node | Fields |
| --- | --- |
| `import_statement` | `module`, `alias` |
| `import_from_statement` | `module`, then `imported_name` nodes with `name` and `alias` |
| `variable_declaration` | `name`, `type`, `value` |
| `constant_declaration` | `name`, `type`, `value` |
| `function_definition` | `name`, `parameters`, `return_type`, `body` |
| `class_definition` | `name`, `bases`, `body` |
| `field_definition` | `name`, `type`, `value` |
| `decorated_definition`, `decorated_member` | `decorator` nodes, then `definition` |
| `decorator` | `name`, `arguments` |

A class's static constant with a type, such as `@static` above `COUNT:UInt8 = 4`, reads the same as a field, and is a `field_definition` inside a `decorated_member`. The decorator says which it is.

## Doc comments

A `doc_comment` node holds the quotes as well as the text. Where it is says what it documents.

| It documents | It is |
| --- | --- |
| A module | the first child of `source_file` |
| A function | the first child of its `function_body` |
| A class | the first child of its `class_body` |
| A field | a child of the `field_definition` before it |

## Types

`type` has `name` (a `dotted_name`), and for `Pad(n)`, `arguments`. Array lengths and what a `Pointer` points at are `type_brackets` nodes. `annotated_type` wraps a `type` in `Annotated(...)`.

## Statements

`pass_statement`, `return_statement`, `label_statement`, `goto_statement`, `assignment_statement`, `call_statement`, `variable_declaration`, `decorated_definition` (a table in a body), `if_statement` (with `elif_clause` and `else_clause`), `while_statement`, `do_while_statement`, `for_statement` and `match_statement` (with `case_clause`).

## Expressions

`identifier`, `number`, `decimal`, `true`, `false`, `string`, `list`, `parenthesized_expression`, `attribute`, `subscript`, `call`, `binary_operator`, `unary_operator`, `not_operator`, `address_of` and `dereference`.

An instruction such as `asm.lda(x)` is a `call` of an `attribute`. It has no node of its own, because to the parser it is a call.
