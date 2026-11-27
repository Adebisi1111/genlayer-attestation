# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
"""Studio-dev probe: does run_nondet_unsafe custom validator complete voting here?"""
import json
from genlayer import *

class Probe(gl.Contract):
    @gl.public.write
    def run(self, url: str) -> str:
        def leader_fn() -> str:
            response = gl.nondet.web.request(url, method="GET")
            body = response.body if hasattr(response, "body") else str(response)
            raw = body.decode("utf-8", errors="replace") if isinstance(body, bytes) else str(body)
            return json.dumps({"len": len(raw), "head": raw[:40]})
        def validator_fn(leader_result) -> bool:
            if not isinstance(leader_result, gl.vm.Return):
                return False
            mine = leader_fn()
            return mine == leader_result.calldata
        return gl.vm.run_nondet_unsafe(leader_fn, validator_fn)
