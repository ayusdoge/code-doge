import type { Data } from './race'

export type Algo = { name: string; kind: 'sort' | 'search'; lesson: string; lessonTitle: string; how: string; call: string; code: string }

/** Lines that only talk to the recorder. They cost nothing and are hidden from the code learners read. */
const MARKER = /^\s*(mark_final|still_looking)\(.*\n/gm

export const ALGOS: Record<string, Algo> = {
  bubble: {
    name: 'Bubble sort', kind: 'sort', lesson: 'simple-sorts', lessonTitle: 'Bubble, selection and insertion sort',
    how: 'Bubble sort only swaps neighbours, so a number far from its place has to move there one step at a time.',
    call: 'bubble_sort(nums)',
    code: `def bubble_sort(nums):
    n = len(nums)
    for done in range(n - 1):
        swapped = False
        for j in range(n - 1 - done):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
                swapped = True
        mark_final(n - 1 - done)
        if not swapped:
            break
    mark_final(*range(n))
`,
  },
  selection: {
    name: 'Selection sort', kind: 'sort', lesson: 'simple-sorts', lessonTitle: 'Bubble, selection and insertion sort',
    how: 'Selection sort looks through everything that is left to find the smallest item, even when the list is already in order. It writes very little.',
    call: 'selection_sort(nums)',
    code: `def selection_sort(nums):
    n = len(nums)
    for i in range(n - 1):
        smallest = i
        for j in range(i + 1, n):
            if nums[j] < nums[smallest]:
                smallest = j
        nums[i], nums[smallest] = nums[smallest], nums[i]
        mark_final(i)
    mark_final(n - 1)
`,
  },
  insertion: {
    name: 'Insertion sort', kind: 'sort', lesson: 'simple-sorts', lessonTitle: 'Bubble, selection and insertion sort',
    how: 'Insertion sort slides each item left until it fits. If items are already close to their places, it has very little to do.',
    call: 'insertion_sort(nums)',
    code: `def insertion_sort(nums):
    for i in range(1, len(nums)):
        key = nums[i]
        j = i - 1
        while j >= 0 and nums[j] > key:
            nums[j + 1] = nums[j]
            j -= 1
        nums[j + 1] = key
    mark_final(*range(len(nums)))
`,
  },
  merge: {
    name: 'Merge sort', kind: 'sort', lesson: 'merge-sort', lessonTitle: 'Merge sort',
    how: 'Merge sort sorts two halves and joins them. It does this in only a few rounds, but every round copies the items out and writes them back.',
    call: 'merge_sort(nums, 0, len(nums))',
    code: `def merge_sort(nums, lo, hi):
    if hi - lo <= 1:
        return
    mid = (lo + hi) // 2
    merge_sort(nums, lo, mid)
    merge_sort(nums, mid, hi)

    # Copy this part, then write it back in order.
    spare = nums[lo:hi]
    i = 0
    j = mid - lo
    for k in range(lo, hi):
        if j == len(spare) or (i < mid - lo and spare[i] <= spare[j]):
            nums[k] = spare[i]
            i += 1
        else:
            nums[k] = spare[j]
            j += 1
        mark_final(*[k] * (hi - lo == len(nums)))
`,
  },
  quick: {
    name: 'Quick sort', kind: 'sort', lesson: 'quick-sort', lessonTitle: 'Quick sort',
    how: 'Quick sort picks one item, the pivot, and puts smaller items on its left. It is quick when the pivot splits the list well, and slower when many items are equal.',
    call: 'quick_sort(nums, 0, len(nums) - 1)',
    code: `def quick_sort(nums, lo, hi):
    if lo >= hi:
        mark_final(*range(lo, hi + 1))
        return

    # Use the middle item as the pivot. Park it at the end.
    mid = (lo + hi) // 2
    nums[mid], nums[hi] = nums[hi], nums[mid]
    pivot = nums[hi]
    store = lo
    for j in range(lo, hi):
        if nums[j] < pivot:
            nums[store], nums[j] = nums[j], nums[store]
            store += 1
    nums[store], nums[hi] = nums[hi], nums[store]
    mark_final(store)
    quick_sort(nums, lo, store - 1)
    quick_sort(nums, store + 1, hi)
`,
  },
  linear: {
    name: 'Linear search', kind: 'search', lesson: 'linear-and-binary-search', lessonTitle: 'Linear and binary search',
    how: 'Linear search checks items one by one from the left, so it is only quick when the target is near the start.',
    call: 'linear_search(nums, target)',
    code: `def linear_search(nums, target):
    for i in range(len(nums)):
        still_looking(i, len(nums) - 1)
        if nums[i] == target:
            mark_final(i)
            return i
    still_looking(1, 0)
    return -1
`,
  },
  binary: {
    name: 'Binary search', kind: 'search', lesson: 'linear-and-binary-search', lessonTitle: 'Linear and binary search',
    how: 'Binary search checks the middle and throws away half of what is left. It compares the middle item up to twice, once for equal and once for smaller, and both are counted.',
    call: 'binary_search(nums, target)',
    code: `def binary_search(nums, target):
    lo = 0
    hi = len(nums) - 1
    while lo <= hi:
        still_looking(lo, hi)
        mid = (lo + hi) // 2
        if nums[mid] == target:
            mark_final(mid)
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    still_looking(1, 0)
    return -1
`,
  },
}

export const SORTS = Object.keys(ALGOS).filter((id) => ALGOS[id].kind === 'sort')
export const PRESETS: [string, string][] = [['bubble', 'merge'], ['selection', 'quick'], ['insertion', 'merge'], ['linear', 'binary']]

export const shownCode = (id: string) => ALGOS[id].code.replace(MARKER, '').trimEnd()

/**
 * Counts by itself: comparing an item read from a Row, or writing into a Row, is one operation.
 * Places below SIZE are in the main list, SIZE and above are in a spare copy, and -1 is not in a list.
 */
const RECORDER = `import json

events, ops = [], 0

def note(*event):
    global ops
    ops += event[0] in ("c", "w")
    events.append(event)

def mark_final(*places):
    if places:
        note("f", *places)

def still_looking(lo, hi):
    note("r", lo, hi)

class Item(int):
    place = -1

def watched(name):
    plain = getattr(int, name)
    def compare(self, other):
        note("c", self.place, int(self), getattr(other, "place", -1), int(other))
        return plain(self, other)
    return compare

for name in ("__lt__", "__le__", "__gt__", "__ge__", "__eq__", "__ne__"):
    setattr(Item, name, watched(name))

class Row(list):
    start = 0

    def __getitem__(self, i):
        if isinstance(i, slice):
            copy = Row(list.__getitem__(self, i))
            copy.start = SIZE + i.indices(len(self))[0]
            for k, value in enumerate(list.__iter__(copy)):
                note("w", copy.start + k, int(value))
            return copy
        item = Item(list.__getitem__(self, i))
        item.place = self.start + i
        return item

    def __setitem__(self, i, value):
        note("w", self.start + i, int(value))
        list.__setitem__(self, i, int(value))

`

/** A whole Python program that runs the algorithm once and prints what it did as JSON. */
export const program = (id: string, { list, target }: Data, withEvents = true) => `${RECORDER}
SIZE = ${list.length}
nums = Row(${JSON.stringify(list)})
target = ${target ?? 'None'}

${ALGOS[id].code}
found = ${ALGOS[id].call}
print(json.dumps({"ops": ops, "list": list(list.__iter__(nums)), "found": found, "events": ${withEvents ? 'events' : '[]'}}, separators=(",", ":")))
`
