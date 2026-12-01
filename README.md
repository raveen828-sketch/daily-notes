# Open When... Digital Envelopes

A cozy, private stationery webpage where she can open envelopes you wrote for different moods and moments — especially whenever you two can't text as much as you want.

## How to Customize Everything

Open **`envelopes.js`** in any text editor (Notepad, VS Code, etc.):

1. **Personalize the header, pinned note & signature:** Edit `SITE_CONFIG` at the top of `envelopes.js`.
2. **Turn on the secret PIN lock (optional):** Set `pin: "0412"` (or any code she'll know) inside `SITE_CONFIG`. When a PIN is set, a **🔒 Lock** button also appears in the top-right corner so she can lock the page in one tap.
3. **Edit or add new envelopes anytime:** Scroll down to `ENVELOPES`, edit any message, or copy-paste the template at the bottom of the file to add as many new situations as you want!

## How to Preview on Your PC

Just double-click **`index.html`** to open it in your browser.

## How to Put It Online for Free (So She Can Open It on Her Phone)

### Option 1: Netlify Drop (Fastest — 30 seconds)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop this entire `open-when-envelopes` folder onto the page.
3. You'll get a live link you can send her! Whenever you add new envelopes later, just drag the folder in again to update.

### Option 2: GitHub Pages (Free forever)
1. Create a GitHub repository and upload the files in this folder.
2. Go to **Settings → Pages → Deploy from branch (`main`)**.
3. Anytime you edit `envelopes.js` and push (or edit directly on GitHub.com!), the site updates automatically in ~30 seconds.
