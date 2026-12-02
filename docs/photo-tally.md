# Next feature: photo tally

Status: design only. Not built.

## The problem

Teachers often mark papers by hand first, writing the marks for each question in the margin. Adding those marks up and copying them into a spreadsheet is slow and easy to get wrong.

## The idea

The teacher photographs each marked paper. Cluas reads the handwritten marks, shows them beside the photo for the teacher to confirm, then totals them and adds them to the class results.

Reading handwritten digits is far more reliable than reading handwritten Irish answers, so this is the safer first use of photos.

## Design rules

1. **The teacher confirms every number.** Cluas suggests; the teacher accepts or corrects. A misread mark must never reach a total unseen.
2. **Students' names stay off the server.** The teacher crops the photo to the marks column before upload, or reading happens on the device. A paper photo shows a child's name and handwriting.
3. **Nothing is kept.** Photos are processed and discarded, the same as typed answers.
4. **Any vision API key stays on the server.** The browser never calls a vision service directly.

## Open questions

- Do teachers write marks in a consistent place on the paper? This decides whether cropping can be automatic.
- On-device digit reading versus a server-side vision model: test both on 20 real marked papers before choosing.
