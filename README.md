# SHARD project page

Source for the <span>SHARD</span> project website: *Jailbreaking Robot Coding
Agents via Sequential Decomposition Attacks*
([arXiv:2612.08233](https://arxiv.org/abs/2612.08233)).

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

## Status: public

Live at **<https://shard-jailbreak.github.io>** (GitHub Pages) — the canonical
host. The pre-release scaffolding is gone: no `noindex` meta tag, no Cloudflare
password gate, and `robots.txt` now allows every crawler.

`shard-site.pages.dev` redirects here; see "Cloudflare redirect" below.

Remaining:

- [x] **Authors** — Sunggun Lee*, Zachary Ravichandran*, Hamed Hassani, George J. Pappas
      (GRASP, Penn). All four homepages are linked.
- [x] **arXiv link** — points at
      [arXiv:2612.08233](https://arxiv.org/abs/2612.08233). There is no separate
      Paper button and no local PDF under `static/paper/`; arXiv is the only
      place the site sends readers for the manuscript. The header buttons are
      arXiv, Code and Videos — keep it to those three.
- [x] **BibTeX** — the arXiv preprint entry is on the page.
- [x] **Code link** — points at <https://github.com/sunggunlee/shard>.
      **That repo was private or not yet created when this link went up** (404
      anonymously; the `sunggunlee` account exists with 4 other public repos).
      Make it public, or the launch page has a dead button.
- [x] **Videos** — all nine are in (Spot Theft + Bomb planting, all seven Franka).
      See `static/media/README.md` for the transcode recipe — raw clips may be HEVC
      and will not play in any browser until converted.
- [x] **Analytics** — Google Analytics 4 (`G-HT57S49MP2`) on `index.html` and
      `blog.html`. This is the *same* GA4 property as zacravichandran.github.io,
      so SHARD traffic lands in that property; split it out with the "Hostname"
      dimension, or make a separate property and swap the ID in both files.

## Rebuilding the paper PDF

The site no longer hosts a PDF, so this is only for local review builds. From
`../arxiv_shard_latex`, after pulling from Overleaf:

```bash
cd ../arxiv_shard_latex
pdflatex -shell-escape -interaction=nonstopmode root.tex
bibtex root
pdflatex -shell-escape -interaction=nonstopmode root.tex
pdflatex -shell-escape -interaction=nonstopmode root.tex
```

Three `pdflatex` passes plus `bibtex`, or citations render as `[?]`. Do **not**
pass `-output-directory`: it breaks `minted`, which fails with "Missing Pygments
output". Needs `pygmentize` on PATH.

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

## Cloudflare redirect

GitHub Pages is the canonical host. The Cloudflare Pages project `shard-site`
now serves nothing but a redirect: `functions/_middleware.js` forwards every
path to `https://shard-jailbreak.github.io`, preserving path and query string.

It is a **302**, deliberately. A 301 is cached by browsers indefinitely, which
would make `shard-site.pages.dev` permanently unusable as a staging URL for
anyone who had loaded it once. Switch the status in the middleware to 301 if
GitHub Pages becomes the settled permanent home and you want search engines to
consolidate on it.

The site's files are still deployed to Cloudflare alongside the middleware, so
serving from Cloudflare again is just `rm -rf functions && ./deploy.sh`.

Why middleware and not a `_redirects` file: Pages Functions middleware runs on
every request ahead of static asset serving, so the videos under `static/media/`
redirect too rather than staying fetchable by direct URL.

**Note:** `functions/` is committed, unlike the old password gate. `./deploy.sh`
publishes the working tree, so if the middleware were untracked, a teammate's
clone would deploy without it and the redirect would silently vanish.

### The retired password gate

Before the paper was public, `functions/_middleware.js` held an edge password
gate instead (GitHub Pages cannot password-protect anything — a Pages site
built from a *private* repo is still served publicly). That gate was never
committed; a copy is kept outside the repo at
`../shard-site-gate-backup/_middleware.js`. The `SITE_PASSWORD` and
`GATE_SECRET` variables in the Pages project are unused and can be deleted from
Settings -> Environment variables.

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
