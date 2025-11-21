from pathlib import Path
text = Path("client/src/App.tsx").read_text(encoding="utf-8")
line = text.splitlines()[10]
print(line)
print(repr(line))
