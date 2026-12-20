/*
 * The layout tokens of Glorp, which follows Python's rules: a line that holds
 * something ends in a newline, deeper indentation opens a block and shallower
 * closes it, and a line that is empty or only a comment is no line at all.
 * Inside brackets the grammar asks for none of these, so line breaks there
 * are only space.
 *
 * Each token is empty: the scanner looks ahead to the next line that holds
 * something and leaves the text for the lexer, comments included.
 */

#include "tree_sitter/array.h"
#include "tree_sitter/parser.h"

#include <string.h>

/* In the order of the grammar's externals. */
enum TokenType {
    NEWLINE,
    INDENT,
    DEDENT,
    ERROR_SENTINEL,
};

/* The columns of the open blocks, outermost first. The first is always 0. */
typedef struct {
    Array(uint16_t) indents;
} Scanner;

/*
 * Move to the next character that is on a line with something on it.
 *
 * Sets *column to that line's indentation. Returns whether a line was ended
 * on the way, which the end of the file does too.
 */
static bool find_next_line(TSLexer *lexer, uint32_t *column) {
    bool ret = false;
    bool is_looking = true;
    uint32_t width = 0;

    while (is_looking) {
        if (lexer->lookahead == '\n') {
            ret = true;
            width = 0;
            lexer->advance(lexer, false);
        } else if ((lexer->lookahead == ' ') || (lexer->lookahead == '\t')) {
            width++;
            lexer->advance(lexer, false);
        } else if ((lexer->lookahead == '\r') || (lexer->lookahead == '\f')) {
            lexer->advance(lexer, false);
        } else if (lexer->lookahead == '#') {
            /* A comment runs to the end of its line, and counts for none. */
            while ((lexer->lookahead != '\n') && (!lexer->eof(lexer))) {
                lexer->advance(lexer, false);
            }
        } else {
            is_looking = false;
        }
    }

    if (lexer->eof(lexer)) {
        ret = true;
        width = 0;
    }

    *column = width;

    return ret;
}

bool tree_sitter_glorp_external_scanner_scan(
    void *payload,
    TSLexer *lexer,
    const bool *valid_symbols
) {
    Scanner *scanner = (Scanner *)payload;
    bool ret = false;
    uint32_t column = 0;

    /* Every token asked for at once means the parser is lost: say nothing. */
    bool is_wanted = (
        (!valid_symbols[ERROR_SENTINEL]) &&
        (
            (valid_symbols[NEWLINE]) ||
            (valid_symbols[INDENT]) ||
            (valid_symbols[DEDENT])
        )
    );

    /* The token ends here, however far the scanner looks. */
    lexer->mark_end(lexer);

    if ((is_wanted) && (find_next_line(lexer, &column))) {
        uint16_t current = *array_back(&scanner->indents);

        if (valid_symbols[NEWLINE]) {
            lexer->result_symbol = NEWLINE;
            ret = true;
        } else if ((valid_symbols[INDENT]) && (column > current)) {
            array_push(&scanner->indents, (uint16_t)column);
            lexer->result_symbol = INDENT;
            ret = true;
        } else if ((valid_symbols[DEDENT]) && (column < current)) {
            array_pop(&scanner->indents);
            lexer->result_symbol = DEDENT;
            ret = true;
        }
    }

    return ret;
}

void *tree_sitter_glorp_external_scanner_create(void) {
    Scanner *scanner = ts_calloc(1, sizeof(Scanner));

    array_init(&scanner->indents);
    array_push(&scanner->indents, 0);

    return scanner;
}

void tree_sitter_glorp_external_scanner_destroy(void *payload) {
    Scanner *scanner = (Scanner *)payload;

    array_delete(&scanner->indents);
    ts_free(scanner);
}

unsigned tree_sitter_glorp_external_scanner_serialize(
    void *payload,
    char *buffer
) {
    Scanner *scanner = (Scanner *)payload;
    size_t size = scanner->indents.size * sizeof(uint16_t);

    /* Deeper than this holds is deeper than glorp's own limit on blocks. */
    if (size > TREE_SITTER_SERIALIZATION_BUFFER_SIZE) {
        size = TREE_SITTER_SERIALIZATION_BUFFER_SIZE;
    }

    memcpy(buffer, scanner->indents.contents, size);

    return (unsigned)size;
}

void tree_sitter_glorp_external_scanner_deserialize(
    void *payload,
    const char *buffer,
    unsigned length
) {
    Scanner *scanner = (Scanner *)payload;

    array_clear(&scanner->indents);

    if (length == 0) {
        array_push(&scanner->indents, 0);
    } else {
        unsigned count = length / sizeof(uint16_t);

        array_reserve(&scanner->indents, count);
        scanner->indents.size = count;
        memcpy(scanner->indents.contents, buffer, length);
    }
}
