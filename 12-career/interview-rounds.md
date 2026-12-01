# Interview rounds and how to approach each

**Home:** [12-week plan](12-career/README.md)

Formats vary by company, but a senior Java loop usually has these rounds. Ask the recruiter for the exact structure so you can prepare properly.

## 1. Typical loop
| Round | Length | What they test | Prepare with |
|-------|--------|----------------|--------------|
| Recruiter screen | 20 min | Fit, notice period, expectation, motivation | [Tell me about yourself](12-career/behavioural-and-project-stories.md) |
| Online assessment | 60 to 120 min | 2 to 3 DSA problems, sometimes MCQs on Java/SQL | [LeetCode patterns](04-leetcode/patterns-tracker.md), [Cheat sheet](03-dsa-and-interview/concepts/java-dsa-cheatsheet.md) |
| DSA round 1 and 2 | 45 to 60 min each | Medium problems, sometimes hard. Communication, testing | [Algorithms](03-dsa-and-interview/algorithms/README.md) |
| Java / Spring depth | 45 to 60 min | Internals, concurrency, Spring, JPA, debugging | [Java senior Q&A](03-dsa-and-interview/concepts/java-senior-qa-bank.md), [Spring](05-spring-boot/interview/README.md) |
| Machine coding / LLD | 60 to 90 min | Working, clean OO code for a small system | [LLD](09-lld/README.md) |
| System design | 45 to 60 min | Architecture, trade-offs, scale | [System design](08-system-design/README.md) |
| Project deep dive | 45 min | Ownership and real depth in your own work | [Project sheet](12-career/behavioural-and-project-stories.md) |
| Hiring manager | 30 to 45 min | Judgement, leadership, motivation, team fit | [Behavioural](12-career/behavioural-and-project-stories.md) |
| HR / offer | 30 min | Compensation, joining date, background check | [Offer](12-career/offer-and-negotiation.md) |

## 2. DSA round
- Clarify, give a brute force, improve, code, test, state complexity (see the habits in the [cheat sheet](03-dsa-and-interview/concepts/java-dsa-cheatsheet.md)).
- Talk while you think. Silence for minutes reads as being stuck.
- Mediums in 25 to 30 minutes, then follow-ups ("what if the input doesn't fit in memory?", "make it thread-safe").
- Fix bugs by tracing a small example, not by guessing.

## 3. Java and Spring depth round
Expect scenario questions more than definitions:
- "Your service slows down after a few hours. What do you check?" (heap, GC, threads, connection pool, slow queries)
- "Why did my `@Transactional` not roll back?" ([Internals](05-spring-boot/interview/transactional-and-internals.md))
- "Two requests update the same row at once." ([Transactions](10-database/transactions-and-locking.md))
- "Design a thread-safe cache." ([LRU](09-lld/lru-cache.md), [Concurrency](03-dsa-and-interview/concepts/concurrency-deep-dive.md))
- "How do you secure this endpoint?" ([Secure coding](05-spring-boot/interview/owasp-secure-coding.md))
Answer shape: definition (one line), how it works, a trap or trade-off, an example from your experience.

## 4. Machine coding / LLD round
- 5 minutes to clarify, 10 to design (entities, interfaces), then code the core flow.
- Runnable code beats diagrams. Provide a `main` or tests that show it works.
- Use interfaces, enums and small classes. Mention patterns only where they earn their place.
- Handle concurrency and invalid input. Leave time to explain extensions.

## 5. System design round
- Follow the 7-step framework in the [system design home](08-system-design/README.md).
- Drive the conversation. Ask questions, state assumptions, check in with the interviewer.
- Explain trade-offs (consistency vs availability, cost vs latency).
- Don't name-drop tools without saying why.

## 6. Project deep-dive
Be ready to draw the architecture, explain a request end to end, the data model, the hardest bug, the performance fix, failure handling and what you would change. Bring numbers.

## 7. Hiring manager round
Topics: why you are leaving, what you want next, how you handle conflict and ambiguity, how you mentor, how you estimate, a time you failed. Ask good questions back (team, on-call, roadmap, success in 6 months).

## 8. Before and after each interview
- **Before:** research the company and product, re-read your resume, prepare 3 questions, test your setup for remote rounds (camera, audio, IDE, internet), sleep.
- **During:** stay calm, think aloud, ask for hints rather than going silent.
- **After:** within an hour write down the questions asked, where you struggled, and what to study. Add them to the [revision log](12-career/revision-system.md). Send a short thank-you if appropriate.

## 9. If you fail a round
It is normal. Most people need 8 to 15 interviews for a good offer. Ask for feedback (rarely given), identify the weakest area from your notes, and fix it before the next one. Space your important interviews so earlier ones serve as practice.
