"""Save JSON files without ever leaving a half-written one behind."""

import json
import os
import tempfile
from typing import Any


def write_json(path: str, data: Any) -> None:
    """Write to a temporary file, then swap it in, so readers see the old or the new version."""
    handle, temporary = tempfile.mkstemp(dir=os.path.dirname(path), suffix=".tmp")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        os.chmod(temporary, 0o644)
        os.replace(temporary, path)
    except BaseException:
        os.unlink(temporary)
        raise
