# Kid Type (HTML + PHP + JS Edition)

This repository now ships a lightweight version of **Kid Type** that runs with a plain
`index.html` front end, a handful of vanilla JavaScript helpers, and a tiny PHP API
for delivering random words. There is no build step or Node.js toolchain required –
just point a PHP web server at the project folder and start typing.

![Kid Type preview](card_repo.png)

## Project layout

```
├── index.html          # Main entry point rendered by the browser
├── assets/
│   ├── app.js          # Vanilla JS that powers the typing game UI
│   └── styles.css      # Styling for the game surface and settings panel
├── api/
│   ├── bootstrap.php   # Helpers for loading words from disk and formatting responses
│   └── next-word.php   # Endpoint that returns a random, family-safe word as JSON
└── data/
    └── words/          # Word lists copied from the original project (JSON files)
```

All audio assets have been removed, but the JavaScript code still exposes hooks where
you can add your own sound effects if desired.

## Running locally

1. **Start the PHP development server** inside the repository root:

   ```bash
   php -S localhost:8000
   ```

   The server automatically serves `index.html` along with the `api/` and `assets/`
   folders.

2. **Open the game** in your browser at [http://localhost:8000](http://localhost:8000).

3. **Adjust the settings** (word length, casing, or casing sensitivity) from the panel
   on the right-hand side, and type the highlighted letters to complete each word.

The JavaScript layer listens for both keyboard events and a hidden text input so that
the experience works well on desktop and touch devices. When you finish a word, press
space, Enter, or the **Next word** button to continue practicing.

## Customising the word list

The backend API reads JSON files from `data/words`. To extend or tweak the vocabulary,
add your own JSON files to that directory or edit the existing ones. Each file should
export a simple array of words. Any entries listed in `bad-words.json` are filtered out
before being served to the client.

## Deployment notes

Because the project is completely static apart from the tiny PHP endpoint, it can run
on shared hosting, a lightweight VPS, or even the PHP sandbox that powers S2OJ. Copy
the repository files to your server, make sure PHP has read access to the `data/words`
directory, and you are ready to go.

If you need to integrate with another backend, replace `api/next-word.php` with calls
to your service – the JavaScript expects a JSON payload with a `word` property.

## License

MIT
