# Hand-written country summaries

One JSON file per country: `<name lowercased, spaces as ->.json`, shown by `country.html?c=<name>`.
`<name>` must be exactly the name used in the lists in `government-structures.html`.

Format (see `japan.json`): name, asOf (YYYY-MM-DD), my/en/ko each with form, gov, now; src = [{t,u}].

`index.json`: `done` = countries that have a file; `queue` = next ones, in order.
When the queue is empty, take names from the lists (`var C=` in government-structures.html) that are not in `done`,
skipping Myanmar, United States, United Kingdom, Germany, France, South Korea and South Africa (they have their own pages).

Rules: verify current facts by searching before writing; cite at least three sources per country; neutral wording;
attribute disputed claims; no photos of people.
