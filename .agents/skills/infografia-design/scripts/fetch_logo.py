#!/usr/bin/env python3
"""Busca el logo OFICIAL de una marca en fuentes públicas conocidas y lo descarga.

Uso:
  python3 fetch_logo.py <ruta_salida.svg> <candidato1> [candidato2] [candidato3...] [--bg light|dark]

Prueba, en este orden, contra cada candidato dado (probar varias variantes del
nombre ayuda: "Neon Postgres" -> "neon", "postgres"):
  1. svgl.app          - logos a todo color, con variante light/dark cuando existe
  2. simple-icons CDN  - color de marca oficial, cobertura enorme (~3000 marcas)
  3. gilbarbara/logos  - fallback a todo color desde GitHub

Sale 0 e imprime "FOUND: <fuente> -> <ruta>" si encuentra algo.
Sale 1 e imprime "NOT_FOUND" si ninguna fuente tiene el logo: en ese caso la
skill debe PARAR y pedir el logo al usuario (ver SKILL.md).
"""
import json
import re
import sys
import urllib.request

UA = {"User-Agent": "Mozilla/5.0 (infografia-design skill)"}
TIMEOUT = 10


def http_get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return r.read()


def slugify(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def tokenize(s):
    return set(re.findall(r"[a-z0-9]+", s.lower()))


def tokens_match(a_tokens, b_tokens):
    """True only if one whole token-set contains the other - never a raw
    character substring (that is what turned 'arc' into a false hit inside
    'marca...'). Both sides must be non-empty."""
    if not a_tokens or not b_tokens:
        return False
    return a_tokens <= b_tokens or b_tokens <= a_tokens


_svgl_cache = None


def svgl_lookup(candidates, bg):
    global _svgl_cache
    if _svgl_cache is None:
        try:
            _svgl_cache = json.loads(http_get("https://api.svgl.app"))
        except Exception:
            _svgl_cache = []
    cand_tokens = [tokenize(c) for c in candidates]
    best = None
    for entry in _svgl_cache:
        title_tokens = tokenize(entry.get("title", ""))
        if any(tokens_match(title_tokens, ct) for ct in cand_tokens):
            best = entry
            break
    if best is None:
        return None
    route = best["route"]
    if isinstance(route, dict):
        url = route.get(bg) or route.get("light") or route.get("dark") or next(iter(route.values()))
    else:
        url = route
    try:
        data = http_get(url)
    except Exception:
        return None
    if b"<svg" not in data[:200]:
        return None
    return ("svgl:" + best.get("title", ""), data)


def simpleicons_lookup(candidates, bg):
    for c in candidates:
        slug = slugify(c)
        if not slug:
            continue
        url = f"https://cdn.simpleicons.org/{slug}"
        try:
            data = http_get(url)
        except Exception:
            continue
        if b"<svg" in data[:200]:
            return (f"simple-icons:{slug}", data)
    return None


_gilbarbara_cache = None


def gilbarbara_lookup(candidates, bg):
    global _gilbarbara_cache
    if _gilbarbara_cache is None:
        try:
            _gilbarbara_cache = json.loads(
                http_get("https://raw.githubusercontent.com/gilbarbara/logos/main/logos.json")
            )
        except Exception:
            _gilbarbara_cache = []
    cand_tokens = [tokenize(c) for c in candidates]
    for entry in _gilbarbara_cache:
        short_tokens = tokenize(entry.get("shortname", ""))
        name_tokens = tokenize(entry.get("name", ""))
        if any(tokens_match(short_tokens, ct) or tokens_match(name_tokens, ct) for ct in cand_tokens):
            for f in entry.get("files", []):
                url = f"https://raw.githubusercontent.com/gilbarbara/logos/main/logos/{f}"
                try:
                    data = http_get(url)
                except Exception:
                    continue
                if b"<svg" in data[:200]:
                    return (f"gilbarbara:{f}", data)
    return None


def main():
    args = sys.argv[1:]
    bg = "light"
    if "--bg" in args:
        i = args.index("--bg")
        bg = args[i + 1]
        del args[i : i + 2]
    if len(args) < 2:
        print(__doc__)
        sys.exit(2)
    out_path, candidates = args[0], args[1:]

    for lookup in (svgl_lookup, simpleicons_lookup, gilbarbara_lookup):
        result = lookup(candidates, bg)
        if result:
            source, data = result
            with open(out_path, "wb") as f:
                f.write(data)
            print(f"FOUND: {source} -> {out_path}")
            sys.exit(0)

    print("NOT_FOUND")
    sys.exit(1)


if __name__ == "__main__":
    main()
