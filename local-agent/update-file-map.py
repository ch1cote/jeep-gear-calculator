#!/usr/bin/env python3
"""Update the auto-generated file map section inside CLAUDE.md."""
import os
import re
import sys

START_MARKER = "<!-- FILE_MAP_START -->"
END_MARKER = "<!-- FILE_MAP_END -->"
CLAUDE_MD = "CLAUDE.md"
VALID_EXTS = {".js", ".jsx", ".ts", ".tsx", ".css", ".json"}


def extract_exports(text):
    names = []
    for m in re.finditer(r"^\s*export\s+(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)", text, re.M):
        names.append(m.group(1))
    for m in re.finditer(r"^\s*export\s+default\s+(?:function\*?|class)\s+([A-Za-z_$][\w$]*)", text, re.M):
        names.append(m.group(1))
    for m in re.finditer(r"^\s*export\s+default\s+([A-Za-z_$][\w$]*)\s*;?\s*$", text, re.M):
        names.append(m.group(1))
    for m in re.finditer(r"^\s*export\s*\{([^}]+)\}", text, re.M):
        for part in m.group(1).split(","):
            token = part.strip().split(" as ")[-1].strip()
            if token and re.match(r"^[A-Za-z_$][\w$]*$", token):
                names.append(token)
    seen = set()
    unique = []
    for n in names:
        if n not in seen:
            seen.add(n)
            unique.append(n)
    return unique


def collect_files(src_dir):
    entries = []
    for root, _, files in os.walk(src_dir):
        for fname in files:
            if os.path.splitext(fname)[1] not in VALID_EXTS:
                continue
            rel = os.path.join(root, fname).replace("\\", "/")
            try:
                with open(rel, "r", encoding="utf-8") as f:
                    lines = f.readlines()
            except OSError:
                continue
            exports = extract_exports("".join(lines)) if rel.endswith((".js", ".jsx", ".ts", ".tsx")) else []
            entries.append((rel, len(lines), exports))

    # Root files in src_dir first, then subdirectories alphabetically
    def sort_key(item):
        rel = item[0]
        parts = rel.split("/")
        return (0 if len(parts) == 2 else 1, os.path.dirname(rel), os.path.basename(rel))

    entries.sort(key=sort_key)
    return entries


def main():
    src_dir = sys.argv[1] if len(sys.argv) > 1 else "src"
    if not os.path.isdir(src_dir):
        print(f"Directory not found: {src_dir}", file=sys.stderr)
        sys.exit(1)
    if not os.path.isfile(CLAUDE_MD):
        print(f"{CLAUDE_MD} not found in {os.getcwd()}", file=sys.stderr)
        sys.exit(1)

    lines = ["## File Map (Auto-Generated)"]
    for rel, count, exports in collect_files(src_dir):
        flag = " [>400L]" if count > 400 else ""
        exp_str = f" — exports: {', '.join(f'`{e}`' for e in exports)}" if exports else ""
        lines.append(f"- `{rel}` ({count} lines{flag}){exp_str}")
    block = f"{START_MARKER}\n" + "\n".join(lines) + f"\n{END_MARKER}"

    with open(CLAUDE_MD, "r", encoding="utf-8") as f:
        content = f.read()

    pattern = re.compile(re.escape(START_MARKER) + r".*?" + re.escape(END_MARKER), re.S)
    if not pattern.search(content):
        print(f"Markers not found in {CLAUDE_MD}", file=sys.stderr)
        sys.exit(1)

    updated = pattern.sub(block, content)
    with open(CLAUDE_MD, "w", encoding="utf-8") as f:
        f.write(updated)
    print(f"Updated {CLAUDE_MD} ({len(lines) - 1} files)")


if __name__ == "__main__":
    main()
