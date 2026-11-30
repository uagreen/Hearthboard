---
title: Kavita
description: Kavita Widget Configuration
---

Learn more about [Kavita](https://github.com/Kareadita/Kavita).

Uses the same admin role username and password used to login from the web.

Allowed fields: `["seriesCount", "totalFiles", "volumeCount", "chapterCount", "totalSize", "totalGenres", "totalTags", "totalPeople", "totalReadingTime", "version", "update"]`. By default `seriesCount` and `totalFiles` are shown.

- `totalSize`: total size of all files in the libraries.
- `totalReadingTime`: total reading time of all users, in hours.
- `version`: the installed Kavita version.
- `update`: whether a Kavita update is available (`Up to date` or `Update: <version>`).

The version and update data are requested only when the matching field is used. If one of those requests fails, only its value shows `—`.

```yaml
widget:
  type: kavita
  url: http://kavita.host.or.ip:port
  username: username
  password: password
  key: kavitaapikey # Optional, e.g. if not using username and password
```
