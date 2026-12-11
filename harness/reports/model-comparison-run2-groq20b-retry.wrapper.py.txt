# Side run, outside the repo: same tool, only the Groq pace raised to 65 s so each
# call starts with a fresh 8K tokens/min window. Original rows are untouched.
import sys
H = r"D:\Vit\Academics Sem-5\EDI\Self-Healing AI Ops\harness"
sys.path.insert(0, H)
sys.argv = ["model_comparison.py", "--models", "groq:openai/gpt-oss-20b",
            "--retry-no-answer-from", H + r"\reports\model-comparison-run2.jsonl",
            "--out", H + r"\reports\model-comparison-run2-groq20b-retry.jsonl"]
import model_comparison as m
m.PACE["groq"] = 65.0
sys.exit(m.main())
