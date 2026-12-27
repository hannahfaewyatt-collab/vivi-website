# Vivi Website

The Vivi website project.

## Open in Claude Code

From an Ubuntu terminal, type:

```
Vivi
```

This runs `cd ~/vivi && claude --dangerously-skip-permissions` (the shortcut is defined in `~/.bashrc`).

## Link in bio (`/links`)

`links/index.html` is a free, MySpace-style link-in-bio page for Instagram.
Edit the `LINKS` list near the bottom of the file and paste in real URLs (buttons with an empty `url` are hidden).
Once the site is hosted, use `https://<your-domain>/links/` as the Instagram bio link.

## Public comments

Fans can post comments in "ViVi's Friends Comments". They're saved in a Firebase Firestore database.

1. Create a Firebase project, then a Firestore database in **production mode**.
2. Paste `firestore.rules` into Firestore's **Rules** tab and publish.
3. Add a web app in Project settings, then copy `projectId` and `apiKey` into `COMMENTS` in `links/index.html`.

To delete a comment, open Firestore in the Firebase console, find it in `comments` and delete the document.
