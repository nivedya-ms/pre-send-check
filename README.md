# Pre-send check

A small prototype for matchmakers. Before a profile is emailed to a client, it compares the profile with the preferences and dealbreakers that client has already given.

**The problem:** about 35% of rejected profiles are rejected for a reason already on file. On 690 rejections a month, that is about 241 avoidable ones.

## Run it

Open `index.html` in a browser. There is nothing to install and no API key.

Run the tests with `node test.js`.

## What it does

1. **Check profiles.** Each profile gets one of three results.
   - **Do not send:** it breaks a dealbreaker the client has not relaxed. The matchmaker can override, but has to write a reason.
   - **Check first:** it misses a normal preference, a dealbreaker field is blank, or the dealbreaker is vague.
   - **Clear to send:** nothing on file argues against it.
2. **Log a rejection.** Turns the client's reply into a reason, then says whether we already knew it, whether it is new, or whether the client's preference may have moved.
3. **Replay past shares.** Runs the rules on old shares, in date order, and shows how many repeat-reason rejections would be left and how many accepted profiles would have been lost.

## Flexible preferences

Some clients accept people outside what they asked for. A normal preference is treated as flexible once the client has accepted at least 2 profiles outside it, and at least half of all those they were shown outside it.

A dealbreaker can relax by the same test, but only for the exact same answer. Two yeses to people who smoke occasionally do not cover someone who smokes daily. The tool shows the reason, the email states the difference, and the matchmaker still decides.

The thresholds are starting guesses, to be tuned on real data.

## Vague dealbreakers

"No smokers" could mean never, or just not daily. The matchmaker should ask. Until they have, someone who smokes occasionally shows as **Check first**, and a daily smoker is still stopped. The demo does this for smoking only (see Kabir).

## What is real and what is mocked

- **Real:** the rules, the replay and the tests.
- **Mocked:** all clients, profiles and past shares. The replay numbers show how the test works. They are not evidence that the tool works.
- **Stand-in:** reading the client's reply uses keyword matching. A real version would use an LLM, with the matchmaker confirming the result.

## Known limits

- Once the tool stops profiles, clients see fewer that break a dealbreaker, so new evidence comes mostly from older shares and overrides.
- Flexibility is per field. Accepting Bengaluru twice makes every other city count as flexible too.
- It checks the client's preferences only, not whether the client fits what the other person wants.
- Nothing is saved after a page refresh.

## Files

- `engine.js`: the rules
- `data.js`: mock data
- `app.js`, `index.html`: the screen
- `test.js`: tests
