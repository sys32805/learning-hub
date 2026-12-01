# Revision system, mock log and weak-area tracker

**Home:** [12-week plan](12-career/README.md)

Reading is not learning. You remember what you retrieve from memory repeatedly. This page turns your notes into a system.

## 1. Spaced repetition schedule
Review a topic after **1, 3, 7, 14 and 30 days**. Each review is active recall, not rereading:
1. Close the page. Write or say everything you know about the topic for 3 minutes.
2. Open the page and mark the gaps.
3. Redo the gaps and one coding exercise.

| Topic | First learned | R1 (+1d) | R2 (+3d) | R3 (+7d) | R4 (+14d) | R5 (+30d) |
|-------|---------------|----------|----------|----------|-----------|-----------|
| HashMap internals | | | | | | |
| Concurrency: locks and pools | | | | | | |
| @Transactional traps | | | | | | |
| Indexing and EXPLAIN | | | | | | |

Use Anki or a plain spreadsheet. Make flashcards for definitions, trick questions and complexity facts.

## 2. Daily 10-minute warm-up
- One output question from [Java output questions](03-dsa-and-interview/concepts/java-output-questions.md).
- One "why" answer from [Spring WHY answers](05-spring-boot/interview/why-answers.md) or [OOPs WHY answers](03-dsa-and-interview/oops/why-answers.md).
- One previously solved LeetCode problem, re-solved from scratch.

## 3. Feynman test
For each topic, explain it as if teaching a junior, in under 2 minutes, without jargon. If you stumble, you don't know it yet. Record yourself once a week and listen.

## 4. Problem log (DSA)
Keep this table updated, it shows patterns in your mistakes.
| Date | Problem | Pattern | Time | Solved alone? | Mistake or insight | Next review |
|------|---------|---------|------|---------------|--------------------|-------------|
| | 3. Longest Substring Without Repeating | Sliding window | 25 min | Yes | forgot to check `last >= left` | +3d |

Rules: if you needed a hint or took more than 40 minutes, schedule it again in 2 days. A problem is "done" only when you solve it cold, twice, a week apart.

## 5. Weak-area tracker
Rate each area 1 to 5 every Sunday (1 = can't explain, 5 = could teach it). Study the lowest scores first.
| Area | Wk 1 | Wk 2 | Wk 3 | Wk 4 |
|------|------|------|------|------|
| Arrays, hashing | | | | |
| Trees and graphs | | | | |
| DP | | | | |
| Java collections | | | | |
| Concurrency and JMM | | | | |
| JVM and GC | | | | |
| Spring internals | | | | |
| JPA and SQL | | | | |
| System design | | | | |
| LLD | | | | |
| Behavioural stories | | | | |

## 6. Mock interview log
| Date | Type (DSA, design, LLD, Java, HR) | With whom | What went well | What went wrong | Fix before next |
|------|----------------------------------|-----------|----------------|-----------------|-----------------|
| | | | | | |

After every real interview, add a row too. Patterns appear quickly (for example "freeze on DP", "forget edge cases", "ramble in design").

## 7. Weekly review (30 minutes, Sunday)
1. Count problems solved, pages revised, mocks done.
2. Update the weak-area scores.
3. Pick the three lowest areas as next week's focus.
4. Remove or reschedule anything you keep skipping. Be honest about the time you actually have.

## 8. Study habits that work
- Study in blocks of 45 to 50 minutes with 10-minute breaks. Phone away.
- Same time each day. Consistency beats occasional long sessions.
- Write code by hand or in a plain editor at least twice a week (no autocomplete), as in interviews.
- Teach or discuss with a friend. Explaining exposes gaps.
- Sleep before interviews. Last-minute cramming doesn't help.
