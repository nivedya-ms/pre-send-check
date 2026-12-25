# Pre-send check

A small prototype for a matchmaking team. Before a profile is sent to a client, it compares the profile with what that client has already told us. The client then answers with a click, so the reason for a no arrives as data.

**The problem:** about 35% of rejected profiles are rejected for a reason already on file. On 690 rejections a month, that is about 241 avoidable ones.

## Run it

Open `index.html` in a browser. There is nothing to install and no API key.

Run the tests with `node test.js`.

## What it does

1. **Matchmaker: check profiles.** Each profile gets one of three results.
   - **Do not send:** it breaks a dealbreaker or misses a must-have. The matchmaker can override, but has to write a reason the client will see.
   - **Check first:** it misses a normal preference, or it says nothing about a dealbreaker.
   - **Clear to send:** nothing on file argues against it.
2. **Client view.** The client sees the profiles sent to them and clicks yes or no. For a no, they click one or more reasons. Their own preferences come first and "I just didn't like it" comes last. The tool then records whether each reason was already on file, is new, or suggests the preference has moved.
3. **Replay past shares.** Runs the rules on old shares, in date order, and shows how many known-reason rejections would be left and how many accepted profiles would have been lost.

## The rules

- **Any dealbreaker or must-have.** The rules are not tied to a list. Besides the nine standard fields, the matchmaker can add anything, such as "no pets" or "must play guitar". The tool searches each profile's text for it. If the profile says nothing, the result is **Check first**, because silence is not a no.
- **Flexible preferences.** A normal preference counts as flexible once the client has accepted at least 2 profiles outside it, and at least half of those they were shown.
- **Dealbreakers can relax,** by the same test, but only for the exact same answer. Two yeses to people who smoke occasionally do not cover someone who smokes daily.
- **Vague dealbreakers.** If nobody has asked whether "no smokers" includes occasional smoking, an occasional smoker shows as **Check first** until someone asks (see Kabir).
- **Shared interests are a plus.** Between profiles with the same result and the same number of issues, the one with more in common comes first. A plus never rescues a profile that was stopped.

The thresholds are starting guesses, to be tuned on real data.

## What is real and what is mocked

- **Real:** the rules, the replay and the tests.
- **Mocked:** all clients, profiles and past shares. The replay numbers show how the test works. They are not evidence that the tool works.
- **Stand-in:** searching profile text and reading old free-text replies use keyword matching. A real version would use an LLM, with the matchmaker confirming the result.

## Known limits

- Number answers relax only on an exact match. A yes to ages 37 and 39 does not relax a dealbreaker for 38.
- Flexibility is per field. Accepting Bengaluru twice makes every other city count as flexible too.
- Custom dealbreakers do not relax from past answers yet.
- Once the tool stops profiles, clients see fewer that break a dealbreaker, so new evidence comes mostly from older shares and overrides.
- It checks the client's preferences only, not whether the client fits what the other person wants.
- There is no login, and nothing is saved after a page refresh.

## Files

- `engine.js`: the rules
- `data.js`: mock data
- `app.js`, `index.html`: the screens
- `test.js`: tests
