#!/usr/bin/env bash
# After Claude edits a source file: lint that file and type-check the project.
# Problems go to stderr with exit code 2, which hands them back to Claude to fix.
# Anything that isn't TypeScript/JavaScript in this project is skipped.

if ! command -v jq >/dev/null 2>&1; then
  echo "check-edit hook: jq isn't installed, so edits aren't being linted or type-checked." >&2
  exit 1
fi

file=$(jq -r '.tool_input.file_path // .tool_response.filePath // empty')
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"

case "$file" in
  "$root"/*) ;;
  *) exit 0 ;;
esac
case "$file" in
  *.ts | *.tsx | *.mts | *.cts | *.js | *.jsx | *.mjs | *.cjs) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

cd "$root" || exit 0

lint=$(npx eslint --no-warn-ignored --max-warnings 0 "$file" 2>&1)
lint_status=$?
types=$(npx tsc --noEmit -p . 2>&1)
types_status=$?

if [ $lint_status -ne 0 ] || [ $types_status -ne 0 ]; then
  {
    [ $lint_status -ne 0 ] && printf 'ESLint, %s:\n%s\n\n' "${file#"$root"/}" "$lint"
    [ $types_status -ne 0 ] && printf 'TypeScript (whole project, first 40 lines):\n%s\n' "$(printf '%s\n' "$types" | head -40)"
  } >&2
  exit 2
fi
exit 0
