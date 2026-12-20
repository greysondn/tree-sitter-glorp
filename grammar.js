/**
 * @file The tree-sitter grammar for Glorp.
 *
 * Glorp's lexer and parser (glorp.lexparse) are what the language is. This
 * reads all that they read. It also reads some things they refuse, as most of
 * what they refuse is a matter of meaning (a condition without parentheses,
 * a comparison that chains), which the tools that use this do not judge.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * How tightly each operator binds. It is Python's order, as in glorp's
 * BINARY_BINDING and UNARY_BINDING, and more is tighter.
 */
const BINDING = {
    or: 1,
    and: 2,
    not: 3,
    comparison: 4,
    bitOr: 5,
    bitXor: 6,
    bitAnd: 7,
    shift: 8,
    sum: 9,
    product: 10,
    sign: 11,
    address: 12,
    postfix: 13,
};

/**
 * The operators that go between two values, each with how tightly it binds.
 */
const BINARY_OPERATORS = [
    ["or", BINDING.or],
    ["and", BINDING.and],
    ["==", BINDING.comparison],
    ["!=", BINDING.comparison],
    ["<", BINDING.comparison],
    ["<=", BINDING.comparison],
    [">", BINDING.comparison],
    [">=", BINDING.comparison],
    ["|", BINDING.bitOr],
    ["^", BINDING.bitXor],
    ["&", BINDING.bitAnd],
    ["<<", BINDING.shift],
    [">>", BINDING.shift],
    ["+", BINDING.sum],
    ["-", BINDING.sum],
    ["*", BINDING.product],
    ["/", BINDING.product],
    ["%", BINDING.product],
];

/**
 * The words of the grammar that may not be names. Glorp refuses the rest of
 * Python's keywords too, but a reserved word has to be one the grammar uses.
 */
const RESERVED_WORDS = [
    "False", "True", "and", "as", "case", "class", "def", "do", "elif",
    "else", "for", "from", "goto", "if", "import", "label", "match", "not",
    "or", "pass", "return", "while",
];

/**
 * One or more of a rule with commas between, and one may trail.
 *
 * @param {RuleOrLiteral} rule what is listed
 *
 * @returns {SeqRule} the list
 */
function commaList(rule) {
    return seq(rule, repeat(seq(",", rule)), optional(","));
}

module.exports = grammar({
    name: "glorp",

    extras: ($) => [
        /\s/,
        $.comment,
    ],

    // Indentation is not something a context free grammar can say, so
    // src/scanner.c gives these. The sentinel is never used by a rule: it is
    // asked for only while recovering from an error.
    externals: ($) => [
        $._newline,
        $._indent,
        $._dedent,
        $._error_sentinel,
    ],

    word: ($) => $.identifier,

    reserved: {
        global: (_) => RESERVED_WORDS,
    },

    supertypes: ($) => [
        $._expression,
        $._statement,
    ],

    rules: {
        source_file: ($) => seq(
            optional($._documentation),
            repeat($._definition),
        ),

        _documentation: ($) => seq($.doc_comment, $._newline),

        // ---------------------------------------------------------------
        // Top level
        // ---------------------------------------------------------------

        _definition: ($) => choice(
            $.import_statement,
            $.import_from_statement,
            $.variable_declaration,
            $.function_definition,
            $.class_definition,
            $.decorated_definition,
        ),

        import_statement: ($) => seq(
            "import",
            field("module", $.dotted_name),
            optional(seq("as", field("alias", $.identifier))),
            $._newline,
        ),

        import_from_statement: ($) => seq(
            "from",
            field("module", choice($.dotted_name, $.relative_name)),
            "import",
            choice(
                commaList($.imported_name),
                seq("(", commaList($.imported_name), ")"),
            ),
            $._newline,
        ),

        dotted_name: ($) => prec.left(seq(
            $.identifier,
            repeat(seq(".", $.identifier)),
        )),

        relative_name: ($) => seq(
            repeat1("."),
            optional($.dotted_name),
        ),

        imported_name: ($) => seq(
            field("name", $.identifier),
            optional(seq("as", field("alias", $.identifier))),
        ),

        decorated_definition: ($) => seq(
            repeat1($.decorator),
            field("definition", choice(
                $.function_definition,
                $.class_definition,
                $.constant_declaration,
            )),
        ),

        decorator: ($) => seq(
            "@",
            field("name", $.identifier),
            optional(field("arguments", $.argument_list)),
            $._newline,
        ),

        // An assignment marked a constant, or a class's static one.
        constant_declaration: ($) => seq(
            field("name", $.identifier),
            optional(seq(":", field("type", $._any_type))),
            "=",
            field("value", $._expression),
            $._newline,
        ),

        variable_declaration: ($) => seq(
            field("name", $.identifier),
            ":",
            field("type", $._any_type),
            optional(seq("=", field("value", $._expression))),
            $._newline,
        ),

        // ---------------------------------------------------------------
        // Types
        // ---------------------------------------------------------------

        _any_type: ($) => choice($.annotated_type, $.type),

        type: ($) => prec.right(seq(
            optional("&"),
            field("name", $.dotted_name),
            // Pad(n), in a field.
            optional(field("arguments", $.argument_list)),
            // Array lengths, and what a Pointer points at.
            repeat($.type_brackets),
        )),

        type_brackets: ($) => seq("[", optional($._expression), "]"),

        annotated_type: ($) => seq(
            "Annotated",
            "(",
            field("type", $.type),
            repeat(seq(",", $.string)),
            optional(","),
            ")",
        ),

        // ---------------------------------------------------------------
        // Functions and classes
        // ---------------------------------------------------------------

        function_definition: ($) => seq(
            "def",
            field("name", $.identifier),
            field("parameters", $.parameters),
            optional(seq("->", field("return_type", $._any_type))),
            field("body", $.function_body),
        ),

        parameters: ($) => seq("(", optional(commaList($.parameter)), ")"),

        parameter: ($) => seq(
            field("name", $.identifier),
            optional(seq(":", field("type", $._any_type))),
        ),

        function_body: ($) => seq(
            ":",
            $._newline,
            $._indent,
            choice(
                seq($._documentation, repeat($._statement)),
                repeat1($._statement),
            ),
            $._dedent,
        ),

        class_definition: ($) => seq(
            "class",
            field("name", $.identifier),
            optional(field("bases", $.base_list)),
            field("body", $.class_body),
        ),

        base_list: ($) => seq("(", commaList($.type), ")"),

        class_body: ($) => seq(
            ":",
            $._newline,
            $._indent,
            choice(
                seq($._documentation, repeat($._member)),
                repeat1($._member),
            ),
            $._dedent,
        ),

        _member: ($) => choice(
            $.field_definition,
            $.function_definition,
            $.decorated_member,
        ),

        decorated_member: ($) => seq(
            repeat1($.decorator),
            field("definition", choice(
                $.field_definition,
                alias($._untyped_constant, $.constant_declaration),
                $.function_definition,
            )),
        ),

        // A typed one reads as a field does, and is taken for one.
        _untyped_constant: ($) => seq(
            field("name", $.identifier),
            "=",
            field("value", $._expression),
            $._newline,
        ),

        // A doc comment right after a field is the field's.
        field_definition: ($) => prec.right(seq(
            field("name", $.identifier),
            ":",
            field("type", $._any_type),
            optional(seq("=", field("value", $._expression))),
            $._newline,
            optional($._documentation),
        )),

        // ---------------------------------------------------------------
        // Statements
        // ---------------------------------------------------------------

        _statement: ($) => choice(
            $.pass_statement,
            $.return_statement,
            $.label_statement,
            $.goto_statement,
            $.assignment_statement,
            $.call_statement,
            $.variable_declaration,
            $.decorated_definition,
            $.if_statement,
            $.while_statement,
            $.do_while_statement,
            $.for_statement,
            $.match_statement,
        ),

        pass_statement: ($) => seq("pass", $._newline),

        return_statement: ($) => seq(
            "return",
            optional(field("value", $._expression)),
            $._newline,
        ),

        label_statement: ($) => seq(
            "label",
            field("name", $.identifier),
            $._newline,
        ),

        goto_statement: ($) => seq(
            "goto",
            field("label", $.identifier),
            $._newline,
        ),

        assignment_statement: ($) => seq($.assignment, $._newline),

        assignment: ($) => seq(
            field("left", choice(
                $.identifier,
                $.attribute,
                $.subscript,
                $.dereference,
            )),
            "=",
            field("right", $._expression),
        ),

        call_statement: ($) => seq($.call, $._newline),

        if_statement: ($) => seq(
            "if",
            field("condition", $._expression),
            field("consequence", $.block),
            repeat($.elif_clause),
            optional($.else_clause),
        ),

        elif_clause: ($) => seq(
            "elif",
            field("condition", $._expression),
            field("consequence", $.block),
        ),

        else_clause: ($) => seq("else", field("body", $.block)),

        while_statement: ($) => seq(
            "while",
            field("condition", $._expression),
            field("body", $.block),
        ),

        do_while_statement: ($) => seq(
            "do",
            "while",
            field("condition", $._expression),
            field("body", $.block),
        ),

        for_statement: ($) => seq(
            "for",
            "(",
            optional(field("initializer", $._step)),
            ";",
            field("condition", $._expression),
            ";",
            optional(field("update", $._step)),
            ")",
            field("body", $.block),
        ),

        // The start and the step of a for: they end no line.
        _step: ($) => choice($.assignment, $.typed_assignment, $.call),

        typed_assignment: ($) => seq(
            field("name", $.identifier),
            ":",
            field("type", $._any_type),
            "=",
            field("value", $._expression),
        ),

        match_statement: ($) => seq(
            "match",
            field("subject", $._expression),
            ":",
            $._newline,
            $._indent,
            repeat1($.case_clause),
            $._dedent,
        ),

        case_clause: ($) => seq(
            "case",
            commaList(field("value", $._expression)),
            field("body", $.block),
        ),

        block: ($) => seq(
            ":",
            $._newline,
            $._indent,
            repeat1($._statement),
            $._dedent,
        ),

        // ---------------------------------------------------------------
        // Expressions
        // ---------------------------------------------------------------

        _expression: ($) => choice(
            $.identifier,
            $.number,
            $.decimal,
            $.true,
            $.false,
            $.string,
            $.list,
            $.parenthesized_expression,
            $.attribute,
            $.subscript,
            $.call,
            $.binary_operator,
            $.unary_operator,
            $.not_operator,
            $.address_of,
            $.dereference,
        ),

        parenthesized_expression: ($) => seq("(", $._expression, ")"),

        list: ($) => seq("[", optional(commaList($._expression)), "]"),

        attribute: ($) => prec.left(BINDING.postfix, seq(
            field("object", $._expression),
            ".",
            field("attribute", $.identifier),
        )),

        subscript: ($) => prec.left(BINDING.postfix, seq(
            field("value", $._expression),
            "[",
            field("index", $._expression),
            "]",
        )),

        call: ($) => prec.left(BINDING.postfix, seq(
            field("function", choice($.identifier, $.attribute)),
            field("arguments", $.argument_list),
        )),

        // load(T, ...) and store(T, ...) say a type first. A type's name
        // reads as an expression does, so it needs no rule of its own.
        argument_list: ($) => seq(
            "(",
            optional(commaList($._expression)),
            ")",
        ),

        binary_operator: ($) => choice(...BINARY_OPERATORS.map(
            ([operator, binding]) => prec.left(binding, seq(
                field("left", $._expression),
                field("operator", operator),
                field("right", $._expression),
            )),
        )),

        unary_operator: ($) => prec(BINDING.sign, seq(
            field("operator", choice("-", "~")),
            field("argument", $._expression),
        )),

        not_operator: ($) => prec(BINDING.not, seq(
            "not",
            field("argument", $._expression),
        )),

        address_of: ($) => prec(BINDING.address, seq(
            "&",
            field("argument", $._expression),
        )),

        dereference: ($) => prec(BINDING.address, seq(
            "*",
            field("argument", $._expression),
        )),

        // ---------------------------------------------------------------
        // Words
        // ---------------------------------------------------------------

        identifier: (_) => /[_\p{XID_Start}]\p{XID_Continue}*/u,

        number: (_) => token(choice(
            /0(_?0)*/,
            /[1-9](_?[0-9])*/,
            /0[xX](_?[0-9a-fA-F])+/,
            /0[bB](_?[01])+/,
            /0[oO](_?[0-7])+/,
        )),

        decimal: (_) => /(0|[1-9](_?[0-9])*)\.[0-9](_?[0-9])*/,

        true: (_) => "True",

        false: (_) => "False",

        // No escapes, so a backslash is in no string.
        string: (_) => /"[^"\\\n]*"/,

        doc_comment: (_) => /"""([^"\\]|"[^"\\]|""[^"\\])*"""/,

        comment: (_) => token(seq("#", /.*/)),
    },
});
