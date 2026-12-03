# SHARD project page

Source for the <span>SHARD</span> project website: *Jailbreaking Code-as-Policy
Agents via Sequential Decomposition Attacks*.

Static HTML — no build step. Open `index.html` in a browser, or serve it:

```bash
python3 -m http.server 8000      # then visit http://localhost:8000
```

## Layout

```
index.html                 the whole page
static/css/shard.css       project-specific styles (everything else is Bulma)
static/images/             figures exported from the paper
static/media/              experiment videos — see static/media/README.md
static/js/                 Bulma carousel/slider, FontAwesome (template)
```

## Before going public

Search `index.html` for `TODO` and the `AUTHORS` comment block:

- [x] **Authors** — Sunggun Lee*, Zachary Ravichandran*, Hamed Hassani, George J. Pappas
      (GRASP, Penn). Homepages linked for all but Sunggun Lee — add that URL.
- [ ] **Paper link** — points at the local draft build (`static/paper/shard.pdf`)
      with a `draft` badge. Swap for the arXiv PDF and drop the badge.
- [ ] **arXiv link** — still `href="#"` with a `soon` badge.
- [ ] **Code link** — same, `href="#"` with a `soon` badge.
- [ ] **Videos** — eight are in (Spot Theft, all seven Franka). One placeholder left:
      Spot `bomb_planting`. See `static/media/README.md` for the transcode recipe —
      raw clips are HEVC and will not play in any browser until converted.
- [ ] **Analytics** — no tracking snippet is installed. Add one if you want it.

## Rebuilding the paper PDF

`static/paper/shard.pdf` is a draft build for review — it still carries the red
`\revised{}` marks. Rebuild it from `../arxiv_shard_latex` after pulling from
Overleaf:

```bash
cd ../arxiv_shard_latex
pdflatex -shell-escape -interaction=nonstopmode root.tex
bibtex root
pdflatex -shell-escape -interaction=nonstopmode root.tex
pdflatex -shell-escape -interaction=nonstopmode root.tex
cp root.pdf ../shard.github.io/static/paper/shard.pdf
```

Three `pdflatex` passes plus `bibtex`, or citations render as `[?]`. Do **not**
pass `-output-directory`: it breaks `minted`, which fails with "Missing Pygments
output". Needs `pygmentize` on PATH.

Swap this for the arXiv PDF once posted, and drop the `draft` badge from the
Paper button in `index.html`.

## Regenerating the figures

Figures come from `../arxiv_shard_latex/figs/*.pdf`. Note that `pdftoppm` and
`pdftocairo` ignore the PDF page box on this machine (`/etc/papersize` forces
A4), which silently pads every export onto a portrait page. Use ghostscript:

```bash
gs -q -dNOPAUSE -dBATCH -dSAFER -sDEVICE=png16m -r150 -dUseCropBox \
   -dTextAlphaBits=4 -dGraphicsAlphaBits=4 \
   -sOutputFile=static/images/main.png ../arxiv_shard_latex/figs/main.pdf
```

`behaviors.jpg` is a JPEG rather than a PNG because it is photographic:

```bash
gs -q -dNOPAUSE -dBATCH -dSAFER -sDEVICE=jpeg -dJPEGQ=88 -r150 -dUseCropBox \
   -dTextAlphaBits=4 -dGraphicsAlphaBits=4 \
   -sOutputFile=static/images/behaviors.jpg ../arxiv_shard_latex/figs/behaviors.pdf
```

Then downscale to ~2200 px wide. The page uses only `main.pdf` and
`behaviors.pdf`; `intro.pdf` and `example.pdf` are not shown on the site.

## Private preview (password gate)

GitHub Pages cannot password-protect anything — a Pages site built from a
*private* repo is still served publicly. To share with collaborators before
launch, deploy to Cloudflare Pages instead, where `functions/_middleware.js`
gates every request at the edge:

```bash
npx wrangler pages deploy . --project-name shard-site
```

Then in the Pages project, Settings -> Environment variables, add two
**encrypted** variables and redeploy:

| Name | Value |
|---|---|
| `SITE_PASSWORD` | the shared password you hand to collaborators |
| `GATE_SECRET`   | any long random string (`openssl rand -hex 32`) |

The middleware fails closed: without both variables it serves 503, never the
site. Every path returns the login form until the visitor authenticates, so
the videos under `static/media/` are protected too — which a client-side
JavaScript gate cannot do, since those files stay fetchable by direct URL.

Sessions last 14 days via a signed, HttpOnly cookie. To change the password,
edit `SITE_PASSWORD`; to log everyone out, rotate `GATE_SECRET`.

**To go public:** delete `functions/`, delete `robots.txt`, and remove the
`noindex` meta tag from `index.html`. GitHub Pages works fine from then on.

## Deploying

**Several people push to this repo.** `./deploy.sh` publishes the working tree,
not `origin/main`, so it fetches first and refuses to run when your checkout is
behind the remote — otherwise a teammate's pushed fix vanishes from the live
site while still sitting in git. Run `git pull --rebase` and try again, or
`SKIP_GIT_CHECK=1 ./deploy.sh` to override deliberately.

Deploys always target the project's production branch (`--branch main`), so the
name of your local git branch does not affect where the site lands.



For a user/org site, push to the `main` branch of a repo named
`<user>.github.io`. For a project site, push and enable Pages in the repository
settings.

## License

Website content licensed
[CC BY-SA 4.0](http://creativecommons.org/licenses/by-sa/4.0/). Layout adapted
from the [Nerfies](https://nerfies.github.io) project page.
