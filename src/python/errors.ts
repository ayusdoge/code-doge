import type { Lang, PyError } from '../types'
import { about, BUILTINS, KEYWORDS, membersOf } from './words.ts'

const HELP: [RegExp, string, string][] = [
  [/^Indentation|^Tab/, 'Check the spaces at the start of this line. Lines in the same block must start at the same column, and a line ending in a colon needs an indented line after it.', 'Is line ke shuru ke spaces dekho. Ek hi block ki lines same column se shuru honi chahiye, aur colon wali line ke baad agli line indent honi chahiye.'],
  [/^Syntax/, 'Python could not read this line. Look for a missing colon, bracket or quote, here or on the line above.', 'Python yeh line samajh nahi paya. Colon, bracket ya quote missing toh nahi? Upar wali line bhi check karo.'],
  [/^Name/, 'This name has no value yet. Check the spelling and capital letters, and that you created it before using it. Text needs quotes.', 'Is naam ki koi value abhi bani nahi hai. Spelling aur capital letters check karo, aur dekho ki use karne se pehle banaya tha. Text ho toh quotes lagao.'],
  [/^UnboundLocal/, 'The function uses this variable before giving it a value inside the function.', 'Function ke andar is variable ko value milne se pehle hi use kar liya gaya hai.'],
  [/^Type/, 'Two values of the wrong kinds were combined, or a function got the wrong number of inputs. input() always gives text, so convert it with int() for maths. A function without return gives None.', 'Galat type ki values ek saath use hui hain, ya function ko galat number of inputs mile. input() hamesha text deta hai, toh maths ke liye int() lagao. Jis function mein return nahi, woh None deta hai.'],
  [/^Value/, 'The type is right but the value cannot be used, for example int("abc").', 'Type sahi hai par value kaam ki nahi, jaise int("abc").'],
  [/^Index/, 'That position does not exist. A list of n items has positions 0 to n - 1.', 'Yeh position list mein hai hi nahi. n items ki list mein positions 0 se n - 1 tak hoti hain.'],
  [/^Key/, 'The dictionary has no such key. Test with `in` first, or use .get().', 'Dictionary mein yeh key nahi hai. Pehle `in` se check karo ya .get() use karo.'],
  [/^Attribute/, 'This value has no such method or attribute. If it says NoneType, the variable is None when you did not expect it.', 'Is value ke paas yeh method ya attribute nahi hai. NoneType likha hai toh variable None hai, jabki tumne kuch aur socha tha.'],
  [/^ZeroDivision/, 'Something was divided by zero. Check the divisor before dividing.', 'Zero se divide ho gaya. Divide karne se pehle check karo.'],
  [/^Recursion/, 'The function kept calling itself. Check that the base case exists and that each call gets closer to it.', 'Function khud ko call karta hi raha. Base case hai ya nahi, aur har call uske paas ja rahi hai ya nahi, yeh dekho.'],
  [/^EOF/, 'The program asked for more input than you gave. Put one line in the input box for each input().', 'Program ne zyada input maanga. Har input() ke liye input box mein ek line likho.'],
  [/^(ModuleNotFound|Import)/, 'This module is not available here. The standard library works, such as math, collections and heapq.', 'Yeh module yahan available nahi hai. Standard library chalti hai, jaise math, collections aur heapq.'],
]

/** Help for the kind of error, without looking at the code. The tile builder uses it, because its lines cannot be typed in. */
export const explain = (e: PyError, lang: Lang) => HELP.find(([re]) => re.test(e.type))?.[lang === 'hi' ? 2 : 1]

/** `fix` is the line as it could be. It is a suggestion to compare with, never typed in for anyone. */
export type Diagnosis = { text: string; fix?: string }
type Found = { en: string; hi: string; fix?: string } | undefined
type Place = { line: string; before: string; code: string }

/** How many letters to add, drop, change or swap to get from one word to the other. */
export function lettersApart(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i && j ? 0 : i + j)))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
  }
  return rows[a.length][b.length]
}
/** The known word somebody most likely meant, or nothing when none is close. */
export function closest(word: string, known: string[]) {
  const near = (w: string) => (w.toLowerCase() === word.toLowerCase() ? 0.5 : lettersApart(word, w))
  const best = [...new Set(known)].filter((w) => w !== word && w.length > 1).sort((a, b) => near(a) - near(b))[0]
  return best && near(best) <= (word.length < 4 ? 1 : word.length < 8 ? 2 : 3) ? best : undefined
}
const swap = (line: string, word: string, to: string) => line.replace(new RegExp(`(?<!\\w)${word}(?!\\w)`), () => to).trim()
const namesIn = (code: string) => [...code.matchAll(/^\s*(?:def|class)\s+(\w+)|(?<![\w.=!<>])([A-Za-z_]\w*)\s*=(?!=)|\bfor\s+(\w+)|\bimport\s+(\w+)/gm)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4])
/** The line without its comment and without what is inside quotes, for looking at its shape. */
const bare = (line: string) => line.replace(/("|')(?:\\.|(?!\1).)*\1/g, '""').replace(/#.*/, '').trimEnd()
const KINDS: Record<string, [string, string]> = { str: ['text', 'text'], int: ['a whole number', 'ek number'], float: ['a decimal number', 'ek decimal number'], list: ['a list', 'ek list'], dict: ['a dictionary', 'ek dictionary'], tuple: ['a tuple', 'ek tuple'], set: ['a set', 'ek set'], NoneType: ['None, which means nothing', 'None, yaani kuch nahi'], function: ['a function', 'ek function'], bool: ['True or False', 'True ya False'], builtin_function_or_method: ['a function', 'ek function'], range: ['a range', 'ek range'], method: ['a function', 'ek function'] }
const kind = (type: string) => KINDS[type] ?? [`a ${type}`, `ek ${type}`]

const RULES: [type: RegExp, message: RegExp, find: (m: RegExpMatchArray, at: Place) => Found][] = [
  [/^Name/, /name '(\w+)' is not defined/, ([, name], { line, code }) => {
    if (/^(true|false|none|null)$/i.test(name)) {
      const right = name === 'null' ? 'None' : name[0].toUpperCase() + name.slice(1).toLowerCase()
      return { en: `Python writes it as ${right}, with a capital letter.`, hi: `Python mein ise ${right} likhte hain, bade letter ke saath.`, fix: swap(line, name, right) }
    }
    if (/^(math|random|heapq|collections|deque|Counter|defaultdict|bisect|itertools)$/.test(name)) {
      const bring = /^[Cd]/.test(name) || name === 'defaultdict' ? `from collections import ${name}` : `import ${name}`
      return { en: `${name} has to be brought in first. Put this line at the top of your code.`, hi: `${name} ko pehle import karna padta hai. Yeh line code mein sabse upar likho.`, fix: bring }
    }
    const meant = closest(name, [...namesIn(code), ...BUILTINS.map(([w]) => w), ...KEYWORDS])
    if (meant) return { en: `Python does not know ${name}. Did you mean ${meant}?`, hi: `Python ko ${name} nahi pata. Kya tum ${meant} likhna chahte the?`, fix: swap(line, name, meant) }
    if (namesIn(code).includes(name)) return { en: `${name} gets its value further down, or inside a function where this line cannot see it. Give it a value before this line.`, hi: `${name} ko value baad mein milti hai, ya kisi function ke andar jo yeh line dekh nahi sakti. Is line se pehle use value do.` }
    return { en: `Nothing called ${name} exists yet. If it is a variable, give it a value first. If it is text, put it in quotes: "${name}".`, hi: `${name} naam ki koi cheez abhi bani nahi hai. Variable hai toh pehle use value do. Text hai toh quotes mein likho: "${name}".` }
  }],
  [/^UnboundLocal/, /local variable '(\w+)'/, ([, name]) => ({ en: `Inside this function ${name} is used before it gets a value. A name you give a value to inside a function is separate from the one outside. Pass it in as an input, or set it at the start of the function.`, hi: `Is function ke andar ${name} ko value milne se pehle use kiya gaya. Function ke andar jise value dete ho, woh bahar wale se alag hota hai. Use input ki tarah bhejo, ya function ke shuru mein value do.` })],

  [/^Syntax/, /Missing parentheses in call to '(\w+)'/, ([, f], { line }) => ({ en: `${f} needs round brackets around what you give it.`, hi: `${f} ke saath round brackets lagte hain.`, fix: line.trim().replace(new RegExp(`\\b${f}\\s+(.+)$`), (_, x) => `${f}(${x})`) })],
  [/^Syntax/, /./, (_, { line }) => (/^\s*else\s+if\b/.test(line) ? { en: 'Python writes else if as one word: elif.', hi: 'Python mein else if ek hi word hai: elif.', fix: line.trim().replace(/^else\s+if/, 'elif') } : undefined)],
  [/^Syntax/, /expected ':'/, (_, { line }) => ({ en: 'This line starts a block, so it needs a colon at the end.', hi: 'Yeh line ek block shuru karti hai, isliye iske end mein colon chahiye.', fix: /[=!<>+\-*/,(]$/.test(bare(line)) ? undefined : `${bare(line) === line.trimEnd() ? line.trim() : line.replace(/\s*#.*/, '').trim()}:` })],
  [/^Syntax/, /'(.)' was never closed/, ([, open], { line }) => {
    const close = ({ '(': ')', '[': ']', '{': '}' } as Record<string, string>)[open], shape = bare(line)
    const block = /^\s*(if|for|while|def|elif|class|with)\b.*:$/.test(shape)
    return { en: `The ${open} on this line is never closed. Every ${open} needs a ${close}.`, hi: `Is line ka ${open} band nahi hua. Har ${open} ke liye ek ${close} chahiye.`, fix: /[,([{]$/.test(shape) || shape !== line.trimEnd() && /#/.test(line) ? undefined : block ? `${line.trim().slice(0, -1)}${close}:` : line.trim() + close }
  }],
  [/^Syntax/, /unmatched '(.)'|closing parenthesis '(.)'/, ([, a, b]) => ({ en: `There is a ${a ?? b} here with no matching opening bracket. Count the brackets on this line: each one that opens must close, in the opposite order.`, hi: `Yahan ek ${a ?? b} hai jiska opening bracket nahi hai. Is line ke brackets gino: jo khulta hai woh ulte order mein band hona chahiye.` })],
  [/^Syntax/, /unterminated (triple-quoted )?(f-)?string/, ([, triple], { line }) => {
    const quote = /["']/.exec(line)?.[0]
    return { en: triple ? 'The text that starts with three quotes never ends. Close it with the same three quotes.' : 'The text on this line starts with a quote but never ends with one. Use the same quote at both ends.', hi: triple ? 'Teen quotes se shuru hua text band nahi hua. Wahi teen quotes end mein lagao.' : 'Is line ka text quote se shuru hota hai par band nahi hota. Dono taraf same quote lagao.', fix: !triple && quote && /\)$/.test(line.trim()) && line.split(quote).length === 2 ? line.trim().slice(0, -1) + quote + ')' : undefined }
  }],
  [/^Syntax/, /Maybe you meant '==' or|cannot assign to .* here/, (_, { line }) => (!/^\s*(if|elif|while|return|assert)\b/.test(line) ? undefined : { en: 'One = gives a value to a name. To ask if two things are equal, use two: ==', hi: 'Ek = naam ko value deta hai. Do cheezein equal hain ya nahi, yeh poochne ke liye do lagao: ==', fix: line.trim().replace(/(?<![=!<>+\-*/%:])=(?!=)/, '==') })],
  [/^Syntax/, /cannot assign to (\S+)/, ([, what]) => ({ en: `The name goes on the left of = and the value on the right. Here the left side is ${/^(True|False|None)$/.test(what) ? `${what}, which Python keeps for itself` : 'not a name'}.`, hi: `= ke left mein naam aata hai aur right mein value. Yahan left side ${/^(True|False|None)$/.test(what) ? `${what} hai, jo Python ka apna word hai` : 'koi naam nahi hai'}.` })],
  [/^Syntax/, /'(return|break|continue|yield)'.* outside|'(break|continue)' not/, ([, a, b]) => {
    const word = a ?? b, home = /return|yield/.test(word) ? 'function' : 'loop'
    return { en: `${word} only works inside a ${home}. Check the spaces at the start of this line: it may need to move to the right.`, hi: `${word} sirf ${home} ke andar chalta hai. Is line ke shuru ke spaces dekho, shayad ise right mein hona chahiye.` }
  }],
  [/^Syntax/, /leading zeros/, () => ({ en: 'A whole number cannot start with 0. Write 7 instead of 07, or use quotes if it is text such as a phone number.', hi: 'Number 0 se shuru nahi ho sakta. 07 ki jagah 7 likho, ya phone number jaisa text ho toh quotes lagao.' })],
  [/^Syntax/, /invalid (?:decimal|\w+) literal/, () => ({ en: 'A name cannot start with a number. Try player1 instead of 1player. If it is text, put it in quotes.', hi: 'Naam number se shuru nahi ho sakta. 1player ki jagah player1 likho. Text hai toh quotes lagao.' })],
  [/^Syntax/, /invalid character '(.)'/, ([, c], { line }) => {
    const right = ({ '“': '"', '”': '"', '‘': "'", '’': "'", '×': '*', '÷': '/', '–': '-', '—': '-', '≤': '<=', '≥': '>=', '≠': '!=', '，': ',', '：': ':', '（': '(', '）': ')' } as Record<string, string>)
    return { en: `Python does not know the character ${c}. It often comes from copying code out of a chat or a document.${right[c] ? ` Type ${right[c]} yourself instead.` : ''}`, hi: `Python ko ${c} character nahi pata. Yeh aksar chat ya document se copy karne par aata hai.${right[c] ? ` Uski jagah khud ${right[c]} type karo.` : ''}`, fix: right[c] && [...line].map((x) => right[x] ?? x).join('').trim() }
  }],
  [/^Syntax/, /forgot a comma/, () => ({ en: 'Two values stand next to each other with nothing between them. Put a comma between them, or + to join two texts.', hi: 'Do values bina kuch beech mein ke saath-saath likhi hain. Beech mein comma lagao, ya do text jodne hain toh +.' })],
  [/^Syntax/, /./, (_, { line, before }) => {
    const word = /^\s*([A-Za-z_]\w*)/.exec(line)?.[1] ?? '', shape = bare(line)
    if (/\+\+|--$/.test(shape)) return { en: 'Python has no ++ or --. Add 1 with += 1.', hi: 'Python mein ++ ya -- nahi hota. 1 jodne ke liye += 1 likho.', fix: /^\s*\w+(\+\+|--)$/.test(shape) ? shape.trim().replace('++', ' += 1').replace('--', ' -= 1') : undefined }
    if (/&&|\|\|/.test(shape)) return { en: 'Python uses the words and and or, not && and ||.', hi: 'Python mein && aur || ki jagah and aur or likhte hain.', fix: line.trim().replaceAll('&&', 'and').replaceAll('||', 'or') }
    if (/^\s*(else|elif|except|finally)\b/.test(line)) return { en: `${word} has to follow its own block, starting at the same column as the ${/else|elif/.test(word) ? 'if' : 'try'} above it.`, hi: `${word} apne block ke baad aana chahiye, upar wale ${/else|elif/.test(word) ? 'if' : 'try'} ke bilkul neeche se shuru hokar.` }
    const [, name] = /^\s*(\w+)\s*=/.exec(line) ?? []
    if (name && KEYWORDS.includes(name)) return { en: `${name} is a word Python keeps for itself, so a variable cannot be called that. Pick another name.`, hi: `${name} Python ka apna word hai, isliye variable ka yeh naam nahi ho sakta. Koi aur naam do.` }
    const meant = !KEYWORDS.includes(word) && /^\s*[A-Za-z_]\w*\s+\w/.test(line) ? closest(word, ['for', 'while', 'if', 'elif', 'def', 'class', 'return', 'import', 'from', 'print']) : undefined
    if (meant) return { en: `Python does not know ${word}. Did you mean ${meant}?`, hi: `Python ko ${word} nahi pata. Kya tum ${meant} likhna chahte the?`, fix: swap(line, word, meant) }
    const open = [...bare(before)].reduce((n, c) => n + ('([{'.includes(c) ? 1 : ')]}'.includes(c) ? -1 : 0), 0)
    if (open > 0) return { en: 'This line may be fine. The line above it opens a bracket that never closes.', hi: 'Yeh line shayad theek hai. Upar wali line mein ek bracket khula reh gaya hai.', fix: `${before.trim()}${')'.repeat(open)}` }
    return undefined
  }],
  [/^Indentation/, /expected an indented block(?: after (.+?) on line (\d+))?/, ([, what, n], { line }) => ({ en: `${what ? `The ${what.replace(/'/g, '').replace(/ (statement|definition)$/, '')} on line ${n}` : 'The line above'} ends in a colon, so the lines that belong to it move 4 spaces to the right. Press Tab at the start of this line.`, hi: `${what ? `Line ${n}` : 'Upar wali line'} colon par khatam hoti hai, isliye uske andar ki lines 4 spaces right mein hoti hain. Is line ke shuru mein Tab dabao.`, fix: line.trim() ? `    ${line.trim()}` : undefined })],
  [/^Indentation/, /unexpected indent/, () => ({ en: 'This line has extra spaces at the start. It should begin at the same column as the line above it.', hi: 'Is line ke shuru mein extra spaces hain. Yeh upar wali line ke same column se shuru honi chahiye.' })],
  [/^Indentation/, /unindent does not match/, () => ({ en: 'The spaces at the start of this line match no block above. Use 4 spaces for each step to the right.', hi: 'Is line ke shuru ke spaces upar ke kisi block se match nahi karte. Har step ke liye 4 spaces use karo.' })],

  [/^Type/, /can only concatenate str \(not "(\w+)"\) to str|unsupported operand type\(s\) for \+: '(int|float)' and 'str'/, ([, a, b], { line }) => {
    const [, text, name] = /("[^"]*"|'[^']*')\s*\+\s*([A-Za-z_]\w*)\s*\)?$/.exec(line.trim()) ?? []
    const none = a === 'NoneType'
    return { en: none ? 'You are joining text and None. A function without return gives None, so check where this value comes from.' : `Python will not add text and ${kind(a ?? b)[0]}. To join them, turn the number into text with str(). To do maths, turn the text into a number with int().`, hi: none ? 'Text ko None ke saath jod rahe ho. Jis function mein return nahi, woh None deta hai, toh dekho yeh value kahan se aayi.' : 'Python text aur number ko nahi jodta. Jodkar likhna ho toh number par str() lagao. Maths karna ho toh text par int() lagao.', fix: !none && text ? line.trim().replace(new RegExp(`\\+\\s*${name}(?=\\s*\\)?$)`), `+ str(${name})`) : undefined }
  }],
  [/^Type/, /'(<|>|<=|>=)' not supported between instances of '(\w+)' and '(\w+)'/, ([, , a, b]) => ({ en: `You are comparing ${kind(a)[0]} with ${kind(b)[0]}. ${[a, b].includes('str') ? 'input() always gives text, so turn it into a number with int() first.' : 'Both sides must be the same kind of thing.'}`, hi: `Tum ${kind(a)[1]} ko ${kind(b)[1]} se compare kar rahe ho. ${[a, b].includes('str') ? 'input() hamesha text deta hai, toh pehle int() se number banao.' : 'Dono taraf ek hi type ki cheez honi chahiye.'}` })],
  [/^Type/, /unsupported operand type\(s\) for (\S+): '(\w+)' and '(\w+)'/, ([, op, a, b]) => ({ en: `${op} does not work between ${kind(a)[0]} and ${kind(b)[0]}.${[a, b].includes('NoneType') ? ' A function without return gives None.' : [a, b].includes('str') ? ' input() always gives text, so use int() for maths.' : ''}`, hi: `${op} ${kind(a)[1]} aur ${kind(b)[1]} ke beech nahi chalta.${[a, b].includes('NoneType') ? ' Jis function mein return nahi, woh None deta hai.' : [a, b].includes('str') ? ' input() hamesha text deta hai, toh maths ke liye int() lagao.' : ''}` })],
  [/^Type/, /'(\w+)' object is not callable/, ([, type], { line, code }) => {
    const hidden = [...line.matchAll(/(\w+)\s*\(/g)].map((m) => m[1]).find((w) => BUILTINS.some(([b]) => b === w) && namesIn(code).includes(w))
    if (hidden) return { en: `You made a variable called ${hidden}, so Python's own ${hidden}() is hidden behind it. Give your variable another name.`, hi: `Tumne ${hidden} naam ka variable banaya, isliye Python ka apna ${hidden}() chhup gaya. Apne variable ka naam badlo.` }
    return { en: `Round brackets call a function, but this is ${kind(type)[0]}. ${/list|dict|tuple|str/.test(type) ? 'To pick an item, use square brackets: items[0].' : 'For multiplying, write * between the values.'}`, hi: `Round brackets function ko call karte hain, par yeh ${kind(type)[1]} hai. ${/list|dict|tuple|str/.test(type) ? 'Item lene ke liye square brackets lagao: items[0].' : 'Multiply karne ke liye beech mein * likho.'}` }
  }],
  [/^Type/, /'NoneType' object is not (subscriptable|iterable)/, () => ({ en: 'This value is None. That happens when a function has no return, or when you store the result of .sort() or .append(), which give nothing back.', hi: 'Yeh value None hai. Aisa tab hota hai jab function mein return nahi hota, ya .sort() ya .append() ka result store karte ho, jo kuch wapas nahi dete.' })],
  [/^Type/, /'(\w+)' object is not iterable/, ([, type], { line }) => ({ en: `A loop needs something with items in it, and this is ${kind(type)[0]}.${type === 'int' ? ' To repeat that many times, put it in range().' : ''}`, hi: `Loop ko items wali cheez chahiye, aur yeh ${kind(type)[1]} hai.${type === 'int' ? ' Utni baar repeat karna ho toh range() mein daalo.' : ''}`, fix: type === 'int' && /^\s*for \w+ in [^:]+:$/.test(line) ? line.trim().replace(/ in (.+):$/, ' in range($1):') : undefined })],
  [/^Type/, /'(\w+)' object is not subscriptable/, ([, type]) => ({ en: `Square brackets pick an item, but ${kind(type)[0]} has no items.`, hi: `Square brackets item chunte hain, par ${kind(type)[1]} hai jismein items nahi hote.` })],
  [/^Type/, /indices must be integers.*not '?(\w+)/, ([, type]) => ({ en: `A position must be a whole number, and this is ${kind(type)[0]}.${type === 'float' ? ' Use // instead of / to get a whole number.' : ' If you loop with for x in items, x is already the item, not its position.'}`, hi: `Position whole number honi chahiye, aur yeh ${kind(type)[1]} hai.${type === 'float' ? ' Whole number ke liye / ki jagah // use karo.' : ' for x in items mein x khud item hai, uski position nahi.'}` })],
  [/^Type/, /'(str|tuple)' object does not support item assignment/, ([, type]) => ({ en: type === 'str' ? 'Text cannot be changed letter by letter. Make a new text instead, or turn it into a list first with list().' : 'A tuple cannot be changed after it is made. Use a list, with square brackets.', hi: type === 'str' ? 'Text ka ek letter nahi badal sakte. Naya text banao, ya pehle list() se list banao.' : 'Tuple banne ke baad badalta nahi. Square brackets wali list use karo.' })],
  [/^Type/, /(\w+)\(\) missing (\d+) required positional argument/, ([, f, n]) => ({ en: `${f}() needs ${n} more value${n === '1' ? '' : 's'} between its brackets. Look at its def line to see what it asks for.`, hi: `${f}() ke brackets mein ${n} aur value chahiye. Uski def line dekho ki woh kya maangta hai.` })],
  [/^Type/, /(\w+)\(\) takes (.+?) (?:positional )?arguments? (?:but|\()(?:.*?)(\d+) (?:was|were|given)|(\w+)\(\) takes no arguments/, ([, f, wants, got, none], { code }) => ({ en: `${f ?? none}() got ${got ? `${got} values but takes ${wants}` : 'a value but takes none'}. Its def line and the call must agree.${/\bself\b/.test(code) || /^\s*class /m.test(code) ? ' Inside a class, the first input of every method is self.' : ''}`, hi: `${f ?? none}() ko ${got ? `${got} values mili par woh ${wants} leta hai` : 'value mili par woh kuch nahi leta'}. def line aur call match hone chahiye.${/^\s*class /m.test(code) ? ' Class ke andar har method ka pehla input self hota hai.' : ''}` })],
  [/^Type/, /unhashable type: '(\w+)'/, ([, type]) => ({ en: `${type === 'dict' ? 'A dictionary' : `A ${type}`} can change, so it cannot be a dictionary key or go into a set. Turn it into a tuple with tuple().`, hi: `${type} badal sakti hai, isliye woh dictionary ki key ya set ka item nahi ban sakti. tuple() se tuple banao.` })],
  [/^Type/, /object of type '(\w+)' has no len/, ([, type]) => ({ en: `len() counts items, and this is ${kind(type)[0]}.${/int|float/.test(type) ? ' To count digits, use len(str(number)).' : ''}`, hi: `len() items ginta hai, aur yeh ${kind(type)[1]} hai.${/int|float/.test(type) ? ' Digits ginne ke liye len(str(number)) likho.' : ''}` })],

  [/^Value/, /invalid literal for int\(\) with base 10: ('.*'|".*")/, ([, text]) => ({ en: `int() can only read whole numbers, and it got ${text.length < 3 ? 'empty text' : text}.${/^.-?\d+\.\d+.$/.test(text) ? ' Use float() for a number with a dot.' : / /.test(text.slice(1, -1).trim()) ? ' For several numbers on one line, use .split() first.' : ''}`, hi: `int() sirf whole numbers padh sakta hai, aur use ${text.length < 3 ? 'khaali text' : text} mila.${/^.-?\d+\.\d+.$/.test(text) ? ' Dot wale number ke liye float() lagao.' : / /.test(text.slice(1, -1).trim()) ? ' Ek line mein kai numbers hain toh pehle .split() karo.' : ''}` })],
  [/^Value/, /could not convert string to float: (.+)/, ([, text]) => ({ en: `float() can only read numbers, and it got ${text}.`, hi: `float() sirf numbers padh sakta hai, aur use ${text} mila.` })],
  [/^Value/, /not enough values to unpack \(expected (?:at least )?(\d+), got (\d+)\)|too many values to unpack \(expected (\d+)/, ([, want, got, few]) => ({ en: `The left side of = has ${want ?? few} names, but the right side has ${got ?? 'more'} values. The two sides must have the same number.`, hi: `= ke left mein ${want ?? few} naam hain, par right mein ${got ?? 'zyada'} values. Dono taraf barabar hone chahiye.` })],
  [/^Value/, /not in list/, () => ({ en: 'That item is not in the list. Check with `in` before looking for it or removing it.', hi: 'Yeh item list mein nahi hai. Dhoondhne ya hataane se pehle `in` se check karo.' })],
  [/^Value/, /empty (sequence|iterable)|iterable argument is empty/, () => ({ en: 'max() and min() need at least one item, and this list is empty.', hi: 'max() aur min() ko kam se kam ek item chahiye, aur yeh list khaali hai.' })],

  [/^Index/, /pop from (an )?empty/, () => ({ en: 'There is nothing left to take out. Check that the list is not empty before pop().', hi: 'Nikalne ke liye kuch bacha hi nahi. pop() se pehle dekho ki list khaali toh nahi.' })],
  [/^Index/, /(list|string|tuple) (assignment )?index out of range/, ([, what, setting], { line }) => {
    if (setting) return { en: 'You can only change a position that already exists. To add an item at the end, use .append().', hi: 'Sirf wahi position badal sakte ho jo pehle se hai. End mein item jodne ke liye .append() use karo.' }
    const thing = what === 'string' ? 'text' : what
    return { en: `That position does not exist in the ${thing}. Counting starts at 0, so the last position is len(...) - 1.${/\+ ?1\s*\]/.test(line) ? ' Here you look one place ahead, so the loop must stop one step earlier.' : /len\(\w+\)\s*\]/.test(line) ? ' Here len(...) is one too far.' : ''}`, hi: `Yeh position ${thing} mein hai hi nahi. Ginti 0 se shuru hoti hai, toh aakhri position len(...) - 1 hai.${/\+ ?1\s*\]/.test(line) ? ' Yahan tum ek aage dekh rahe ho, toh loop ek step pehle rukna chahiye.' : /len\(\w+\)\s*\]/.test(line) ? ' Yahan len(...) ek zyada hai.' : ''}`, fix: line.replace(/\[len\((\w+)\)\s*\]/, '[len($1) - 1]') === line ? undefined : line.trim().replace(/\[len\((\w+)\)\s*\]/, '[len($1) - 1]') }
  }],
  [/^Key/, /^(.+)$/, ([, key]) => ({ en: `The dictionary has no key ${key}. Check the spelling and capital letters, or use .get(${key}), which gives None instead of stopping.`, hi: `Dictionary mein ${key} key nahi hai. Spelling aur capital letters dekho, ya .get(${key}) use karo, jo rukne ki jagah None deta hai.` })],
  [/^Attribute/, /'(\w+)' object has no attribute '(\w+)'/, ([, type, name], { line }) => {
    if (type === 'NoneType') return { en: `This value is None, so it has no .${name}. A function without return gives None, and so do .sort() and .append(). In a linked list or tree, check that you have not gone past the end.`, hi: `Yeh value None hai, isliye .${name} nahi chalta. Bina return wala function None deta hai, aur .sort() aur .append() bhi. Linked list ya tree mein dekho ki end se aage toh nahi chale gaye.` }
    if (type === 'str' && name === 'append') return { en: 'Text has no .append(). Join text with +.', hi: 'Text mein .append() nahi hota. Text ko + se jodo.' }
    if (type === 'list' && /^(push|add)$/.test(name)) return { en: `In Python a list grows with .append(), not .${name}().`, hi: `Python mein list ko .append() se badhate hain, .${name}() se nahi.`, fix: swap(line, name, 'append') }
    if (name === 'length' || name === 'size') return { en: 'Python counts with len(...) around the value.', hi: 'Python mein ginne ke liye len(...) use karte hain.', fix: /\b\w+\.(length|size)(\(\))?/.test(line) ? line.trim().replace(/\b(\w+)\.(length|size)(\(\))?/, 'len($1)') : undefined }
    const sample = ({ str: '""', list: '[]', dict: '{}', set: 'set(', deque: 'deque(' } as Record<string, string>)[type]
    const meant = sample && closest(name, membersOf('x', `x = ${sample}`).map(([w]) => w))
    if (meant) return { en: `${kind(type)[0].replace(/^./, (c) => c.toUpperCase())} has no .${name}. Did you mean .${meant}?`, hi: `${kind(type)[1].replace(/^./, (c) => c.toUpperCase())} mein .${name} nahi hota. Kya tum .${meant} likhna chahte the?`, fix: swap(line, name, meant) }
    return about(name) || !sample ? undefined : { en: `${kind(type)[0].replace(/^./, (c) => c.toUpperCase())} has no .${name}. Type the name and a dot in the editor to see what it can do.`, hi: `${kind(type)[1].replace(/^./, (c) => c.toUpperCase())} mein .${name} nahi hota. Editor mein naam ke baad dot likho, sab options dikhenge.` }
  }],
]

/** What went wrong, in words that fit this exact mistake. The general help for the kind of error is the fallback. */
export function diagnose(e: PyError, code: string, lang: Lang): Diagnosis | undefined {
  const lines = code.split('\n'), line = lines[(e.line ?? 0) - 1] ?? '', before = lines.slice(0, Math.max(0, (e.line ?? 0) - 1)).findLast((l) => l.trim()) ?? ''
  for (const [type, message, find] of RULES) {
    const m = type.test(e.type) && message.exec(e.message)
    const found = m && find(m, { line, before, code })
    if (found) return { text: found[lang === 'hi' ? 'hi' : 'en'], ...(found.fix && found.fix !== line.trim() && { fix: found.fix }) }
  }
  const text = explain(e, lang)
  return text ? { text } : undefined
}
