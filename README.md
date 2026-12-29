# artifact-host

Web pages for a classroom, on your own server. Claude publishes them through the built-in MCP server; students open a link that can't be guessed, without an account. Levels of Scratch and Python are graded by your own AI server.

```
Claude ──MCP, https + token──> artifact-host ──> AI server (OpenAI-compatible)
students ──https, secret link──┘   └─ submissions wait here until Claude collects them
```

One Node process, no database. Needs a Debian or Ubuntu machine (an LXC with 1 CPU, 1 GB of RAM and 8 GB of disk is enough) and something in front that does https.

## Install

```sh
git clone https://github.com/FuturedevSL/artifact-host /opt/artifact-host
/opt/artifact-host/install.sh https://pages.example.com
```

It installs Node 22 if needed, creates the `artifact-host` service and writes `/etc/artifact-host.env` with a new MCP token. Run `install.sh` again to update. After changing a setting: `systemctl restart artifact-host`. Every setting is explained in [.env.example](.env.example).

**HTTPS proxy.** Point the whole subdomain to port 8080. If the proxy is in another machine, install with `HOST=0.0.0.0` before the command (or change it in the settings) and let only that machine reach the port. Allow uploads of 100 MB, no buffering and 300 s of waiting.

**Connector.** Add `https://<subdomain>/mcp` as a custom connector, with the header `Authorization: Bearer <MCP_TOKEN>`.

**Editors.** To serve editors from other repositories, see [below](#editors-from-other-repositories).

**Backup.** `/var/lib/artifact-host` and `/etc/artifact-host.env`.

## MCP tools

| Tool | Use |
|---|---|
| `publish_page` | Create or update a page: levels of `scratch` or `python`, or your own files |
| `create_upload_link` | Signed link to PUT one big file, valid for 15 minutes |
| `list_pages`, `get_page`, `delete_page` | Manage pages |
| `list_submissions`, `delete_submissions` | Collect what students sent. Delete only after saving it elsewhere |
| `get_levels_example` | Format of the levels of an app |
| `test_grader` | Measure how well a model grades (does it point out the mistake?), and how long it takes |
| `host_status` | See if everything is ready |

## Shared answers

`publish_page` takes `shared_answers: true` for a page of your own whose works are for everybody, like joining the creatures of the whole class in one world. The page can then read what it was sent today at `api/envios`. Whoever has the link can read it too, so never use it for anything personal. Other pages answer 404.

## Pages delete themselves

A page is deleted 48 hours (`PAGE_HOURS`) after the day of its class ends, in the school's time zone. The host looks every hour. `publish_page` takes `last_day` for a page used on more days, or `"never"` for one used for weeks; every page shows when it `expires`.

Submissions are not deleted with the page: they wait until they are collected, as always. What a student had only in the browser can't be opened any more, so download it or send it before.

## The star level

The last level can be the project of the class, with a star instead of a number (`"estrella": true`; two at most, the second as a reserve). It opens after the level before it, or with three quick clicks on it.

- It has no grade and doesn't use the AI. Each step (`tareas`) has the whole program as it is after that step (`programa`); the last one is the finished project.
- The project is kept in the browser and can be downloaded (`.sb3` or `.py`). "He terminado" stores it as a submission with `estrella: true`; the last one of each computer counts.
- In Python the program stays alive: `input()` asks on the page, and `turtle` has timers, keys and clicks. There is no `numpy` or other libraries.
- `/p/<id>/proyector` shows the steps one by one on a big screen, with what is new highlighted and the program running. Arrows or a presenter remote move it.

`npm run check -- <niveles.js> <folder>` tries every step of a star level on a local host and leaves screenshots of the student's page and the projector (needs Playwright). In Python, `entradas` in a step are the answers for `input()`.

## Pages that ask the AI

A page of your own decides what it asks the AI, with `ai_requests` in `publish_page`. For example, to show children how a language model picks the next word:

```json
{ "siguiente": { "prompt": "Escribe solo la palabra que sigue: {frase}", "times": 20, "temperature": 1 },
  "comprueba": { "prompt": "¿El correo dice a qué hora acaba? Contesta sí o no.\n{correo}", "options": ["sí", "no"], "max_chars": 4000 } }
```

The page sends `POST api/ia` with `{"puesto", "pedido": "siguiente", "campos": {"frase": "Érase una"}}` and gets how many times each answer came up.

- The question stays in the server. The browser only chooses one by name and fills in its gaps, so the link is not a free chat with the AI.
- The student only sees the `options` of the page or, without them, words of the list in `src/words.js`. Any other answer is counted as `otras`, and what it said never leaves the server.
- What the student writes is not stored or logged. It does reach your AI server.
- 200 questions a day per computer. Each one counts as one correction in the daily limit of the host, even if it is asked 20 times. The same question is asked only once a day.

## Editors from other repositories

A big editor (a build of its own, in its own repository) can be served from here, so that class pages only show it in an iframe and what students make is kept even after the page is deleted.

```sh
/opt/artifact-host/add-editor.sh mobs git@github.com:owner/repo.git   # the first time it shows a deploy key to add, read only
```

- `/editor/mobs/5.0.0/` is that exact version; `/editor/mobs/5/` opens the last 5.x, and `/editor/mobs/` the last one. The question part of the address (`?a=b`) is kept.
- The repository leaves its builds in a branch, `publicado`, with one folder per version and `versiones.json` (`{"ultima": "5.0.0"}`). A published version never changes. The host looks for new ones every 10 minutes.
- The host only downloads and serves files; it never runs or builds anything from that repository. If GitHub doesn't answer, it serves what it has.
- The code of an editor can be read by whoever opens it, even if its repository is private.
- Editors and pages share the address, so each editor needs its own names for what it keeps in the browser.
- `host_status` shows the versions and the last error. To remove one, delete it from `editors.json` in the data folder and restart.

## Safety

- The AI key stays in the server. The model may have no content filter, so students see only the grade, which tasks fail, fixed sentences and, in pages that ask the AI, answers of a fixed list; its text is discarded.
- A submission has the program, the grade, times and a random code of the computer. No names, no accounts, no IP addresses. In Scratch, what a student types by hand is replaced before leaving the computer; in Python the program is stored as written.
- Pages can't load anything from other sites or send anything to them.
- Whoever has a page's link can open it. Whoever has the MCP token can do everything.
- If the AI answers with an error or takes more than 30 s, the student can try again or skip the level. A skipped level has no grade: it is stored with `sin_corregir`. Waiting in the queue is not a failure, and a level can't be skipped while the AI works.
- Limits: 2 corrections at once, 1500 a day, 80 a day per computer. Submissions nobody collects are deleted after 90 days.

## Development

`npm test` (a few seconds) and `npm run test:browser` (needs Playwright with Chromium). Both use a stand-in for the AI server.

- `src/apps.js`: what each level app accepts and the question it asks the AI.
- `apps/`: what the browser runs. Python runs there (Pyodide), never in the server.
- `samples/`: levels used as examples and by `test_grader`.

## License

AGPL-3.0, because it includes the Scratch editor. See [apps/scratch/LICENCIAS.txt](apps/scratch/LICENCIAS.txt) and [apps/python/LICENCIAS.txt](apps/python/LICENCIAS.txt). Not affiliated with the Scratch Foundation.
