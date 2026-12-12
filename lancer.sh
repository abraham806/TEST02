#!/usr/bin/env bash
# Lancement sur Mac / Linux
cd "$(dirname "$0")"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -m pip install -q -U pip
.venv/bin/python -m pip install -q -U -r requirements.txt
.venv/bin/python app.py
