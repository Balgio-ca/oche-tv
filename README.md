# Oche TV

Watch PDCTV darts on a Samsung TV: live sessions, replays, highlights and search.

**You need an active PDCTV subscription**, bought from the PDC at [pdc.tv](https://www.pdc.tv). Oche TV is free, sells nothing and gives access to nothing by itself: you sign in with your own PDC account and it plays what that account can already play. A few videos are open to free PDC accounts.

Oche TV is an unofficial, independent app. It is not made, endorsed or supported by the Professional Darts Corporation. PDC and PDCTV are trademarks of their owner.

[Version française](README.fr.md)

![Home screen](docs/images/home.jpg)

| Live and upcoming | Search |
| --- | --- |
| ![Rows](docs/images/rows.jpg) | ![Search](docs/images/search.jpg) |

![Player](docs/images/player.jpg)

*Real screens of the app, filled with demonstration titles and drawings. No PDC picture is reproduced here.*

## Install

1. Install [Apps2Samsung](https://apps2samsung.com) on a computer or phone on the same network as the TV.
2. Install `OcheTV-<version>.wgt` from the [latest release](https://github.com/Balgio-ca/oche-tv/releases/latest). The package is unsigned: Apps2Samsung signs it for your TV.

Built for Tizen 5.5 (2020 TVs) or later. Tried so far on one TV, a Samsung The Frame with Tizen 10. [Tell us](https://github.com/Balgio-ca/oche-tv/issues) how it goes on yours.

## Sign in

On the TV, choose **Sign in** and enter the email and password of your PDC account. You only do this once.

Your details go straight from the TV to PDC's sign-in service over HTTPS. The app does not keep your password, only the session PDC returns, and it runs no server. It sends nothing to the author: no statistics, no tracking.

## Language

English and French. The app follows the TV's language (French TVs get French, all others English) and you can choose another one in **Sign in** or **Account**. Video titles stay as PDC writes them. Live sessions start with French commentary on a French screen when PDC offers it.

## Extras

- **Follow a search**: search for a player, then choose **Follow this search** to give it a row on the home screen.
- **Past searches** appear when the search box is empty.
- **Reminders**: press OK on an upcoming session. The message appears only while Oche TV is open.
- **Continue watching**: press OK on a video to resume it, start over or remove it.

## Remote

| Key | While watching |
| --- | --- |
| Left / Right | Seek; hold to go faster |
| OK | Play or pause |
| Down | Start over, go to live, commentary, subtitles, quality |
| Back | Close |

## Build

    npm install
    npm test
    npm run build     # dist/OcheTV-<version>.wgt and its SHA-256
    npm run dev       # desktop preview: arrows, Enter, Escape for Back

Oche TV uses the same web services as pdc.tv. They are undocumented and can change without notice.

[MIT licence](LICENSE). Bundled libraries and fonts keep their own licences, listed in `THIRD-PARTY.txt` inside the package.
