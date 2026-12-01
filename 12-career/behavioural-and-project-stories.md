# Behavioural answers and project deep-dive

**Home:** [12-week plan](12-career/README.md)

At 30 LPA you are hired as someone who owns outcomes. Interviewers listen for ownership, judgement, and numbers. Prepare these on paper. Fill the templates with **your** real work, not invented stories.

## 1. Tell me about yourself (60 to 90 seconds)
```text
Present: I am a Java backend developer with N years of experience, currently building <system> at <company>.
Past: Before that I worked on <area>, where I <one concrete achievement with a number>.
Strength: I am strongest at <2 things: e.g. designing REST APIs, tuning queries, Spring Boot services>.
Why now: I am looking for <larger scale / ownership / architecture work> which this role offers.
```

## 2. STAR format
**S**ituation (1 sentence), **T**ask (your responsibility), **A**ction (what **you** did, 60% of the answer), **R**esult (number: time saved, errors reduced, cost, users).

Prepare 6 stories. One story can answer several questions.
| # | Story | Typical questions it answers |
|---|-------|------------------------------|
| 1 | Production incident you fixed | Pressure, debugging, ownership, "biggest failure" |
| 2 | Performance improvement with numbers | Technical depth, impact |
| 3 | Disagreement with a teammate or manager | Conflict, communication |
| 4 | Led or mentored others, or drove a design decision | Leadership, influence |
| 5 | A mistake you made and what changed | Humility, learning |
| 6 | Delivered under a tight deadline / ambiguity | Prioritisation, trade-offs |

Story card (copy per story):
```text
Situation:
Task:
Action (3 to 5 specific steps, "I" not "we"):
Result (numbers):
What I learned / would do differently:
```
Example shape (replace with your own facts): "A report API took 12 s (S). I owned fixing it before month-end (T). I read the query plan, found a missing composite index and an N+1 in the entity mapping, added the index, switched to a fetch join and a DTO projection, and added a load test (A). Latency went from 12 s to 400 ms and DB CPU dropped 35% (R)."

## 3. Project deep-dive sheet (your current project)
Interviewers spend 20 to 30 minutes here. Be able to draw it and defend each choice.
```text
1. One-line purpose and users:
2. Scale: requests/day, data size, users, team size, your role:
3. Architecture (draw): clients -> gateway -> services -> DB/cache/queue:
4. Tech stack and WHY each (alternatives you rejected):
5. A request walked end to end (controller -> service -> repo -> DB / events):
6. Data model: main tables, indexes, biggest table, how it grows:
7. Hardest bug and how you found it:
8. Performance work: before/after numbers:
9. Failure handling: timeouts, retries, idempotency, what happens if X is down:
10. Security: auth, roles, secrets, input validation:
11. Testing and deployment: pipeline, environments, rollback:
12. What I would change with more time, and what I would do at 10x scale:
```
Use your real systems (for example the portal's leave, timesheet and invoice modules, scheduled jobs, notification publishing, Excel exports). Know the number of users, the data volume, and which parts were your design.

## 4. Common questions and angles
| Question | What they want |
|----------|----------------|
| Why do you want to leave? | Growth, scope, learning. Never blame the employer. |
| Why this company? | Specific product/tech reason from research |
| Biggest technical challenge? | Pick a real one with depth |
| How do you handle disagreement? | Data first, listen, escalate calmly, commit once decided |
| How do you prioritise? | Impact vs effort, stakeholder agreement |
| How do you ensure quality? | Tests, reviews, monitoring, small releases |
| How do you mentor juniors? | Pairing, reviews that teach, documenting |
| Where do you see yourself in 3 to 5 years? | Deeper technical ownership / tech lead |
| A time you didn't know something | Show how you learned fast |
| Estimation under uncertainty | Break down, assumptions, buffer, communicate early |

## 5. Questions to ask them
- What does the on-call and incident process look like?
- How are architecture decisions made and documented?
- What is the biggest technical challenge for the team this year?
- How do you measure success for this role in the first 6 months?
- What is the testing and release cadence?

## 6. Delivery tips
- Pause and think for 10 seconds. It reads as confidence.
- In technical rounds, clarify requirements before answering. Say trade-offs out loud.
- If you don't know: say what you do know, reason from basics, and say how you would find out.
- Keep answers to 2 minutes, then ask "should I go deeper?"
- Never claim work you did not do. Interviewers probe the details.
