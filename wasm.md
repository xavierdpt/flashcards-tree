# WebAssembly: covering the whole specification

Plan and progress tracker for the WebAssembly branch of the tree.

Status: **all 16 batches done (2026-12-22).** 49 decks of about 10 cards, in 16
batches. The themes, decks and batches below are a proposal: adjust them here before or between
batches.

This file is meant to be enough to start a batch in a new session: the whole specification has been
read, and each deck below has its scope, its facts, its limits and the sections to reopen. Only the
double-check of a batch needs the specification itself.

## Source

WebAssembly specification, **release 3.0**, in `work/wasm-spec/` (git-ignored):

| what | where |
|---|---|
| Core specification, PDF built on 2026-12-11 (323 pages) | `WebAssembly.pdf`, text in `WebAssembly.txt` (`pdftotext -layout`) |
| Core specification, sources | `repo/document/core/` |
| JavaScript API, Web API | `repo/document/js-api/index.bs`, `repo/document/web-api/index.bs` |
| Formal rules (SpecTec), which the core sources include by name as `$${...}` | `repo/specification/` |
| Proposals (motivation and examples), test suite | `repo/proposals/`, `repo/test/` |

`repo/` is `https://github.com/WebAssembly/spec` at commit `7296ef2` (2026-12-21). To get it back:
clone it, check out that commit, and download the PDF from
`https://webassembly.github.io/spec/core/_download/WebAssembly.pdf` (which always serves the latest
build; ours has the SHA-256 `da632d702a00572a781be1e52853f95003d5c6ddef31edef9a1e1bee3a785921`).
Stay on this commit until the last batch, so that all the cards describe the same text.

**Where to read.** The rules, the binary and text grammars and the numeric operators are readable only
in the PDF: in the `.rst` sources they are placeholders (`$${...}`), and only the introductions and
notes are in clear. So `§` numbers refer to the PDF. To read a section, find its lines with
`grep -nE '^ *4\.6\.(8|9) ' WebAssembly.txt` (its first line, and that of the next section), then:

```sh
sed -n '7638,8022p' WebAssembly.txt | sed -E 's/ {2,}/ /g;/^ *$/d;/Release 3.0/d'
```

When the prose looks wrong (some generated prose has typing errors), the reference is the formal rule,
in the PDF or in SpecTec (`repo/specification/wasm-3.0/`).

**In scope**: the core specification, the JavaScript API and the Web API.
**Out of scope**: `document/legacy/` (the former exception handling instructions), proposals that are
not in release 3.0, WASI, the component model, and toolchains and engines. They are not part of this
specification.

## Working on a batch

One batch at a time, when the user asks for it.

1. **Choose the facts** of each deck, about 10, from its entry below. They come from a complete reading
   of the specification, but they are notes, written in one go: some examples and consequences were
   added from general knowledge. None is a card before the check of step 3.
2. **Search the tree** for existing cards on the same facts, then write about 10 cards per deck
   following `writing_style.md`. Cards teach how WebAssembly works, not the wording of the
   specification: explain why a rule exists, and use short examples in the text format.
3. **Double-check** every card against the specification after writing it: reopen the passage that
   states the fact, and check names, numbers, operand order, and trapping and edge cases. Fix or drop
   what doesn't hold; a card that stays uncertain is not written, and is reported to the user.
4. **Create the decks** at the place given in the tree below, with tags (`webassembly` on all of
   them) and links to related decks. A category is created with its first deck.
5. **`fc_check`**: no problem, and no warning on the decks of the batch.
6. **Update this file**: tick the decks and give their ids, note under "Findings" what the reading
   changed in the plan, and report to the user.

A deck whose theme needs clearly more than 10 cards is split, and one with fewer than 5 good cards is
merged into a neighbour; the plan is updated accordingly.

## Tree

`WebAssembly` goes under `Flashcards > Computing` (id 209), which has 2 free slots;
`Software development` (id 26) is full. Numbers are `batch.deck`.

```
WebAssembly
├── Foundations
│   ├── 1.1  WebAssembly essentials
│   ├── 9.1  Reading the formal notation
│   └── 12.4 Versions and profiles
├── Language
│   ├── Modules
│   │   ├── 1.2  Modules and index spaces
│   │   ├── 2.1  Imports, exports and linking
│   │   ├── 2.2  Memories, tables and globals
│   │   └── 2.3  Segments and constant expressions
│   ├── Control flow
│   │   ├── 1.3  The stack machine and variables
│   │   ├── 3.1  Structured control flow
│   │   ├── 3.2  Function calls
│   │   └── 3.3  Exception handling
│   ├── Memory and tables
│   │   ├── 4.1  Loads and stores
│   │   ├── 4.2  Memory growth and bulk operations
│   │   └── 4.3  Table instructions
│   ├── Numbers and vectors
│   │   ├── 5.1  Number types and values
│   │   ├── 5.2  Integer instructions
│   │   ├── 5.3  Floating-point instructions
│   │   ├── 5.4  Numeric conversions
│   │   └── Vector instructions
│   │       ├── 6.1  Vectors, shapes and lanes
│   │       ├── 6.2  Lane-wise arithmetic and comparisons
│   │       └── 6.3  Changing lane width and relaxed instructions
│   └── References and garbage collection
│       ├── 7.1  Reference types and heap types
│       ├── 7.2  Structure and array types
│       ├── 7.3  Recursive types and subtyping
│       ├── 8.1  Structure and array instructions
│       └── 8.2  Null checks, casts and unboxed scalars
├── Semantics
│   ├── Validation
│   │   ├── 9.2  Principles of validation
│   │   ├── 9.3  Typing instruction sequences
│   │   ├── 10.1 Validating modules
│   │   ├── 10.2 The validation algorithm
│   │   └── 12.2 Type soundness
│   └── Execution
│       ├── 11.1 Store, instances and addresses
│       ├── 11.2 Stack, frames and reduction
│       ├── 11.3 Instantiation and invocation
│       └── 12.1 Traps, non-determinism and limits
├── Formats
│   ├── Binary format
│   │   ├── 13.1 Binary encoding of values
│   │   ├── 13.2 Sections of a binary module
│   │   ├── 13.3 Binary encoding of types and instructions
│   │   └── 13.4 Custom sections and names
│   └── Text format
│       ├── 14.1 Lexical format and literals
│       ├── 14.2 Modules in the text format
│       └── 14.3 Instructions in the text format
└── Embedding
    ├── 12.3 The embedding interface
    ├── JavaScript API
    │   ├── 15.1 Compiling and instantiating from JavaScript
    │   ├── 15.2 Memories, tables and globals in JavaScript
    │   ├── 15.3 Value conversions and exported functions
    │   ├── 16.1 Exceptions and garbage-collected objects in JavaScript
    │   └── 16.2 JavaScript string builtins
    └── 16.3 WebAssembly on the Web
```

## Batches

The order follows what each deck needs: the language first, informally, then its formal semantics,
its formats and its hosts. Each entry has:

- **Teaches**: the scope of the deck, in one sentence;
- **Needs**: the decks whose content it uses (`—`: none);
- **Facts**: what the cards are made from, with the exceptions and the traps for the reader. There
  are often more facts than cards: choose the ones worth remembering;
- **Not here**: close subjects that belong to another deck;
- **Read**: the sections to reopen when double-checking (`§` is a section of the PDF). "Id" is the id
  of the deck once created.

### Batch 1: first contact

- [x] **1.1 WebAssembly essentials** (id 372)
  - **Teaches**: what WebAssembly is, what it was designed for, and what its specification leaves out.
  - **Needs**: —
  - **Facts**:
    - A safe, portable, low-level code format: a virtual instruction set. The name is a contraction,
      not an acronym (Wasm, not WASM). Developed by a W3C Community Group.
    - Main goal: high-performance applications on the Web; but nothing in it is specific to the Web.
    - Goals of the semantics: fast, safe, well-defined, independent of hardware, language and
      platform, open (interoperates simply with its environment).
    - Goals of the representation: compact, modular, efficient (decoded, validated and compiled in a
      single pass, just in time or ahead of time), streamable, parallelizable, portable.
    - The core specification defines the instruction set, binary format, validation, execution and
      text format. It does not define how programs are invoked or interact with their environment:
      separate documents do (JavaScript API, Web API).
    - No ambient access: code reaches the outside only through functions that the **embedder** (the
      host) provides as imports; the embedder sets the security policy. Side channels are its concern.
    - Memory-safe towards the host, but a C program can still corrupt its own data inside its linear
      memory.
    - Three phases: decoding, validation, execution; execution is instantiation, then invocation.
    - A trap aborts execution at once, can't be handled by WebAssembly code, and is reported to the
      host.
    - The stack machine is a definition, not an implementation: the height of the stack is known
      statically at every point, so engines need no real operand stack.
    - Release 3.0 has no threads or shared memory.
  - **Not here**: list of trap causes (12.1); versions (12.4); instantiation in detail (11.3).
  - **Read**: §1.1, §1.2; `intro/introduction`, `intro/overview`.
- [x] **1.2 Modules and index spaces** (id 373)
  - **Teaches**: what a module contains and how its parts refer to each other by index.
  - **Needs**: 1.1
  - **Facts**:
    - A module is the unit of deployment, loading and compilation. An instance is its dynamic
      counterpart, with its own state.
    - Components: types, tags, globals, memories, tables, functions, data segments, element segments,
      start function, imports, exports. Each may be empty: the empty module is valid.
    - Definitions are referred to by zero-based indices, with one separate index space per kind (type,
      function, global, table, memory, tag, element, data; and, inside a function, locals and labels).
      Function 0 and global 0 are unrelated.
    - Imports come first in the index space of their kind: with 2 imported functions, the first
      function defined in the module has index 2.
    - Parameters and declared locals share one space, parameters first. Parameters are mutable, like
      any local.
    - A function is a type index, a list of locals and a body. The body leaves the results on the
      stack.
    - Start function: at most one, type `[] -> []`, called automatically by instantiation after tables
      and memories are initialised. It is for initialising state, not a `main`: exports are not
      accessible to the host before it completes.
    - Many instructions default to memory 0 or table 0 (from the time when only one was allowed).
  - **Not here**: linking rules (2.1); segments (2.3); labels (3.1); instance records (11.1).
  - **Read**: §2.5, mainly §2.5.1, §2.5.7, §2.5.10; `syntax/modules`.
- [x] **1.3 The stack machine and variables** (id 374)
  - **Teaches**: how instructions pass values through the operand stack, and how locals and globals
    are read and written.
  - **Needs**: 1.2
  - **Facts**:
    - Instructions pop their operands and push their results. Operands are dynamic, from the stack;
      immediates are static, in the instruction (`i32.const 5`, `local.get 0`).
    - Order: for `i32.sub`, the first value pushed is the left operand.
    - `nop` does nothing; `unreachable` always traps; `drop` discards one value.
    - `select` pops a condition `c` (`i32`), then `val2`, then `val1`, and gives `val1` if `c` is not
      zero, else `val2`. Both operands were evaluated already, unlike with `if`.
    - `select` without a type annotation works only on number and vector types; references need the
      annotated form.
    - `local.set` pops the value, `local.tee` writes it and leaves it on the stack.
    - `global.set` is valid only on a mutable global.
    - Declared locals start at the default value of their type: 0, or null for a nullable reference.
      A local with a non-nullable reference type has no default and must be set before it is read;
      validation checks it.
    - Good card: trace a short sequence such as
      `local.get 0 / i32.const 2 / i32.mul / local.tee 1`.
  - **Not here**: why code after `unreachable` still type-checks (9.3); control flow (3.1).
  - **Read**: §2.4, §2.4.1, §2.4.3, §4.6.1, §4.6.6; `syntax/instructions`, `exec/instructions`.

### Batch 2: the contents of a module

- [x] **2.1 Imports, exports and linking** (id 375)
  - **Teaches**: how modules expose and require definitions, and when a provided one is accepted.
  - **Needs**: 1.2
  - **Facts**:
    - An import has a two-level name (module name, item name) and an expected type. Five kinds can be
      imported and exported: functions, tables, memories, globals, tags.
    - Export names are unique in a module. Import names need not be: the same name can be imported
      twice, even with different types (an embedder may refuse it).
    - An imported definition can be re-exported.
    - Function: the provided type must be a subtype of the expected one.
    - Limits: the provided minimum must be at least the required one; if a maximum is required, the
      provided one must exist and not exceed it.
    - Memory: same address type, and matching limits. Table: the same, plus equivalent element types.
    - Global: same mutability. Immutable: the provided type may be a subtype. Mutable: the types must
      be equivalent, since the global is both read and written.
    - Tag: equivalent types.
    - Several instances can share a memory, table or global by importing it.
  - **Not here**: index spaces (1.2); the JavaScript import object (15.1); what fails and when during
    instantiation (11.3); general subtyping (7.1, 7.3).
  - **Read**: §2.5.11, §2.5.12, §3.3.11–3.3.16; `syntax/modules`, `valid/matching`.
- [x] **2.2 Memories, tables and globals** (id 376)
  - **Teaches**: the three kinds of state that a module can declare: raw bytes, references, and single
    values.
  - **Needs**: 1.2
  - **Facts**:
    - A linear memory is a mutable array of raw bytes. Its size is a multiple of the page size,
      65,536 bytes (64 KiB). Its limits are in pages.
    - Limits: a minimum (the initial size) and an optional maximum; without one, it may grow up to the
      largest valid size.
    - Address type `i32` (default) or `i64`, for memories and for tables. Largest valid size: 65,536
      pages (4 GiB) for `i32`, $2^{48}$ pages for `i64`; $2^{|at|}-1$ entries for a table.
    - A module can have several memories (since 3.0) and several tables (since 2.0).
    - A table holds opaque references. References can't be stored in a linear memory, because their
      size and bit pattern are not observable; that is why tables exist. Typical use: function
      pointers.
    - A table has a constant initial value for its entries, null by default; a table of non-nullable
      references needs an explicit one.
    - A global holds one value, mutable or not, with a constant initialiser.
    - New memory is filled with zeros.
  - **Not here**: instructions (4.1–4.3); constant expressions (2.3); matching (2.1).
  - **Read**: §2.3.11–2.3.16, §2.5.4–2.5.6, §3.2.12–3.2.16; `syntax/types`, `syntax/modules`.
- [x] **2.3 Segments and constant expressions** (id 377)
  - **Teaches**: how memories and tables get their initial contents, and which expressions can be
    evaluated at instantiation.
  - **Needs**: 2.2
  - **Facts**:
    - A data segment holds bytes, for memories; an element segment holds references (a reference type
      and constant expressions), for tables.
    - Active: copied automatically at instantiation, to a given memory or table and a constant offset,
      then dropped. Passive: copied on demand with `memory.init` or `table.init`.
    - Declarative (element segments only): never copied; it only declares function references that the
      code makes with `ref.func`.
    - An active segment that is out of bounds traps at instantiation; validation doesn't check it.
    - Constant instructions: `t.const`, `v128.const`, `ref.null`, `ref.func`, `ref.i31`, `struct.new`,
      `struct.new_default`, `array.new`, `array.new_default`, `array.new_fixed`,
      `any.convert_extern`, `extern.convert_any`, `global.get` of an immutable global, and `add`,
      `sub`, `mul` on `i32` and `i64`. No calls, no loads, no division.
    - A global's initialiser sees only imported globals and those defined before it. A table's
      initialiser sees only imported globals. Segment offsets see all the globals.
    - `ref.func x` in a function body requires that `x` occurs in the module outside the function
      bodies: in a global, table, element segment or export. (The start function doesn't count.)
  - **Not here**: behaviour of the init and drop instructions (4.2, 4.3); order of the steps of
    instantiation (11.3).
  - **Read**: §2.5.8, §2.5.9, §3.4.13, §3.5.8, §3.5.9, §3.5.13, §4.7.2; `syntax/modules`,
    `valid/instructions`, `valid/modules`.

### Batch 3: control flow

- [x] **3.1 Structured control flow** (id 378)
  - **Teaches**: how to use blocks and branches, and where each branch goes.
  - **Needs**: 1.3
  - **Facts**:
    - `block`, `loop`, `if` (and `try_table`) are well nested and each introduces a label. There is no
      arbitrary jump: a branch can only target an enclosing construct.
    - Labels are relative: 0 is the innermost construct, 1 the one around it, etc.
    - Branching to a `block` or `if` goes to its end, like `break`; branching to a `loop` goes back to
      its start, like `continue`.
    - A `loop` doesn't repeat by itself: without a branch, execution falls through its end.
    - `br l` always branches; `br_if l` pops an `i32` and branches if it is not zero; `br_table l* ld`
      pops an index and uses the default `ld` when it is out of range.
    - `if` pops an `i32` condition; the `else` part is optional.
    - A block type gives parameters and results: nothing, one result type, or a type index for the
      general form. A block sees only its parameters, not the operands below them.
    - A branch carries operands: the results for a `block` or `if`, the parameters for a `loop`. Extra
      operands pushed since the entry are discarded (the stack is unwound).
    - The function body is itself a target; `return` branches to it from any depth.
    - Good card: a counting loop in the text format, asking which label does what.
  - **Not here**: typing (9.3); labels on the formal stack (11.2); syntax and names of labels (14.3);
    branches on references (8.2).
  - **Read**: §2.4.2, §2.3.8, §4.6.2, §4.6.3; `syntax/instructions`, `exec/instructions`.
- [x] **3.2 Function calls** (id 379)
  - **Teaches**: the three ways to call a function, their checks at run time, and tail calls.
  - **Needs**: 2.2, 3.1
  - **Facts**:
    - `call x`: static function index, no check at run time.
    - `call_indirect x y`: pops an index into table `x`, checks that the function has type `y`, calls
      it. Equivalent to `table.get x`, `ref.cast (ref null y)`, `call_ref y`.
    - It traps in three cases: index out of bounds, null entry, wrong type. A subtype of `y` is
      accepted.
    - It is how C function pointers and virtual methods are compiled: the pointer is a table index.
    - `call_ref x`: pops a typed function reference; no type check at run time, only a trap on null.
    - Arguments are popped from the stack and become the first locals of the callee, which runs with
      its own module instance, not the caller's.
    - The call stack is not accessible to the code: return addresses can't be read or overwritten.
    - `return_call`, `return_call_indirect`, `return_call_ref`: tail calls. The caller's frame is
      removed first, so an unbounded chain of tail calls doesn't exhaust the call stack. The callee's
      results must match the caller's.
    - Host functions are called the same way. They may trap, throw, or never return, and may call back
      into WebAssembly.
  - **Not here**: frames (11.2); casts (8.2); making function references (8.2).
  - **Read**: §2.4.2, §4.6.2, §4.6.5; `syntax/instructions`, `exec/instructions`.
- [x] **3.3 Exception handling** (id 380)
  - **Teaches**: how exceptions are declared, thrown and caught.
  - **Needs**: 3.1, 3.2
  - **Facts**:
    - A tag is a kind of exception: its function type gives the types of the payload and has no
      results. Tags can be imported and exported.
    - `throw x` pops the payload of tag `x` and throws. `throw_ref` pops an `exnref` and throws that
      exception again; it traps on null.
    - `try_table bt catch* instr* end` runs its body with a list of clauses. A clause has no code of
      its own: it branches to a label.
    - `catch x l` pushes the payload; `catch_ref x l` the payload, then the exception reference;
      `catch_all l` nothing; `catch_all_ref l` the exception reference.
    - Clauses are tried in order, and the first match wins. Without a match, the search goes on
      outwards, through the enclosing handlers, then the callers.
    - The labels of the clauses are counted from **outside** the `try_table`: label 0 is the construct
      around it. The handler is no longer active once it has caught.
    - Tags match by identity, not by structure: two tags of the same type are different, and one tag
      imported by two instances is the same.
    - An uncaught exception becomes a result of the invocation, given to the host.
    - A trap is not an exception: `catch_all` doesn't catch it.
    - `try`, `catch`, `rethrow` are the legacy instructions, not in release 3.0.
  - **Not here**: `WebAssembly.Exception` and `JSTag` (16.1); causes of traps (12.1).
  - **Read**: §2.4.2, §2.3.13, §2.5.3, §3.4.2, §4.6.2, §4.6.4; `syntax/instructions`,
    `syntax/types`, `syntax/modules`, `exec/instructions`.

### Batch 4: memory and tables

- [x] **4.1 Loads and stores** (id 382)
  - **Teaches**: how an address is computed and what is read or written there.
  - **Needs**: 2.2, 1.3
  - **Facts**:
    - Effective address = dynamic address operand (unsigned) + static `offset`. The sum is exact: it
      doesn't wrap (33 bits for a 32-bit memory), so a big offset can't come back to low addresses.
    - The access traps if effective address + width in bytes > length of the memory. Nothing is
      written by a store that traps.
    - Always little endian, whatever the hardware.
    - Narrow loads need a sign: `i32.load8_s` sign-extends, `i32.load8_u` zero-extends; also 16 bits,
      and 32 bits for `i64`. Narrow stores (`i32.store8`) keep the low bits and need no sign.
    - Operand order of a store: address, then value.
    - `align` is only a hint: an access with a wrong hint gives the same result, maybe slower. Unlike
      in C, an unaligned access is not undefined behaviour.
    - Validation: the alignment can't be larger than the width of the access; it is a power of two,
      stored as its exponent.
    - Address 0 is an ordinary valid address: there is no null pointer in linear memory.
    - An optional memory index chooses the memory; 0 by default.
  - **Not here**: vector loads (6.1); `memory.*` instructions (4.2); `offset=` and `align=` in the text
    (14.3); encoding (13.3).
  - **Read**: §2.4.5, §3.4.5, §4.6.8, §4.3.1; `syntax/instructions`, `exec/instructions`.
- [x] **4.2 Memory growth and bulk operations** (id 383)
  - **Teaches**: how a memory changes size, and how blocks of bytes are filled, copied and initialised.
  - **Needs**: 4.1, 2.3
  - **Facts**:
    - `memory.size` gives the size in pages, not in bytes.
    - `memory.grow n` adds `n` pages filled with zeros and gives the **old** size in pages, or $-1$ on
      failure. It doesn't trap. There is no instruction to shrink a memory.
    - It must fail beyond the maximum or the largest valid size, and may fail at any time for lack of
      resources: it is non-deterministic.
    - `memory.grow` by 0 gives the current size.
    - `memory.fill`: operands destination, byte value, length.
    - `memory.copy`: operands destination, source, length. Correct when the areas overlap, like
      `memmove`. It can copy between two memories (destination index first); between a 32-bit and a
      64-bit memory, the length is `i32`.
    - `memory.init x y`: copies a part of data segment `y` into memory `x`; operands destination,
      offset in the segment, length.
    - `data.drop` says that the segment is no longer needed: it becomes empty. Then `memory.init` of
      more than 0 bytes traps. An active segment is already dropped after instantiation.
    - Bounds are checked before anything is written: a bulk operation that traps has written nothing.
      Length 0 still traps if an offset is beyond the end, but not exactly at the end.
  - **Not here**: tables (4.3); effect of growth on the JavaScript `buffer` (15.2).
  - **Read**: §2.4.5, §3.4.5, §4.6.8, §4.7.1 (growing); `exec/instructions`, `exec/modules`.
- [x] **4.3 Table instructions** (id 384)
  - **Teaches**: how to read, write, grow and fill tables, and how this differs from memories.
  - **Needs**: 2.2, 4.2
  - **Facts**:
    - `table.get x`, `table.set x`: one entry, by index; trap out of bounds. `table.get` of an empty
      entry gives null without a trap.
    - `table.size` counts entries, not pages or bytes.
    - `table.grow` takes the initial value of the new entries, then the number of entries (a memory
      gets zeros); gives the old size or $-1$, non-deterministic like `memory.grow`.
    - `table.fill`: operands start index, value, count.
    - `table.copy x1 x2`: from table `x2` to table `x1`, correct with overlap; the source's element
      type must be a subtype of the destination's.
    - `table.init x y`: from element segment `y`; `elem.drop` empties the segment.
    - The same rules of bounds as for the bulk memory instructions: checked first, nothing is written
      on a trap.
    - No narrow access, offset or alignment: an entry is a whole opaque reference.
    - Typical use: a run-time that adds a function to the table at run time to make it callable by
      `call_indirect` (dynamic linking).
  - **Not here**: `call_indirect` (3.2); kinds of element segments (2.3).
  - **Read**: §2.4.4, §3.4.4, §4.6.7, §4.7.1 (growing); `exec/instructions`.

### Batch 5: numbers

- [x] **5.1 Number types and values** (id 386)
  - **Teaches**: which number types exist and how their values are to be read.
  - **Needs**: 1.3
  - **Facts**:
    - Four number types: `i32`, `i64`, `f32`, `f64`. No 8- or 16-bit value type: they exist only as
      storage (narrow loads, packed fields, vector lanes).
    - Integers have no sign: the type is a bit pattern, and the instruction chooses the signed (two's
      complement) or unsigned reading.
    - `i32` also serves as Boolean (0 is false, anything else true; comparisons give 0 or 1) and as
      address.
    - Floats are IEEE 754 binary32 and binary64.
    - Canonical NaN: the payload has only its most significant bit set. Arithmetic NaN: the most
      significant bit is set, the others are free. So every canonical NaN is an arithmetic NaN.
    - No difference in behaviour between quiet and signalling NaNs.
    - `i32` and `f32` are not implicitly converted: each instruction names its type.
    - Names (imports, exports) are sequences of Unicode scalar values, so no surrogates.
    - In memory, values are stored as little-endian bytes.
  - **Not here**: which NaN an operation gives (5.3); encoding in a binary module (13.1); vectors
    (6.1).
  - **Read**: §2.2, §2.3.1, §4.3.1, §4.3.2 (sign and Boolean interpretation); `syntax/values`,
    `exec/numerics`.
- [x] **5.2 Integer instructions** (id 387)
  - **Teaches**: what integer instructions compute, and the cases where they trap or surprise.
  - **Needs**: 5.1
  - **Facts**:
    - `add`, `sub`, `mul` wrap modulo $2^N$, never trap, and are the same for both signs.
    - Signed and unsigned versions exist only where the result differs: `div`, `rem`, `shr`, and `lt`,
      `gt`, `le`, `ge`. Not for `shl`, `eq`, `ne`.
    - `div_s`, `div_u`, `rem_s`, `rem_u` trap on a zero divisor.
    - `div_s` of the minimum by $-1$ traps (overflow), but `rem_s` of the same operands gives 0.
    - `div_s` truncates toward zero; the remainder has the sign of the dividend:
      $-7$ `div_s` 2 is $-3$, $-7$ `rem_s` 2 is $-1$.
    - Shift and rotation counts are taken modulo the width: `i32.shl` by 32 changes nothing.
    - `clz`, `ctz` count leading and trailing zeros, and give the width for 0. `popcnt` counts ones.
    - `eqz` is the only test instruction; it also serves as logical not.
    - `extend8_s`, `extend16_s` (and `extend32_s` for `i64`) sign-extend the low bits within the type.
    - No scalar `neg`, `not`, `abs`, `min` or `max`: use `0 - x`, `x xor -1`, `select`.
  - **Not here**: conversions between types (5.4); lanes (6.2).
  - **Read**: §2.4.8, §4.3.2, §4.6.10; `exec/numerics`.
- [x] **5.3 Floating-point instructions** (id 388)
  - **Teaches**: how floating-point instructions round and how they treat NaN, infinities and signed
    zeros.
  - **Needs**: 5.1. Link to "Floating point arithmetic" (id 44).
  - **Facts**:
    - IEEE 754 with one rounding mode, to nearest, ties to even. No other mode, no status flags, no
      floating-point exceptions.
    - Floating-point arithmetic never traps: `1/0` is $+\infty$, `0/0` is NaN.
    - `min` and `max` give NaN if any operand is NaN, and order the zeros: `min(-0, +0)` is $-0$,
      `max` is $+0$.
    - `nearest` rounds to an integer with ties to even: 0.5 gives 0, 1.5 and 2.5 give 2, $-0.5$ gives
      $-0$. Also `ceil`, `floor`, `trunc`.
    - `sqrt` of a negative number is NaN; `sqrt(-0)` is $-0$.
    - `abs`, `neg`, `copysign` change only the sign bit, even of a NaN, and are deterministic.
    - Any other operation that gives a NaN: the sign is not determined; the payload is canonical if
      all NaN operands are canonical or if there is none, otherwise any arithmetic NaN.
    - Comparisons with NaN give 0, except `ne`, which gives 1: `x ne x` tests for NaN. $+0$ equals
      $-0$.
    - No scalar fused multiply-add, remainder, or trigonometric function: they are library code.
  - **Not here**: conversions (5.4); `pmin`, `pmax` (6.2); relaxed operations (6.3); deterministic
    profile (12.4).
  - **Read**: §2.4.8, §4.3.3 (rounding, NaN propagation, each operator); `exec/numerics`.
- [x] **5.4 Numeric conversions** (id 389)
  - **Teaches**: how to read the name of a conversion, and what happens to values that don't fit.
  - **Needs**: 5.2, 5.3
  - **Facts**:
    - Names read `target.operation_source`: `i64.extend_i32_s` gives an `i64` from an `i32`.
    - `i32.wrap_i64` keeps the low 32 bits. `i64.extend_i32_s` and `_u` extend.
    - `iNN.trunc_fMM_s` and `_u` round toward zero and **trap** on NaN, infinities and values out of
      range. The range is checked after truncation: $-0.9$ is accepted by `trunc_u` and gives 0.
    - `trunc_sat` never traps: NaN gives 0, values out of range give the nearest bound.
    - `fNN.convert_iMM_s` and `_u` round when the integer has too many bits: `i64` to `f64` can lose
      precision, `i32` to `f64` is exact.
    - `f32.demote_f64` rounds and can give an infinity; `f64.promote_f32` is exact.
    - `reinterpret` keeps the bits and changes the type: `i32.reinterpret_f32` of 1.0 is `0x3F800000`.
      It is the only way to look at the bits without going through memory.
    - Compiling a C cast: `trunc` traps where C has undefined behaviour; `trunc_sat` was added in 2.0
      for languages that want saturation.
  - **Not here**: vector conversions (6.3); JavaScript conversions (15.3).
  - **Read**: §2.4.8, §4.3.4; `exec/numerics`.

### Batch 6: vectors

- [x] **6.1 Vectors, shapes and lanes** (id 391)
  - **Teaches**: what a `v128` value is, how it is divided into lanes, and how lanes are filled, moved
    and read.
  - **Needs**: 5.1, 4.1
  - **Facts**:
    - `v128` is the only vector type: 128 bits, with no lane type of its own. The instruction chooses
      the shape: `i8x16`, `i16x8`, `i32x4`, `i64x2`, `f32x4`, `f64x2`.
    - `v128.*` instructions (`and`, `or`, `xor`, `not`, `andnot`, `bitselect`, `any_true`) work on bits,
      without a shape.
    - `splat` copies a scalar to all lanes; `extract_lane` reads one, with `_s` or `_u` for 8 and 16
      bits; `replace_lane` changes one. The lane number is an immediate, checked by validation.
    - `i8x16.shuffle`: 16 immediate indices from 0 to 31, over the bytes of two operands.
    - `i8x16.swizzle`: indices in a second vector, computed at run time; an index of 16 or more gives
      0.
    - Loads: `v128.load`; `load8x8_s`, `load16x4_s`, `load32x2_s` (and `_u`) read 8 bytes and widen
      each lane; `load8_splat` to `load64_splat`; `load32_zero` and `load64_zero` fill the low lane and
      put 0 in the rest; `load8_lane` to `load64_lane` replace one lane. Stores: `v128.store` and
      `store8_lane` to `store64_lane`.
    - `v128.const` is written with a shape in the text (`v128.const i32x4 1 2 3 4`), which isn't kept in
      the value.
    - Lane 0 is at the lowest address in memory.
  - **Not here**: arithmetic (6.2); narrowing and widening of values already loaded (6.3).
  - **Read**: §2.2.4, §2.3.2, §2.4.5, §2.4.9, §4.6.8, §4.6.11, §6.5.10; `syntax/instructions`.
- [x] **6.2 Lane-wise arithmetic and comparisons** (id 392)
  - **Teaches**: what vector operations compute in each lane, and how masks replace branches.
  - **Needs**: 6.1, 5.2, 5.3
  - **Facts**:
    - An operation applies to each lane independently. None of them traps; there is no integer
      division.
    - Integer `add`, `sub`, `mul` wrap in the lane; there is no `mul` for `i8x16`.
    - `add_sat`, `sub_sat` (`_s`, `_u`) saturate to the bounds of the lane; only `i8x16` and `i16x8`.
    - `avgr_u` is $(a+b+1)/2$, without intermediate overflow (`i8x16`, `i16x8`).
    - `i16x8.q15mulr_sat_s` multiplies fixed-point Q15 numbers: $(ab + 2^{14}) \gg 15$, saturated.
      Only $-1 \times -1$ saturates.
    - Floating-point `min`, `max` follow the scalar rules (NaN, zeros). `pmin(a, b)` is `b` if $b < a$,
      else `a`; `pmax(a, b)` is `b` if $a < b$, else `a`: like the C++ `std::min` and `std::max`, so a
      NaN in the second operand is ignored.
    - Comparisons give a mask: all ones or all zeros in each lane, not 0 or 1.
    - `v128.bitselect(a, b, m)` takes the bits of `a` where `m` is 1, of `b` elsewhere: a `select` for
      each lane, with a comparison as mask.
    - `any_true`: some bit is 1; `all_true`: no lane is 0; `bitmask`: the top bit of each lane, in an
      `i32`.
    - Shifts take one `i32` count for all lanes, modulo the lane width.
    - `popcnt` exists only for `i8x16`; `i64x2` has only signed order comparisons, and no `min` or
      `max`.
  - **Not here**: operations that change the lane width, relaxed versions (6.3).
  - **Read**: §2.4.9 (list, with the shapes allowed), §4.3.2, §4.3.3 (`fpmin`, `fpmax`), §4.3.5,
    §4.6.11; `exec/numerics`.
- [x] **6.3 Changing lane width and relaxed instructions** (id 393)
  - **Teaches**: how to pass between lane widths, and why some instructions may give different results
    on different machines.
  - **Needs**: 6.2, 5.4
  - **Facts**:
    - `narrow` halves the lane width: it takes two vectors and concatenates them (first operand in the
      low lanes), with saturation. `_s` and `_u` are about the result: the input is read as signed in
      both.
    - `extend_low` and `extend_high` (`_s`, `_u`) widen one half, since the whole doesn't fit.
    - `extmul_low`, `extmul_high`: extend, then multiply, so without overflow.
    - `extadd_pairwise`: adds neighbouring lanes into a wider lane.
    - `i32x4.dot_i16x8_s`: multiplies the lanes, then adds neighbouring products.
    - Conversions between 32-bit and 64-bit lanes use half of a vector: `convert_low`, `promote_low`
      read the low half; `trunc_sat_..._zero`, `demote_..._zero` put 0 in the high half. Only the
      saturating truncation exists.
    - Relaxed instructions (3.0) let each engine use the fastest instruction of its processor where
      processors disagree. The result is one of a small fixed set, and the choice must stay the same
      during an execution. They are not undefined behaviour.
    - `relaxed_madd` is $ab+c$ and `relaxed_nmadd` $-ab+c$, with one or two roundings.
      `relaxed_min`, `relaxed_max` vary for NaN and opposite zeros; `relaxed_swizzle` for indices 16
      to 127 (0, or the index modulo 16); `relaxed_trunc` for NaN and out of range;
      `relaxed_laneselect` when a mask lane is neither all ones nor all zeros; `relaxed_q15mulr_s`
      for two minimums; relaxed dot products when a lane of the second operand is negative.
    - The deterministic profile fixes one choice for each.
  - **Not here**: profiles in general (12.4); other non-determinism (12.1).
  - **Read**: §2.4.9, §4.3.3, §4.3.4 (narrow, relaxed truncation), §4.3.5, §4.3.6, §7.2;
    `exec/numerics`. Trap: in the PDF, the formal rule of `narrow` seems to repeat an index; use the
    prose.

### Batch 7: types of references

- [x] **7.1 Reference types and heap types** (id 395)
  - **Teaches**: how reference types are built, and how the abstract heap types are ordered.
  - **Needs**: 2.2
  - **Facts**:
    - A reference type is `(ref ht)` or `(ref null ht)`: a heap type and whether null is allowed.
      `(ref ht)` is a subtype of `(ref null ht)`.
    - A heap type is abstract (`func`, `any`...) or concrete (an index to a defined type).
    - Internal hierarchy: `any` > `eq` > `i31`, `struct`, `array` > concrete structures and arrays >
      `none`.
    - Three others: `func` > concrete functions > `nofunc`; `extern` > `noextern`; `exn` > `noexn`.
    - The hierarchies are disjoint: no common supertype. So an engine may represent them
      differently.
    - `eq` groups what `ref.eq` can compare; functions are not in it.
    - The bottom types (`none`, `nofunc`...) have no value, but `(ref null none)` holds null, and is a
      subtype of every nullable type of its hierarchy.
    - Shorthands are all nullable: `funcref` is `(ref null func)`; also `anyref`, `eqref`, `i31ref`,
      `structref`, `arrayref`, `externref`, `exnref`, `nullref`, `nullfuncref`...
    - References are opaque: their bits can't be observed.
    - A nullable reference defaults to null; a non-nullable one has no default value, hence the
      initialisers of tables and the rule on locals.
  - **Not here**: concrete types and their subtyping (7.2, 7.3); casts, conversion between `any` and
    `extern` (8.2).
  - **Read**: §2.3.4–2.3.6, §3.3.3, §3.3.4; `syntax/types`, `valid/matching`.
- [x] **7.2 Structure and array types** (id 396)
  - **Teaches**: how the types of garbage-collected data are described.
  - **Needs**: 7.1
  - **Facts**:
    - A composite type is a structure, an array or a function type.
    - Structure: fields of different types, accessed by a static index. Array: elements of one type,
      accessed by a dynamic index; the length is chosen at creation and isn't part of the type.
    - Each field, or the element of an array, is mutable (`mut`) or immutable, immutable by default.
    - Storage types: any value type, or the packed types `i8` and `i16`, which exist only in fields
      and elements and are read as `i32`.
    - Structures and arrays live outside linear memory, on a heap managed by the engine. The code has
      no address for them, can't compute a pointer to a field, and can't free them.
    - Garbage collection isn't observable by the program: the specification only allocates.
    - Purpose: languages with a garbage collector don't have to ship their own collector, and can share
      the host's.
    - A structure or an array can't be stored inline in another: only a reference to it.
    - Text: `(type $p (struct (field $x f64) (field $y (mut f64))))`, `(type $s (array (mut i8)))`.
  - **Not here**: subtyping (7.3); instructions (8.1).
  - **Read**: §2.3.9, §3.2.10; `syntax/types`.
- [x] **7.3 Recursive types and subtyping** (id 397)
  - **Teaches**: when two defined types are the same, and when one is a subtype of the other.
  - **Needs**: 7.2
  - **Facts**:
    - `(rec ...)` groups types that may refer to each other. A type outside a group is a group of one,
      which may refer to itself.
    - Two types are equal if their whole groups have the same structure and they are at the same
      position (iso-recursive equivalence). So the same structure in groups of different contents gives
      different types, and names don't matter.
    - As equality is structural on groups, it also works across modules, without a common declaration.
    - Subtyping between defined types is **declared**: `(sub $super (struct ...))`. Two unrelated types
      with compatible fields are not subtypes.
    - At most one supertype, defined before, not final; the contents must match it. So no cycles.
    - A type written without `sub` is final: it can't have subtypes. To extend a type, declare it with
      `sub`.
    - Structures: the subtype can add fields at the end (width) and refine the immutable ones (depth).
    - Immutable fields are covariant; mutable fields must be equivalent. The same for array elements.
    - Functions: parameters contravariant, results covariant.
  - **Not here**: abstract heap types (7.1); casts (8.2); syntax abbreviations (14.2).
  - **Read**: §2.3.10, §3.1.2, §3.1.3, §3.2.11, §3.3.8–3.3.10; `valid/conventions`, `valid/types`,
    `valid/matching`.

### Batch 8: working with references

- [x] **8.1 Structure and array instructions** (id 398)
  - **Teaches**: how to create, read and change structures and arrays.
  - **Needs**: 7.2
  - **Facts**:
    - `struct.new x` pops one value per field, in order; `struct.new_default x` needs every field to
      have a default. Both give a non-null reference.
    - `struct.get x i` for ordinary fields; packed fields need `struct.get_s` or `struct.get_u`.
      `struct.set` needs a mutable field, and wraps the value for a packed one.
    - Arrays: `array.new` (initial value, length), `array.new_default` (length), `array.new_fixed x n`
      (n values from the stack), `array.new_data` and `array.new_elem` (offset, length; from a
      segment).
    - `array.new_data`: the offset is in bytes, the length in elements; not for arrays of references.
    - `array.get` (`_s`, `_u`), `array.set`, `array.len`; indices and lengths are `i32`.
    - `array.fill`, `array.copy` (destination first, correct with overlap), `array.init_data`,
      `array.init_elem`: the destination must be mutable.
    - Traps: null reference, for all accesses; index or range out of bounds, for arrays. A field index
      is checked by validation, so it can't be out of bounds.
    - The accesses take a nullable reference: the null check is part of the instruction.
    - No instruction frees an object.
  - **Not here**: types (7.2); null checks and casts (8.2).
  - **Read**: §2.4.7, §3.4.7, §4.6.9; `syntax/instructions`, `exec/instructions`.
- [x] **8.2 Null checks, casts and unboxed scalars** (id 399)
  - **Teaches**: how to test and refine the type of a reference, and how `i31` avoids allocating.
  - **Needs**: 7.1, 3.1
  - **Facts**:
    - `ref.null ht`, `ref.is_null` (0 or 1), `ref.as_non_null` (traps on null), `ref.func x` (non-null
      reference to a function, with its exact type).
    - `ref.eq` compares two `eqref`: structures and arrays by identity, `i31` by value. Not for
      functions or `externref`.
    - `ref.test rt` gives 0 or 1; `ref.cast rt` gives the refined reference or traps. Null passes only
      if `rt` is nullable.
    - `br_on_null l` branches on null, without the reference; otherwise continues with it, non-null.
      `br_on_non_null l` branches with the reference; otherwise continues without it.
    - `br_on_cast l rt1 rt2` branches if the value has type `rt2`, with the refined type;
      `br_on_cast_fail` branches if it doesn't. `rt2` must be a subtype of `rt1`. They avoid a test
      followed by a cast.
    - `ref.i31` makes a reference from the low 31 bits of an `i32`; `i31.get_s`, `i31.get_u` read it
      and trap on null.
    - 31 bits because engines can use one bit to tell it from a pointer: the scalar is stored in the
      reference, without allocation. Useful for small integers in a uniform representation.
    - `any.convert_extern` and `extern.convert_any` pass between host references and the internal
      hierarchy, without loss; null stays null.
  - **Not here**: `call_ref` (3.2); JavaScript values as `externref` (15.3).
  - **Read**: §2.4.2, §2.4.6, §2.4.7, §3.4.6, §3.4.8, §3.4.9, §4.6.2, §4.6.9; `syntax/instructions`.

### Batch 9: principles of validation

- [x] **9.1 Reading the formal notation** (id 402)
  - **Teaches**: how to read the grammars, typing rules and reduction rules of the specification.
  - **Needs**: 1.3
  - **Facts**:
    - Every rule is given twice, in prose and in formal notation; the two are equivalent, and the prose
      is enough to understand the language. Both are generated from one source, written in SpecTec.
    - Sequences: $A^n$ ($n$ times), $A^*$ (any number), $A^+$ (at least one), $A^?$ (optional),
      $\epsilon$ (empty), $|s|$ (length), $s[i]$ (element, from 0), $s[i : n]$ (slice of length $n$).
    - Records: $\{\mathsf{field}\ value, \dots\}$, access $r.\mathsf{field}$, and $\oplus$ to append
      records field by field.
    - A list in the syntax has fewer than $2^{32}$ elements.
    - Judgement $C \vdash A : T$: in context $C$, $A$ is valid with type $T$.
    - Inference rule: premises above the line, conclusion below: if all the premises hold, the
      conclusion holds. An axiom has no premise.
    - Example: `i32.add` is an axiom, $C \vdash$ `i32.add` $:$ `i32 i32` $\to$ `i32`; `global.get x`
      has the premise that global $x$ exists in $C$.
    - Reduction: $s; f; instr^* \hookrightarrow s'; f'; instr'^*$: one step of execution, with store
      $s$ and frame $f$, omitted when the rule doesn't use them.
    - Values are written as `const` instructions, so the operand stack is just the values at the left
      of the instructions: `(i32.const 1) (i32.const 2) i32.add` $\hookrightarrow$ `(i32.const 3)`.
    - A mark such as `[!DET]` on a rule excludes it from that profile.
  - **Not here**: what the rules say (9.2, 9.3, 11.2); profiles (12.4); grammar of the binary format
    (13.1).
  - **Read**: §2.1, §3.1.7, §3.1.8, §4.1, §5.1.1; `syntax/conventions`, `valid/conventions`,
    `exec/conventions`.
- [x] **9.2 Principles of validation** (id 403)
  - **Teaches**: what validation checks, with what information, and what it guarantees.
  - **Needs**: 9.1
  - **Facts**:
    - Only valid modules can be instantiated. Validation is static and needs only the module.
    - The rules are declarative: they say what is valid, not how to check it. The algorithm is given
      separately.
    - The context $C$ describes what is in scope: types, tags, globals, memories, tables, functions,
      data and element segments, locals, labels, return type, and the functions that `ref.func` may
      use.
    - The label stack is the part of the context that changes with nesting.
    - Outside function bodies, locals, labels and return type are empty.
    - An instruction type is $t_1^* \to_{x^*} t_2^*$: operands popped, results pushed, and the locals
      $x^*$ that it sets. `local.set x` has type $t \to_x \epsilon$.
    - A local has the status *set* or *unset*. Parameters and locals with a default value are set from
      the start; `local.get` needs *set*.
    - The bottom type `bot` can't be written in a program: it serves for unknown types in unreachable
      code.
    - As types are known statically, the engine needs no type check at run time except where an
      instruction asks for one (casts, `call_indirect`).
    - An engine may delay the validation of a function body until its first call; if it is invalid, each
      call traps.
  - **Not here**: sequences and polymorphism (9.3); modules (10.1); algorithm (10.2); proof (12.2).
  - **Read**: §3.1 (contexts §3.1.6), §3.3.5–3.3.7, §3.4 (introduction), §7.3.2; `valid/conventions`.
- [x] **9.3 Typing instruction sequences** (id 404)
  - **Teaches**: how the types of instructions combine, in particular around branches and in dead code.
  - **Needs**: 9.2, 3.1
  - **Facts**:
    - A sequence is typed by composition: the results of the first part are the operands of the second.
      The empty sequence has type $\epsilon \to \epsilon$.
    - Frame rule: an instruction of type $t_1^* \to t_2^*$ also has type $t^*\,t_1^* \to t^*\,t_2^*$: it
      ignores what is below its operands. Needed to type `i32.const 1, i32.const 2, i32.add`.
    - Subsumption: a sequence can be given a supertype of its type.
    - Value-polymorphic: `drop` and `select` accept any type of operand. An unannotated `select` needs
      a number or vector type.
    - Stack-polymorphic: `unreachable`, `br`, `br_table`, `return`, `return_call` and its variants,
      `throw`, `throw_ref` have any operands and results, because what follows never runs.
    - Dead code is still checked: `unreachable, i32.add` is valid, but
      `unreachable, i64.const 0, i32.add` is not.
    - The type of a label is the result type of a `block` or `if`, but the parameter type of a `loop`.
    - `br_if l` keeps the operands of the label on the stack when it doesn't branch.
    - The labels of `br_table` must have the same number of operands; their types may differ by
      subtyping.
    - A local set inside a block isn't considered set after it, even if every path sets it.
    - A function body must leave exactly the result types: extra values are an error, except after an
      unconditional branch, which discards them.
  - **Not here**: checks by a program (10.2); semantics of branches (3.1).
  - **Read**: §3.4 (introduction), §3.4.1–3.4.3, §3.4.12, §3.3.6, §3.3.7, §7.5; `valid/instructions`.

### Batch 10: validating a module

- [x] **10.1 Validating modules** (id 405)
  - **Teaches**: what is checked for each part of a module, and in what scope.
  - **Needs**: 9.2, 2.3, 7.3
  - **Facts**:
    - The type of a module maps the external types of its imports to those of its exports.
    - A module is closed: its context is built from its own definitions, imports included.
    - Types are checked in order: a type sees only the earlier ones and its own recursion group.
    - Globals are checked in order: an initialiser sees imported and earlier globals.
    - Functions see all the functions, so recursion and any order of definition are possible.
    - Function body: checked with the parameters and locals, one label and a return type, which are the
      results of the function.
    - The start function has type `[] -> []`; the type of a tag has no results.
    - Export names must all be different.
    - Limits: minimum ≤ maximum ≤ largest size for the address type (memory: $2^{16}$ or $2^{48}$ pages;
      table: $2^{32}-1$ or $2^{64}-1$ entries).
    - Offsets of active segments: constant, of the address type of the memory or table. The element type
      must match the table's.
    - The initialiser of a table must match its element type, so a table of non-nullable references needs
      an explicit one.
    - Not checked by validation: that an active segment fits, that imports exist, that an address is in
      bounds.
  - **Not here**: list of constant instructions, scope of `ref.func` (2.3); validity of subtypes (7.3).
  - **Read**: §3.5 (all), §3.2.12–3.2.17; `valid/modules`, `valid/types`.
- [x] **10.2 The validation algorithm** (id 406)
  - **Teaches**: how a validator checks a function body in one pass.
  - **Needs**: 9.3
  - **Facts**:
    - One forward pass over the flat opcodes of the binary format, so it can run inside the decoder,
      while the code is still being downloaded.
    - It simulates the stack with types in place of values. Three stacks: values (types of operands),
      control (one frame per open block), initialisation (locals that have been set).
    - A control frame records: the opcode, the start and end types, the height of the value stack and
      of the initialisation stack at the entry, and an `unreachable` flag.
    - Popping below the height of the current frame is an error: a block can't touch the operands
      outside it.
    - After an unconditional branch, the value stack is cut to the height of the frame and the flag is
      set. Popping from this empty stack then gives `Bot`, which matches any type.
    - But values pushed after the branch have their real types, so errors in dead code are still found.
    - `end` pops the end types, checks that the height is back to that of the entry, resets the locals
      set in the block, and pushes the end types.
    - `else` is accepted only if the open frame is an `if`.
    - Branch to a label: use the start types for a `loop`, the end types otherwise.
    - Types are made canonical beforehand, so comparing two types takes constant time.
    - Good card: run it by hand on a sequence of 4 or 5 instructions.
  - **Not here**: the declarative rules (9.3).
  - **Read**: §7.6; `appendix/algorithm`.

### Batch 11: execution

- [x] **11.1 Store, instances and addresses** (id 408)
  - **Teaches**: what exists at run time, and how the parts refer to each other.
  - **Needs**: 1.2, 9.1
  - **Facts**:
    - The store holds all that has been allocated: instances of functions, tables, memories, globals,
      tags, data and element segments, structures, arrays and exceptions.
    - An address identifies an instance in the store. An index is static and local to a module; an
      address is dynamic and global to the store. (An address of a memory instance isn't an address of
      a byte inside it.)
    - A module instance maps the indices of a module to addresses, and lists its exports. Everything
      not exported stays private.
    - Two instances of a module share the code, not the state, unless they import the same memory,
      table or global.
    - A function instance is a closure over its module instance: when called from another module, it
      still uses its own memory and globals. A host function has host code in place of a body.
    - The instances of memories and tables record their type, with the current size as minimum.
    - Dropping a segment empties its instance.
    - Addresses are abstract: the code can't see them, and the specification has no deallocation, but an
      implementation can collect what is unreachable.
    - The result of a computation is a sequence of values, an uncaught exception, or a trap.
  - **Not here**: stack and frames (11.2); how instances are created (11.3).
  - **Read**: §4.2.1–4.2.16, §4.4, §4.5; `exec/runtime`, `exec/values`, `exec/types`.
- [x] **11.2 Stack, frames and reduction** (id 409)
  - **Teaches**: how the specification defines execution, one small step at a time.
  - **Needs**: 9.1, 11.1, 3.1
  - **Facts**:
    - The formal stack holds values, labels, frames and handlers, interleaved: one stack for operands,
      control and calls.
    - A label has an arity (number of values that a branch carries) and a continuation: what to execute
      after a branch to it. Empty for a `block`; the loop itself for a `loop`.
    - A frame has the arity of the function's results, its locals, and its module instance.
    - Entering a block pushes a label under its parameters; reaching the end pops it and keeps the
      values. A branch pops everything down to the label, keeps as many values as the arity, and runs
      the continuation.
    - A handler holds the clauses of a `try_table`.
    - A configuration is a store, a frame and an instruction sequence. Reduction rewrites the first
      instruction that isn't a value, inside the innermost label or frame.
    - Administrative instructions exist only in these rules, never in a module: labels, frames and
      handlers under execution, references to addresses, `trap`.
    - `trap` discards everything around it, step by step, until it is the whole sequence.
    - Reduction ends with values, an exception or a trap, or never ends.
    - It is a specification device: engines compile the code and don't manipulate labels.
    - Good card: reduce a small `block` with a `br` by hand.
  - **Not here**: informal use of branches (3.1); progress and preservation (12.2).
  - **Read**: §4.1.2, §4.2.17–4.2.19, §4.6.2–4.6.5, §4.6.12, §4.6.13; `exec/runtime`,
    `exec/instructions`.
- [x] **11.3 Instantiation and invocation** (id 410)
  - **Teaches**: the steps from a module to a running instance, and what happens when one fails.
  - **Needs**: 2.1, 2.3, 11.1
  - **Facts**:
    - Before anything is changed: the module must be valid, the number of imports right, and each
      import must match its declared type. Otherwise, instantiation fails with an error.
    - Then: evaluate the initialisers of globals in order, then of tables, then the element expressions;
      allocate the instances; run the **element** segments, then the **data** segments, each in order;
      call the start function.
    - An active segment behaves like `table.init` then `elem.drop`, or `memory.init` then `data.drop`,
      over its whole length.
    - A trap in a segment, or a trap or exception in the start function, makes instantiation fail after
      some changes. It isn't undone: a shared, imported memory or table keeps what was written.
    - So a function reference written in an imported table by a failed instantiation can still be
      called.
    - Initialisers can't call functions, only take references to them.
    - Invocation from the host: checks the number and types of arguments, then runs the function.
      It gives values, an exception, or a trap.
    - After a trap, the instance isn't destroyed: its exports can be called again, with the state as the
      trap left it.
  - **Not here**: the JavaScript functions that do it (15.1); matching rules (2.1).
  - **Read**: §4.7.1–4.7.3; `exec/modules`.

### Batch 12: guarantees, limits and hosts

- [x] **12.1 Traps, non-determinism and limits** (id 412)
  - **Teaches**: how an execution can stop abnormally, and where two runs or two engines may differ.
  - **Needs**: 3.2, 4.2, 5.4, 6.3, 8.2
  - **Facts**:
    - Causes of traps: `unreachable`; integer division or remainder by zero; overflow of signed division
      or of a trapping float-to-integer conversion; access out of bounds of a memory, table, array or
      segment; null dereference; failed cast; indirect call to a null entry or a wrong type;
      `throw_ref` of null.
    - A trap can't be caught by WebAssembly code. It ends the whole computation and is reported to the
      host. Changes already made to the store stay.
    - Not traps: integer overflow in `add` or `mul`, floating-point division by zero, failure of
      `memory.grow`.
    - Sources of non-determinism: bits of generated NaNs, relaxed vector instructions, failure of
      `memory.grow` and `table.grow`, host functions. All the rest is deterministic.
    - Non-determinism is bounded: a set of allowed results, never undefined behaviour.
    - An implementation may set limits (number and size of definitions, nesting, locals, size of the
      call stack, memory...). The specification gives no minimum, only expects "reasonably" large ones.
    - Exceeding a static limit: the module is rejected. Exceeding one during execution, such as stack
      exhaustion: the computation ends with an error of the implementation.
    - An implementation may not leave out a feature.
  - **Not here**: details of each instruction (its own deck); JavaScript limits and errors (15.1);
    profiles (12.4).
  - **Read**: §4.1.1, §4.2.3 (results), §7.3, §4.6 (search "Trap"); `appendix/implementation`.
- [x] **12.2 Type soundness** (id 413)
  - **Teaches**: what is proved about valid programs, and what it depends on.
  - **Needs**: 9.3, 11.2
  - **Facts**:
    - Soundness gives type safety (values always have the declared types), memory safety (only locations
      defined by the program are read or written) and no undefined behaviour.
    - It also gives encapsulation: no access to the locals of another function, nor to what another
      module doesn't export.
    - Preservation: a step from a valid configuration gives a valid configuration of the same type, with
      a store that extends the previous one.
    - Progress: a valid configuration is finished (values, exception, trap) or can take a step. It never
      gets stuck.
    - Together: a valid program diverges, traps, throws, or ends with values of the right types.
    - To state this, typing is extended to run-time things: store, frames, administrative instructions.
    - Store extension: what only changes in allowed ways. Memories and tables don't shrink, types and
      immutable values don't change, segments can only be emptied.
    - Host functions must respect it as well: they may change the store only by extending it.
    - Principal types: each instruction sequence has a most general type, so a validator doesn't have to
      guess or backtrack.
    - Soundness doesn't say that a program is correct, or that its data in linear memory is safe from
      its own bugs.
    - The proofs have been verified by machine, first by Watt (CPP 2018), after the paper on the design
      (Haas et al., PLDI 2017).
  - **Not here**: the typing rules (9.3).
  - **Read**: §7.4, §7.5; `appendix/properties`.
- [x] **12.3 The embedding interface** (id 414)
  - **Teaches**: what operations a host needs to use WebAssembly, independently of any language.
  - **Needs**: 11.3
  - **Facts**:
    - An embedder connects WebAssembly to a host environment: a browser, a server, an application. The
      appendix describes a suggested interface, not a mandatory API.
    - The operations are written as pure functions on the store: they take it and return the new one.
    - Life cycle: `store_init`, `module_decode` (binary) or `module_parse` (text), `module_validate`,
      `module_instantiate`, `instance_export`, `func_invoke`.
    - `module_imports` and `module_exports` describe a module before instantiation.
    - Failures are of two sorts: an *error* returned by the operation, and an *exception* thrown by the
      code. A trap is reported as an error.
    - After an error in instantiation or invocation, the store may have changed, so it is returned too.
    - `func_alloc` makes a host function, which can then be given as an import.
    - Operations on memories (`mem_alloc`, `mem_read`, `mem_write`, `mem_size`, `mem_grow`), and the same
      for tables; `global_alloc`, `global_read`, `global_write`; tags and exceptions.
    - They return an error where the instruction would trap or give $-1$: `mem_grow` gives an error.
      `global_write` to an immutable global is an error.
    - The host must respect the pre-conditions (valid addresses, right types); an embedder may leave
      out operations, such as parsing the text format.
    - The JavaScript API is defined on top of these functions.
  - **Not here**: JavaScript API (15.1–16.3).
  - **Read**: §7.1; `appendix/embedding`.
- [x] **12.4 Versions and profiles** (id 415)
  - **Teaches**: what each release added, how compatibility is kept, and what profiles are for.
  - **Needs**: 1.1
  - **Facts**:
    - 2.0: sign extension, saturating float-to-integer conversions, multiple results, reference types,
      table instructions, multiple tables, bulk memory and table instructions, vectors.
    - 3.0: extended constant expressions, tail calls, exception handling, multiple memories, 64-bit
      addresses, typed references, garbage collection, relaxed vectors, profiles, custom annotations.
    - Backward compatibility: a valid module stays valid, and an execution that doesn't trap keeps its
      behaviour. A module that was invalid, or an operation that trapped, may get a meaning.
    - The version number in the binary format is still 1: features are added without changing it.
    - The opcode `0xFF` will never be allocated, so it can be used for private extensions.
    - A profile is a subset of the language for a class of environments. It omits constructs (syntactic)
      or excludes behaviours (semantic); it never adds or changes any.
    - Two are defined: full (`FUL`) and deterministic (`DET`).
    - `DET`: every generated NaN is canonical and positive, and relaxed instructions have one fixed
      result. `memory.grow` and `table.grow` can still fail non-deterministically.
    - Useful where all machines must compute the same result, such as blockchains or replay.
    - Tools should produce code that is correct under the full profile; profiles aren't for versioning,
      nor to be tested at run time.
  - **Not here**: relaxed instructions (6.3); NaN rules (5.3).
  - **Read**: §7.2, §7.8; `appendix/changes`, `appendix/profiles`. "Blockchains or replay" is general
    knowledge, not from the specification.

### Batch 13: binary format

- [x] **13.1 Binary encoding of values** (id 418)
  - **Teaches**: how numbers, names and lists are written as bytes.
  - **Needs**: 5.1
  - **Facts**:
    - Integers use LEB128: 7 bits per byte, the lowest first; the top bit says that another byte
      follows.
    - Unsigned LEB128 for indices and sizes; signed (two's complement) for integer constants. Example:
      624485 is `E5 8E 26` (usual example, not in the specification: recompute it).
    - `i32.const` uses the signed form, so 64 takes 2 bytes (`C0 00`), since `40` means $-64$.
    - At most $\lceil N/7 \rceil$ bytes: 5 for 32 bits, 10 for 64 bits.
    - Several encodings of a number are allowed within this limit: 3 is `03` or `83 00`, $-2$ is `7E` or
      `FE 7F`. Tools use it to reserve room for a number to fill in later.
    - Unused bits of the last byte must be 0, or copies of the sign: `83 10` is malformed for 8 bits.
    - Floats: the 4 or 8 bytes of IEEE 754, little endian, not LEB128.
    - Lists: number of elements, then the elements.
    - Names: length in bytes (not in characters), then UTF-8, without a final zero.
    - File extension `.wasm`, media type `application/wasm`.
  - **Not here**: sections (13.2); opcodes (13.3).
  - **Read**: §5.1, §5.2; `binary/conventions`, `binary/values`.
- [x] **13.2 Sections of a binary module** (id 419)
  - **Teaches**: how a `.wasm` file is laid out, and why.
  - **Needs**: 1.2, 13.1
  - **Facts**:
    - Preamble of 8 bytes: `00 61 73 6D` (`\0asm`), then version `01 00 00 00`. This is also the smallest
      valid module.
    - A section is an id (1 byte), a size in bytes (`u32`), and contents. The size allows skipping it.
    - Ids: 0 custom, 1 type, 2 import, 3 function, 4 table, 5 memory, 6 global, 7 export, 8 start,
      9 element, 10 code, 11 data, 12 data count, 13 tag.
    - Order: by id, except that tag is between memory and global, and data count between element and
      code. Each at most once; custom sections anywhere, any number.
    - A missing section is the same as an empty one.
    - Functions are split in two: type indices in the function section, bodies in the code section, so
      that the signatures are known before the bodies arrive (streaming, parallel compilation). The two
      must have the same length.
    - Locals are compressed: pairs of count and type.
    - Each body has its size, so it can be skipped or compiled in parallel.
    - Data count: number of data segments, required if the code uses a data index (`memory.init`,
      `data.drop`...), because the data section comes after the code.
    - Data segment flags: 0 active in memory 0, 1 passive, 2 active with a memory index. Element
      segments: 0 to 7, a bit field.
    - A wrong size, order or count makes the module malformed, not just invalid.
    - Good card: read a small module byte by byte (`(func (export "f") (result i32) i32.const 42)`).
  - **Not here**: custom sections and names (13.4); types and opcodes (13.3).
  - **Read**: §5.5; `binary/modules`.
- [x] **13.3 Binary encoding of types and instructions** (id 420)
  - **Teaches**: how types and instructions are recognised byte by byte. The aim is the principles, not
    memorising opcodes.
  - **Needs**: 13.1, 7.1
  - **Facts**:
    - Number types go down from `7F`: `i32` `7F`, `i64` `7E`, `f32` `7D`, `f64` `7C`; `v128` `7B`.
    - `funcref` `70`, `externref` `6F`; general forms `63 ht` for `(ref null ht)` and `64 ht` for
      `(ref ht)`.
    - `func` types start with `60`, structures `5F`, arrays `5E`; `rec` `4E`, `sub` `50`, `sub final`
      `4F`.
    - These bytes are small negative numbers in signed LEB128, so that a type index (positive) can be
      at the same place without ambiguity.
    - Block type: `40` for nothing, a value type, or a type index as a signed 33-bit integer.
    - Limits: `00` minimum only, `01` with maximum; `04` and `05` the same with 64-bit addresses.
    - Common instructions take 1 byte: `00` `unreachable`, `0B` `end`, `10` `call`, `20` `local.get`,
      `41` `i32.const`, `6A` `i32.add`.
    - Prefixes followed by a `u32`: `FB` garbage collection, `FC` saturating conversions and bulk
      operations, `FD` vectors.
    - Blocks aren't nested by size: `end` (`0B`) closes a block, and also ends each function body and
      constant expression. `else` is `05`.
    - Memory argument: alignment exponent, then offset; bit 6 of the first number says that a memory
      index follows it.
    - `call_indirect` encodes the type index first, then the table index: the opposite of the text.
  - **Not here**: sections (13.2).
  - **Read**: §5.3, §5.4; `binary/types`, `binary/instructions`.
- [x] **13.4 Custom sections and names** (id 421)
  - **Teaches**: how a module carries information that isn't part of its semantics, such as debug names.
  - **Needs**: 13.2
  - **Facts**:
    - A custom section (id 0) is a name and free bytes. It has no effect on the semantics, and errors
      in its contents or placement must not make the module invalid.
    - Uses: debugging information, metadata of tools.
    - Identifiers of the text format (`$x`) aren't in the binary format: only indices are. The `name`
      section keeps them for debuggers and disassemblers.
    - The `name` section should appear once, after the data section.
    - Subsections: 0 module, 1 functions, 2 locals, 4 types, 10 fields, 11 tags; in increasing order,
      each at most once.
    - Name map: pairs (index, name) by increasing index; indices are unique, names need not be. Indirect
      map, for locals (by function) and fields (by type): an index to a name map.
    - Text: `(@name "...")` after the identifier gives a name with any characters, and has precedence
      over the identifier.
    - Text: `(@custom "name" (before|after section) "data")` writes any custom section; by default, after
      the last section.
    - From JavaScript, `WebAssembly.Module.customSections(module, name)` gives the contents.
  - **Not here**: syntax of annotations in general (14.1); names in stack traces (16.3).
  - **Read**: §5.5.3, §7.7; `binary/modules`, `appendix/custom`.

### Batch 14: text format

- [x] **14.1 Lexical format and literals** (id 423)
  - **Teaches**: how the text format is cut into tokens, and how to write numbers and strings.
  - **Needs**: 5.1
  - **Facts**:
    - S-expressions: nested parentheses, each starting with a keyword. Usual extension: `.wat`.
    - The text format can write every module; it is defined by its translation to the abstract syntax,
      after expanding abbreviations.
    - Comments: `;; to the end of the line`, and `(; block ;)`, which can be nested.
    - Tokens are the longest possible match and must be separated by white space, parentheses or
      comments: `0$x` is one reserved (invalid) token.
    - Annotations `(@id ...)` can appear anywhere and are ignored, like white space, by tools that don't
      know them.
    - Integers: decimal or hexadecimal, `_` between digits (`1_000_000`, `0xFF`). `i32.const` accepts
      $-2^{31}$ to $2^{32}-1$: `-1` and `0xffffffff` are the same value.
    - Floats: decimal or hexadecimal with a power of 2 (`0x1.8p3` is 12), `inf`, `nan`, `nan:0x...` for
      a payload. Hexadecimal can avoid any rounding. A literal that would overflow to infinity is an
      error.
    - Strings are sequences of bytes: characters give their UTF-8 bytes, `\hh` one raw byte, `\u{...}` a
      Unicode character; also `\t \n \r \" \' \\`.
    - Names (imports, exports) are strings that must be valid UTF-8; data strings can be any bytes.
    - Identifiers: `$` and printable ASCII characters except space, quotes, comma, semicolon and
      brackets; or `$"any name"`.
  - **Not here**: `@name`, `@custom` (13.4); modules (14.2).
  - **Read**: §6.1–6.3; `text/conventions`, `text/lexical`, `text/values`.
- [x] **14.2 Modules in the text format** (id 424)
  - **Teaches**: how to write a module by hand, and what the abbreviations expand to.
  - **Needs**: 1.2, 2.3, 14.1
  - **Facts**:
    - Definitions can be in any order and used before they are written, except that imports must come
      before any function, table, memory, global or tag definition.
    - An index can be a number or an identifier. Each index space has its own identifiers, unique in it:
      `$x` can be both a function and a global.
    - Function: `(func $f (param $x i32) (result i32) (local $y i32) ...)`. `(param i32 i32)` is short for
      two anonymous parameters.
    - Type use: `(type $t)`, with or without the parameters and results repeated (they must agree), or
      only parameters and results: then the first matching type is used, or one is added at the end.
    - Inline export and import: `(func $f (export "f") ...)`, `(memory (import "m" "mem") 1)`. Several
      exports can be written, the import last.
    - `(memory (data "..."))`: size rounded up to a page, contents at offset 0, minimum equal to
      maximum. `(table funcref (elem $f $g))`: the same, with the exact number of entries.
    - `(data (i32.const 8) "...")`: memory 0 by default, and one folded instruction stands for
      `(offset ...)`.
    - `(module ...)` can be omitted around the fields of a file.
    - `(memory i64 1)` for 64-bit addresses; `i32` by default.
    - A type without `rec` or `sub` is alone in its group and final.
    - Good card: write a module that exports an addition.
  - **Not here**: instructions (14.3); meaning of the segments (2.3).
  - **Read**: §6.4, §6.6; `text/types`, `text/modules`.
- [x] **14.3 Instructions in the text format** (id 425)
  - **Teaches**: the flat and folded ways to write code, and labels.
  - **Needs**: 3.1, 14.1
  - **Facts**:
    - Flat: instructions in the order of execution. Folded: operands nested in the instruction,
      `(i32.add (local.get $x) (i32.const 2))` for `local.get $x`, `i32.const 2`, `i32.add`.
    - Folding is only syntax: it isn't checked that the nested instructions give the operands. Both can
      be mixed.
    - Conversion: write the operands from left to right, then the instruction.
    - Folded blocks have no `end`: `(block $l (result i32) ...)`.
    - Folded `if`: `(if (result i32) (cond) (then ...) (else ...))`; the condition comes before `then`.
      Flat: `if ... else ... end`. An empty `else` can be omitted.
    - Labels: `$name` after `block`, `loop`, `if` or `try_table`; branches use the name or the relative
      depth. An inner label hides an outer one with the same name.
    - The label may be repeated after `end` and `else`, and must then be the same.
    - `offset=` is 0 by default; `align=` is in bytes (a power of two), by default the natural alignment.
      No space around `=`.
    - Memory and table indices are omitted for 0. `(call_indirect $table (type $t))`: table first.
    - Parameter names aren't allowed in the type of a `call_indirect` or of a block.
  - **Not here**: semantics of the instructions (their own decks); encoding (13.3).
  - **Read**: §6.5; `text/instructions`.

### Batch 15: JavaScript API, part 1

The names in `js-api/index.bs` are the headings to search for; there is no section number.

- [x] **15.1 Compiling and instantiating from JavaScript** (id 427)
  - **Teaches**: how to load a module from JavaScript, and which error comes from which step.
  - **Needs**: 2.1, 11.3
  - **Facts**:
    - `WebAssembly.validate(bytes)` gives a Boolean; `compile(bytes)` a promise of a `Module`.
    - `instantiate(bytes, imports)` gives a promise of `{module, instance}`; `instantiate(module, imports)`
      a promise of the `Instance` alone.
    - `new WebAssembly.Module(bytes)` and `new WebAssembly.Instance(module, imports)` are synchronous and
      discouraged, since they can block.
    - A `Module` is stateless compiled code, and can be instantiated several times.
    - The import object has two levels: `imports[module][name]`. If the module has imports, it is
      required (`TypeError`), and so is each first level.
    - Functions: any callable. Memories, tables, tags: objects of the API. Globals: a `Global`, or a
      number (`i32`, `f32`, `f64`) or a `BigInt` (`i64`) directly. A wrong kind of value gives a
      `LinkError`.
    - `instance.exports` is a frozen object with a null prototype.
    - `CompileError`: malformed or invalid module, or beyond a limit. `LinkError`: import that doesn't
      match. `RuntimeError`: trap, including in the start function.
    - An exception thrown by an imported JavaScript function passes through WebAssembly to the caller
      unchanged. A stack overflow gives the same error as in JavaScript.
    - `Module.imports(m)` and `Module.exports(m)` list descriptors (`module`, `name`, `kind`);
      `Module.customSections(m, name)` gives copies as `ArrayBuffer`s.
    - The bytes are copied at the call: changing the buffer afterwards has no effect.
    - Limits common to the engines: module of 1 GiB, 1,000,000 functions, 50,000 locals, 1,000
      parameters, function body of 7,654,321 bytes.
  - **Not here**: streaming (16.3); conversions of values (15.3); `builtins` options (16.2).
  - **Read**: `js-api`: The WebAssembly Namespace, Modules, Instances, Error Objects, Error Condition
    Mappings, Implementation-defined Limits.
- [x] **15.2 Memories, tables and globals in JavaScript** (id 428)
  - **Teaches**: how JavaScript creates, reads and grows the state that it shares with WebAssembly.
  - **Needs**: 2.2, 4.2, 15.1
  - **Facts**:
    - `new WebAssembly.Memory({initial, maximum})`, in pages. An invalid descriptor gives a `RangeError`.
    - `memory.buffer` is an `ArrayBuffer` on the memory itself, not a copy: both sides see the changes.
    - `memory.grow(n)` gives the old size in pages, and throws `RangeError` on failure (the instruction
      gives $-1$).
    - Growth detaches the old buffer, whether it comes from JavaScript or from the `memory.grow`
      instruction, and even for 0 pages: views on it have length 0, so read `memory.buffer` again after
      any call that may grow the memory.
    - `toResizableBuffer()` gives a buffer that follows the growth without being detached; it needs a
      maximum (`TypeError` otherwise). `toFixedLengthBuffer()` goes back. Each detaches the former
      buffer. Resizing such a buffer can only grow it, by whole pages.
    - `new WebAssembly.Table({element, initial, maximum}, value)`; `element` is `"anyfunc"` (for
      `funcref`) or `"externref"`. `get`, `set`, `grow`, `length`; out of bounds: `RangeError`.
    - A `"anyfunc"` table accepts only null and exported WebAssembly functions, not ordinary JavaScript
      functions (`TypeError`).
    - `new WebAssembly.Global({value: "i32", mutable: true}, 42)`; read and write `.value`. Writing an
      immutable one gives a `TypeError`. `mutable` is false by default.
    - `address: "i64"` in a descriptor makes a 64-bit memory or table; its sizes and indices are then
      `BigInt`s.
    - The same memory always gives the same object: `exports.mem === exports.mem`, also through another
      instance that re-exports it.
  - **Not here**: conversions (15.3); exceptions (16.1).
  - **Read**: `js-api`: Memories, Tables, Globals, WebAssembly JS Object Caches.
- [x] **15.3 Value conversions and exported functions** (id 429)
  - **Teaches**: what values become when they cross between JavaScript and WebAssembly.
  - **Needs**: 5.1, 8.2, 15.1
  - **Facts**:
    - `i32` to JavaScript: a signed number, so `0xffffffff` arrives as $-1$ (use `>>> 0` for the unsigned
      value).
    - To `i32`: like `| 0`, modulo $2^{32}$, without an error: 3.7 gives 3, `undefined` gives 0.
    - `i64` is a `BigInt` in both directions, signed towards JavaScript, wrapping modulo $2^{64}$ towards
      WebAssembly. A Number for an `i64` throws `TypeError`.
    - `f32`: rounded to the nearest; `f64`: exact. The bits of a NaN aren't preserved.
    - `externref`: any JavaScript value, unchanged; `null` becomes the null reference, `undefined`
      doesn't.
    - `funcref`: null or an exported function. `i31`: a number.
    - `v128` and `exnref` can't cross: calling a function with one in its type throws `TypeError` (at
      each call, not at instantiation).
    - Missing arguments are `undefined` before the conversion; extra ones are ignored. So a missing `i32`
      is 0, and a missing `i64` is an error.
    - Results: none gives `undefined`, one gives the value, several give an array. An imported JavaScript
      function with several results must return an iterable of the exact length.
    - An exported function is a real JavaScript function, but not a constructor (`new` fails). Its `name`
      is its index as a string, its `length` its number of parameters.
    - Exporting a function twice gives the same object. Importing an exported function gives back the
      original WebAssembly function, without a JavaScript wrapper, so its type is checked at link time.
    - An imported JavaScript function is called with `this` undefined.
  - **Not here**: structures and arrays (16.1); BigInt addresses (15.2).
  - **Read**: `js-api`: Exported Functions (with `ToJSValue` and `ToWebAssemblyValue`), Interaction of
    the WebAssembly Store with JavaScript.

### Batch 16: JavaScript API, part 2, and the Web

- [x] **16.1 Exceptions and garbage-collected objects in JavaScript** (id 430)
  - **Teaches**: how exceptions cross the boundary, and what JavaScript sees of a structure or array.
  - **Needs**: 3.3, 7.2, 15.3
  - **Facts**:
    - `new WebAssembly.Tag({parameters: ["i32"]})` makes a tag to import in a module.
    - `new WebAssembly.Exception(tag, [42])` makes an exception to throw from JavaScript; the number of
      values must match the tag.
    - `e.is(tag)` tests the tag; `e.getArg(tag, i)` reads the payload (`TypeError` for another tag,
      `RangeError` for a wrong index). So the payload can be read only by code that has the tag.
    - An exception that WebAssembly doesn't catch arrives in JavaScript as a `WebAssembly.Exception`. It
      isn't an instance of `Error`, and has a `stack` only if created with `{traceStack: true}`, and
      even then the engine may leave it out.
    - Any other value thrown by JavaScript gets the tag `WebAssembly.JSTag`, with one `externref`. A
      module that imports this tag can catch it and read the value; `catch_all` also catches it.
    - An exception with `JSTag` that leaves WebAssembly is thrown as the original JavaScript value, not
      wrapped. `new WebAssembly.Exception(WebAssembly.JSTag, ...)` is refused (`TypeError`).
    - Traps are `RuntimeError`s for JavaScript, but WebAssembly code can't catch them.
    - A structure or array is an opaque object for JavaScript: null prototype, no properties, reading a
      property gives `undefined`, writing throws `TypeError`, not extensible.
    - It can be stored, compared with `===` (identity is preserved) and passed back. To read a field, the
      module must export a function.
  - **Not here**: exceptions inside WebAssembly (3.3).
  - **Read**: `js-api`: Tags, Exceptions, JavaScript exceptions, Garbage Collected Objects; IDL of
    `Exception`.
- [x] **16.2 JavaScript string builtins** (id 431)
  - **Teaches**: how a module can use JavaScript strings without a wrapper in JavaScript.
  - **Needs**: 8.1, 15.1
  - **Facts**:
    - Problem: calling a string operation through an imported JavaScript function costs conversions and a
      call. A builtin is known by the engine at compile time, which can optimise it.
    - Enabled by an option at compilation: `WebAssembly.compile(bytes, {builtins: ["js-string"]})`. The
      module imports them from `"wasm:js-string"`. (The current text also names the set `js/string`, and
      keeps `js-string` for compatibility.)
    - Functions: `cast`, `test`, `fromCharCodeArray`, `intoCharCodeArray`, `fromCharCode`,
      `fromCodePoint`, `charCodeAt`, `codePointAt`, `length`, `concat`, `substring`, `equals`, `compare`.
    - Strings are `externref`; lengths and indices are in UTF-16 code units, as in JavaScript.
    - The array functions use a garbage-collected `(array (mut i16))`, not linear memory.
    - An operand that isn't a string traps, except for `test` (gives 0) and null in `equals`. An index
      out of bounds in `charCodeAt` traps too, where JavaScript gives NaN.
    - They don't look at the current `String.prototype`: changing it has no effect.
    - `importedStringConstants: "m"`: each global imported from module `"m"` is the string of its own
      name: `(import "m" "hello" (global externref))`. No import object is needed for them.
    - A wrong type for the import of a builtin gives a `CompileError`, not a `LinkError`. Imports
      satisfied by builtins aren't listed by `Module.imports`.
    - An unknown set is ignored, so its imports are looked up in the import object: this allows a
      fallback written in JavaScript.
    - Feature detection: `validate` a module that imports a builtin with a wrong type; it is refused only
      if the engine knows the builtin.
  - **Not here**: conversions of ordinary values (15.3).
  - **Read**: `js-api`: Builtins, String Builtins, and "validate builtins and imported strings" in The
    WebAssembly Namespace. The motivation (cost of a call) is in the proposal: `repo/proposals/`.
- [x] **16.3 WebAssembly on the Web** (id 432)
  - **Teaches**: what browsers add: compiling while downloading, sharing modules, and readable stack
    traces.
  - **Needs**: 13.4, 15.1
  - **Facts**:
    - `WebAssembly.compileStreaming(fetch(url))` and `instantiateStreaming(fetch(url), imports)` take a
      `Response`, or a promise of one, and can compile while the bytes arrive.
    - The response must have the MIME type `application/wasm` without parameters, an "ok" status, and be
      same-origin or allowed by CORS; otherwise the promise is rejected with a `TypeError`.
    - Usual error: a server that sends `.wasm` with another type. Workaround: `arrayBuffer()`, then
      `instantiate`.
    - A `Module` can be sent to a worker with `postMessage`, without compiling again; not an `Instance`.
    - It can't be stored (IndexedDB: `DataCloneError`), nor sent outside its agent cluster.
    - Location in a stack trace: `url:wasm-function[index]:0xoffset`: function index, then offset in
      bytes in the module, in hexadecimal.
    - Function names in stack traces come from the `name` section.
    - Security: WebAssembly can do only what the imported JavaScript lets it do. Same threat model as
      JavaScript, same origin policy, Content Security Policy.
    - Memory isn't persistent: it lives as long as the JavaScript objects.
  - **Not here**: non-streaming functions (15.1); custom sections (13.4).
  - **Read**: `web-api` (all); `js-api`: Security and Privacy Considerations.

## Coverage of the specification

Every section of the specification and the decks that cover it.

| section | decks |
|---|---|
| `intro/introduction`, `intro/overview` | 1.1 |
| `syntax/conventions` | 9.1 |
| `syntax/values` | 5.1, 6.1 |
| `syntax/types` | 2.1, 2.2, 3.1, 3.3, 5.1, 7.1, 7.2, 7.3 |
| `syntax/instructions` | 1.3, 3.1–3.3, 4.1–4.3, 5.2, 6.1, 8.1, 8.2 |
| `syntax/modules` | 1.2, 2.1–2.3, 3.3 |
| `valid/conventions` | 7.3, 9.1, 9.2 |
| `valid/types` | 7.3, 10.1 |
| `valid/matching` | 2.1, 7.1, 7.3, 9.3 |
| `valid/instructions` | 2.3, 4.1, 8.1, 9.3 |
| `valid/modules` | 2.3, 10.1 |
| `exec/conventions` | 9.1, 12.1 |
| `exec/runtime` | 11.1, 11.2 |
| `exec/values`, `exec/types` | 11.1 |
| `exec/numerics` | 5.1–5.4, 6.2, 6.3 |
| `exec/instructions` | 1.3, 3.1–3.3, 4.1–4.3, 6.1, 8.1, 8.2, 11.2, 12.1 |
| `exec/modules` | 2.3, 4.2, 4.3, 11.3 |
| `binary/conventions`, `binary/values` | 13.1 |
| `binary/types`, `binary/instructions` | 13.3 |
| `binary/modules` | 13.2, 13.4 |
| `text/conventions`, `text/lexical`, `text/values` | 14.1 |
| `text/types`, `text/modules` | 14.2 |
| `text/instructions` | 14.3 |
| `appendix/embedding` | 12.3 |
| `appendix/profiles` | 6.3, 12.4 |
| `appendix/implementation` | 12.1 |
| `appendix/properties` | 12.2 |
| `appendix/algorithm` | 10.2 |
| `appendix/custom` | 13.4 |
| `appendix/changes` | 12.4 |
| `appendix/index-types`, `appendix/index-instructions`, `appendix/index-rules` | none: lookup tables |
| `js-api` | 15.1–15.3, 16.1, 16.2, 16.3 |
| `web-api` | 16.3 |

The decks teach the ideas and the notable cases, not every rule: for instance, no card lists the
opcodes, and the vector instructions are covered by family.

## Findings

What the reading of each batch changed in the plan or in the cards.

- **Batch 1** (2026-12-22): no change to the plan. Categories created: WebAssembly (367),
  Foundations (368), Language (369), Modules (370), Control flow (371). Facts of the entries that got
  no card of their own: `nop` and `unreachable` (1.3), whose place is with traps (12.1) and
  stack-polymorphic typing (9.3); the absence of threads in release 3.0 (1.1), for 12.1 or 12.4.
- **Batch 2** (2026-12-22): no change to the plan; all the facts used were confirmed. Added from the
  reading: an import is checked against the current size of a memory or table, not its declared
  minimum (§4.5.2, §4.7.1), which has a card in 2.1. Facts of the entries that got no card of their
  own: the equivalence of tag types (2.1), for 3.3; the largest valid size of a table (2.2), for 4.3.
- **Batch 3** (2026-12-22): no change to the plan; all the facts used were confirmed. Added from the
  reading: multiple results (3.2), an `if` with a result needs an `else` (3.1), and handlers of a
  function left by a tail call no longer count (3.3, in an explanation). The equivalence of tag types,
  left over from 2.1, still has no card: it is for 7.3, with the equivalence of types in general.
- **Batch 4** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  Memory and tables (381). `memory.init` on a dropped segment already had its card in 2.3. Fact that
  got no card: the type of the length in a copy between a 32-bit and a 64-bit memory (4.2).
- **Batch 5** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  Numbers and vectors (385); its description doesn't mention vectors yet, to be completed when
  "Vector instructions" is created in batch 6. `extend8_s` (5.2) is in an explanation of 5.4.
- **Batch 6** (2026-12-22): no change to the plan. Category created: Vector instructions (390), under
  Numbers and vectors, whose description now mentions vectors. Correction to the entry of 6.3: the
  result of a relaxed instruction may not always be one of a small set: for `relaxed_trunc` of NaN and
  out of range, §4.3.6 gives a set written **R** that it doesn't define (probably any value). No card
  relies on it. Facts that got no card: the Q15
  multiplication (6.2), and the relaxed `min`, `max`, `trunc`, `laneselect` and dot products (6.3).
- **Batch 7** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  References and garbage collection (394); the category Language (369) now has its 5 children. The
  equivalence of tag types, left over from 2.1, has its card in 7.3. The purpose of `i31` and its
  31 bits have a card in 7.1: 8.2 needs only its instructions.
- **Batch 8** (2026-12-22): no change to the plan; all the facts used were confirmed. This completes the
  category Language (369). The purpose of `i31` is in 7.1, as planned in batch 7.
- **Batch 9** (2026-12-22): no change to the plan; all the facts used were confirmed. Categories created:
  Semantics (400) and Validation (401). Trap: the example of `global.get` in §3.1.8 writes
  `mut t`, but the real rule (§3.4.3) accepts immutable globals too; the card of 9.1 uses `global.set`.
  Facts that got no card: the common source of the prose and the formulas in SpecTec, and profile marks
  such as `[!DET]` (9.1), the latter for 12.4.
- **Batch 10** (2026-12-22): no change to the plan; all the facts used were confirmed. The facts of 10.1
  that already had a card elsewhere were not repeated: order of globals (2.3), unique export names (2.1),
  type of the start function (1.2), initialiser of a table of non-null references (2.2). Fact that got no
  card: the canonical representation of types, which makes comparing them fast (10.2).
- **Batch 11** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  Execution (407). Added from the reading: the bounds of an active segment are checked against the
  real size of an imported memory (11.3, from `test/core/linking.wast`).
- **Batch 12** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  Embedding (411). This completes Foundations and Semantics. The facts left over from batch 1 now have
  their cards: `unreachable` and `nop`, and the absence of threads (12.1). Trap: store extension
  (§7.4.8) says that the type of a memory or table doesn't change, but growing raises its minimum
  (§4.7.1); the card of 12.2 mentions this exception.
- **Batch 13** (2026-12-22): no change to the plan; all the facts used were confirmed. Categories created:
  Formats (416) and Binary format (417); the category WebAssembly (367) now has its 5 children.
  Facts that got no card: the flags of data and element segments (13.2), the encoding of limits and of
  `rec` and `sub` (13.3).
- **Batch 14** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  Text format (422). This completes the category Formats (416).
- **Batch 15** (2026-12-22): no change to the plan; all the facts used were confirmed. Category created:
  JavaScript API (426). Facts that got no card: most of the common limits (15.1), what a stack
  overflow gives (15.1), and `this` in an imported function (15.3). Not in the entries: a new
  `"externref"` table is filled with `undefined`, not null (`DefaultValue`).
- **Batch 16** (2026-12-22): no change to the plan; all the facts used were confirmed. This completes the
  plan: every deck of the tree exists. Facts that got no card: the detection of a builtin with
  `validate`, and the imports that `Module.imports` leaves out (16.2).
- **Additions after the last batch** (2026-12-22): the user accepts up to 15 cards for a deck when its
  theme needs them (10 stays the usual aim). 21 cards added for facts left out above: 4.2 (1), 5.2 (1),
  6.2 (2), 6.3 (4), 10.2 (1), 13.2 (2), 13.3 (2), 15.1 (2), 15.2 (2), 15.3 (2), 16.2 (2). `fc_check`
  therefore gives a warning for these 11 decks, which is expected.
