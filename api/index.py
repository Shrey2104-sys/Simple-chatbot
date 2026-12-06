import os
import sys

# Ensure backend directory is importable
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "backend"))

from main import app  # noqa: E402, F401
