# Resume, LinkedIn and applying for a 30 LPA role

**Home:** [12-week plan](12-career/README.md)

A resume gets about 6 to 10 seconds of attention at first. Its job is to get the interview. These are the rules that matter, with templates you fill using **your** real facts. Don't invent numbers.

## 1. Structure (one page up to about 8 years of experience)
1. Name, city, phone, email, LinkedIn, GitHub (and the learning-hub site link).
2. **Summary** (2 lines): years of experience, core stack, the kind of problems you solve.
3. **Skills** (grouped, only what you can defend in an interview): Java 17, Spring Boot, Spring Security, JPA/Hibernate, MySQL/PostgreSQL, Redis, Kafka, Docker, AWS, JUnit/Mockito, CI/CD.
4. **Experience** (reverse chronological): company, role, dates, then 3 to 5 bullets per role.
5. **Projects** (optional if experience is strong): 1 or 2 with real depth.
6. **Education and certifications.**

Use plain formatting: one column, standard fonts, a PDF. Applicant tracking systems read text, so no tables, images or text boxes for key content.

## 2. Writing bullets
Formula: **Action verb + what you did + how (tech) + measurable result.**

| Weak | Strong (shape) |
|------|----------------|
| Worked on leave module | Built the leave-approval workflow (Spring Boot, MySQL) used by N employees, cutting manual HR follow-up by X% |
| Responsible for performance | Reduced report API latency from 12 s to 400 ms by adding a composite index and replacing N+1 queries with a fetch join |
| Used Kafka | Designed an idempotent Kafka consumer with retry topics and a DLQ that processes N events per day with zero duplicate side effects |
| Fixed bugs | Resolved a deadlock in the scheduler by enforcing lock ordering and adding a lock timeout, removing nightly job failures |

Numbers you can usually find: latency before and after, users or requests per day, records processed, test coverage, build time, deployment frequency, cost saved, incidents reduced, hours saved per month. If you truly don't have a number, describe scale or scope honestly.

Use strong verbs: designed, built, led, migrated, optimised, automated, reduced, introduced, mentored. Avoid "responsible for", "worked on", "helped".

## 3. What a 30 LPA resume should signal
- **Ownership:** you designed or owned a module end to end, not just tickets.
- **Scale and depth:** concurrency, performance, data volumes, reliability.
- **Impact:** measurable outcomes.
- **Breadth:** testing, CI/CD, monitoring, security, cloud.
- **Leadership:** mentoring, code reviews, design docs, on-call, driving decisions.
Map your real work (for example scheduled jobs, notification publishing, report exports, data migrations, role-based access) to these signals.

## 4. GitHub and the learning site
- Pin 2 to 3 quality repositories with a clear README: purpose, architecture diagram, how to run, tests, trade-offs.
- A small but well-built project beats many tutorials. Ideas that match senior interviews: a rate-limited API with Redis, an order service with outbox and Kafka, a job scheduler with leases, a URL shortener with caching.
- Commit history should look like real work: meaningful messages, small commits.
- Don't list tutorial clones as projects without saying so.

## 5. LinkedIn
- Headline: `Senior Java Backend Engineer | Spring Boot | Microservices | Kafka | AWS` (match the roles you want).
- About: 3 to 4 short lines, same story as the resume summary.
- Experience: same bullets, a bit more context.
- Turn on "Open to work" for recruiters only. Add skills and get endorsements.
- Post occasionally about what you learn (a short note on an incident or design). Recruiters notice.

## 6. Applying: channels in order of effectiveness
1. **Referrals:** message people in target companies politely with a specific ask and your resume. Offer context, not just "please refer me".
2. **Recruiters and consultancies:** keep your profile current, answer fast.
3. **Company career pages:** apply to roles you match 70% or more. Tailor the top third of the resume to the job description keywords.
4. **Job boards:** LinkedIn, Naukri, Instahyre, Wellfound (startups), Cutshort.
5. **Communities and events:** meetups, engineering blogs, open source contributions.
Track every application (company, role, date, source, status, contact, next step) in a sheet.

## 7. Choosing companies for the 30 LPA range
- Typical employers: product companies, global capability centres (GCCs) of multinationals, fintech and funded startups, and senior roles at services firms.
- The same title pays very differently across company types. Compare **total compensation** and the fixed component ([Offer and negotiation](12-career/offer-and-negotiation.md)).
- Judge the team and tech stack. A role with real ownership and scale teaches more than a bigger brand with narrow work.
- Read the interview process in advance (rounds, topics) and prepare per round ([Interview rounds](12-career/interview-rounds.md)).

## 8. Checklist before sending
- [ ] One page, PDF, filename `Firstname_Lastname_Java_Backend.pdf`
- [ ] Every bullet has an action and a result
- [ ] Skills match what you can discuss for 10 minutes
- [ ] No typos, consistent tenses and dates
- [ ] Links work
- [ ] Phone and email correct, voicemail professional
