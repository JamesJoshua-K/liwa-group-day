/* Hosts who agreed to be listed. This list is EMPTY on purpose.
   Add a host ONLY after the host agrees in writing to be listed on this page.
   Keep the written consent outside this repository.

   Format of one entry:
   {
     name: { en: "Host name in English", ar: "Host name in Arabic" },
     town: { en: "Liwa", ar: "ليوا" },
     wa: "9715XXXXXXXX",          // WhatsApp number, digits only, with country code
     consent: "YYYY-MM-DD"         // date of the written consent
   }

   The page shows a WhatsApp button only for an entry in this list.
   With an empty list, the page shows "No host listed yet". */
window.GD_HOSTS = [];
