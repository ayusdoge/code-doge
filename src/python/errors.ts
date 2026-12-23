import type { Lang, PyError } from '../types'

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

export const explain = (e: PyError, lang: Lang) => HELP.find(([re]) => re.test(e.type))?.[lang === 'hi' ? 2 : 1]
