/** What the editor knows about Python: short plain descriptions for suggestions and for hovering over a word. */
export type Word = [name: string, use: string, about: string]

export const BUILTINS: Word[] = [
  ['print', 'print(value)', 'Shows a value on the screen.'],
  ['input', 'input("Question: ")', 'Asks for a line of text. It always gives text, so use int() for numbers.'],
  ['len', 'len(items)', 'How many items there are.'],
  ['range', 'range(stop)', 'Numbers from 0 up to, but not including, stop.'],
  ['int', 'int(value)', 'Turns text or a decimal into a whole number.'],
  ['float', 'float(value)', 'Turns a value into a decimal number.'],
  ['str', 'str(value)', 'Turns a value into text.'],
  ['bool', 'bool(value)', 'True or False. Empty and zero count as False.'],
  ['list', 'list(items)', 'Makes a list.'],
  ['dict', 'dict()', 'Makes a dictionary of keys and values.'],
  ['set', 'set(items)', 'Keeps each item only once.'],
  ['tuple', 'tuple(items)', 'A list that cannot be changed.'],
  ['sum', 'sum(numbers)', 'Adds all the numbers.'],
  ['min', 'min(items)', 'The smallest item.'],
  ['max', 'max(items)', 'The largest item.'],
  ['abs', 'abs(number)', 'The number without its minus sign.'],
  ['round', 'round(number, digits)', 'Rounds a number.'],
  ['sorted', 'sorted(items)', 'A new list in order. The old one stays as it was.'],
  ['reversed', 'reversed(items)', 'The items from last to first.'],
  ['enumerate', 'enumerate(items)', 'Gives each position together with its item.'],
  ['zip', 'zip(first, second)', 'Goes through two lists side by side.'],
  ['map', 'map(function, items)', 'Uses a function on every item.'],
  ['filter', 'filter(function, items)', 'Keeps the items for which the function says True.'],
  ['any', 'any(items)', 'True if at least one item is true.'],
  ['all', 'all(items)', 'True if every item is true.'],
  ['type', 'type(value)', 'What kind of value this is.'],
  ['isinstance', 'isinstance(value, kind)', 'Is the value of this kind?'],
  ['ord', 'ord(letter)', 'The number that stands for a letter.'],
  ['chr', 'chr(number)', 'The letter that a number stands for.'],
  ['divmod', 'divmod(a, b)', 'The whole part and the remainder of a / b.'],
  ['pow', 'pow(a, b)', 'a to the power of b.'],
  ['super', 'super()', 'The class this one is built on.'],
]
export const KEYWORDS = ['and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'True', 'try', 'while', 'with', 'yield']

/** Longer pieces to fill in. `#{name}` is a place to type, and Tab goes to the next one. */
export const SNIPPETS: Word[] = [
  ['for', 'for #{i} in range(#{10}):\n\t#{}', 'Repeat a number of times'],
  ['for each', 'for #{item} in #{items}:\n\t#{}', 'Go through every item'],
  ['while', 'while #{condition}:\n\t#{}', 'Repeat while something is true'],
  ['if', 'if #{condition}:\n\t#{}', 'Do something only if it is true'],
  ['if else', 'if #{condition}:\n\t#{}\nelse:\n\t#{}', 'Choose between two things'],
  ['def', 'def #{name}(#{}):\n\t#{}', 'Make a function'],
  ['class', 'class #{Name}:\n\tdef __init__(self#{}):\n\t\t#{}', 'Make a class'],
  ['try', 'try:\n\t#{}\nexcept #{ValueError}:\n\t#{}', 'Try something that could fail'],
]

const LIST: Word[] = [
  ['append', 'append(item)', 'Adds an item at the end.'], ['pop', 'pop()', 'Takes out the last item and gives it to you.'], ['insert', 'insert(position, item)', 'Puts an item at a position.'],
  ['remove', 'remove(item)', 'Takes out the first item that is equal.'], ['sort', 'sort()', 'Puts this list in order. It gives back None.'], ['reverse', 'reverse()', 'Turns this list around.'],
  ['index', 'index(item)', 'The position of an item.'], ['count', 'count(item)', 'How often an item appears.'], ['extend', 'extend(items)', 'Adds every item of another list.'], ['copy', 'copy()', 'A new list with the same items.'], ['clear', 'clear()', 'Takes everything out.'],
]
const STR: Word[] = [
  ['upper', 'upper()', 'The text in capital letters.'], ['lower', 'lower()', 'The text in small letters.'], ['strip', 'strip()', 'The text without spaces at both ends.'], ['split', 'split()', 'Cuts the text into a list of words.'],
  ['join', 'join(words)', 'Joins a list of texts, with this text in between.'], ['replace', 'replace(old, new)', 'The text with one part swapped for another.'], ['find', 'find(part)', 'The position of a part, or -1.'], ['count', 'count(part)', 'How often a part appears.'],
  ['startswith', 'startswith(part)', 'Does the text start with this?'], ['endswith', 'endswith(part)', 'Does the text end with this?'], ['isdigit', 'isdigit()', 'Is it only digits?'], ['isalpha', 'isalpha()', 'Is it only letters?'], ['title', 'title()', 'A Capital For Each Word.'],
]
const DICT: Word[] = [
  ['get', 'get(key, otherwise)', 'The value of a key, or another value if the key is missing.'], ['items', 'items()', 'Every key together with its value.'], ['keys', 'keys()', 'Every key.'], ['values', 'values()', 'Every value.'],
  ['pop', 'pop(key)', 'Takes out a key and gives you its value.'], ['update', 'update(other)', 'Copies everything from another dictionary.'], ['setdefault', 'setdefault(key, value)', 'The value of a key, after adding it if it was missing.'],
]
const SET: Word[] = [
  ['add', 'add(item)', 'Puts an item in.'], ['remove', 'remove(item)', 'Takes an item out.'], ['discard', 'discard(item)', 'Takes an item out if it is there.'], ['union', 'union(other)', 'Everything in either set.'], ['intersection', 'intersection(other)', 'Only what is in both sets.'], ['difference', 'difference(other)', 'What the other set does not have.'],
]
const DEQUE: Word[] = [
  ['append', 'append(item)', 'Adds an item on the right.'], ['appendleft', 'appendleft(item)', 'Adds an item on the left.'], ['pop', 'pop()', 'Takes the last item.'], ['popleft', 'popleft()', 'Takes the first item.'],
]
const MODULES: Record<string, Word[]> = {
  math: [['sqrt', 'sqrt(x)', 'The square root.'], ['floor', 'floor(x)', 'Rounds down.'], ['ceil', 'ceil(x)', 'Rounds up.'], ['gcd', 'gcd(a, b)', 'The largest number that divides both.'], ['factorial', 'factorial(n)', '1 x 2 x ... x n.'], ['pi', 'pi', '3.14159...'], ['inf', 'inf', 'Larger than every number.'], ['log2', 'log2(x)', 'How often you can halve x.']],
  random: [['randint', 'randint(a, b)', 'A random whole number from a to b.'], ['choice', 'choice(items)', 'One random item.'], ['shuffle', 'shuffle(items)', 'Mixes a list.'], ['random', 'random()', 'A random number from 0 to 1.']],
  heapq: [['heappush', 'heappush(heap, item)', 'Adds an item to a heap.'], ['heappop', 'heappop(heap)', 'Takes the smallest item.'], ['heapify', 'heapify(items)', 'Turns a list into a heap.'], ['nlargest', 'nlargest(n, items)', 'The n largest items.'], ['nsmallest', 'nsmallest(n, items)', 'The n smallest items.']],
  collections: [['deque', 'deque()', 'A queue that is fast at both ends.'], ['Counter', 'Counter(items)', 'Counts how often each item appears.'], ['defaultdict', 'defaultdict(int)', 'A dictionary that fills in missing keys.']],
  bisect: [['bisect_left', 'bisect_left(items, x)', 'Where x belongs in a sorted list, before equal items.'], ['bisect_right', 'bisect_right(items, x)', 'Where x belongs in a sorted list, after equal items.'], ['insort', 'insort(items, x)', 'Puts x in its place in a sorted list.']],
}
export const MODULE_NAMES = [...Object.keys(MODULES), 'itertools', 'functools', 'string', 'time', 'datetime']

const kinds: [RegExp, Word[]][] = [
  [/^(\[|list\(|sorted\()|\.split\(/, LIST], [/^f?["']|^(str|input)\(|\.(upper|lower|strip|replace|join)\(/, STR],
  [/^(dict\(|defaultdict\(|Counter\(|\{\s*\}|\{[^}]*:)/, DICT], [/^(set\(|\{)/, SET], [/^deque\(/, DEQUE],
]
/** What can come after the dot in `name.`. It looks at the last value the name was given, and offers the usual methods when that says nothing. */
export function membersOf(name: string, code: string): Word[] {
  if (Object.hasOwn(MODULES, name)) return MODULES[name]
  if (/["']$/.test(name)) return STR
  const given = [...code.matchAll(new RegExp(`^[ \\t]*${name.replace(/\W/g, '')}\\s*(?::[^=\\n]+)?=(?!=)\\s*(.+)$`, 'gm'))].at(-1)?.[1]
  const known = given && kinds.find(([re]) => re.test(given))?.[1]
  if (known) return known
  return [...new Map([...LIST, ...STR, ...DICT].map((w) => [w[0], w])).values()]
}

/** What is known about a word, for hovering over it. */
export const about = (word: string): Word | undefined =>
  BUILTINS.find(([w]) => w === word) ?? [...LIST, ...STR, ...DICT, ...SET, ...DEQUE, ...Object.values(MODULES).flat()].find(([w]) => w === word)

/** The grey text after the cursor that Tab writes for you. It follows from what is on the page: the names you made and the lines
    you wrote before. It never sees an exercise's solution. */
export function nextWords(line: string, above: string): string {
  const text = line.trimStart()
  if (!text || /^#/.test(text)) return ''
  const lines = above.split('\n')
  const made = lines.flatMap((l) => [...l.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.+)$/g)].map((m) => ({ name: m[1], value: m[2] }))).reverse()
  const group = made.find((m) => /^(\[|\(|\{|["']|list\(|set\(|sorted\()|\.split\(/.test(m.value))?.name
  const number = made.find((m) => /^-?\d|^int\(|^len\(|^sum\(/.test(m.value))?.name
  const rules: [RegExp, () => string][] = [
    [/^for $/, () => (group ? `item in ${group}:` : 'i in range(10):')],
    [/^for \w+ $/, () => (group ? `in ${group}:` : 'in range(10):')],
    [/^for \w+ in $/, () => (group ? `${group}:` : 'range(10):')],
    [/^for \w+ in range\($/, () => (group ? `len(${group})):` : '10):')],
    [/^while $/, () => `${number ?? 'n'} > 0:`],
    [/^(if|elif) $/, () => `${number ?? made[0]?.name ?? 'x'} == 0:`],
    [/^(else|try|finally)$/, () => ':'],
    [/^def $/, () => 'my_function():'], [/^def \w+$/, () => '():'], [/^def \w+\([^()]*\)$/, () => ':'],
    [/^class $/, () => 'Thing:'], [/^class [A-Z]\w*$/, () => ':'],
    [/^(for|while|if|elif) .*[\w\])"']$/, () => (/^for /.test(text) && !/ in \S/.test(text) ? '' : ':')],
    [/^return $/, () => made[0]?.name ?? 'result'],
    [/^from collections $/, () => 'import deque'], [/^from $/, () => 'collections import deque'], [/^import $/, () => 'math'],
    [/^\w+ = input\($/, () => '"Type something: ")'], [/^\w+ = int\($/, () => 'input("Type a number: "))'],
  ]
  for (const [when, what] of rules.filter(([, what]) => what)) {
    // A line that looks finished gets a colon only after a longer match with an earlier line has been tried.
    if (when.source.startsWith('^(for|while')) break
    if (when.test(text)) return what()
  }
  const same = text.length >= 3 && lines.map((l) => l.trim()).findLast((l) => l.length > text.length && l.startsWith(text))
  if (same) return same.slice(text.length)
  return rules.find(([when]) => when.test(text))?.[1]() ?? ''
}
