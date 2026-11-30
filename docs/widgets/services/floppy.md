---
title: Floppy
description: Floppy Widget Configuration
---

Learn more about [Floppy](https://github.com/dannyvfilms/Floppy).

Uses the API token of a Floppy account, sent in the `X-API-Key` header.

Allowed fields: `["total", "movie", "tv", "anime", "game", "book", "hours", "version"]`. By default `total`, `tv`, `movie` and `hours` are shown.

- `total`: the number of tracked items in the library.
- `movie`, `tv`, `anime`, `game` and `book`: the number of tracked items of that media type.
- `hours`: the total time spent on all media types, in hours.
- `version`: the installed Floppy version.

The counts and hours cover all time. While Floppy is still building its statistics the values show `—`. The `version` is requested only when the field is used, and if that request fails only its value shows `—`.

```yaml
widget:
  type: floppy
  url: http://floppy.host.or.ip:port
  key: floppyapikey
```
