#!/bin/sh
# Managed checkouts share a machine slot. Standalone clones need only Playwright.
set -eu

if [ -n "${CI:-}" ]; then
  exec "$@"
fi

if command -v with-browser-slot >/dev/null 2>&1; then
  exec with-browser-slot "$@"
fi

# Resolve repo root from this script's location (scripts/browser-slot.sh -> repo root),
# independent of the caller's working directory or external dirname.
case "$0" in
  */*) script_dir_raw=${0%/*} ;;
  *)   script_dir_raw=. ;;
esac
script_dir=$(CDPATH= cd -- "${script_dir_raw:-/}" && pwd -P)
repo_root=$(CDPATH= cd -- "$script_dir/.." && pwd -P)

is_valid_workspace() {
  ws="$1"
  [ -d "$ws" ] && [ -f "$ws/WORKFLOW.md" ] && [ -f "$ws/setup/repos.toml" ]
}

is_under_workspace() {
  ws="$1"
  target="$2"
  case "$target" in
    "$ws"/01-active/*|"$ws"/02-dormant/*|"$ws"/03-reference/*|"$ws"/04-archived/*)
      return 0
      ;;
  esac
  return 1
}

# 1. Direct workspace ancestor from repo_root (<ws>/<tier>/<repo>).
direct_ws=$(CDPATH= cd -- "$repo_root/../.." 2>/dev/null && pwd -P || true)
if [ -n "$direct_ws" ] && is_valid_workspace "$direct_ws" && is_under_workspace "$direct_ws" "$repo_root"; then
  echo "Managed checkout requires with-browser-slot on PATH (see TESTING.md §5e)." >&2
  exit 127
fi

# 2. Git metadata / linked worktree detection (safe outside Git, without git binary, or Git < 2.31).
common=""
git_ambiguous=0
if [ -e "$repo_root/.git" ]; then
  if ! command -v git >/dev/null 2>&1; then
    if [ -f "$repo_root/.git" ]; then
      git_ambiguous=1
    fi
  else
    raw_common=$(git -C "$repo_root" rev-parse --git-common-dir 2>/dev/null || true)
    if [ -n "$raw_common" ]; then
      case "$raw_common" in
        /*) common=$(CDPATH= cd -- "$raw_common" 2>/dev/null && pwd -P || true) ;;
        *)  common=$(CDPATH= cd -- "$repo_root/$raw_common" 2>/dev/null && pwd -P || true) ;;
      esac
    elif [ -f "$repo_root/.git" ]; then
      git_ambiguous=1
    fi
  fi
fi

# 2a. Ordinary linked worktree: common ends with /.git -> main checkout is common/..
if [ -n "$common" ]; then
  case "$common" in
    */.git)
      main_checkout=$(CDPATH= cd -- "$common/.." 2>/dev/null && pwd -P || true)
      main_ws=$(CDPATH= cd -- "$common/../../.." 2>/dev/null && pwd -P || true)
      if [ -n "$main_ws" ] && is_valid_workspace "$main_ws" && [ -n "$main_checkout" ] && is_under_workspace "$main_ws" "$main_checkout"; then
        echo "Managed linked worktree requires with-browser-slot on PATH (see TESTING.md §5e)." >&2
        exit 127
      fi
      ;;
    *)
      # Separate Git metadata or bare repo: check non-bare worktrees for verified managed tier ownership.
      found_managed=0
      if command -v git >/dev/null 2>&1; then
        wt_list=$(git -C "$repo_root" worktree list --porcelain 2>/dev/null || true)
        old_ifs=$IFS
        IFS='
'
        for line in $wt_list; do
          case "$line" in
            "worktree "*)
              wt_raw=${line#"worktree "}
              wt_path=$(CDPATH= cd -- "$wt_raw" 2>/dev/null && pwd -P || true)
              if [ -n "$wt_path" ] && [ "$wt_path" != "$common" ]; then
                wt_ws=$(CDPATH= cd -- "$wt_path/../.." 2>/dev/null && pwd -P || true)
                if [ -n "$wt_ws" ] && is_valid_workspace "$wt_ws" && is_under_workspace "$wt_ws" "$wt_path"; then
                  found_managed=1
                  break
                fi
              fi
              ;;
          esac
        done
        IFS=$old_ifs
      fi
      if [ "$found_managed" -eq 1 ]; then
        echo "Managed checkout requires with-browser-slot on PATH (see TESTING.md §5e)." >&2
        exit 127
      fi
      # Metadata directory alone cannot prove standalone ownership.
      git_ambiguous=1
      ;;
  esac
fi

# 3. HARNESS_WORKSPACE_ROOT only applies when valid AND owns repo_root or its main checkout.
if [ -n "${HARNESS_WORKSPACE_ROOT:-}" ]; then
  override_ws=$(CDPATH= cd -- "$HARNESS_WORKSPACE_ROOT" 2>/dev/null && pwd -P || true)
  if [ -n "$override_ws" ] && is_valid_workspace "$override_ws"; then
    if is_under_workspace "$override_ws" "$repo_root"; then
      echo "Managed checkout requires with-browser-slot on PATH (see TESTING.md §5e)." >&2
      exit 127
    fi
    if [ -n "$common" ]; then
      case "$common" in
        */.git)
          main_checkout=$(CDPATH= cd -- "$common/.." 2>/dev/null && pwd -P || true)
          if [ -n "$main_checkout" ] && is_under_workspace "$override_ws" "$main_checkout"; then
            echo "Managed linked worktree requires with-browser-slot on PATH (see TESTING.md §5e)." >&2
            exit 127
          fi
          ;;
      esac
    fi
  fi
fi

if [ "$git_ambiguous" -eq 1 ]; then
  echo "Ambiguous checkout ownership (separate or unreadable Git metadata) without with-browser-slot on PATH; cannot verify standalone mode." >&2
  exit 127
fi

echo "Standalone checkout: running one Playwright worker without a workspace slot." >&2
export PW_WORKERS=1
exec "$@"
