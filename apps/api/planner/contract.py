import json

from .config import ROOT
from .main import app


def main():
    path = ROOT / "packages/api-client/openapi.json"
    path.write_text(
        json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    main()
