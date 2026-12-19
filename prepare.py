"""Generate the embedded JavaScript from the published aggregate game tables."""
import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
CLASSES = ("Assassin", "Brawler", "Chanter", "Gladiator", "Ranger", "Sorcerer",
           "Spiritmaster", "Templar", "Cleric")


def read_table(path):
    return json.loads((ROOT / "reference" / path).read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--baseline", choices=("IndexPreview", "v1.1.0"), default="IndexPreview")
    baseline = parser.parse_args().baseline
    guides = {name: read_table(f"classes/{name}.json") for name in CLASSES}
    if baseline == "IndexPreview":
        index_meta = read_table("aion2index-pve.json")
        for name, meta in index_meta["classes"].items():
            guides[name]["indexMeta"] = {**meta, "reviewed": index_meta["reviewed"]}
    # Keep the new observations out of all automatic recommendation inputs.
    preview = read_table("season2.json")
    if set(preview) != set(CLASSES):
        raise ValueError("The Season 2 preview needs all nine class guides.")
    review = read_table("usage-v1.3.json")
    research = read_table("sources.json")
    if any(set(data) != set(CLASSES) for data in (review, research["classes"])):
        raise ValueError("Every class requires reviewed samples and sources.")
    pools = read_table("pools-v1.3.json")
    cards = read_table("cards-v1.3.json")
    if len(cards) != 6 or any(set(c) != set(CLASSES) for c in cards.values()):
        raise ValueError("Each Arcana type needs a skill pool for every class.")
    payload = {"review": review, "research": research, "pools": pools, "cards": cards,
               "cardItems": read_table("card-items.json"),
               "guides": guides, "equipment": read_table("equipment.json"),
               "season2": preview, "baseline": baseline}
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    build = ROOT / "build"
    build.mkdir(exist_ok=True)
    (build / "data.js").write_bytes(("window.AION_CLASS_DATA = " + data + ";\r\n").encode("utf-8"))


if __name__ == "__main__":
    main()
