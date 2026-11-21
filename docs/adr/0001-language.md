# ADR-0001 · TypeScript for the web app and the model

**Date:** 2026-11-15 · **Status:** accepted, public-profile reading retired by ADR-0006 · **Author:** malenitaa

## Context

synopsia is a mobile-first web app. The compatibility calculation runs in the browser, so that
each person's history does not leave their phone, and a few stateless functions run on the
server (TMDB, Letterboxd public profile). The model is validated offline against MovieLens.

The risk of using two languages is validating one model and shipping another: if the
validation reimplements the model in Python, what gets measured is not what runs in
production.

## Decision

**The domain, the model and the web app are in TypeScript. The validation runs the same
TypeScript code over MovieLens and writes the results to files; Python only reads them to plot
and to build the report in `docs/methodology.md`.**

- Strict TypeScript (`strict: true`), Node 24 LTS.
- Hyperparameter fitting with MovieLens (population priors) can be done in TypeScript or in
  Python, but the result is a versioned data file that the domain reads. The domain never
  depends on Python.

## Alternatives considered

| Alternative                                                     | Why not                                                                                                                                |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Model in Python on a server                                     | Sends the history to the server, against the privacy of stages 1 and 2, and packaging Python on a VPS costs more than a Node container |
| Model in Python for validation and in TypeScript for production | Two implementations that drift apart over time; the validation stops being valid                                                       |
| Rust compiled to WASM                                           | Faster than needed; adds a build chain and a second language with no measured need                                                     |
| Go for the server                                               | The front end is TypeScript anyway; two languages for a few stateless functions                                                        |

## Consequences

- No PyMC or Stan in production: the model has to be conjugate or approximate (for example, a
  hierarchical normal with empirical priors and Monte Carlo for the interval). A spike defines
  it.
- The Monte Carlo uses a seeded random generator behind a port, so the tests always give the
  same result.
- Python comes in only with the validation issue, with `uv` and `ruff`.

## How it is verified

`grep -rn "python\|pyodide" src/` returns nothing. The validation script imports from
`src/domain/`.
