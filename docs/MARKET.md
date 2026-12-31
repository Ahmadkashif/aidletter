# Market

Looked up on 2026-12-31. "Search summary" means we saw the figure in search results and did not open the page. "Our estimate" means we reasoned it out and nobody has tested it.

## Who buys
The director of a college access program, whose advisers each guide a long list of high school seniors. It may be a charity, a team in a school district, or a project paid for by a federal TRIO grant.

- The National College Attainment Network says it has nearly 600 member organisations, reaching more than 2 million students and families a year ([ncan.org](https://www.ncan.org/page/MoreAboutNCAN), search summary).
- Federal TRIO projects are listed one by one with their grants. Alabama alone had 89 projects and 23,427 students in 2025 ([COE, February 2026](https://coenet.org/wp-content/uploads/2026/02/260227_COETRIO_BY_STATE.pdf), search summary). Not every kind of TRIO project works with seniors.
- School counselors are a weaker buyer. There were 385 students for each one in 2022 to 2023 ([ASCA](https://schoolcounselor.org/Role), search summary), so few have time to go through aid letters.
- For planning we use 2,500 programs in the US. That is our estimate, and a weak one.

**The problem is known.** A 2018 study by New America and uAspire read 515 aid letters closely. About 70% put all aid in one lump, and more than a third gave no cost at all (search summary).

**What we don't know.** How many hours an adviser spends on aid letters each spring, and whether a director would pay to cut them. That is the first thing to ask.

## What they use now
| Product | Price seen | What it does |
|---|---|---|
| [Award Advisor](https://ohe.mn.gov/student-resources/other-resources/award-advisor) | Free | Scans or uploads letters, puts them in common words, exports a PDF or spreadsheet for a counselor. **The strongest rival** |
| [Niche Financial Aid Decoder](https://www.niche.com/about/niche-launches-college-financial-aid-comparison-tool-to-help-families-decode-and-compare-offers/) | Free, from March 2026 | A family uploads letters and gets a side-by-side view |
| [College Raptor](https://www.collegeraptor.com/compare-financial-aid-offers) | Free | Upload, price, loans, debt at graduation |
| [Albert](https://www.albert.io/blog/financial-aid-offer-comparison/), [NASFAA worksheet](https://www.nasfaa.org/award_letter_comparison_worksheet) | Free | Two to four offers typed by hand |
| [Overgrad](https://overgrad.com/pricing/cbos) | By student, no figure published | College planning for schools and charities, with a table of offers |
| [Scoir](https://www.scoir.com/high-schools/pricing) | $2.40 to $4.80 a student a year for schools. Free for some charities | College planning, not letter reading |
| A shared spreadsheet | Free | What most advisers have |

All from search summaries. We did not test these tools with our letters, so we make no claim about how often they are right.

## Where we are better, and where we are not
**Better:** it starts from the adviser's whole list, not one family. It shows who has letters to check and whose money doesn't reach. It gives no price until a person has confirmed every line it marked. The letter is never sent to us. The family page is in English and Spanish.

**Not better:** the family tools are free and some have a phone app. Reading a letter is not a secret. We have not been tested on a real college letter, and in our last test one of three prices was wrong before we added the rule above.

**Real threat:** Award Advisor adds a caseload view, or Overgrad adds a letter reader. Either could take one season. Free family tools also mean we can never charge students.

## Price
![Our estimate of income by price](demand.svg)

The chart takes 1,000 programs that start a trial, and guesses how many still pay after a year at five prices for the main plan.

| Program plan | Still paying | Income a month | Why we think so |
|---|---|---|---|
| $49 | 7.5% | $3,675 | Few leave because of money. The season is short whatever the price |
| $79 | 6.8% | $5,372 | Still small beside one adviser's pay |
| **$119** | **5.6%** | **$6,664** | **About $4.80 a student a year at 300 students, the same as Scoir's school price** |
| $199 | 2.7% | $5,373 | Over $2,000 a year, where many need a second signature |
| $299 | 1.2% | $3,588 | Free tools look good enough |

All shares are our estimate. We chose **$119 a month for up to 300 students and 10 people**, $29 for one adviser with up to 60 students, and $349 for up to 1,500 students and 60 people.

**The season is the weak point.** Letters arrive from December to May. A program may pay for four months and stop. The numbers above count a customer who pays all year, so a four-month buyer is worth a third. A yearly invoice, which grant-funded programs often prefer, would fix this. It is not built.

**What one customer costs us.** Letters are read on the adviser's own computer, so we pay for no reading service. We store a few kilobytes for each student. One small server at about $20 a month should hold several hundred programs (our estimate, not load tested). The card fee, about $3.75 on $119, is the largest cost, then support by email in March and April.

## The first 100 customers
1. **NCAN members.** Their directors meet at a yearly gathering and read the network's news. Offer a short session, "What five aid letters really cost", with letters we made up.
2. **State TRIO associations.** The federal project lists name every project. Write to directors of Talent Search and Upward Bound projects, one state at a time.
3. **City and county scholarship funds** that also give advice. They care most about the money that is still missing.
4. **Independent advisers who work with charities** start on the $29 plan and carry it to their next job.

Start in January. After April the season is over and nobody will look.

First message, for the owner to send by hand:

> Hello [name], I saw that [program] helps seniors in [city] through their college choice. I have one question about April.
>
> When a student brings you four aid letters, how do you work out what each college really costs? I built a tool for that moment. You drop in the PDF or a photo, and it marks what is free, what is a loan and what is a job. You confirm the lines, and it makes a page for the family in English or Spanish. Your whole list is on one screen, so you can see who still has a gap. The letter stays on your computer.
>
> It makes mistakes, and the site shows how often. You can try it with made-up students and no account: [address]. If you use it with ten students this spring, your program is free for a year, whatever you tell me. How do you do it now?

## What the owner must supply
- A domain and a proper name check. A web search on 2026-12-31 found no product called aidletter. That is not a trademark search.
- A server with HTTPS, Stripe keys and three prices, an email account for sending (SMTP), and a support address.
- A lawyer to read the privacy page and terms. A program inside a school district may need a signed student data agreement, and FERPA and state student privacy laws may apply.
- Ten minutes in a browser to check two federal pages that refuse programs: the [Federal Student Aid Handbook](https://fsapartners.ed.gov/knowledge-center/fsa-handbook), volume 8, chapter 4, for yearly loan amounts, and letter [GEN-26-01](https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-01-30/2026-27-federal-pell-grant-maximum-and-minimum-award-amounts) for the Pell Grant. The numbers to compare are in `src/engine/rules.ts`. Check them again each spring.
- One financial aid adviser to read the family page, and a native Spanish speaker to read the Spanish one.
- Two or three programs for a trial. With the students' consent, their real letters would be the first test on real letters.
