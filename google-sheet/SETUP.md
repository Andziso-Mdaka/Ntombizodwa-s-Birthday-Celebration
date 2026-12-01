# Connect the RSVP form to a Google Sheet (about 10 minutes)

> **Status: this is already set up.**
> - Sheet: "Ntombizodwa 50th - RSVPs" (owned by andzisomdaka@gmail.com)
> - Script: Apps Script project "Ntombizodwa 50th RSVP", a standalone script at script.google.com that writes to the sheet via `SPREADSHEET_ID`
> - The web app URL is already in `index.html` as `SHEET_URL`
>
> The steps below are only needed if you rebuild it from scratch. Because it's a standalone script, step 2 is: go to **script.new** (instead of Extensions → Apps Script), paste `Code.gs`, and set `SPREADSHEET_ID` to the new sheet's ID.

Every RSVP is still sent to WhatsApp. On top of that, it's saved as a row in a Google Sheet, and a **Summary** tab shows how many people are coming.

## 1. Create the sheet
1. Go to https://sheets.new while signed in to a Google account. You can use your own account and share the sheet later, or use the organiser's account.
2. Name it, for example **Ntombizodwa 50th – RSVPs**.

## 2. Add the script
1. In the sheet, open **Extensions → Apps Script**.
2. Delete what's in `Code.gs` and paste in the whole of **`google-sheet/Code.gs`** from this folder.
3. Click **Save** (the disk icon).
4. In the function dropdown at the top, choose **`setup`** and click **Run**.
   - Google asks for permission: **Review permissions → choose the account → Advanced → Go to (project name) (unsafe) → Allow**.
     The "unsafe" warning appears for any script you write yourself. The script only touches this one sheet.
   - Go back to the sheet. It should now have an **RSVPs** tab and a **Summary** tab.

## 3. Publish it as a web app
1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** **Anyone**. This is required so guests' phones can send RSVPs without signing in.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.
5. Optional check: open that URL in your browser. It should show `{"ok":true,"message":"RSVP receiver is running"}`.

## 4. Put the URL in the website
In `index.html`, near the bottom, find the config lines and paste the URL in:

```js
const HOST_NAME = "";   // ← also add the organiser's name here
const SHEET_URL = "https://script.google.com/macros/s/XXXXXXXX/exec";
```

Commit and redeploy to Vercel.

## 5. Test it on your phone
Open the live site, send a test RSVP, and check that a row appears in the sheet within a few seconds. Then delete the test row.

## 6. Give the organiser access
In the sheet, click **Share**, add her Gmail address, and choose **Viewer** or **Editor**. With the **Google Sheets app** on her phone, she can check the **Summary** tab at any time.

---

### Good to know
- **Same person, new answer:** if someone RSVPs again with the same phone number (or the same name when they leave the phone blank), their existing row is **updated** and the "Times replied" counter goes up. So a guest who changes their mind isn't counted twice.
- **Changing `Code.gs` later:** after editing, go to **Deploy → Manage deployments → ✏️ edit → Version: New version → Deploy**. The URL stays the same, so the website doesn't need changing.
- **The claude.ai preview link won't save to the sheet,** because it blocks outside connections. Saving only works on the real site (Vercel).
- **WhatsApp still matters:** a row is saved as soon as the guest taps "Send RSVP via WhatsApp", even if they then don't press send in WhatsApp.
