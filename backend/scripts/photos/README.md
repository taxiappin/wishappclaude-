# Real photos for the demo wishes

`npm run seed` draws an illustration for every demo wish. To use real photos instead, put image files in this folder,
named after the scene they replace, then run `npm run seed` again on a fresh database.

Scene names: `plumbing electric ac tutor phone laptop sofa bike box health heart food clean carpentry car job event news generic`

Examples: `plumbing.jpg`, `ac.jpg`, `food.webp`. JPEG, PNG and WebP work. Any scene without a file keeps its drawing.

Photos are resized to 1600px wide, converted to WebP and stripped of metadata (including GPS), the same as user uploads.

Use photos you own or that are licensed for this use (for example Unsplash or Pexels, which are free to use; check their licence).
They are not committed to the project on purpose.
