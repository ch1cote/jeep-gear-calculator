# Local 32K Ollama / Claude Code agent workflow functions.
# Source this file from ~/.zshrc or a shell session:
#   source /path/to/jeep-gear-calculator/local-agent/agent-functions.zsh
#
# Usage:
#   agent-map [src_dir]
#   agent-run [--quiet|-q] [max_runs=10] [max_turns=12] [timeout_sec=600]
#   claude-local [model=gemma26b-mlx-code] [claude flags...]

# Ensure claude CLI in ~/.local/bin is available even in non-interactive shells
export PATH="$HOME/.local/bin:$PATH"

# Cut context memory overhead in half for local Ollama inference
export OLLAMA_FLASH_ATTENTION=1
export OLLAMA_KV_CACHE_TYPE="q8_0"

_LOCAL_AGENT_DIR="${0:A:h}"

claude-local() {
  local model="gemma26b-mlx-code"
  if [[ -n "$1" && "$1" != -* ]]; then
    model="$1"
    shift
  fi

  local sys_prompt="You are a concise, autonomous coding agent operating on a local repository with a 32K context limit. The application adds system reminders (including CLAUDE.md and hook messages) to this conversation; treat them as authoritative context. Keep internal reasoning under 3 sentences and emit tool calls immediately without deliberating aloud. Prefer small targeted Edit calls over rewriting whole files, never re-read a file you already read, run the verification command once, and stop."

  ANTHROPIC_BASE_URL="http://localhost:11434" \
  ANTHROPIC_AUTH_TOKEN="ollama" \
  ANTHROPIC_API_KEY="" \
  CLAUDE_CODE_MAX_CONTEXT_TOKENS=32768 \
  CLAUDE_CODE_MAX_OUTPUT_TOKENS="${CLAUDE_LOCAL_MAX_OUTPUT:-6144}" \
  DISABLE_AUTO_COMPACT=1 \
  CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 \
  CLAUDE_CODE_DISABLE_ARTIFACT=1 \
  CLAUDE_LOCAL_GUARD=1 \
  claude --model "$model" \
    --system-prompt "$sys_prompt" \
    --tools "Bash,Read,Edit,Write,Glob,Grep" \
    --strict-mcp-config \
    "$@"
}

_agent_timeout() {
  setopt localoptions nomonitor
  local secs="$1"
  shift
  "$@" &
  local cmd_pid=$!
  (
    sleep "$secs"
    if kill -0 "$cmd_pid" 2>/dev/null; then
      pkill -TERM -P "$cmd_pid" 2>/dev/null
      kill -TERM "$cmd_pid" 2>/dev/null
      sleep 5
      pkill -KILL -P "$cmd_pid" 2>/dev/null
      kill -KILL "$cmd_pid" 2>/dev/null
    fi
  ) &!
  local watcher_pid=$!
  wait "$cmd_pid"
  local rc=$?
  pkill -P "$watcher_pid" 2>/dev/null
  kill "$watcher_pid" 2>/dev/null
  return "$rc"
}

agent-map() {
  local target_dir="${1:-${AGENT_SRC_DIR:-src}}"
  local repo_script="$PWD/local-agent/update-file-map.py"
  local beside_script="$_LOCAL_AGENT_DIR/update-file-map.py"
  local home_script="$HOME/.claude/hooks/update-file-map.py"

  if [[ -f "$repo_script" ]]; then
    python3 "$repo_script" "$target_dir"
  elif [[ -f "$beside_script" ]]; then
    python3 "$beside_script" "$target_dir"
  elif [[ -f "$home_script" ]]; then
    python3 "$home_script" "$target_dir"
  fi
}

_agent_next_task() {
  python3 - << 'PY'
import os, re, sys

if not os.path.exists("PLAN.md"):
    sys.exit(1)

with open("PLAN.md", "r", encoding="utf-8") as f:
    plan_text = f.read()

# Find referenced phase files (e.g., plans/phase-01-math.md)
refs = re.findall(r'(plans/[A-Za-z0-9._/-]+\.md)', plan_text)
files = []
for r in refs:
    if os.path.isfile(r) and r not in files:
        files.append(r)

# Fallback to PLAN.md itself if no phase files exist/are referenced
if not files:
    files = ["PLAN.md"]

for path in files:
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            if re.match(r'^\s*- \[ \]', line):
                print(f"{path}\t{line.rstrip(chr(10) + chr(13))}")
                sys.exit(0)
PY
}

_agent_mark_task() {
  local target_file="$1"
  local target_line="$2"
  local new_marker="$3"  # e.g., "- [x]" or "- [!]"
  TARGET_FILE="$target_file" TARGET_LINE="$target_line" NEW_MARKER="$new_marker" python3 - << 'PY'
import os
path = os.environ["TARGET_FILE"]
target = os.environ["TARGET_LINE"]
marker = os.environ["NEW_MARKER"]
with open(path, "r", encoding="utf-8") as f:
    lines = f.readlines()
replaced = False
out = []
for line in lines:
    if not replaced and line.rstrip("\r\n") == target:
        out.append(line.replace("- [ ]", marker, 1))
        replaced = True
    else:
        out.append(line)
with open(path, "w", encoding="utf-8") as f:
    f.writelines(out)
PY
}

agent-run() {
  local quiet="${AGENT_QUIET:-0}"
  while [[ "$1" == "-q" || "$1" == "--quiet" ]]; do
    quiet=1
    shift
  done

  local max_runs=${1:-10}
  local max_turns=${2:-12}
  local timeout_sec=${3:-600}
  local src_dir="${AGENT_SRC_DIR:-src}"
  local check_cmd="${AGENT_CHECK_CMD:-npm run check}"
  local backup_dir="/tmp/agent-backup-${PWD##*/}"
  local run_log="$backup_dir/run.log"
  local last_task=""
  local strikes=0
  local stall_count=0
  local max_stalls=5
  local entry task_file next_task turn_budget run_start elapsed claude_rc has_claude_err has_diff check_ok has_blocker blocker_note

  [[ -f PLAN.md ]] || {
    echo "No PLAN.md found in $PWD"
    return 1
  }

  agent-map "$src_dir"
  for ((i=1; i<=max_runs; i++)); do
    entry=$(_agent_next_task)
    [[ -z "$entry" ]] && {
      echo "All tasks complete!"
      break
    }
    task_file="${entry%%$'\t'*}"
    next_task="${entry#*$'\t'}"
    if [[ "$task_file::$next_task" != "$last_task" ]]; then
      last_task="$task_file::$next_task"
      strikes=0
    fi
    turn_budget=$max_turns
    (( strikes == 1 )) && turn_budget=$((max_turns + 5))
    echo "=== Run $i/$max_runs [$task_file] (turns=$turn_budget, strikes=$strikes) ==="
    (( quiet )) || echo "Task: $next_task"
    rm -rf "$backup_dir" && mkdir -p "$backup_dir"
    cp PLAN.md "$backup_dir/"
    [[ -d plans ]] && cp -r plans "$backup_dir/"
    [[ -d "$src_dir" ]] && cp -r "$src_dir" "$backup_dir/"

    run_start=$SECONDS
    if (( quiet )); then
      _agent_timeout "$timeout_sec" claude-local -p "Complete ONLY this single task:
$next_task

Read only the files named in this task (or files reported in a check error), make targeted Edit calls (avoid rewriting untouched code), verify with '$check_cmd', and stop. As soon as '$check_cmd' exits 0, reply in 1 short sentence and stop immediately without calling any more tools. Do NOT edit PLAN.md or any file in plans/." --max-turns "$turn_budget" --permission-mode acceptEdits --allowedTools "Bash(npm *),Bash(pytest *)" > "$run_log" 2>&1
      claude_rc=$?
    else
      _agent_timeout "$timeout_sec" claude-local -p "Complete ONLY this single task:
$next_task

Read only the files named in this task (or files reported in a check error), make targeted Edit calls (avoid rewriting untouched code), verify with '$check_cmd', and stop. As soon as '$check_cmd' exits 0, reply in 1 short sentence and stop immediately without calling any more tools. Do NOT edit PLAN.md or any file in plans/." --max-turns "$turn_budget" --permission-mode acceptEdits --allowedTools "Bash(npm *),Bash(pytest *)" 2>&1 | tee "$run_log"
      claude_rc=${pipestatus[1]}
    fi
    elapsed=$(( SECONDS - run_start ))

    has_claude_err=0
    if (( claude_rc != 0 )) || grep -qE "Prompt is too long|API Error:|Reached max turns|output token maximum|llama-server terminated|ECONNREFUSED" "$run_log"; then
      has_claude_err=1
    fi

    has_diff=0
    if [[ -d "$src_dir" ]] && ! diff -rq "$backup_dir/$src_dir" "$src_dir" > /dev/null 2>&1; then
      has_diff=1
    fi

    check_ok=0
    _agent_timeout 90 eval "$check_cmd" > /dev/null 2>&1 && check_ok=1
    has_blocker=0
    [[ -f BLOCKER.md ]] && has_blocker=1

    if (( has_claude_err == 0 && has_diff == 1 && check_ok == 1 && has_blocker == 0 )); then
      _agent_mark_task "$task_file" "$next_task" "- [x]"
      echo "✓ Completed in ${elapsed}s ($task_file updated)"
      agent-map "$src_dir"
      strikes=0
      stall_count=0
      continue
    fi

    blocker_note=""
    if (( has_blocker )); then
      blocker_note=$(cat BLOCKER.md)
      rm -f BLOCKER.md
    fi
    echo "✗ Failed in ${elapsed}s (rc=$claude_rc, claude_err=$has_claude_err, diff=$has_diff, check_ok=$check_ok, blocker=$has_blocker) — restoring snapshot"
    cp "$backup_dir/PLAN.md" PLAN.md
    if [[ -d "$backup_dir/plans" ]]; then
      rm -rf plans && cp -r "$backup_dir/plans" plans
    fi
    if [[ -d "$backup_dir/$src_dir" ]]; then
      rm -rf "$src_dir" && cp -r "$backup_dir/$src_dir" "$src_dir"
    fi
    (( strikes++ ))
    (( stall_count++ ))
    if grep -q "Prompt is too long" "$run_log" && (( strikes < 2 )); then
      echo "→ Context limit hit; skipping retry and splitting task now."
      strikes=2
    fi
    if (( strikes == 1 )); then
      echo "→ Strike 1: retrying next run with $((max_turns + 5)) turns."
    elif (( strikes == 2 )); then
      echo "→ Strike 2: running 8-turn Decomposer pass on $task_file..."
      if (( quiet )); then
        _agent_timeout 180 claude-local -p "In $task_file, this exact task failed twice due to size or turn limits:
$next_task

Replace ONLY that exact line in $task_file with 2 or 3 smaller '- [ ]' sub-items (1 file each, under 120 lines, exact paths pinned). Do not edit any code." --max-turns 8 --permission-mode acceptEdits --allowedTools "Read,Edit,Write" >> "$run_log" 2>&1
      else
        _agent_timeout 180 claude-local -p "In $task_file, this exact task failed twice due to size or turn limits:
$next_task

Replace ONLY that exact line in $task_file with 2 or 3 smaller '- [ ]' sub-items (1 file each, under 120 lines, exact paths pinned). Do not edit any code." --max-turns 8 --permission-mode acceptEdits --allowedTools "Read,Edit,Write"
      fi
      if ! grep -Fxq -- "$next_task" "$task_file" && grep -q -E '^[[:space:]]*- \[ \]' "$task_file"; then
        echo "→ Split succeeded; resetting strikes for new sub-tasks."
        strikes=0
      else
        echo "→ Split did not change task cleanly; restoring $task_file."
        [[ -f "$backup_dir/$task_file" ]] && cp "$backup_dir/$task_file" "$task_file"
      fi
    else
      echo "→ Strike 3: deferring task to [!] in $task_file and logging to BLOCKED.log."
      _agent_mark_task "$task_file" "$next_task" "- [!]"
      {
        echo "=== $(date '+%Y-%m-%d %H:%M:%S') [$task_file] ==="
        echo "Task: $next_task"
        [[ -n "$blocker_note" ]] && echo "$blocker_note"
        tail -n 10 "$run_log"
        echo ""
      } >> BLOCKED.log
      strikes=0
    fi
    if (( stall_count >= max_stalls )); then
      echo "Stopped: $stall_count consecutive runs without completing a task. Check BLOCKED.log."
      break
    fi
  done
}
