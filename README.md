# ViVi Online

Official site for ViVi Online: [vivi-online.com](https://vivi-online.com).

The homepage lives at `/`. Instagram and TikTok bio links that still point at `/links/` redirect to `/`.

## Pages

- `/` homepage
- `/music/` Spotify player and SoundCloud archive
- `/shows/` live dates
- `/links/` redirects to `/`

## Guestbook

Email signups in the Join section go to ViVi's Kit form (`ViVi Online Guestbook`, form ID `10392173`).

## Public comments

Fans can post comments in "ViVi's Friends Comments". They're saved in Firebase Firestore. `firestore.rules` is the protection layer. Project settings live in `assets/home.js`.
