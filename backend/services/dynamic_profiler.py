"""
EcoCode — Dynamic Runtime Profiler (services/dynamic_profiler.py)
Author: Alamin Mohaddis Hasan (SUKD2302289)

Executes submitted Python code in an isolated subprocess and captures
CPU, memory, and time metrics. Works on Windows, Mac, and Linux.

SECURITY: This is the most security-sensitive module. Do NOT modify
the subprocess arguments or timeout without reading AI_RULES.md.

DEV NOTE: The previous version used the `resource` module which is
Linux-only and silently fails on Windows. This version uses only
psutil + tracemalloc which are fully cross-platform.
"""

import subprocess
import tempfile
import os
import sys
import time
import json
import textwrap
import psutil
from typing import Dict, Any

EXECUTION_TIMEOUT_S = 10
MAX_CODE_SIZE = 102_400  # 100KB


def _build_wrapper(user_code: str) -> str:
    """
    Wrap user code in a profiling harness that prints JSON metrics to stdout.
    The main process reads this output to extract metrics safely.
    """
    # Indent user code inside try block
    indented = textwrap.indent(user_code, "    ")

    wrapper = f"""
import sys
import time
import json
import tracemalloc

tracemalloc.start()
_start = time.perf_counter()
_error = None

try:
{indented}
except Exception as _e:
    _error = str(_e)

_end = time.perf_counter()
_current, _peak = tracemalloc.get_traced_memory()
tracemalloc.stop()

print("ECOCODE_METRICS:" + json.dumps({{
    "execution_time_s": round(_end - _start, 6),
    "peak_memory_kb": round(_peak / 1024, 2),
    "error": _error,
}}, ensure_ascii=True), flush=True)
"""
    return wrapper


def profile_code(source_code: str) -> Dict[str, Any]:
    """
    Execute Python code in a subprocess and return runtime metrics.
    Cross-platform: works on Windows, Mac, and Linux.

    Returns dict with:
        cpu_percent, peak_memory_kb, execution_time_s,
        timed_out (bool), error (str or None)
    """
    if len(source_code) > MAX_CODE_SIZE:
        return {
            "cpu_percent": 0.0,
            "peak_memory_kb": 0.0,
            "execution_time_s": 0.0,
            "timed_out": False,
            "error": "Code exceeds maximum allowed size (100KB).",
        }

    wrapped = _build_wrapper(source_code)

    # Write to a temp file — never pass code via stdin to avoid injection
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".py",
            delete=False,
            prefix="ecocode_",
            encoding="utf-8",
        ) as tmp:
            tmp.write(wrapped)
            tmp_path = tmp.name

        # Build a clean environment for the subprocess
        # Use current Python executable so venv packages are available
        safe_env = {
            "PYTHONPATH": "",
            "PYTHONDONTWRITEBYTECODE": "1",
        }
        # On Windows we need PATH to find the Python executable
        if sys.platform == "win32":
            safe_env["PATH"] = os.environ.get("PATH", "")
            safe_env["SYSTEMROOT"] = os.environ.get("SYSTEMROOT", "C:\\Windows")

        proc = subprocess.Popen(
            [sys.executable, tmp_path],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=safe_env,
        )

        cpu_samples = []
        timed_out = False
        start_wall = time.perf_counter()

        # Poll the process, sampling CPU usage while it runs
        try:
            ps_proc = psutil.Process(proc.pid)
            # First call to cpu_percent always returns 0.0 — discard it
            ps_proc.cpu_percent(interval=None)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            ps_proc = None

        while True:
            elapsed = time.perf_counter() - start_wall

            if elapsed >= EXECUTION_TIMEOUT_S:
                try:
                    proc.kill()
                except Exception:
                    pass
                timed_out = True
                break

            ret = proc.poll()
            if ret is not None:
                break

            # Sample CPU every 100ms
            if ps_proc:
                try:
                    sample = ps_proc.cpu_percent(interval=0.1)
                    if sample > 0:
                        cpu_samples.append(sample)
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    ps_proc = None
            else:
                time.sleep(0.1)

        # Collect output with a short timeout
        try:
            stdout_bytes, stderr_bytes = proc.communicate(timeout=3)
            stdout_text = stdout_bytes.decode("utf-8", errors="replace")
        except subprocess.TimeoutExpired:
            proc.kill()
            stdout_text = ""

        avg_cpu = round(sum(cpu_samples) / len(cpu_samples), 2) if cpu_samples else 0.0

        if timed_out:
            return {
                "cpu_percent": avg_cpu,
                "peak_memory_kb": 0.0,
                "execution_time_s": float(EXECUTION_TIMEOUT_S),
                "timed_out": True,
                "error": f"Execution exceeded {EXECUTION_TIMEOUT_S}s timeout and was terminated.",
            }

        # Parse the metrics marker from stdout
        result_metrics = None
        for line in stdout_text.splitlines():
            if line.startswith("ECOCODE_METRICS:"):
                try:
                    result_metrics = json.loads(line[len("ECOCODE_METRICS:"):])
                except json.JSONDecodeError:
                    pass

        if result_metrics is None:
            return {
                "cpu_percent": avg_cpu,
                "peak_memory_kb": 0.0,
                "execution_time_s": 0.0,
                "timed_out": False,
                "error": "Could not capture runtime metrics — code may have crashed before completing.",
            }

        return {
            "cpu_percent": avg_cpu,
            "peak_memory_kb": result_metrics.get("peak_memory_kb", 0.0),
            "execution_time_s": result_metrics.get("execution_time_s", 0.0),
            "timed_out": False,
            "error": result_metrics.get("error"),
        }

    except Exception as e:
        return {
            "cpu_percent": 0.0,
            "peak_memory_kb": 0.0,
            "execution_time_s": 0.0,
            "timed_out": False,
            "error": f"Profiler internal error: {str(e)}",
        }
    finally:
        # Always clean up temp file
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
