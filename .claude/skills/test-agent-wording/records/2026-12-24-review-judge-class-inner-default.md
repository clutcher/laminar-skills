# Wording test: default model and effort of the class judge of the inner abstractions

- File: plugins/laminar/workflows/review-judge.js
- Role: judge-simplicity-class-inner-abstractions
- Old model: none
- New model: sonnet
- Old effort: none
- New effort: low
- Kind: A/B, targets only; the suite of the release is the control
- Why: the role is new with its agent body. The class judge beside it runs at high, and this body asks 1 question.
- Harness: F4a, as in the record 2026-12-24-judge-class-inner-abstractions-new.md. Both arms ran sonnet at low, so the run measures the body at this default and compares it with no other model or effort. The arms are the measured draft and the first attempt; the judge made no call on the new body yet.
- Arm body hashes (sha256, frontmatter stripped): class2-measured 5bc67bc8e779ed1205ea2c2dab5680e1542e67f3e4267c3dd5652d815a14d18c; class2-first-attempt 4d12a490e3e89eb12d0e8ed92b2d02a941e94620fb1e6d2b595857df26a41ba4
- Arms and counts: calls on the 4 expected lines of classes, measured / first attempt: 10 of 48 / 14 of 48.
- Controls and counts: calls with a finding on the 6 clean classes, measured / first attempt: 2 of 72 / 0 of 72.
- Reading: sonnet at low leaves every clean class alone, and raises 2 of the 4 expected lines, in 5 and 9 of 12 calls; the class judge at high raises 1 more.
- Suite of the release: the last suite ran later with the new body at this default, 1 run of each case, and 188 of its 198 cases pass. This judge raised neither of the 2 forbidden findings. No A/B ran on the new body, and the suite compares it with no other model or effort.
- Run folder: tmp/w260/
- Date: 2026-12-24
