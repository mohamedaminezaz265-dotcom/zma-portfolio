# ZMA. — The Living Index

A static portfolio for Mohamed Amine, featuring WorldGuide and Silent Redact.

## Preview locally

Serve the repository with a local HTTP server, then open its address in a browser. The project index loads from `data/projets.json`, so opening `index.html` directly from the filesystem may prevent it from loading.

For example, with Python installed:

```sh
python -m http.server 8000
```

## Edit projects

Update `data/projets.json` to change descriptions, technology tags, artwork and links. Leave `liveUrl` or `githubUrl` as an empty string to hide the corresponding link. Store project artwork alongside the HTML and reference its filename in the `image` field.