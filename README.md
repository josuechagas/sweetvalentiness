# Greta & Josué — Brazilian Valentine’s Day Wrapped

Final fine-tuned iPhone/Safari-first static site for GitHub Pages.

## Upload to GitHub Pages

1. Create a public repo named `greta-josue-valentines-day-wrapped`.
2. Upload the files in this folder directly to the root of the repository.
3. Go to **Settings → Pages**.
4. Set **Source: Deploy from a branch**, **Branch: main**, **Folder: / (root)**.
5. Wait for the Pages deployment to finish.

The root of the repo should show:

```text
index.html
styles.css
script.js
assets/
manifest.webmanifest
robots.txt
.nojekyll
404.html
README.md
.gitignore
```

## iPhone/Safari notes

This build avoids fragile dependencies and Spotify iframes. It uses a normal vertical page with CSS scroll-snap, so it remains usable even if some JavaScript animation fails.

The Spotify playlist is a direct button link, which is more reliable on iPhone than an embedded player.
