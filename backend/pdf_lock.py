"""Run PDF work one job at a time.

Requests are handled in parallel, but the PDF library (MuPDF) does not support being used
from several threads at once.
"""

import functools
import threading

_lock = threading.RLock()


def one_pdf_at_a_time(function):
    @functools.wraps(function)
    def locked(*args, **kwargs):
        with _lock:
            return function(*args, **kwargs)

    return locked
