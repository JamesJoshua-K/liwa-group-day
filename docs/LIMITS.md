# Limits: what is real and what is not

Last update: 2026-12-19.

## Real (works now)

- The organizer form, with checks on every field and errors under each field.
- One request message in Arabic and English, with a "Copy" button.
- A link inside the message. It carries the request to the host. No server keeps it.
- The host answer form: yes or no, price per person, what is included, deposit, earliest date, note.
- One answer card and one reply message. The host can copy the reply or open WhatsApp with the text.
- A log of requests on this device (browser localStorage), with a CSV download.
- English and Arabic, with right-to-left layout for Arabic. Light and dark themes follow the device setting.

## Not real yet

- **No host is listed.** `js/hosts.js` is empty. The page shows "No host listed yet". The page never shows a fake host, a fake price, a fake review or a fake count.
- **No host price is known yet.** The only prices on the page come from what a host types into the answer form.
- **No real request has been sent yet.** Two people tested the flow on 15 December: one organizer and one resident who answered as a host. Neither was a real host family. See `proof/tests.md`.
- **The Arabic text has not been checked by a native speaker.** It is plain Modern Standard Arabic written by the team. A native speaker must check it before the demo.
- **Licences are not checked.** For this reason the first menu has no dune driving, no camping and no transport. These items stay out until a host shows a valid licence.
- **Payment is not handled.** The page shows a deposit amount only. The organizer and the host agree the payment between them. The page tells the organizer to confirm the price and the date before paying.

## Technical limits

- The request and the answer are inside the link, after `#`. Anyone who has the link can read the request. Do not put names, phone numbers or other personal data in the "needs" field or in the note.
- The log stays in one browser on one device. If the user clears the browser data, the log is gone.
- The log and the CSV keep no names, no phone numbers and no free text. They keep: date, event, group type, group size, month, day, starting city code, budget, menu codes, yes or no, price, deposit.
- A link to a page opened from `file://` works only on the same computer. To share links between two phones, put the folder on a static web host.
- The "Send by WhatsApp" button on the host reply opens `wa.me` with the text and no number. The host picks the contact in WhatsApp.
- The WhatsApp button for an organizer request shows only for a host in `js/hosts.js`. A host goes in that list only after written consent.
- The page uses system fonts. On a device with no Arabic font, the browser picks its own fallback font.
- The page has no photos. We have no photos from a real host yet, and we do not use stock photos of places that we cannot name.
