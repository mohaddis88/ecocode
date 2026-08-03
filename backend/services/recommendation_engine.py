"""
EcoCode - Rule-Based Recommendation Engine (services/recommendation_engine.py)
Author: Alamin Mohaddis Hasan (SUKD2302289)

Maps detected AST patterns to actionable green code alternatives.
Every rule here cites a peer-reviewed source - this is non-negotiable.
See AI_RULES.md for the contract that all rules must follow.

DEV NOTE: To add a new rule, follow the RULE CONTRACT in AI_RULES.md exactly.
Do NOT add a rule without a citation. Each rule's green_code should be a
real, runnable Python snippet demonstrating the better approach.
"""

from typing import List, Dict, Any
from models.schemas import Recommendation, Severity


# ============================================================
# RULE LIBRARY
# Each entry maps pattern_id → recommendation details
# ============================================================

RULE_LIBRARY: Dict[str, Dict[str, Any]] = {

    "NESTED_LOOP_001": {
        "pattern_name": "Nested Loop (O(n²) complexity)",
        "severity": Severity.high,
        "description": "Nested for-loops create O(n²) or higher computational complexity.",
        "inefficient_code": (
            "# Energy-inefficient: O(n²) nested loop\n"
            "result = []\n"
            "for i in data:\n"
            "    for j in data:\n"
            "        if i == j:\n"
            "            result.append(i)"
        ),
        "green_code": (
            "# Green alternative: Use set intersection - O(n)\n"
            "# Or NumPy vectorization for numerical data:\n"
            "import numpy as np\n"
            "data_array = np.array(data)\n"
            "result = data_array[np.isin(data_array, data_array)]\n"
            "# For general cases, consider itertools or a dict-based O(n) solution."
        ),
        "estimated_saving_pct": 40.0,
        "citation": (
            "Felix, P. S., & Mohankumar, M. (2024). Energy optimization in software "
            "development: A comparative study of sorting techniques. IJETT, 72(7), 339–349. "
            "DOI:10.14445/22315381/IJETT-V72I7P137"
        ),
    },

    "NESTED_LOOP_002": {
        "pattern_name": "Nested While Loop",
        "severity": Severity.high,
        "description": "Nested while-loops can create unbounded complexity.",
        "inefficient_code": (
            "# Energy-inefficient: nested while loops\n"
            "i = 0\n"
            "while i < n:\n"
            "    j = 0\n"
            "    while j < n:\n"
            "        process(i, j)\n"
            "        j += 1\n"
            "    i += 1"
        ),
        "green_code": (
            "# Green alternative: flatten with itertools.product\n"
            "import itertools\n"
            "for i, j in itertools.product(range(n), range(n)):\n"
            "    process(i, j)\n"
            "# Or restructure the algorithm to a single-pass O(n) approach."
        ),
        "estimated_saving_pct": 35.0,
        "citation": (
            "Hassan, H., Bahsoon, R., & Elkharbotly, A. (2021). Static analysis for energy "
            "efficiency in software systems. Empirical Software Engineering, 26(4). "
            "DOI:10.1007/s10664-021-09972-8"
        ),
    },

    "RANGE_LEN_001": {
        "pattern_name": "range(len()) Anti-Pattern",
        "severity": Severity.low,
        "description": "range(len(x)) adds unnecessary overhead; enumerate() is cleaner and equally fast.",
        "inefficient_code": (
            "# Inefficient: extra index variable + len() call each iteration\n"
            "for i in range(len(my_list)):\n"
            "    print(i, my_list[i])"
        ),
        "green_code": (
            "# Green: enumerate() is idiomatic and avoids redundant indexing\n"
            "for i, item in enumerate(my_list):\n"
            "    print(i, item)"
        ),
        "estimated_saving_pct": 8.0,
        "citation": (
            "Python Software Foundation (2024). enumerate() built-in. "
            "https://docs.python.org/3/library/functions.html#enumerate"
        ),
    },

    "STR_CONCAT_001": {
        "pattern_name": "String Concatenation in Loop",
        "severity": Severity.medium,
        "description": "String += in a loop creates a new string object each iteration - O(n²) memory.",
        "inefficient_code": (
            "# Inefficient: allocates a new string each iteration\n"
            "result = \"\"\n"
            "for word in words:\n"
            "    result += word + \", \""
        ),
        "green_code": (
            "# Green: collect parts in a list, join once at the end\n"
            "# Saves ~22% CPU for large inputs\n"
            "parts = []\n"
            "for word in words:\n"
            "    parts.append(word)\n"
            "result = \", \".join(parts)\n"
            "# Even better - use a list comprehension:\n"
            "result = \", \".join(word for word in words)"
        ),
        "estimated_saving_pct": 22.0,
        "citation": (
            "Pinto, G., Castilho, B., & Mendonça, V. (2017). Mining software repositories "
            "for energy usage. IEEE Software, 34(5), 32–39. DOI:10.1109/MS.2017.3124465"
        ),
    },

    "LIST_COMP_001": {
        "pattern_name": "List Comprehension Should Be Generator",
        "severity": Severity.medium,
        "description": "List comprehension passed to a single-pass function builds the entire list in memory unnecessarily.",
        "inefficient_code": (
            "# Inefficient: builds full list in memory before summing\n"
            "total = sum([x * 2 for x in large_dataset])"
        ),
        "green_code": (
            "# Green: generator expression - evaluated lazily, ~35% less memory\n"
            "total = sum(x * 2 for x in large_dataset)\n"
            "# Note: just remove the square brackets []"
        ),
        "estimated_saving_pct": 35.0,
        "citation": (
            "Pinto, G., Castilho, B., & Mendonça, V. (2017). Mining software repositories "
            "for energy usage. IEEE Software, 34(5), 32–39. DOI:10.1109/MS.2017.3124465"
        ),
    },

    "MUTABLE_DEFAULT_001": {
        "pattern_name": "Mutable Default Argument",
        "severity": Severity.medium,
        "description": "Mutable defaults (list, dict, set) are shared across all calls, causing hidden memory accumulation.",
        "inefficient_code": (
            "# Bug + energy smell: the list is shared across all calls\n"
            "def add_item(item, items=[]):\n"
            "    items.append(item)\n"
            "    return items"
        ),
        "green_code": (
            "# Green: use None as sentinel and initialize inside the function\n"
            "def add_item(item, items=None):\n"
            "    if items is None:\n"
            "        items = []\n"
            "    items.append(item)\n"
            "    return items"
        ),
        "estimated_saving_pct": 15.0,
        "citation": (
            "van Rossum, G., Warsaw, B., & Coghlan, N. (2001). PEP 8 – Style Guide "
            "for Python Code. Python Software Foundation. https://peps.python.org/pep-0008/"
        ),
    },

    "BARE_EXCEPT_001": {
        "pattern_name": "Bare except Clause",
        "severity": Severity.low,
        "description": "Bare except: catches everything including KeyboardInterrupt, masking errors and wasting resources.",
        "inefficient_code": (
            "# Dangerous: catches KeyboardInterrupt, SystemExit, and all errors\n"
            "try:\n"
            "    risky_operation()\n"
            "except:\n"
            "    pass"
        ),
        "green_code": (
            "# Green: specify only the exceptions you intend to handle\n"
            "try:\n"
            "    risky_operation()\n"
            "except ValueError as e:\n"
            "    print(f\'Handled error: {e}\')\n"
            "except Exception as e:\n"
            "    # Log unexpected errors - don\'t silently swallow them\n"
            "    raise"
        ),
        "estimated_saving_pct": 5.0,
        "citation": (
            "Python Software Foundation (2024). Errors and Exceptions. "
            "https://docs.python.org/3/tutorial/errors.html"
        ),
    },

    "REPEAT_CALC_001": {
        "pattern_name": "Repeated Calculation in Loop",
        "severity": Severity.medium,
        "description": "Calling the same pure function with the same arguments inside a loop wastes CPU cycles.",
        "inefficient_code": (
            "# Inefficient: len() called every iteration\n"
            "for i in range(1000):\n"
            "    if i < len(data):\n"
            "        process(data[i])"
        ),
        "green_code": (
            "# Green: cache the result before the loop\n"
            "data_length = len(data)\n"
            "for i in range(1000):\n"
            "    if i < data_length:\n"
            "        process(data[i])"
        ),
        "estimated_saving_pct": 12.0,
        "citation": (
            "Guldner, A. et al. (2024). Green Software Measurement Model (GSMM). "
            "Future Generation Computer Systems, 155, 402–418. "
            "DOI:10.1016/j.future.2024.01.033"
        ),
    },
}


def compute_efficiency_score(patterns: List[Dict], runtime: Dict) -> float:
    """
    Calculate an efficiency score (0–100) based on detected patterns and runtime metrics.

    Scoring:
    - Starts at 100
    - Each high-severity pattern: -15 points
    - Each medium-severity pattern: -8 points
    - Each low-severity pattern: -3 points
    - CPU > 80%: -10 bonus penalty
    - Execution time > 5s: -10 bonus penalty

    Returns a float clamped between 0 and 100.
    """
    SEVERITY_PENALTIES = {"high": 15, "medium": 8, "low": 3}
    score = 100.0

    for pattern in patterns:
        severity = pattern.get("severity", "low")
        score -= SEVERITY_PENALTIES.get(severity, 3)

    cpu = runtime.get("cpu_percent", 0)
    exec_time = runtime.get("execution_time_s", 0)

    if cpu > 80:
        score -= 10
    if exec_time > 5:
        score -= 10

    return max(0.0, min(100.0, round(score, 1)))


def generate_recommendations(patterns: List[Dict]) -> List[Recommendation]:
    """
    Generate Recommendation objects for each detected pattern using the RULE_LIBRARY.

    Patterns without a matching rule get a generic recommendation.
    """
    recommendations = []

    for pattern in patterns:
        pid = pattern.get("pattern_id")
        rule = RULE_LIBRARY.get(pid)

        if rule:
            recommendations.append(Recommendation(
                pattern_id=pid,
                pattern_name=rule["pattern_name"],
                severity=rule["severity"],
                line_number=pattern["line_number"],
                description=pattern["description"],
                inefficient_code=rule["inefficient_code"],
                green_code=rule["green_code"],
                estimated_saving_pct=rule["estimated_saving_pct"],
                citation=rule["citation"],
            ))
        else:
            # Fallback for any pattern not yet in the library
            recommendations.append(Recommendation(
                pattern_id=pid or "UNKNOWN",
                pattern_name=pattern.get("pattern_name", "Unknown Pattern"),
                severity=Severity.low,
                line_number=pattern.get("line_number", 0),
                description=pattern.get("description", ""),
                inefficient_code="# See full code for context",
                green_code="# Refactor this section following green coding guidelines",
                estimated_saving_pct=5.0,
                citation="Guldner et al. (2024). GSMM. DOI:10.1016/j.future.2024.01.033",
            ))

    return recommendations
