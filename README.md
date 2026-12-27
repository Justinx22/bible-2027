# Bible in 2027

Read the whole Bible in 2027, in mixed order, from Genesis to Revelation, or in the order things happened: 1,189 chapters over 365 days, with links to the NIV and the full Tamil text built in. **Story** tells the whole Bible in 41 picture stories, and **Meaning** explains each chapter and shows which verses connect. **Did you know?** shuffles through hundreds of crazy Bible facts in English and Tamil. It installs on a phone and works offline (the NIV links need internet).

**On a phone:** open the site, then use *Add to Home Screen* (Safari: Share button; Chrome: menu).

Without signing in, progress stays only in your browser. Family members can sign in (**Sign in** at the top) with their email and their own 4-digit code to save their ticks online and get reminders at 7 AM and 8 PM; that stores their name, email, code, profile picture, ticks and notification address in the family's Supabase project.

**Profile:** once signed in, tap your name at the top to change your name, email or picture. Everyone starts with a Bible-themed picture.

**Family dashboard:** `dashboard.html` shows how far everyone has read and the badges they have earned. It needs the organiser's dashboard code.

## Credits

- Tamil text (`tamil/`): Tamil Indian Revised Version, © 2017, 2019 Bridge Connectivity Solutions, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), from [eBible.org](https://ebible.org/details.php?id=tam2017). Converted to JSON; footnotes, introductions and section headings left out. The converted text is under the same licence.
- Explanations (`mean/`, field `n`): adapted from the [Tyndale Open Study Notes](https://tyndaleopenresources.com/), © Tyndale House Publishers, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Shortened and converted to JSON; the notes on Jude were written for this app. The adapted notes are under the same licence.
- Tamil explanations (`mean-ta/`): written for this app by Claude, an AI. CC BY-SA 4.0.
- Verse connections (`mean/`, field `x`): Treasury of Scripture Knowledge, public domain.
- English text (`en/`): [Berean Standard Bible](https://berean.bible/), public domain.
- Fonts: Alegreya, Alegreya Sans and Noto Serif Tamil, SIL Open Font License.
- NIV text is not included; links open Bible Gateway.
