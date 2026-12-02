# Ops Course Game

A study game for the whole Operations Management course (Politecnico di Milano): five worlds, one per module, an Exam Boss and a formula sheet. Numbers are new on every replay, so you can play a level again and again.

**▶ Play it: https://celiksuakd.github.io/ops-course-game/**

It is a static site in plain HTML, CSS and JavaScript, with no build step and no tracking. Progress is saved only in your browser (localStorage). It works on phones and has a light and a dark mode.

## How it works

Each world opens with a **concept map** of the module. Next come **levels** from easy to exam level, then a **what-if lab** where you change the inputs and watch the results move.

- In a level, a wrong answer gets a **hint** and a second try. After that you see the **worked solution** in the course's own method.
- Scoring is 2 points for a first try, 1 point after the hint and 0 otherwise. Stars follow the score.
- Every miss is logged by topic under **Topics to review** on the hub. A topic drops off once you get it right again.

## The worlds

| World | Module | What it covers |
|---|---|---|
| 1 | Operations Strategy | Strategy levels and the voice of the customer; order winners and qualifiers (the 100-point survey); levers and trade-offs; service operations and Shouldice; strategic capacity (smoothing, increments, timing); variability vs uncertainty; the HQ Injection Moulding and Ontario Packaging cases; a capacity planner lab |
| 2 | Queue Management | Anatomy of a queue; Poisson arrivals and exponential service; M/M/1; M/M/c with the course L<sub>q</sub> table and server sizing; networks of queues; paths and priorities; the Verdi and Speed exercises; a live queue simulator |
| 3 | Yield Management | Why yield management; allocation and reading the normal table; marginal analysis; protection levels and booking limits (Futura, conference, sport event, Marcus); overbooking (Villa Reale); EMSR with three fares; past-exam practice; a hotel-night Monte Carlo lab |
| 4 | System Physics | Trade-offs; Little's law and Penny Fab; best, worst and practical worst case; input/output curves and Kingman; capacity of coupled and decoupled lines; feasibility and minimum batch size; the Washing Spa and MTCF cases; a CONWIP line simulator lab |
| 5 | Operational Excellence | Lean thinking and waste; a current-state map with planted mistakes to find; critical path; EPE and SMED; takt time, cells and DECAF; supermarkets, FIFO, pacemaker and pitch; the four VSM exercises (tractors, standard + special, Shirts, machining); control charts, variability, lean in non-repetitive firms; an EPE lab |

**Exam Boss:** 27 questions in five sections. There are 5 strategy theory questions, then one generated exercise each for queueing, yield management, system physics and the value stream. You pick 90 minutes, 45 minutes or untimed. There is no feedback until you submit. Then you get a grade out of 30, a score per section, every worked solution and the topics to review, with links to the right level.

**Formula sheet:** every formula of the course with its rounding conventions. It is searchable and prints as a two-column sheet with the L<sub>q</sub> table and the normal table.

Related games: [Ops Strategy oral prep](https://celiksuakd.github.io/ops-strategy-oral-prep/) · [Yield Management game](https://celiksuakd.github.io/yield-management-game/) · [Value Stream Game](https://celiksuakd.github.io/every-part-every-day/)

## Solution method per module

- **Queue management:** ρ = λ/µ, utilisation = λ/(cµ). For M/M/1 the closed formulas are used. For M/M/c, L<sub>q</sub> is read from the course table at the **nearest row**, then L<sub>s</sub> = L<sub>q</sub> + ρ, W<sub>q</sub> = L<sub>q</sub>/λ and W<sub>s</sub> = W<sub>q</sub> + 1/µ. The official solutions sometimes interpolate instead, so interpolated and exact values are accepted too. To size the servers, add one server at a time until the target holds.
- **Yield management:** C<sub>u</sub>/(C<sub>u</sub> + C<sub>o</sub>) gives the critical ratio, and z is the **closest entry** of the 5-decimal normal table. For p < 0.5, look up 1 − p and change the sign of z. Then S<sub>1</sub> = µ + zσ, rounded to the nearest seat, and the booking limit is C − S<sub>1</sub>. Overbooking uses the same critical ratio on the no-show distribution (normal), or the cumulative binomial. EMSR-b aggregates the fares by weighted average and adds the σ² values.
- **System physics:** T<sub>a</sub> = shifts × (shift − breaks), and capacity = T<sub>a</sub>·A/(C/T). A decoupled line runs at the minimum station capacity. A coupled line takes the largest C/T and the product of the availabilities. Max setups X = (T<sub>a</sub> − T<sub>p</sub>)/C/O, rounded down to whole setups, and MBS = p/X. Little's law gives WIP = TH × CT.
- **Operational excellence:** TT = T<sub>a</sub> × dedication / D. EPE ≥ T<sub>s</sub>/(T<sub>a</sub> − T<sub>p</sub>) with T<sub>p</sub> = (C/T / A)·D and T<sub>s</sub> = n·C/O, and the company EPE is the worst stage. The changeover target is x ≤ EPE·(T<sub>a</sub> − T<sub>p</sub>)/n. Supermarkets are 1.5·EPE·D (internal) or 2·EPE·D (finished goods), raw material is 2·D·supplier interval, and a FIFO lane is 1.5·Δshifts·demand per shift.
- **Operations strategy:** mostly qualitative (it is examined orally). Answers follow the course frameworks: market requirements → desired vs achievable performance ← levers. The few numbers (HQ, Ontario, capacity) use the case data.

## Modelling assumptions

- Answers are accepted within a small tolerance (usually 1%, or an absolute margin for small numbers). Where the course itself is inconsistent, every version it uses is accepted. For example, setups are rounded up in a System Physics lesson and down in the solutions, and M/M/c is read at the nearest row or interpolated.
- Percentages can be typed as 0.85 or 85.
- Random replays keep inputs in ranges where the course method applies, such as stable queues, feasible lines and a positive free time for EPE.
- The simulators (queue, hotel night, CONWIP line) are simple discrete-event or Monte Carlo models meant for intuition, not for grading.
- The Exam Boss follows the structure of the course exercise sets, because the material does not describe the written exam's format. Its /30 grade is the game's own scale.

## Unofficial solutions

These questions have no official solution. The game marks them **unofficial**, and their answers are my own working with the course method:

- **World 1:** the Shouldice open answer (L4), size of capacity increments (L5), variability vs uncertainty open questions (L6), the HQ CEO pay question (L7), and Ontario's payback and verdict (L8)
- **World 3:** the past-exam extra exercises without solutions (L10: Finding C<sub>u</sub> and C<sub>o</sub>, protection level, profit target, last-minute tickets, break-even)
- **World 4:** the practical worst case formula (L3, from Factory Physics; the slides show only the curve) and the setup reduction open question (L7)
- **World 5:** LM-EX-4 machining (L10: EPE, SMED, future state)

Slips found in the official solutions, where the game follows the correct arithmetic and says so in the worked solution:

- Conference: σ = 150/0.84 is written 176.57; it should be 178.57.
- Shirts: the cell EPE is printed as −0.03; the arithmetic gives −0.28, with the same conclusion.
- LM-EX-2: the average delivery is written as 1 + 0.8 days, but the FIFO time is 0.53.

## Disclaimer

This is an unofficial study aid, not affiliated with the course or the university. The questions paraphrase the course exercises. If something disagrees with your notes, trust the official material.
