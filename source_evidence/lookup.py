"""Read fixed QwenPaw source locations and return verifiable lines."""
import argparse
import json
from pathlib import Path

TOPICS = {
    "reload": ("app/multi_agent_manager.py", ["async def reload_agent(", "await new_instance.start()", "self.agents[agent_id] = new_instance", "await self._graceful_stop_old_instance(old_instance, agent_id)"]),
    "memory": ("agents/memory/reme_light_memory_manager.py", ['memory_backend = "local"', 'memory_backend = "chroma"', '"vector_enabled": vector_enabled']),
    "queue": ("app/channels/manager.py", ["async def _consume_queue(", "await _process_batch("]),
}

def lookup(root, topic, sample=False):
    if topic not in TOPICS:
        return {"status":"unsupported", "topics":list(TOPICS)}
    name, markers = TOPICS[topic]
    rel = "src/qwenpaw/" + name
    source = (root / (rel + ".txt" if sample else rel)).resolve()
    result = {"path":rel, "sample":sample, "evidence":[], "status":"missing"}
    if not source.is_relative_to(root.resolve()) or not source.is_file():
        return result
    lines = source.read_text(encoding="utf-8").splitlines()
    for marker in markers:
        for i, text in enumerate(lines, 1):
            if marker in text and not text.lstrip().startswith("#"):
                result["evidence"].append({"line":i, "text":text.strip()})
                break
    if len(result["evidence"]) == len(markers):
        result["status"] = "ok"
    return result

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("topic")
    parser.add_argument("--root", type=Path)
    args = parser.parse_args()
    print(json.dumps(lookup(args.root or Path(__file__).parent.parent / "sample", args.topic, args.root is None), ensure_ascii=False, indent=2))
