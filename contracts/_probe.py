# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
"""Probe: does a validator independently read the artifact, or echo the leader?"""
import json
from typing import Any
from genlayer import *

class Probe(gl.Contract):
    @gl.public.write
    def run(self, url: str) -> str:
        # Leader fetches the URL and returns its length + a hash of the content.
        def leader_work() -> dict:
            try:
                txt = gl.nondet.web.render(url, mode="text") or ""
            except Exception:
                txt = ""
            return {"len": len(txt), "sha": Keccak256(txt.encode()).hexdigest()[:16]}
        # Validator independently fetches the SAME url and returns its own
        # length+hash. Agreement = both fetched identical bytes (deterministic).
        def validator(leaders_res: Any) -> bool:
            try:
                txt = gl.nondet.web.render(url, mode="text") or ""
            except Exception:
                txt = ""
            mine = {"len": len(txt), "sha": Keccak256(txt.encode()).hexdigest()[:16]}
            if not isinstance(leaders_res, gl.vm.Return):
                return False
            return mine == leaders_res.calldata
        result = gl.vm.run_nondet_default(leader_work, validator)
        return json.dumps(result)
