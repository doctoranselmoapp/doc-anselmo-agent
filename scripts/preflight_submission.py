#!/usr/bin/env python3
"""Automated preflight checks before Merry Shipmas final submission (Issue #43).

Checks:
1. No secrets in tracked files or git commit history (`git log -p`).
2. No committed `.env` files (`.env.example` allowed).
3. Required repository deliverables exist (`README.md`, `AGENTS.md`, `DESIGN.md`,
   `knowledge/fuentes.md`, `knowledge/index.json`, `brand/`, `fetch-agent/`, `landing/`).
4. Corpus index validation (`scripts/build_index.py`) passes.
5. Agent test suites (`test_smoke.py`, `test_skills.py`, `test_disclaimer.py` if present) pass.
6. Reports remaining pre-submit placeholders in `README.md` (warnings, or hard fail with `--strict`).

Usage:
    python3 scripts/preflight_submission.py
    python3 scripts/preflight_submission.py --strict
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

SECRET_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("GitHub classic PAT", re.compile(r"\bghp_[A-Za-z0-9]{20,}\b")),
    ("GitHub fine-grained PAT", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{20,}\b")),
    ("GitHub OAuth token", re.compile(r"\bgho_[A-Za-z0-9]{20,}\b")),
    ("Stripe live secret key", re.compile(r"\bsk_live_[A-Za-z0-9]{16,}\b")),
    ("AWS Access Key ID", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("Private key block", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
    ("OpenAI/Nebius-style live key", re.compile(r"\bsk-(?:proj-)?[A-Za-z0-9]{32,}\b")),
)

REQUIRED_PATHS = (
    "README.md",
    "AGENTS.md",
    "DESIGN.md",
    "knowledge/fuentes.md",
    "knowledge/index.json",
    "fetch-agent/agent.py",
    "fetch-agent/jubilacion_specialist.py",
    "fetch-agent/test_smoke.py",
    "landing/package.json",
)

PLACEHOLDER_MARKERS = (
    "_PEGAR_DIRECCION_",
    "_TU_HANDLE_",
    "_PEGAR_LINK_VIDEO_",
)


def scan_text_for_secrets(text: str, *, origin: str) -> list[str]:
    """Return list of human-readable secret findings (never printing raw secret values)."""
    findings: list[str] = []
    for label, pattern in SECRET_PATTERNS:
        if pattern.search(text):
            findings.append(f"{origin}: posible secreto detectado ({label})")
    return findings


def check_tracked_files_and_history(repo_root: Path) -> list[str]:
    """Scan tracked files, .env files, and git history for leaked credentials."""
    findings: list[str] = []

    tracked = subprocess.run(
        ["git", "ls-files"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=True,
    ).stdout.splitlines()

    for rel in tracked:
        name = Path(rel).name
        if name == ".env" or (name.startswith(".env.") and not name.endswith(".example")):
            findings.append(f"{rel}: archivo de entorno con secretos versionado en git")
            continue
        # Skip self-test file containing synthetic patterns
        if rel == "tests/test_preflight_submission.py":
            continue
        file_path = repo_root / rel
        if not file_path.is_file():
            continue
        try:
            content = file_path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        findings.extend(scan_text_for_secrets(content, origin=rel))

    git_log = subprocess.run(
        ["git", "log", "-p", "--", ".", ":(exclude)tests/test_preflight_submission.py"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        errors="ignore",
        check=True,
    ).stdout
    findings.extend(scan_text_for_secrets(git_log, origin="git log -p"))

    return sorted(set(findings))


def check_required_paths(repo_root: Path) -> list[str]:
    missing: list[str] = []
    for rel in REQUIRED_PATHS:
        if not (repo_root / rel).exists():
            missing.append(f"Falta archivo obligatorio: {rel}")
    return missing


def check_placeholders(repo_root: Path) -> list[str]:
    warnings: list[str] = []
    readme = repo_root / "README.md"
    if readme.is_file():
        content = readme.read_text(encoding="utf-8")
        for marker in PLACEHOLDER_MARKERS:
            if marker in content:
                warnings.append(f"README.md todavía contiene placeholder pendiente: {marker}")
    if not (repo_root / "NEXT-30-DAYS.md").exists():
        warnings.append("NEXT-30-DAYS.md aún no está mergeado en esta rama (ver PR de #41).")
    return warnings


def run_suite(cmd: list[str], cwd: Path) -> tuple[bool, str]:
    proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, check=False)
    output = (proc.stdout + "\n" + proc.stderr).strip()
    return proc.returncode == 0, output


def main(argv: list[str] | None = None) -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Preflight check for Dr Anselmo final submission.")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Fail with non-zero exit code if pre-submit placeholders remain.",
    )
    parser.add_argument(
        "--skip-tests",
        action="store_true",
        help="Skip running Python test suites (only run secrets + files + placeholders).",
    )
    args = parser.parse_args(argv)

    hard_errors: list[str] = []
    warnings: list[str] = []

    print("=== 1. Auditoría de secretos (archivos + git log) ===")
    secret_findings = check_tracked_files_and_history(repo_root)
    if secret_findings:
        for item in secret_findings:
            print(f"[FAIL] {item}")
        hard_errors.extend(secret_findings)
    else:
        print("[OK] Sin secretos detectados en archivos versionados ni en git log.")

    print("\n=== 2. Archivos obligatorios del repositorio ===")
    missing_paths = check_required_paths(repo_root)
    if missing_paths:
        for item in missing_paths:
            print(f"[FAIL] {item}")
        hard_errors.extend(missing_paths)
    else:
        print(f"[OK] {len(REQUIRED_PATHS)}/{len(REQUIRED_PATHS)} archivos clave presentes.")

    if not args.skip_tests:
        print("\n=== 3. Validación de corpus y suites de tests ===")
        checks: list[tuple[str, list[str], Path]] = [
            ("build_index.py", [sys.executable, "scripts/build_index.py"], repo_root),
            ("test_smoke.py", [sys.executable, "test_smoke.py"], repo_root / "fetch-agent"),
            ("test_skills.py", [sys.executable, "test_skills.py"], repo_root / "fetch-agent"),
        ]
        if (repo_root / "fetch-agent" / "test_disclaimer.py").exists():
            checks.append(
                ("test_disclaimer.py", [sys.executable, "test_disclaimer.py"], repo_root / "fetch-agent")
            )
        for label, cmd, cwd in checks:
            ok, out = run_suite(cmd, cwd)
            if ok:
                print(f"[OK] {label}")
            else:
                print(f"[FAIL] {label}\n{out}")
                hard_errors.append(f"Falló {label}")

    print("\n=== 4. Pendientes previos al submit (placeholders) ===")
    warnings.extend(check_placeholders(repo_root))
    if warnings:
        for item in warnings:
            print(f"[WARN] {item}")
    else:
        print("[OK] Sin placeholders pendientes en README.md.")

    print("\n=== Resumen Preflight ===")
    if hard_errors:
        print(f"FALLÓ con {len(hard_errors)} error(es) crítico(s).")
        return 1
    if args.strict and warnings:
        print(f"FALLÓ en modo --strict por {len(warnings)} pendiente(s) de submit.")
        return 2
    print(f"OK (0 errores críticos, {len(warnings)} aviso(s) previo(s) al submit).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
