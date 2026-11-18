# Draft: permission request to the MAA

Status: draft for the project owner to edit and send (blueprint §5.8, decision D1). Nothing here has been sent. Fill in every `[bracketed]` item before sending, and confirm the right contact address on maa.org (the AMC program office is the usual starting point).

Send it from the owner's own address. The prototype link should point at a preview deployment that shows only original (Tier O) problems and Tier B exam pages, which is what M1 builds.

---

**Subject:** Permission request: free, non-commercial AMC practice tool with MAA attribution

Dear AMC program team,

My name is [name]. I'm a [student / teacher / role] building a free practice site for students preparing for the AMC 8, AMC 10, AMC 12 and AIME. It has no ads, no paid tier and no commercial backer, and I don't plan to add any (decision D2 in our design notes). I'm writing to ask what, if anything, we may show from past contests, and on what terms.

**What the site does today.** Students work from their own copy of a past exam: a printed booklet, a PDF they already have, or the exam's page on another site. Our site never shows MAA problem text. It provides the coaching around the exam: an answer sheet with official scoring, a chance to rework misses before seeing the answer, a pacing chart, and links to solutions after the student has answered. All the practice problems we display are ones we wrote ourselves and publish under CC BY-SA 4.0. Every exam page carries the attribution "[Year] [Contest] Problem #[n] © Mathematical Association of America". A working prototype is here: [preview URL].

**What we're asking.** We'd be grateful for any of the following, in order of preference:

1. Permission to display the problems, answer choices and figures of past AMC 8, AMC 10, AMC 12 and AIME contests, with MAA attribution on every page.
2. If that's too broad: the same permission for exams older than a cut-off you choose (for example, before 2015).
3. If that's still too broad: the AMC 8 only, or a fixed list of a few hundred problems that we would use to teach specific techniques.

Whatever the scope, we would keep these terms:

- The site stays free and ad-free, and solutions are our own writing (we never copy AoPS or other third-party solutions).
- Every problem shows MAA-format attribution, plus "Used with permission".
- We remove any problem, or all MAA material, within 4 hours of a request from you. We already have a tested switch for this.

**Three smaller questions,** which matter even if the answer to the above is no:

- **Archived item statistics.** The MAA once published percent-correct tables for some years. May we use those numbers to calibrate our difficulty ratings? We would use them only to fit our model and would not republish the tables.
- **Printable copies.** May we tell students where they can get legitimate printed or PDF copies of past exams, such as the MAA's own store?
- **Diagram source files.** If permission is granted, are vector or source files for contest figures available? They would let us show figures at full quality on phones without redrawing them.

**What we can offer back.** For every figure we process, we will write NCAM-style alt text and a longer description, and produce MathML for the mathematics, so that students using screen readers can work the problems. We'd give all of it to the MAA at no cost, for use anywhere you like.

I'd be happy to talk by email or video, or to change anything about the site that concerns you. Thank you for running these contests. They've meant a great deal to me [personal line, optional].

Best regards,
[name]
[contact email]
[school or organisation, if any]

---

## Notes for the sender (not part of the email)

- **Don't send this until the prototype link works** and shows no MAA problem text (AT-M1-03 checks the built site for this).
- **Ask counsel first** whether any wording needs changing (decision D3). This is a request, not a legal position, and nothing above is legal advice.
- **Leave out of the email:** keeping a private text copy of booklets for analysis (D1e). The blueprint says no to that until counsel weighs in, so there's nothing to ask yet.
- **Each tier the MAA grants** opens Gate G-M for that window (§5.8). Record the reply as a `rights_grant` in `content/rights/grants.yaml`, with the exact scope, date and any conditions.
- **If the answer is no or there is no reply,** nothing changes: the site keeps working from the student's own copy (Tier B) and our originals (Tier O).
- **Partnership emails** to LIVE/Expii or competition managers wait until R1 has users (§5.8).
