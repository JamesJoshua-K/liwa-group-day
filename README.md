# Liwa Group Day: one request, one host, one price

Judges: start with [JUDGES.md](JUDGES.md).

A school, club or office organizer asks once for a day in Liwa, and one local host family answers with one price per person.

Tatweer Hackathon Edition 2, Track 2 (Community), Al Dhafra region, Abu Dhabi.

## Who gains

- Host families in Liwa, Mezaira'a or Madinat Zayed. Examples: a farm with a date tasting, a home kitchen, a camp host that serves coffee.
- What they gain: a group order of 5 to 60 people in a quiet month, with the price agreed first and a deposit.

The first menu has 4 items only: farm visit and dates tasting, home lunch, evening coffee, heritage talk. All take place at the host's own place. There is no dune driving and no camping, because we did not check the licence rules for them.

## How it works

1. The organizer fills in one form. The page writes one polite message in Arabic and English.
2. The organizer copies the message and sends it to a host by WhatsApp.
3. The host opens the link in the message. The host enters a price per person, what is included, a deposit and the earliest date.
4. The page writes a reply and an answer card. The host sends the reply back.
5. The organizer opens the card link and sees one price.

The request and the answer travel inside the link (the part after `#`). There is no server and no account.

## How to run it

Open `index.html` in a browser. Nothing to install. The page works offline after it loads.

To test the links between two phones, put the folder on any static web host. A `file://` link works only on the same computer.

For a local server: `python -m http.server 8765`, then open `http://localhost:8765/`.

## What is real and what is not

- Real: the form, the message, the host answer, the answer card, and the log on this device with a CSV download.
- Real: 2 user tests on 15 December, and the label changes that they caused. See `proof/tests.md`.
- Not real yet: there is no listed host. The host list in `js/hosts.js` is empty. The page shows no host, no price, no review and no count until a real host agrees.
- Every price on the page comes only from a host's own answer.
- A native speaker has not checked the Arabic yet.

See `docs/LIMITS.md` for the full list.

## How we test it

We test the page with real organizers and real hosts. We write each test in `proof/tests.md`: the role (no name), the time to finish, where the person stopped, and what we changed after the test. If a number is zero, we write zero.

## Files

- `index.html`: the page.
- `css/style.css`: the styles.
- `js/i18n.js`: the English and Arabic text.
- `js/hosts.js`: the list of hosts who agreed to be listed (empty now).
- `js/app.js`: the form, the links, the messages and the log.
- `docs/LIMITS.md`: what is real and what is not.
- `proof/tests.md`: the test log.
