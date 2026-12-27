# Video 1 · script v2 · Every Sorting Algorithm, Raced on the Same Data

Phase 4 of docs/channel-design-system-plan.md. v1 was written 11 Dec on the 12-chapter outline in plan.md, checked
against the sim, then read by four reviewers (teacher, developer fact-check with every code card run, retention
editor, staging); v2 applies their findings (list at the end). Every line is written as the voice says it (numbers
in words); the right column is what the viewer sees at that moment, so a muted viewer can follow (state on screen, one
event at a time, no caption restating the line). Numbers come from scripts/sorting/sim/sorts.js (seed 5, 32 values)
unless marked. Camera numbers go in each chapter's staging plan (plans/NN-*.md), reviewed before it is staged.

**On the board since 11 Dec:** scenes 2–13 of `every-sorting-algorithm-raced` carry this script (part ids p0201…;
chapter 12 is two scenes, the-curves and the-floor; each scene's code card is in its onScreen list). From here the
board's narration is the script, edited in the app; this file keeps the reasoning, sources and checks.

**Shape:** the race (done, the pilot), the stage's one rule (which is bubble sort's first move), then one algorithm a
chapter on the same row, each with its Python on a card beside the row (its compare line lit while it runs); the
rematch; the mystery lane named; the curves down to the floor no sort that asks questions can get under. The mystery
lane's 114 stays faint on every counter card and is said again at 0407, 0507, 0706 and 0906.

**Plants and payoffs** (each payoff's cause is shown earlier):

| Plant | Payoff |
|---|---|
| 0205 a smallest number of questions (the floor mark `?` on the counter card) | 1206–1210 the floor, 118 |
| 0305 the `swapped` flag, raised on every pass | 1004 it stays down on the third pass: 90 |
| 0405 selection: 496 on any row, even a sorted one | 1005 the rematch: 496 |
| 0506 insertion's cost is how far the numbers travel | 1002–1003 the rematch: 69 |
| 0507 the question mark is built on insertion sort | 1104–1107 Timsort at 32 is insertion with halving |
| 0407, 0706, 0906 the question mark's 114, never reached | 1101 named; 1210 the 114 was a lucky shuffle |
| 0307 n squared | 1202 the n² curve |
| 0705, 0707 halving 32 down to one: five rounds, its log | 1203 n log n; 1208 118 halvings |
| 0801 one kind of row makes quick sort slow | 0806–0807 the bad pivot, 496 |
| 1105 halving to find a spot | 1215 binary search: twenty questions in a sorted million |

## 1 · The race (staged, approved at Gate B)

| # | Says | On screen |
|---|---|---|
| 0101 | Eight sorting algorithms get the same thirty-two shuffled numbers. Go. | the eight lanes, the race starts on "Go" |
| 0102 | (2 s, no voice) | the race runs |
| 0103 | The first one home isn't in most textbooks. It's the sort running inside Chrome, Python and Android. | `?` finishes first; the three logo cards |
| 0104 | Bubble sort needs more than four times as many comparisons. | bubble's counter at 496 beside the winner's 114 |
| 0105 | But deal them numbers that are almost in order, and the finishing order flips. Bubble sort comes second. | race 2; bubble's `2nd` chip, its struck `was 7th` |

## 2 · The stage

| # | Says | On screen |
|---|---|---|
| 0201 | Two puzzles, then: the question mark, and bubble sort's jump to second. To solve them, slow it down to one row, and give every algorithm a turn. | the lanes leave but one; the camera comes down to it (meet-the-stage) |
| 0202 | Thirty-two columns, each as tall as its number. | the values print on the columns' faces, the places on the paper in front |
| 0203 | An algorithm can learn about them one way only: pick two, and ask which is bigger. | close on the first pair (21, 17): pointers, the bracket draws over them |
| 0204 | Here we only count those questions. Moving numbers is free. | the counter card turns to 1 as the bracket closes; the pair lifts and swaps; the counter stays at 1 |
| 0205 | And there's a smallest number of questions any algorithm like these needs. We'll find it at the end. | back to the whole row; a pencilled floor mark with `?` on the counter card, kept there, faint, all video |

## 3 · Bubble sort

| # | Says | On screen |
|---|---|---|
| 0301 | That was bubble sort's first move. It only ever looks at neighbours. | name chip `bubble`; the code card stands up beside the row; close on places 1–2 |
| 0302 | If the left one is bigger, they swap. Then it steps one place right and asks again. | slow ticks: `swap`, `swap`, `keep`…; the compare line lit on the card |
| 0303 | So the biggest number it meets gets carried along, like a bubble rising, all the way to the end. | pass 1 at speed; the column being carried washed orange (21, then 26, 29, 32); 32 lands at place 31 |
| 0304 | One pass, one number in its final place. Then it starts again, one place shorter. | the frame's right edge steps in by one; pass 2 runs |
| 0305 | If a pass ever swaps nothing, the row is sorted and it stops. On this shuffle, that never happens. | new: a `swapped` flag at the row's right end, raised on every pass; fast-forward, the frame shrinking pass by pass |
| 0306 | Thirty-one passes. Four hundred and ninety-six comparisons: one for every pair of numbers in the row. | counter 496; the wave, the loop round the counter |
| 0307 | Double the row to sixty-four, and the pairs go up about four times. The work grows like n squared. | a 64-column row (half-width columns) stands behind; its counter runs to 2,016 in 3 s beside 496 |

```python
for end in range(len(a) - 1, 0, -1):
    swapped = False
    for i in range(end):
        if a[i + 1] < a[i]:
            a[i], a[i + 1] = a[i + 1], a[i]
            swapped = True
    if not swapped: break
```

## 4 · Selection sort

| # | Says | On screen |
|---|---|---|
| 0401 | Selection sort tied bubble sort for last, and no row you can give it changes that. | name chip; code card; race one's `496 · 8th` pencilled faintly on the counter card |
| 0402 | It walks the whole row, remembering the smallest number so far, then swaps it to the front. | new: the `min` chip travels to each new smallest: `new min`, `keep`…; at the pass's end 1 swaps to place 0 |
| 0403 | Then the same hunt through the rest, again and again. | the frame's left edge steps in; fast |
| 0404 | Each hunt reads every number that's left, whatever order they're in. | the hunts at speed, the `min` chip sweeping the whole remaining row each time |
| 0405 | So it always takes four hundred and ninety-six comparisons, even on a row that's already sorted. | counter 496; a second, sorted row behind runs selection fast to 496 too |
| 0406 | What it saves is moves: at most one swap per place. Thirty here. Bubble sort made two hundred and fifty. | swap tally `30` under the counter; bubble's `250` on a small chip marked `bubble` |
| 0407 | The question mark, for comparison, needed a hundred and fourteen. | the faint `? 114` on the counter card darkens beside 496 |

```python
for i in range(len(a) - 1):
    m = i
    for j in range(i + 1, len(a)):
        if a[j] < a[m]: m = j
    if m != i: a[i], a[m] = a[m], a[i]
```

## 5 · Insertion sort

| # | Says | On screen |
|---|---|---|
| 0501 | Insertion sort came sixth in race one, and won the rematch. The reason is in how it moves. | name chip; race one's `278 · 6th` faint on the counter card; code card |
| 0502 | It sorts the way you'd sort a hand of cards: take the next number, and slide it left until the one before it is smaller. | the `key` pointer; slow ticks: `shift`, `shift`, `keep` |
| 0503 | The left part of the row is always sorted. It just grows, one number at a time. | the frame [0, i] grows by one per number |
| 0504 | Every comparison either slides a number one place, or ends its slide. | the verdicts alternate; fast; two live tallies `slides` and `stops` |
| 0505 | Two hundred and fifty slides, twenty-eight stops. | counter 278; tallies 250 · 28 |
| 0506 | So its cost is how far the numbers have to travel. Hold on to that. | new: each number's slide drawn as a pencil arc under the row, staggered over 3 s, the total `250` printed |
| 0507 | And remember insertion sort: the question mark is built on it. | the arcs fade; race one's `?` chip appears beside the `insertion` chip, then fades |

```python
for i in range(1, len(a)):
    j = i
    while j > 0 and a[j] < a[j - 1]:
        a[j], a[j - 1] = a[j - 1], a[j]
        j -= 1
```

## 6 · Shell sort

| # | Says | On screen |
|---|---|---|
| 0601 | Shell sort, from nineteen fifty-nine, goes after insertion sort's weak spot. | name chip; the 1 column at place 31 washed |
| 0602 | A number that has to travel far goes one place at a time. | insertion's last move replayed: the 1 slides 31 places, one comparison each, an arc over its long way |
| 0603 | So first it insertion-sorts numbers twenty-three apart, then ten apart, then four, and finally one. | new: gap chips `23 · 10 · 4 · 1`; one gap group linked by arcs, the others faded |
| 0604 | Small numbers jump left in long strides. | slow ticks at gap 10: the pair ten apart bracketed, the arc over the jump |
| 0605 | By the last pass, with a gap of one, the row is nearly sorted, and insertion sort is quick on that. | gap 1 at speed |
| 0606 | Which gaps are best is still an open question. These were found by experiment, in two thousand and one. | the gap chips again, `2001` beside them |
| 0607 | One hundred and forty-nine comparisons, from the same idea that took two hundred and seventy-eight. | counter 149 beside insertion's 278 (side by side) |

```python
for gap in (23, 10, 4, 1):
    for i in range(gap, len(a)):
        j = i
        while j >= gap and a[j] < a[j - gap]:
            a[j], a[j - gap] = a[j - gap], a[j]
            j -= gap
```

## 7 · Merge sort

| # | Says | On screen |
|---|---|---|
| 0701 | Merge sort starts without asking a single question. It splits the row in half, and the halves in half, down to single numbers. | new: the row splits, the pieces stepping down in tiers 32 → 16 → 8 → 4 → 2 → 1, each tier lower and nearer |
| 0702 | A number on its own is already sorted. | the singles on the bottom tier |
| 0703 | Now merge them back. Two sorted piles: compare their fronts, take the smaller, repeat. | two piles of four merging slowly, their fronts bracketed, `take`; the counter follows the merge |
| 0704 | Each round of merging costs at most one comparison per number. | one round lit, its own tally under 32 |
| 0705 | And thirty-two halves down to ones in five rounds. | the five rounds numbered 1–5 at the side |
| 0706 | So never more than thirty-two times five: a hundred and sixty. On this row, a hundred and twenty-two: the closest yet, and still eight more than the question mark. | the merges climb back up at speed; counter 122; the faint `? 114` darkens |
| 0707 | That five is how many times thirty-two halves down to one: its log, base two. The size times that, n times log n, is the shape of every fast sort that works by asking. | `32 × log₂ 32 = 160` on a card beside the numbered rounds |
| 0708 | Its price: the usual merge sort needs a second row to copy into. Quick sort doesn't. | a ghost row under the stage |

```python
def merge_sort(a):
    if len(a) < 2: return a
    left, right = merge_sort(a[:len(a) // 2]), merge_sort(a[len(a) // 2:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if right[j] < left[i]: out.append(right[j]); j += 1
        else: out.append(left[i]); i += 1
    return out + left[i:] + right[j:]
```

## 8 · Quick sort

| # | Says | On screen |
|---|---|---|
| 0801 | Quick sort is where C++ and Go start their sorts, and one kind of row makes it as slow as bubble sort. | name chip; the C++ and Go logo cards; code card |
| 0802 | It picks one number, the pivot, and splits the row around it: smaller to the left, bigger to the right. | fast to the seven-column partition (tick 88), then slow: the `pivot` pointer, `< pivot` / `> pivot` sides |
| 0803 | Then the pivot drops in between, exactly where it belongs. | the pivot lands, washed |
| 0804 | Each side is a smaller row, and gets the same trick. | the two sides framed; fast |
| 0805 | One hundred and thirty-eight comparisons, done inside the row, with no second copy of it. | counter 138 |
| 0806 | Its danger is a bad pivot. | a second row drops in behind, already sorted |
| 0807 | Take the first number as the pivot on a row that's already sorted, and every split takes off just one number: four hundred and ninety-six comparisons, as many as bubble sort. | first-number pivots: lopsided frames, one column split off each time; its counter runs to 496 |
| 0808 | So this one takes the middle number, and real libraries add more safeguards. | the card's `mid` line lit |

```python
def quick(a, lo, hi):
    if lo >= hi: return
    mid = (lo + hi) // 2
    a[mid], a[hi] = a[hi], a[mid]
    i = lo
    for j in range(lo, hi):
        if a[j] < a[hi]:
            a[i], a[j] = a[j], a[i]; i += 1
    a[i], a[hi] = a[hi], a[i]
    quick(a, lo, i - 1); quick(a, i + 1, hi)
```

## 9 · Heap sort

| # | Says | On screen |
|---|---|---|
| 0901 | Heap sort turns the row into a tree, and sorts by pulling the biggest number off the top. | new: the camera rises; the columns rise into a binary tree over the row's own place, place 0 on top, pencil lines parent → children |
| 0902 | Each number has up to two below it. First it rearranges them so every parent is bigger than its children. That's a heap, and it puts the biggest number on top. | the heap builds, parents sinking; 32 arrives at the top |
| 0903 | Swap the top to the end of the row, where it belongs. Repair the tree. Repeat. | the top swaps to the last place and leaves the tree; the new top sinks with the `parent` pointer, two brackets a level |
| 0904 | Each repair asks two questions a level, all the way down the tree: two hundred and twenty-four in all, more than quick sort or merge sort. | counter 224; small chips `quick 138` and `merge 122` beside it |
| 0905 | But its worst row costs about the same as its usual one, and it needs no second row. The Linux kernel's own sort function is a heap sort. | the Linux logo on a card |
| 0906 | Seven algorithms, and none of them got down to the question mark's hundred and fourteen. | the seven counters in a column, the `? 114` card above them |

```python
def sift(a, i, size):
    while True:
        m, l, r = i, 2 * i + 1, 2 * i + 2
        if l < size and a[m] < a[l]: m = l
        if r < size and a[m] < a[r]: m = r
        if m == i: return
        a[i], a[m] = a[m], a[i]; i = m

for i in range(len(a) // 2 - 1, -1, -1): sift(a, i, len(a))
for end in range(len(a) - 1, 0, -1):
    a[0], a[end] = a[end], a[0]; sift(a, 0, end)
```

## 10 · The rematch

| # | Says | On screen |
|---|---|---|
| 1001 | That's race one. Now the rematch: the same thirty-two numbers, sorted except for two. | the recap board, `?` still unnamed; then the almost row drops in, its two strays (31 and 23) washed |
| 1002 | Insertion sort slides each number until it fits, and here no number has more than two places to go. | insertion at speed: one or two `shift`s, then `keep`, number after number; 31 never moves, 23 moves one place |
| 1003 | Sixty-nine comparisons. Its cost was always how far the numbers travel, and here they barely move. | counter 69; the slide arcs from chapter 5, now short (38 in all) |
| 1004 | Bubble sort carries the two strays home in two passes. The third pass swaps nothing, and it stops: ninety. | bubble: 31 carried home, then 23; on the third pass the `swapped` flag stays down; counter 90 |
| 1005 | Selection sort still hunts through everything that's left: four hundred and ninety-six, as always. | selection's counter 496 |
| 1006 | And real data is often like this: a list sorted yesterday, with a few entries changed since. | the two strays wash once more; the recap board re-sorts into race 2's order |

## 11 · The mystery lane

| # | Says | On screen |
|---|---|---|
| 1101 | So who was the question mark? Timsort, written by Tim Peters for Python in two thousand and two. | the `?` chip flips to `tim`; `a.sort()` on a code card |
| 1102 | Python's sort is Timsort. So is Java's sort for objects, and Android's, and since twenty eighteen, Chrome's. | logo cards: Python, Java, Android, Chrome |
| 1103 | On thirty-two numbers it barely uses its real trick. | race one's row returns with the `tim` chip |
| 1104 | Below sixty-four numbers, it takes the first run, a stretch already in order, up or down, and inserts the rest one at a time, like insertion sort. | new: the first run (21 17 2) bracketed `run` and turned round; then each next number lifted out |
| 1105 | But it doesn't slide them. It finds each spot by halving: left half, or right? Mostly four or five questions a number. | new: the binary-search bracket halving over the sorted part, 4–5 brackets a number; slow for three numbers, then fast |
| 1106 | That's how it edged out merge sort in race one: insertion sort's idea, with far fewer questions. | counter 114 beside merge's 122 |
| 1107 | And it's why it came fifth in the rematch: about four questions a number, even for one that's already in place. | the rematch row; 118 beside insertion's 69 (side by side) |
| 1108 | Its real trick needs a bigger row. It looks for runs already in order, and merges them, like merge sort, but starting from what's there. | a long row of a thousand thin columns with long stretches in order, the stretches bracketed, merging |
| 1109 | On a thousand shuffled numbers, it ties merge sort. | two long shuffled rows, `tim` and `merge`, counters 8,632 · 8,661 |
| 1110 | Reverse the thousand, and Timsort needs nine hundred and ninety-nine comparisons. Merge sort needs about five thousand. | both rows reversed (a falling skyline); tim stops at 999 while merge's counter runs on to 5,044 |

## 12 · The curves and the floor

| # | Says | On screen |
|---|---|---|
| 1201 | Here's race one again, against the size of the row. | the chart stands up; the eight results as dots at 32; the mascot beside it |
| 1202 | Bubble, selection and insertion grow like n squared: double the row, four times the work. | the n² curve draws (orange) |
| 1203 | Merge, heap and Timsort grow like n log n, and so does quick sort, on most rows. Shell sort lands in between. | the n log n curve draws (graphite); shell's dot between the curves |
| 1204 | At a thousand numbers, that's half a million comparisons against ten thousand. Fifty times more. | the x axis runs to 1,000; the marker reads 499,500 and 9,966; the gap brace |
| 1205 | At a million numbers, on a computer asking a billion questions a second, bubble sort takes eight minutes. Merge sort takes two hundredths of a second. | the chart steps back; two stopwatches start together: one hand sweeps round and round, the other stops at once; `8 min` and `0.02 s` under them |
| 1206 | Can anything beat n log n by asking questions? No. | back to the row and its counter, the floor mark `?` from chapter 2 |
| 1207 | Thirty-two numbers can be in this many different orders: a number thirty-six digits long. | a card: `263 130 836 933 693 530 167 218 012 160 000 000` |
| 1208 | Every yes-or-no question can, at best, rule out half of them. To get from all of them down to one takes a hundred and eighteen halvings. | new: a bar standing for every order, halved again and again as the counter ticks to 118 |
| 1209 | That's the floor: no sort that asks questions can need fewer, on its worst row or on average. Merge sort and Timsort land within a few of it. | the floor mark's `?` becomes `118`; merge's 122 marked beside it |
| 1210 | But Timsort's hundred and fourteen in race one is under it. That's allowed: one shuffle can be lucky, and that one was as lucky as Timsort gets. Over four hundred shuffles, it averages a hundred and twenty. | tim's 114 marked under the line; 400 dots (`400 shuffles`) settle round 120, the average marked |
| 1211 | You can get lucky. You can't be lucky every time. | hold on the dots |
| 1212 | The only way under the floor is to stop asking. Radix sort drops each number into a bucket by its last digit, then by its first. Two passes, and it never compares two numbers. | new: ten buckets 0–9; the row drops in by last digit (slow), gathers, again by first digit (faster); the counter stays 0 |
| 1213 | It needs keys it can split into digits, so it sat out the race. | the buckets fold away |
| 1214 | And bogosort, which shuffles until the row comes out sorted, would need about as many shuffles as there are orders. At a billion a second, that's six hundred million times the age of the universe. | the 36-digit card again; a bar for the universe's age beside a far longer one; the mascot, tired |
| 1215 | Sorted rows have one more gift: the same halving, binary search, finds any number in a sorted million in twenty questions. | the long row, sorted; the halving bracket closes in ten times; `20` on a card |
| 1216 | Where does a computer keep a million numbers so that works? In a data structure, and next, it's every one of them. | next-video template: the row leaves, the next title stands up |

## Numbers and sources

- **The race (sim, seed 5):** shuffled tim 114 · merge 122 · quick 138 · shell 149 · heap 224 · insertion 278 ·
  bubble 496 · selection 496; almost tim 118 (5th, one ahead of shell's 119) · insertion 69 · bubble 90 · merge 106 ·
  quick 110 · heap 225 · selection 496. Bubble on the almost row: 3 passes (31 + 30 + 29). Insertion: 250 slides + 28
  stops shuffled; 38 + 31 almost (31 never moves, 23 moves one place, no number more than two). Swaps: selection 30,
  bubble 250. A 64-row's pairs: 2,016 (4.06 × 496).
- **400 shuffles of 32 (sim, seeds 1001–1400):** tim 120.0 avg (114–126: race one's 114 is its best), merge 121.6,
  quick 141.3, shell 155.8, heap 222.0, insertion 288.4, bubble 495.1, selection 496 always.
- **Real Python agrees:** `list.sort` counting `__lt__` on race one's rows gives 114 and 118 on CPython 3.9, 3.10,
  3.11 and 3.12; 3.14 gives 116 and 119 (its run counting changed). Worth a line in the description.
- **1,000 values (sim):** shuffled tim 8,632 · merge 8,661 · quick 11,300; reversed tim 999 · merge 5,044 (real
  CPython: 999 reversed; 8,625 on its own shuffle).
- **The floor:** 32! = 263,130,836,933,693,530,167,218,012,160,000,000 (36 digits); log₂ 32! = 117.66, so 118
  halvings. It bounds the worst case and the average over all shuffles alike (a binary tree with N leaves has average
  depth ≥ log₂ N); one input can finish under it. It is not always reachable: the best known worst case for 32
  values (Ford–Johnson) is 121, so the script never says 118 can be met. Merge sort's worst case at 32 is 129
  (≤ 160 as said).
- **Curves:** n(n−1)/2 at 1,000 = 499,500; n log₂ n = 9,966 (ratio 50). At a million: 5 × 10¹¹ and 2 × 10⁷; at
  10⁹ a second, 500 s (8 min) and 0.02 s (an illustrative machine speed).
- **Bogosort:** expected shuffles = 32! ≈ 2.6 × 10³⁵; at 10⁹ a second, 2.6 × 10²⁶ s; the universe ≈ 4.35 × 10¹⁷ s
  (13.8 billion years): ≈ 6 × 10⁸ times.
- **Searching:** log₂ 1,000,000 = 19.93, so 20 halvings.
- **Outside facts:** Timsort: Tim Peters, Python 2.3, 2002 (CPython 3.11 changed its merge order to powersort's; the
  sort is still called Timsort); below 64 items CPython counts the first run and binary-inserts the rest
  (Objects/listsort.txt); Java's Arrays.sort for objects since Java 7; Android's libcore; V8 (Chrome, Node) since
  2018 (V8 7.0). Shell sort: Donald Shell, 1959; the gaps 23, 10, 4, 1 start Marcin Ciura's sequence (2001, found
  by experiment); the best sequence is an open problem. Quick sort: Tony Hoare, 1959 (published 1961); the card is
  Lomuto's partition with a middle pivot, not Hoare's own scheme. C++'s std::sort is introsort (quick sort, heap
  sort as the fallback, insertion sort on small pieces); Go's sort.Sort is pdqsort, a quick sort, since Go 1.19.
  Merge sort: John von Neumann, 1945. Heap sort: J. W. J. Williams, 1964; the Linux kernel's sort() in lib/sort.c
  is a heap sort (its list_sort is a merge sort, hence "its own sort function"). LSD radix sort never compares two
  keys.

## Logic checks (memory "script logic checks")

- **The mechanism on the thing drawn:** every count said is the sim's count on the row shown, and the seven Python
  cards were run (instrumented) on race one's row: each sorts and gives the script's count (496, 496, 278, 149,
  122, 138, 224). Quick's bad-pivot row needs a sim variant (first value as pivot, checked: 496).
- **Plants cause payoffs:** the table at the top.
- **"Every sorting algorithm":** the race is eight comparison sorts; 1212–1213 says why radix sort is not in it and
  how it gets under the floor, 1214 answers bogosort.
- **Timsort's win is honest:** 1106 says it edged out merge sort, 1109 shows the tie on random data and 1110 the
  real edge on ordered data, 1210 says race one's 114 was as lucky as it gets.
- **Questions are rhetorical:** 1101, 1206, 1216 ask and answer in one line. 0201 states the two puzzles as
  statements. No line asks the viewer to guess or wait.
- **Title promise by 0:45:** the race is on screen from 0:00 and the claim is said by 0:05; bubble sort's first move
  happens at 0203, inside the first minute.
- **RESPELL to check before voicing:** Timsort, Tim Peters, C++ ("C plus plus"), log base two, n log n, bogosort,
  Ciura (not said).

## Reviews applied (11 Dec, v1 → v2)

Four reviewers on v1: teacher, developer (ran every card and number), retention editor, staging.

- **Taken:**
  - Chapter 2 cut to four lines that are bubble sort's first move, so the first algorithm starts inside the first
    minute.
  - The mystery lane kept alive: the faint `? 114` on every counter card, said at 0407, 0507, 0706, 0906.
  - Openers varied: result first (0401, 0501), problem first (0601), a promise (0801), the move itself (0901).
  - Terms named where they first appear: n squared at 0307, log at 0707, heap at 0902, run at 1104.
  - Dense lines split: 0505, 0603, 0704–0707, 0805–0808, 1103–1107, 1109–1110.
  - Pictures for claims that were only told: selection on a sorted row, the `swapped` flag (paid off at 1004), the
    64-row, insertion's long slide replayed for Shell sort, reference chips at 0904, stopwatch labels.
  - The floor sequence reordered: what no question-asker can beat (1209), then Timsort's 114 under it as the twist,
    with race one's shuffle named as its luckiest.
  - Wording a developer would attack fixed: "by asking questions" wherever the floor or n log n is said; quick sort
    n log n "on most rows"; "no second copy of it"; "the usual merge sort"; heap sort's worst case; Linux's "own
    sort function"; binary search credited as itself; insertion's rematch (23 moves one place).
  - The ending as a hook: a question answered in the same breath leads to the next video.
- **Not taken:**
  - 0201 as questions ("who is the question mark?"): stated as two puzzles instead (rhetorical-questions rule).
  - Merge's exact worst case (129) said aloud: "never more than a hundred and sixty" is true, and one more number
    is load.
  - A picture of fast sorts handing small pieces to insertion sort (0507): the claim was dropped for the `?` tease,
    which 1104 pays off.

## Open for the creator

- **The title's "every":** eight comparison sorts, plus radix sort and bogosort said. Commenters will name counting
  sort, bucket sort, pdqsort, dual-pivot quick sort, smoothsort, comb, cocktail, gnome. Keep the genre's "Every", or
  "Every Major Sorting Algorithm"?
- **Race one's shuffle is Timsort's best case:** 114 is its minimum over 400 shuffles; on average Timsort and merge
  sort tie (120.0 against 121.6). The script says so at 1210, which makes it the climax's twist. The other way is a
  new seed for race one, which means re-staging scene 1.

## New things phase 4 has to build (beyond video 1's set)

Each in its chapter's pilot, never in bulk:

| Chapter | New things |
|---|---|
| All | The code card (Python on cream, the compare line lit); the floor mark and the faint `? 114` on the counter card |
| 3 | The `swapped` flag; a 64-column row (half-width columns) with its own counter |
| 4 | The `min` chip travelling; a second, sorted row; swap tallies with an owner chip |
| 5 | Live `slides` / `stops` tallies; the slide arcs (staggered, total printed) |
| 6 | The replay of insertion's last slide; gap chips; gap groups (one lit, the rest faded) |
| 7 | The merge tiers (lower and nearer per tier, the counter following the merge); the numbered rounds; the ghost row |
| 8 | The bad-pivot sim variant and its row; C++ and Go logo cards |
| 9 | The heap tree (camera rise, parent lines, two brackets a level); reference chips; the Linux logo card |
| 10 | The rematch on one row, one algorithm after another; the recap board re-sorting |
| 11 | The run bracket that turns a falling run round; the binary-search bracket; a long-row preset (1,000 columns, chips and counter sized); Java logo card |
| 12 | Stopwatch labels; the 36-digit card; the halving bar; 400 shuffle dots; radix buckets; the universe-age bar; the long row's binary search |

Logos are the real files (Python, Chrome, Android exist; C++, Go, Java, Linux to fetch). Camera numbers, what enters
and what leaves, go in each chapter's staging plan.

**Pilot:** chapters 2–3 (the minute after the race: the stage's rule, bubble sort, the code card, the `swapped`
flag, the floor mark), because the first minute is where viewers leave and the code card is reused by every later
chapter. The staging reviewer's pick was chapter 5 (it carries the most plants); it goes second.

## Length

About 9 min of speech at the voice's median pace (4.05 syllables a second); with the fast-forwards and pauses for
pictures (3 s at least a sequence), about 10–11 min. Measured again once voiced. Information, not a target.

| Ch | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Speech, s | 22 | 26 | 38 | 35 | 33 | 35 | 47 | 43 | 41 | 35 | 61 | 117 |
