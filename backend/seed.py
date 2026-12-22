"""Sample 6-team ODI group used to seed each new user."""


def _inn(runs, overs, all_out=False):
    return {"runs": runs, "overs": overs, "all_out": all_out}


def _done(fid, a, b, bat1, inn1, inn2, venue):
    return {"id": fid, "team_a": a, "team_b": b, "status": "completed", "venue": venue,
            "result": {"batting_first": bat1, "inn1": inn1, "inn2": inn2}}


def _up(fid, a, b, venue):
    return {"id": fid, "team_a": a, "team_b": b, "status": "upcoming", "venue": venue, "result": None}


TEAMS = [
    {"id": "IND", "name": "India", "code": "IND", "color": "#3B82F6"},
    {"id": "AUS", "name": "Australia", "code": "AUS", "color": "#EAB308"},
    {"id": "ENG", "name": "England", "code": "ENG", "color": "#EF4444"},
    {"id": "SA", "name": "South Africa", "code": "SA", "color": "#22C55E"},
    {"id": "NZ", "name": "New Zealand", "code": "NZ", "color": "#94A3B8"},
    {"id": "PAK", "name": "Pakistan", "code": "PAK", "color": "#10B981"},
]

FIXTURES = [
    _done("m01", "IND", "PAK", "IND", _inn(287, "50.0"), _inn(241, "46.2", True), "Dubai"),
    _done("m02", "AUS", "ENG", "ENG", _inn(265, "50.0"), _inn(266, "44.3"), "Lahore"),
    _done("m03", "SA", "NZ", "SA", _inn(312, "50.0"), _inn(298, "50.0"), "Karachi"),
    _done("m04", "IND", "AUS", "AUS", _inn(276, "50.0"), _inn(277, "48.1"), "Dubai"),
    _done("m05", "ENG", "PAK", "PAK", _inn(230, "47.4", True), _inn(231, "38.2"), "Rawalpindi"),
    {"id": "m06", "team_a": "NZ", "team_b": "AUS", "status": "no_result", "venue": "Rawalpindi", "result": None},
    _done("m07", "SA", "PAK", "PAK", _inn(255, "50.0"), _inn(249, "49.1", True), "Karachi"),
    _done("m08", "IND", "NZ", "NZ", _inn(248, "50.0"), _inn(249, "46.5"), "Dubai"),
    _done("m09", "ENG", "SA", "ENG", _inn(301, "50.0"), _inn(268, "47.3", True), "Lahore"),
    _up("m10", "IND", "ENG", "Dubai"),
    _up("m11", "AUS", "SA", "Lahore"),
    _up("m12", "NZ", "PAK", "Karachi"),
    _up("m13", "IND", "SA", "Dubai"),
    _up("m14", "AUS", "PAK", "Rawalpindi"),
    _up("m15", "NZ", "ENG", "Lahore"),
]


def sample_tournament() -> dict:
    return {
        "name": "Champions Group Stage 2026",
        "format": "ODI",
        "overs_per_innings": 50,
        "qualify_count": 2,
        "points_win": 2,
        "points_nr": 1,
        "use_h2h": True,
        "is_sample": True,
        "teams": [dict(t) for t in TEAMS],
        "fixtures": [dict(f) for f in FIXTURES],
    }


def _w(winner, mode="defend", margin=30, overs="45.0", par=280):
    return {"result": "win", "winner": winner, "mode": mode, "par": par, "margin": margin, "chase_overs": overs}


SAMPLE_SCENARIOS = [
    {"name": "Favorite Sweep", "outcomes": {
        "m10": _w("IND", margin=35), "m11": _w("AUS", "chase", overs="44.2"), "m12": _w("NZ", margin=25),
        "m13": _w("IND", "chase", overs="43.0"), "m14": _w("AUS", margin=40), "m15": _w("ENG", "chase", overs="46.4")}},
    {"name": "Upsets + Rainouts", "outcomes": {
        "m10": _w("ENG", margin=60), "m11": {"result": "nr"}, "m12": _w("PAK", "chase", overs="41.3"),
        "m13": _w("SA", margin=45), "m14": {"result": "nr"}, "m15": _w("NZ", "chase", overs="39.1")}},
]
