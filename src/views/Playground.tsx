import { CodeRunner } from '../components/CodeRunner'

const FIRST = `def bubble_sort(nums):
    for end in range(len(nums) - 1, 0, -1):
        for i in range(end):
            if nums[i] > nums[i + 1]:
                nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

print(bubble_sort([5, 2, 4, 1]))`

export const Playground = () => (
  <main className="page wide">
    <h1>Playground</h1>
    <p className="tip">Write any Python you like and press Run. Press Watch it move, and Lambu walks you through it line by line.</p>
    <CodeRunner id="playground" code={FIRST} label="Playground code" minHeight="18rem" viz={{ nums: { as: 'bars', pointers: ['i', 'end'] } }} />
  </main>
)
