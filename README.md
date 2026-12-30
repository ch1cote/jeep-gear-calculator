# Jeep Gear Calculator

A Vite + React app for calculating effective gear ratios, highway RPM, and crawl ratios across Jeep trims, tire sizes, and axle gearing.

## Quick Start

1. **Install dependencies** (first time only):
   ```bash
   npm install
   ```

2. **Run the local dev server**:
   ```bash
   npm run dev
   ```

3. **View the app**:
   Open the URL Vite prints in the terminal (usually [http://localhost:5173](http://localhost:5173)).


## Checks & Production Build

Run the verification suite (used by agent-run):
  npm run check

Build and preview the production bundle locally:
  npm run build
  npm run preview

## Project Layout

- src/ — React components, hooks, gear math utilities, and jeep.json data
- CLAUDE.md — Local agent rules and auto-generated file map (agent-map)
- plans/ — Phase checklists for future batches
- archive/ — Completed plans and retired scripts

## Local Agent Note

On a 24 GB Mac, if you are running npm run dev or previewing in a browser right after an agent-run batch, unload the local model first to free up unified memory:
  ollama stop gemma26b-mlx-code

## Local Agent Workflow (32K / 24GB MLX)

### Running & Mapping Tasks
- **Run queued tasks:** `agent-run <max_runs> <max_turns>` (e.g., `agent-run 8 15` — size `max_runs` to `total_tasks + 3`)
- **Refresh `CLAUDE.md` file map:** `python3 ~/.claude/hooks/update-file-map.py src`
- **Verify build + unit/smoke tests:** `npm run check`

### Live Monitoring
- **Watch Claude `IN`/`OUT` tokens & tool calls:** `watch -n 3 python3 ~/.claude/watch-tokens.py`
  - Without `watch`: `while true; do clear; python3 ~/.claude/watch-tokens.py; sleep 3; done`
- **Stream Ollama server logs:** `tail -n 40 -f ~/.ollama/logs/server.log`
- **Check loaded model & VRAM:** `ollama ps`
- **Check Mac unified memory pressure:** `memory_pressure | grep -E "free percentage|Pages free"`
- **Post-mortem crash check:** `grep -B 20 "llama-server terminated" ~/.ollama/logs/server.log | tail -n 25`

### Model Lifecycle & Dev Preview
Always unload the model before running `npm run dev` or opening a browser preview to keep 24GB unified memory clear:
- **Unload model cleanly:** `ollama stop gemma26b-mlx-code`
- **Force-stop wedged runner:** `pkill -f "ollama runner"`
- **Restart Ollama daemon:** `pkill -9 ollama && open -a Ollama`
- **Start dev server:** `npm run dev`

## Local Agent Workflow (32K / 24GB MLX)

### Running & Mapping Tasks
- **Run queued tasks:** `agent-run <max_runs> <max_turns>` (e.g., `agent-run 8 15` — size `max_runs` to `total_tasks + 3`)
- **Refresh `CLAUDE.md` file map:** `python3 ~/.claude/hooks/update-file-map.py src`
- **Verify build + unit/smoke tests:** `npm run check`

### Live Monitoring
- **Watch Claude `IN`/`OUT` tokens & tool calls:** `watch -n 3 python3 ~/.claude/watch-tokens.py`
  - Without `watch`: `while true; do clear; python3 ~/.claude/watch-tokens.py; sleep 3; done`
- **Stream Ollama server logs:** `tail -n 40 -f ~/.ollama/logs/server.log`
- **Check loaded model & VRAM:** `ollama ps`
- **Check Mac unified memory pressure:** `memory_pressure | grep -E "free percentage|Pages free"`
- **Post-mortem crash check:** `grep -B 20 "llama-server terminated" ~/.ollama/logs/server.log | tail -n 25`

### Model Lifecycle & Dev Preview
Always unload the model before running `npm run dev` or opening a browser preview to keep 24GB unified memory clear:
- **Unload model cleanly:** `ollama stop gemma26b-mlx-code`
- **Force-stop wedged runner:** `pkill -f "ollama runner"`
- **Restart Ollama daemon:** `pkill -9 ollama && open -a Ollama`
- **Start dev server:** `npm run dev`
