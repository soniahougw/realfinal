Explore Lost Virginia
=====================

A small static site showcasing "lost" places, ghost towns, in Virginia using API of Leaflet, OpenStreetMap and local images.

Quick preview
-------------
From the project root:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Project structure
-----------------
- `index.html` — main page and layout
- `style.css` — styles and UI tweaks
- `script.js` — map, spots data, popups, panel, and lightbox
- image folders (e.g. `DeJar/`, `Elko/`, `Rosewell/`, `union_now/`, `union_past/`, `Matildavile/`)

Editing spots
-------------
Spots are defined in `script.js` in the `spots` array. Each spot has:
- `id` (unique key)
- `title`
- `coords` (latitude, longitude)
- `address` (optional, when the site name is ambiguous with other places)
- `groups` (array of image groups; each group has `title` and `images` array)
- `description`
- optional `timeline` (array of `{ when, text }`)
- optional `source` (URL)

Lightbox and popups
-------------------
Thumbnails in popups open a lightbox with previous/next navigation and keyboard support.

Contributing
------------
To add a new spot, edit `script.js` and add a new object to the `spots` array following existing examples, commit, and push.

License & credits
-----------------
Open-source content only; attribution required for third-party sources used in the `source` fields. Leaflet and OpenStreetMap are used for mapping.
