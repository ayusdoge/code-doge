"""Runs learner code inside Pyodide: plain runs, exercise checks and step traces.

The browser worker and scripts/check.mjs both load this file, so lessons are
verified by exactly the code that learners use.
"""
import ast
import builtins
import collections
import json
import math
import sys
import traceback
import types

USER = "main.py"
MAX_OUTPUT = 50_000
MAX_STEPS = 1200
MAX_ITEMS = 60
MAX_HEAP = 160


class StopRun(BaseException):
    """Not an Exception, so `except Exception` in learner code cannot swallow it."""


class Writer:
    def __init__(self, emit=None):
        self.parts, self.size, self.emit = [], 0, emit

    def write(self, text):
        text = str(text)
        room = MAX_OUTPUT - self.size
        kept = text[:room]
        self.parts.append(kept)
        self.size += len(kept)
        if self.emit and kept:
            self.emit(kept)
        if len(text) > room:
            raise StopRun("Stopped: your program printed too much. Is a loop running forever?")
        return len(text)

    def flush(self):
        pass

    def text(self):
        return "".join(self.parts)


class Session:
    """Swaps in captured stdin and stdout, and always puts the real ones back."""

    def __init__(self, stdin="", emit=None, echo=True):
        self.lines = collections.deque(stdin.splitlines())
        self.out, self.echo = Writer(emit), echo

    def input(self, prompt=""):
        if self.echo:
            self.out.write(prompt)
        if not self.lines:
            raise EOFError("input() needs another line, but the input box has no more lines")
        line = self.lines.popleft()
        if self.echo:
            self.out.write(line + "\n")
        return line

    def __enter__(self):
        self.saved = sys.stdout, sys.stderr, builtins.input
        sys.stdout = sys.stderr = self.out
        builtins.input = self.input
        return self

    def __exit__(self, *_):
        sys.settrace(None)
        sys.stdout, sys.stderr, builtins.input = self.saved


def namespace(support=""):
    ns = {"__name__": "__main__", "__builtins__": builtins}
    if support:
        exec(compile(support, "provided.py", "exec"), ns)
    return ns


def describe(err):
    if isinstance(err, StopRun):
        return {"type": "Stopped", "message": str(err), "line": None, "trace": str(err)}
    if isinstance(err, SyntaxError) and err.filename == USER:
        return {"type": type(err).__name__, "message": err.msg, "line": err.lineno,
                "trace": "".join(traceback.format_exception_only(type(err), err)).strip()}
    frames = [f for f in traceback.extract_tb(err.__traceback__) if f.filename == USER]
    shown = frames if len(frames) <= 6 else frames[:3] + frames[-3:]
    name, message = type(err).__name__, str(err)
    trace = [f"line {f.lineno}, in {'your program' if f.name == '<module>' else f.name}" for f in shown]
    if len(frames) > 6:
        trace.insert(3, f"... {len(frames) - 6} more calls ...")
    return {"type": name, "message": message, "line": frames[-1].lineno if frames else None,
            "trace": "\n".join(trace + [f"{name}: {message}" if message else name])}


def run(code, stdin="", emit=None):
    error = None
    with Session(stdin, emit) as s:
        try:
            exec(compile(code, USER, "exec"), namespace())
        except SystemExit:
            pass
        except BaseException as e:
            error = describe(e)
    return json.dumps({"output": s.out.text(), "error": error})


def same(a, b):
    if isinstance(a, float) or isinstance(b, float):
        try:
            return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
        except TypeError:
            return False
    if type(a) is type(b) and isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(map(same, a, b))
    return bool(a == b)


def clean(text):
    return "\n".join(line.rstrip() for line in text.splitlines()).strip("\n")


def check(code, support, tests):
    """Each test is {call, expect} or {stdin, stdout}. Every test gets a fresh namespace."""
    results = []
    for t in json.loads(tests):
        r = {"ok": False, "got": "", "want": "", "output": "", "error": None}
        with Session(t.get("stdin", ""), echo=False) as s:
            try:
                ns = namespace(support)
                exec(compile(code, USER, "exec"), ns)
                if "call" in t:
                    want = eval(t["expect"], ns)
                    r["want"] = repr(want)
                    got = eval(t["call"], ns)
                    r["got"], r["ok"] = repr(got)[:2000], same(got, want)
                else:
                    r["want"], r["got"] = clean(t["stdout"]), clean(s.out.text())
                    r["ok"] = r["want"] == r["got"]
            except BaseException as e:
                r["error"] = describe(e)
        r["output"] = s.out.text()[:4000]
        results.append(r)
    return json.dumps(results)


HIDDEN = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type,
          types.MethodType, types.GenericAlias)


class Tracer:
    def __init__(self, session):
        self.s, self.steps, self.ids, self.keep, self.last = session, [], {}, [], None

    def ref(self, obj):
        # Keeping the object alive stops Python reusing its id for another one.
        key = id(obj)
        if key not in self.ids:
            self.ids[key] = len(self.ids) + 1
            self.keep.append(obj)
        return self.ids[key]

    def value(self, v, heap):
        if v is None or isinstance(v, (bool, int, float, complex, str, bytes)):
            text = repr(v)
            return ["p", text if len(text) <= 80 else text[:77] + "..."]
        if isinstance(v, HIDDEN):
            return ["p", getattr(v, "__name__", type(v).__name__)]
        i = self.ref(v)
        if str(i) not in heap:
            if len(heap) >= MAX_HEAP:
                return ["p", "..."]
            heap[str(i)] = None
            heap[str(i)] = self.entry(v, heap)
        return ["r", i]

    def entry(self, v, heap):
        val = lambda x: self.value(x, heap)
        if isinstance(v, (list, tuple, collections.deque, set, frozenset, bytearray)):
            kind = next(k for k, c in (("list", (list, bytearray)), ("tuple", tuple),
                        ("deque", collections.deque), ("set", (set, frozenset))) if isinstance(v, c))
            items = []
            for x in v:
                if len(items) >= MAX_ITEMS:
                    break
                items.append(val(x))
            return {"t": kind, "n": len(v), "items": items}
        if isinstance(v, dict):
            pairs = []
            for k in list(v)[:MAX_ITEMS]:
                pairs.append([val(k), val(dict.__getitem__(v, k))])
            return {"t": "dict", "n": len(v), "pairs": pairs}
        attrs = dict(getattr(v, "__dict__", {}) or {})
        for cls in type(v).__mro__:
            slots = cls.__dict__.get("__slots__", ())
            for name in (slots,) if isinstance(slots, str) else slots:
                if name not in ("__dict__", "__weakref__"):
                    try:
                        attrs[name] = object.__getattribute__(v, name)
                    except AttributeError:
                        pass
        return {"t": "obj", "cls": type(v).__name__,
                "attrs": [[k, val(x)] for k, x in list(attrs.items())[:MAX_ITEMS]]}

    def snap(self, frame, event, **extra):
        if len(self.steps) >= MAX_STEPS:
            raise StopRun(f"Showing the first {MAX_STEPS} steps. Try a smaller input to see it all.")
        chain, f = [], frame
        while f:
            if f.f_code.co_filename == USER:
                chain.append(f)
            f = f.f_back
        heap, frames = {}, []
        shown = chain if len(chain) <= 24 else chain[:12] + chain[-12:]
        for f in reversed(shown):
            top = f.f_code.co_name == "<module>"
            frames.append({
                "name": "main" if top else f.f_code.co_name.strip("<>"), "line": f.f_lineno,
                "vars": [[k, self.value(v, heap)] for k, v in list(f.f_locals.items())
                         if not k.startswith(("__", ".")) and not isinstance(v, HIDDEN)
                         and k not in self.provided]})
        if "ret" in extra:
            extra["ret"] = self.value(extra["ret"], heap)
        self.steps.append({"line": frame.f_lineno, "event": event, "frames": frames, "heap": heap,
                           "out": self.s.out.size, **extra})

    def __call__(self, frame, event, arg):
        if frame.f_code.co_filename != USER:
            return None
        # A class body is setup, not a step a beginner needs to watch.
        if event == "call" and not frame.f_code.co_flags & 1 and frame.f_code.co_name != "<module>":
            return None
        if event == "line":
            self.last = frame
            self.snap(frame, "line")
        elif event == "return" and frame.f_code.co_name != "<module>":
            self.snap(frame, "return", ret=arg)
        return self


def trace(code, stdin="", support=""):
    error = None
    with Session(stdin) as s:
        t = Tracer(s)
        try:
            ns = namespace(support)
            t.provided = set(ns)
            compiled = compile(code, USER, "exec")
            sys.settrace(t)
            try:
                exec(compiled, ns)
            finally:
                sys.settrace(None)
        except SystemExit:
            pass
        except BaseException as e:
            error = describe(e)
        if t.steps and len(t.steps) < MAX_STEPS:
            heap = {}
            t.steps.append({"line": error["line"] if error else None, "event": "error" if error else "end",
                            "frames": [{"name": "main", "line": None, "vars": [
                                [k, t.value(v, heap)] for k, v in ns.items()
                                if not k.startswith("__") and not isinstance(v, HIDDEN)
                                and k not in t.provided]}],
                            "heap": heap, "out": s.out.size})
    return json.dumps({"steps": t.steps, "output": s.out.text(), "error": error})


def split_assert(source):
    """Turn `assert f(x) == y` into {call, expect}, used to import MBPP."""
    test = ast.parse(source).body[0].test
    if isinstance(test, ast.Compare) and len(test.ops) == 1 and isinstance(test.ops[0], ast.Eq):
        return json.dumps({"call": ast.unparse(test.left), "expect": ast.unparse(test.comparators[0])})
    return json.dumps({"call": ast.unparse(test), "expect": "True"})
