# Dev Tools by mhmdnab

Three browser-only tools in static HTML, CSS and JavaScript. The tools do not upload or persist any user input. The only runtime files are in dist/. The light/dark choice is stored on this device. The typefaces and favicon match the portfolio, with open font licenses in dist/fonts/.

Run the tests from this folder.

    node --test tests/*.test.mjs

Start a local preview.

    python3 -m http.server 4191 --bind 127.0.0.1 --directory dist

Open <http://127.0.0.1:4191/>. The tool links are #json, #diff, and #time. JSON formatting preserves number spelling, duplicate keys, and string escapes. Text Diff works line by line. The timestamp converter accepts ISO timestamps with Z or an explicit offset, Unix seconds, and Unix milliseconds.

GitHub Actions tests the tools and publishes dist/ to GitHub Pages on pushes to main. The custom hostname is configured in the repository’s Pages settings. The main portfolio is hosted separately at mhmdnab.dev.
