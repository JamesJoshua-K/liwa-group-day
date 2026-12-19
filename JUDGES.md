# Liwa Group Day: proof for the judges

Tatweer Hackathon Edition 2, Track 2 (Community), Al Dhafra region, Abu Dhabi.

**In one sentence:** a school, club or office organizer asks once, and one Liwa host family answers with one price.

- Live site: https://jamesjoshua-k.github.io/liwa-group-day/
- Repository: https://github.com/JamesJoshua-K/liwa-group-day

## 1. Try it in 2 minutes (on a phone)

1. Open the live site. To see Arabic, tap "العربية" at the top. The layout changes to right-to-left.
2. In the "Ask for a day" tab, fill in the form. Example: Club, 20 people, budget 150, any month, Friday, Abu Dhabi.
3. Tick one or more items, for example "Farm visit and dates tasting" and "Home lunch".
4. Tap "Write the message". One message in Arabic and English shows, with a link at the end.
5. Look below the message. The page says "No host listed yet". This is true: the host list is empty.
6. Tap "Copy message".
7. Open the "Host answer" tab. Paste the whole message into the box and tap "Open request". You can also open the link from the message directly.
8. The host view shows the request. Choose "Yes". Enter a price per person, a deposit in AED and the earliest date.
9. Tap "Write the reply". The answer card and a reply message in Arabic and English show.
10. Copy the reply, or tap "Send by WhatsApp" and send it to yourself.
11. Open the "Answer card" link at the end of the reply. The organizer card shows the price, the group total, the deposit and the date.
12. Tap "Save to my requests". Open the "My requests" tab and tap "Download CSV".

Any price you see in these steps is the price that you typed as the host. The page has no other price.

## 2. Problem and who gains

When the visitors leave Al Dhafra, the value leaves with them. Track 2 asks how to keep that value in the region.

Our answer is group orders in the quiet months. An organizer asks a host family for one price per person, and the price is agreed before the visit.

Who gains:

- Host families in Liwa, Mezaira'a or Madinat Zayed. Examples: a farm with a dates tasting, a home kitchen, a coffee host.
- What they gain: a group order of 5 to 60 people in a quiet month. The price is agreed before the visit.
- The organizer gets one written price per person, the group total, the deposit and the earliest date.

The first menu has 4 items only: farm visit and dates tasting, home lunch, evening coffee, heritage talk. All take place at the host's own place. There is no dune driving and no camping, because we did not check the licence rules for them.

## 3. How it works

The request and the answer travel inside the link, after the `#`. No server receives them.

```mermaid
flowchart TD
    A["Organizer form<br/>(Ask for a day)"] -->|"validReq, then enc()"| B["Request in the URL hash<br/>#/host/&lt;base64url JSON&gt;"]
    B --> C["Request message in Arabic and English<br/>with the link at the end"]
    C -->|"Organizer copies it and sends it by WhatsApp"| D["Host opens the link<br/>Host answer page"]
    D -->|"Host enters yes or no, price, deposit, date"| E["validAns, then enc()<br/>#/card/&lt;base64url JSON&gt;"]
    E --> F["Reply message and answer card<br/>Host sends it back by WhatsApp"]
    F -->|"Organizer opens the card link"| G["Organizer card<br/>price per person, group total, deposit, date"]
    A -.->|"addLog: request"| H[("localStorage log on this device<br/>key groupday.log.v1")]
    E -.->|"addLog: reply"| H
    G -.->|"Save to my requests: received"| H
    H -->|"Download CSV"| I["CSV file<br/>codes and numbers only"]
```

### Data fields

The request and the answer are JSON objects. The page encodes them as UTF-8 and base64url, and puts them after the `#`. Field names come from `js/app.js`.

| Field | Meaning | In the link | In the local log and CSV |
|---|---|---|---|
| `t` | Group type code (school, university, club, office, family, other) | Yes | Yes |
| `n` | Group size, 5 to 60 | Yes | Yes |
| `m` | Month, 0 = any month, 1 to 12 | Yes | Yes |
| `d` | Day code (fri, sat, wkd) | Yes | Yes |
| `c` | Starting city code (auh, ain, dxb, ruw, mzd, oth) | Yes | Yes |
| `co` | Name of the city, only if `c` is "oth" | Yes | No |
| `b` | Budget in AED per person, 10 to 5000 | Yes | Yes |
| `k` | Menu codes (farm, lunch, coffee, talk) | Yes | Yes |
| `x` | Needs, free text, 200 characters or fewer | Yes | No |
| `ok` | Host answer, yes or no | Yes | Yes |
| `p` | Price in AED per person, 10 to 5000 | Yes | Yes |
| `dep` | Deposit in AED for the whole group, 0 to 100000 | Yes | Yes |
| `dt` | Earliest date (YYYY-MM-DD) | Yes | No |
| `inc`, `io` | What the price includes (codes and free text) | Yes | No |
| `nt` | Note from the host, free text | Yes | No |

- The data stays in the link and on the device. There is no server and no account.
- The local log and the CSV keep no names, no phone numbers and no free text.
- Anyone who has a link can read the request in it. The page tells users not to put personal data in the free text fields.

## 4. Technical notes

### Files

| File | What it does |
|---|---|
| `index.html` | The page: 5 views (ask, host, card, bad link, log). |
| `css/style.css` | The styles. Light and dark themes follow the device setting. Right-to-left for Arabic. |
| `js/i18n.js` | All English and Arabic text, and the option lists. |
| `js/hosts.js` | The list of hosts who agreed in writing to be listed. It is empty on purpose. |
| `js/app.js` | The form checks, the link encoding, the messages, the cards, the log and the CSV. |
| `docs/LIMITS.md` | What is real and what is not. |
| `proof/tests.md` | The test log with the user tests. |

### How the code works

- `route()` reads the hash. `#/host/<data>` opens the host view. `#/card/<data>` opens the organizer card.
- `enc()` and `dec()` change a JSON object to base64url text and back. `dec()` refuses text longer than 4000 characters.
- `validReq()` and `validAns()` check every field from a link. They accept only known codes and whole numbers in range.
- `cleanText()` removes control characters and text-direction override characters from free text.
- `requestMessage()` and `replyMessage()` write the Arabic and English messages.
- `renderCard()` shows the card. The group total is the price per person times the group size.
- `addLog()` and `downloadCsv()` keep the local log and write the CSV.

### How to run

1. Open `index.html` in a browser. There is nothing to install.
2. For a local server, run `python -m http.server 8765` in the folder. Then open `http://localhost:8765/`.
3. To test links between two phones, use the live site. A `file://` link works only on the same computer.

There is no build step and there are no dependencies. The page makes no network calls. The only outside links are `wa.me` links, which open WhatsApp with the text.

### Security

The page writes all data from a link as text, not as HTML. The helper `el()` in `js/app.js` uses `textContent`. The page does not use `innerHTML`.

## 5. Novelty

| What is new | Where to see it |
|---|---|
| It serves group buyers (schools, clubs, offices) in the quiet season, not single festival visitors. | `js/i18n.js`: `types` and `months`. The month list starts with "Any month". |
| One request goes to one host and gets one price per person. The card shows the group total. | `js/app.js`: `requestMessage()`, `replyMessage()`, `renderCard()` |
| The whole round trip works with no server and no account. The data travels in the link. | `js/app.js`: `enc()`, `dec()`, `route()`, and the `#/host/` and `#/card/` links in `onAsk()` and `onHost()` |
| The page never shows an invented host or price. The host list is empty until a real host agrees in writing. | `js/hosts.js` (`window.GD_HOSTS = []`) and `renderHosts()` in `js/app.js`, which shows "No host listed yet" |
| Every price on the page comes from a host's own answer. Data from a link is checked before use. | `js/app.js`: `validReq()`, `validAns()`, `onHost()` |
| One message carries Arabic and English together, so the host and the organizer read the same facts. | `js/app.js`: `requestMessage()` and `replyMessage()` |
| The log keeps codes and numbers only, with no names, phone numbers or free text. | `js/app.js`: `addLog()` and `downloadCsv()` |

## 6. What is real and what is not

### Real

- The working site at https://jamesjoshua-k.github.io/liwa-group-day/. All steps in section 1 work there.
- 2 user tests on 15 December 2026, with real people on their own phones. See section 7.
- The label changes that we made after the tests, in commit `a3e5824`.

### Not real yet

- **No host family is listed.** `js/hosts.js` is empty.
- **No real host quote.** No host has given us a price yet.
- **No real booking.** No real request has gone from an organizer to a host and back.
- **No partner.** We have no proven collaboration with a local Al Dhafra entity yet. We do not claim the partnership bonus.
- **The Arabic text has not been checked by a native speaker.** The team wrote it in plain Modern Standard Arabic.
- **Licences are not checked.** For this reason the menu has no dune driving, no camping and no transport.
- **Payment is not handled.** The page shows the deposit amount only.

## 7. User tests

Tests on 15 December 2026, from `proof/tests.md`. We write the role and the town, never the name. The resident answered as a host, but the resident is not a host family.

| Role | Town | What they did | Where they stopped | Own words | Change we made |
|---|---|---|---|---|---|
| University club organizer | Abu Dhabi | Built a WhatsApp request for a 20-person trip | Budget field: per person or whole group? | "I did not know if the budget box meant per person or for the whole bus." | Label is now "Budget: AED per person", with a help line |
| Resident | Madinat Zayed | Opened the host reply link and answered | Deposit field: percentage or dirhams? | "I paused on the deposit because I was not sure whether to type a percentage or an amount in AED." | Label is now "Deposit: AED total", with a help line |

What we learned: money fields need clear units, so that neither side has to guess.

What changed, in commit `a3e5824`:

- Budget label: "Budget per person (AED)" became "Budget: AED per person".
- Budget help line: "For one person, not for the whole group. Your best guess. The host sets the price."
- Deposit label: "Deposit for the group (AED)" became "Deposit: AED total".
- Deposit help line: "One amount in AED for the whole group, not a percentage. Enter 0 if you do not ask for a deposit."
- We changed the Arabic labels and help lines in the same way.

## 8. Limits and next steps

- Ask a native speaker to check the Arabic text.
- Find the first host family in Liwa, Mezaira'a or Madinat Zayed. List the host only after written consent.
- Send the first real request from a real organizer to that host, and record the real price.
- Test with more organizers and with a real host, and record each test in `proof/tests.md`.
- The local log stays in one browser. If the user clears the browser data, the log is gone.
