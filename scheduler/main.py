
import json
import sys
import traceback

from solver import generate_roster


def main():
    try:
        data = json.load(sys.stdin)
        result = generate_roster(data)
        print(json.dumps(result), flush=True)

    except Exception as error:
        traceback.print_exc(file=sys.stderr)

        print(json.dumps({
            "status": "ERROR",
            "entries": [],
            "conflicts": [{
                "code": "SCHEDULER_ERROR",
                "severity": "ERROR",
                "message": str(error),
            }],
        }), flush=True)


if __name__ == "__main__":
    main()
