#!/usr/bin/env python3
"""Single command to launch the Jubilate Ya browser demo."""

if __name__ == "__main__":
    import runpy
    import sys
    from pathlib import Path

    demo = Path(__file__).resolve().parent / "fetch-agent" / "demo_server.py"
    sys.path.insert(0, str(demo.parent))
    runpy.run_path(str(demo), run_name="__main__")