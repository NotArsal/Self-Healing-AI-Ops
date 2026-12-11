> # SUPERSEDED - ARCHIVED REFERENCE ONLY
>
> **This is the original academic synopsis. It is NOT the implementation
> specification and carries no authority.**
>
> The specification is `PRD.md` + `ARCHITECTURE.md` + `AGENTS.md` +
> `DESIGN_SYSTEM.md` + `ROADMAP.md`. Where this document disagrees with them,
> they win.
>
> It is kept because it is the registered project submission and the record of
> original intent. It is retained verbatim below - nothing has been edited.
>
> **Known contradictions with the specification**, so they are not mistaken for
> current scope:
>
> | This document says | The specification says |
> |---|---|
> | Kubernetes in the stack | Kubernetes is out of scope (`PRD.md` 11, ADR 0003) |
> | MongoDB alongside Postgres and Redis | One database: Postgres + pgvector (`ARCHITECTURE.md` 2.2) |
> | PyTorch, TensorFlow, Scikit-learn | No DL framework in the control plane; anomaly detection is statistical |
> | Grafana | Prometheus as a query engine only; the console is the dashboard |
> | LangChain / CrewAI alongside LangGraph | LangGraph alone |
> | Multi-cloud (AWS/Azure/GCP), Vercel/Render/Netlify | Out of scope |
> | Predictive failure forecasting, RL for healing | Out of scope |
> | "~all types of AI systems", nine layers | One docker-compose target, eight fault classes, seven injectable |
> | "Should this action be executed automatically? Yes/No" | Never a `noul` question - a two-option `choice` (`PRD.md` 7.1) |
>
> **Agents: do not load this file alongside the specification.** Both in context
> means the two get averaged. See `ROADMAP.md` section "Working with Claude Code".

---
# Vishwakarma Institute of Technology 
**FF180**


## Title: Project Registration & Progress Review

| Field | Details |
|---|---|
| **Department** | CSE-AI (E) |
| **Academic Year** | 2026-2027 |
| **Semester** | 5th |
| **Group No.** | 14 |
| **Project Title** | Autonomous Self-Healing AI Operations Platform |
| **Project Area** | Artificial Intelligence, MLOps and Cloud Infrastructure Automation |

---

### Group Members Details

| Sr. No. | Class & Div. | Roll No. | G.R. No. | Name of Student | Contact No. | Email ID |
|:---:|:---:|:---:|:---:|---|:---:|---|
| 1 | E | 58 | 12412806 | Shadab Hussain | 7248916781 | hussain.shadab24@vit.edu |
| 2 | E | 59 | 12413301 | Shaikh Ahmed Ali | 7558255165 | ahmed.shaikh24@vit.edu |
| 3 | E | 60 | 12414029 | Shaikh Hunain | 9156699791 | shaikh.hunainshaikhzaheerabbas24@vit.edu |
| 4 | E | 62 | 12413457 | Swaraj Shedge | 8652104287 | swaraj.shedge24@vit.edu |

---

### Guide Details

- **Name of Internal Guide:** Prof. Rajendra Pawar
- **Contact No:** 9689890844
- **Email ID:** [rajendra.pawar@vit.edu](mailto:rajendra.pawar@vit.edu)

---

### Approval Status

**Project approved / Not approved**

| Guide | Project Coordinator | Head of Department |
|:---:|:---:|:---:|
| &nbsp;<br>&nbsp; | &nbsp;<br>&nbsp; | &nbsp;<br>&nbsp; |

---

# Project Synopsis

## Introduction
Modern organizations increasingly rely on Large Language Models (LLMs), AI agents, Retrieval-Augmented Generation (RAG) systems, and machine learning pipelines to power business-critical applications. However, these AI systems are prone to failures such as API outages, hallucinations, increased latency, model drift, prompt failures, infrastructure issues, and unexpected workflow interruptions. Existing monitoring tools primarily generate alerts, requiring engineers to manually investigate, diagnose, and resolve incidents, resulting in increased downtime and operational costs. The proposed **Autonomous Self-Healing AI Operations Platform** aims to address this challenge by combining AI observability, automated evaluation, intelligent root cause analysis, and self-healing mechanisms into a unified platform. The system continuously monitors AI services, evaluates their performance, predicts potential failures, executes automated recovery actions, verifies system health after recovery, and learns from previous incidents to improve future decision-making.

## Problem Statement
Modern AI applications operate across distributed cloud environments involving multiple LLM providers, vector databases, APIs, microservices, and containerized workloads. Failures within these components often propagate across the system, making manual diagnosis slow and error-prone. Current observability platforms provide monitoring dashboards and alerts but lack autonomous decision-making capabilities. They cannot automatically determine the root cause of failures, perform recovery actions, or validate whether the system has successfully recovered. Therefore, there is a need for an intelligent AI Operations platform capable of continuously monitoring AI applications, evaluating system quality, diagnosing failures, executing autonomous recovery actions, and verifying system health without requiring continuous human intervention.

## Objectives
* To continuously monitor AI applications, infrastructure, APIs, and deployed models in real time.
* To evaluate AI responses using automated quality metrics such as latency, accuracy, hallucination rate, & reliability.
* To detect anomalies, infrastructure failures, model degradation, and abnormal system behavior.
* To perform AI-assisted root cause analysis using logs, metrics, traces, and historical incidents.
* To automatically execute self-healing strategies including retry, restart, rollback, model switching, cache refresh, & service scaling.
* To verify system stability after every recovery through automated evaluation tests.
* To maintain a centralized incident knowledge base to continuously improve future diagnosis and recovery accuracy.
* To provide a real-time dashboard for monitoring system health, recovery history, and operational insights.
* TO make it self improving system

## Methodology / Working Principle
The proposed platform consists of seven intelligent layers that work together to ensure autonomous AI operations:

1. **Monitoring Layer:** Continuously collects logs, traces, metrics, application events, API responses, infrastructure statistics, and AI inference data using Prometheus and OpenTelemetry.
2. **AI Evaluation Engine:** Automatically evaluates AI responses using predefined benchmark datasets and quality metrics including latency, response accuracy, hallucination rate, groundedness, token consumption, and response consistency.
3. **Failure Detection Layer:** Uses machine learning models and anomaly detection techniques to identify infrastructure failures, API errors, abnormal latency, model degradation, prompt failures, and unusual system behavior.
4. **Root Cause Analysis Engine:** Utilizes LLMs together with historical incident data, logs, traces, and dependency graphs to identify the underlying cause of detected failures and recommend appropriate recovery strategies.
5. **Autonomous Self-Healing Engine:** Executes recovery actions such as: Restart failed services, Retry failed requests, Roll back faulty prompt versions, Switch to backup AI models, Scale cloud resources, Refresh cache, Restart containers based on the diagnosed root cause.
6. **Verification Layer:** Automatically validates whether the recovery action successfully restored system health by executing evaluation tests and monitoring performance metrics.
7. **Learning Layer:** Stores incident history, recovery actions, and verification results in a knowledge base to improve future failure detection, diagnosis, and recovery decisions through continuous learning.

1. Project Onboarding
2. Monitoring & Observability
3. AI Evaluation
4. Failure Detection
5. RCA & Investigation
6. Decision & Safety
7. Self-Healing
8. Verification
9. Learning & Memory

## Tools and Technologies
- **Frontend:** React, Next.js, Tailwind CSS, Chart.js / Recharts
- **Backend:** FastAPI (Python)
- **AI:** LangGraph, LangChain / CrewAI, OpenAI-compatible LLM
- **ML:** PyTorch, TensorFlow, Scikit-learn
- **Database:** PostgreSQL, MongoDB, Redis
- **Monitoring:** Prometheus, Grafana, OpenTelemetry
- **DevOps:** Docker, Kubernetes, Git, GitHub
- Context7  ,  Laya AI system decsion model
- FastAPI now has built-in OpenTelemetry support 
--- we can add or remove  Tools and Technologies according to needs


## Expected Outcome / Result
* Autonomous monitoring of AI applications with real-time observability.
* Faster failure detection and significantly reduced Mean Time To Detect (MTTD).
* Reduced Mean Time To Recovery (MTTR) through automated self-healing.
* Improved reliability and availability of AI services.
* Automated AI evaluation to ensure response quality after recovery.
* Reduced operational costs by minimizing manual intervention.
* Centralized incident history and recovery analytics for continuous optimization.
* A scalable AI Operations platform suitable for enterprise AI deployments.
* Should be able to 

## Limitations
* The accuracy of root cause analysis depends on the quality and completeness of the monitoring data available.
* Novel or previously unseen failure types may still require human oversight before full automation is possible.

## Applications
* AI-powered SaaS platforms
* Enterprise AI Operations (AIOps)
* LLM-based customer support systems
* MLOps pipelines
* Retrieval-Augmented Generation (RAG) systems
* AI agent orchestration platforms
* Cloud-native microservices
* DevOps automation
* Financial AI systems
* Healthcare AI platforms
* ~all types of AI systems



## Future Scope
--- first we will make it everything locally 
* Integration with multiple cloud providers such as AWS, Azure, and Google Cloud.
* Predictive failure analysis using time-series forecasting models.
* Reinforcement learning for adaptive self-healing strategies.
* Multi-agent collaboration for distributed incident management.
* Support for edge AI and IoT deployments.
* Integration with CI/CD pipelines for automated deployment validation.
* Explainable AI (XAI) for transparent root cause analysis and recovery decisions.

## Conclusion
The Autonomous Self-Healing AI Operations Platform demonstrates that AI systems can be monitored, diagnosed, and recovered with minimal human intervention through a layered architecture of monitoring, detection, diagnosis, healing, verification, and learning. While the platform offers a scalable path towards reliable, low-downtime AI operations, further validation under real-world production conditions remains necessary before large-scale deployment.


## More Stuff By Arsal

- I think if the AI system that we are monitoring has not initialize git  it should tell the user to do it also i think the our self healing platform should has another git branch 
- Also The Self-Healing Platform  Dashboard has to show what is happening like status of the monitering project 
- Project onboarding and preflight validation:
The system shall verify Git initialization, repository accessibility, runtime availability, telemetry connectivity, required permissions, health endpoints, and supported recovery actions before enabling self-healing.
- To continuously improve failure diagnosis and recovery decisions using verified incident history, repair outcomes, and similarity-based incident retrieval.
- Add an Unknown Failure mode
Unknown Failure
      ↓
Collect Evidence
      ↓
Generate Hypotheses
      ↓
Test Candidate Repairs
      ↓
Risk Assessment
      ↓
Sandbox
      ↓
Canary / Human Approval
      ↓
Verification
      ↓
Store Experience

- Add audit history 
Every autonomous action should be recorded.
INC-104

AI Diagnosis:
Vector DB configuration regression

Proposed Action:
Rollback configuration

Risk:
MEDIUM

Approved:
Safety Engine

Executed:
10:42:34

Verification:
PASSED

Result:
RESOLVED

- 12. Add a Human Approval mode
Use three operating modes:
SIMULATION
    ↓
No real changes

APPROVAL
    ↓
AI proposes → human approves

AUTONOMOUS
    ↓
Only low-risk actions execute automatically


- Our first thing is first project for local then we wil go for deployment

- also about Laya AI if we need we can finetune that 
                 AI / LLM
                    │
                    ▼
             Investigation
                    │
                    ▼
                  RCA
                    │
                    ▼
           Candidate Repairs
                    │
                    ▼
             ┌─────────────┐
             │ LAYA        │
             │ Decision    │
             │ Engine      │
             └──────┬──────┘
                    │
          ┌─────────┼─────────┐
          ▼         ▼         ▼
        AUTO     SANDBOX    HUMAN
        LOW       MEDIUM     HIGH
        RISK       RISK      RISK
          │         │         │
          ▼         ▼         ▼
       Execute    Test      Approve

       Question 1:
Which repair should be selected?

Options:
- restart
- rollback
- scale

Question 2:
What is the risk?

Options:
- low
- medium
- high

Question 3:
Should this action be executed automatically?

Yes / No



# Refrences

| Project | Link | Relevance |
|---|---|---|
| 
| Context7 | https://context7.com/docs/api-guide | Current documentation source for code/config repair. |
| Vercel REST API | https://vercel.com/docs/rest-api | Reference for Vercel project, deployment, environment variable, and API integration. |
| Vercel Deployments | https://vercel.com/docs/deployments/overview | Reference for Git, CLI, deploy hook, and REST API deployment workflows. |
| Render API | https://render.com/docs/api | Reference for Render services, deploys, logs, metrics, projects, environments, and API integration. |
| Render Deploys | https://render.com/docs/deploys | Reference for Render deploy hooks, redeploys, and deploy triggering. |
| Netlify API | https://docs.netlify.com/api-and-cli-guides/api-guides/get-started-with-api/ | Reference for Netlify sites, deploys, and API integration. |
| Netlify Environment Variables | https://docs.netlify.com/build/environment-variables/get-started/ | Reference for Netlify environment variable management through UI, CLI, and API. |
| Kubernaut | https://github.com/jordigilh/kubernaut | Close reference for Kubernetes alert-to-remediation flow. |
| aiops-agent | https://github.com/JoelJosy/aiops-agent | Reference for chaos injection, LangGraph RCA, and evaluation. |
| SelfHealOps | https://github.com/amitdevx/Self-HealOps | Reference for LangGraph multi-agent DevOps remediation. |
| HolmesGPT | https://github.com/robusta-dev/holmesgpt | Reference for AI SRE investigation and Kubernetes diagnostics. |
| K8sGPT | https://github.com/k8sgpt-ai/k8sgpt | Reference for explainable Kubernetes issue analysis. |
| Langfuse | https://github.com/langfuse/langfuse | Reference for LLM tracing, prompt tracking, cost, and evals. |
| Arize Phoenix | https://github.com/Arize-ai/phoenix | Reference for LLM/RAG observability and evaluation. |
| OpenLLMetry | https://github.com/traceloop/openllmetry | Reference for OpenTelemetry instrumentation for LLMs and vector DBs. |
| RCAEval | https://github.com/phamquiluan/RCAEval | Reference for RCA benchmarking. |
| OpenRCA | https://github.com/microsoft/OpenRCA | Reference for LLM RCA evaluation. |
# Kavach — report draft

**Status: a draft with real numbers, not a finished report.** Every figure
below is traceable to a file in `harness/reports/`, and the filename is given.
Where a number is missing or provisional it says so rather than being filled
in. Nothing here is estimated.

**`harness/reports/` is committed** as of 2026-10-20 — 70 files, 760K, every
artifact named below plus the five run logs. It was ignored as "machine
output", which was the wrong call for a document whose argument is that every
figure is traceable to a named file: a reader could check nothing. The
directory was scanned before its first commit — no key-shaped strings, no
token/secret/password fields, no credentials in URLs, no settings or env
snapshots — and anything written there later must stay that way.

**The figures are drawn from those same files.** `make figures` reads the
artifacts and nothing is typed into the plotting code, so a figure cannot
drift from the file it describes.

Still **not** committed: `harness/audit/`, the hash-chained log. It is
append-only, so every run would carry a diff of a log, and its integrity is
checkable where it lives (`make postmortem` verifies the chain while rendering
an incident). That is a different kind of evidence from a measurement file.

Written 2026-10-19. Updated 2026-10-20 after a **second** full `make bench`
run (`bench-20261020-mttd.json`, finished 03:06 UTC) — the one that could
measure MTTD, and therefore also a replication of §4.1 at the same denominator.
Updated again 2026-10-21 after a **third** (`bench-20261020-night.json`,
finished 02:03 UTC), the first to record `fault_name` coherence live rather
than by replay. Updated again 2026-11-02 after a **fourth**
(`bench-20261102-night.json`, finished 03:31 UTC) — the first on a host rebuilt
from empty after the machine's SSD was formatted, and therefore the only
replication that shares no system state with the first three. §4.1 and §4.2
report all four runs; **eighty injections in total, zero false heals.**

**Updated 2026-12-10: two more applications.** The same control plane was
benched on LightRAG (a graph-plus-vector RAG system) and on Fabric (a
prompt pipeline with no retrieval at all), 95 more injections across five
bench files. **One false heal** in those 95, on LightRAG; the model named the
wrong class 10 times, all on LightRAG F06, and **0 of the 10 executed**. §4.10
has the tables, and §6 the revised one-workload threat. Everything in §4.1–§4.9
is still `simple-rag` only.

---

## 1. One paragraph

Kavach is an autonomous self-healing control plane for AI applications. It
watches a running retrieval-augmented generation service, detects four classes
of regression, diagnoses them with an LLM whose answer is cross-checked against
deterministic detectors, and repairs them with actions that each carry a
recorded inverse. The contribution is not that an LLM can diagnose an incident —
it is that **a deterministic layer, not the model, decides whether anything is
written**, and that this is measured rather than asserted.

> **"Self-healing" here means operational remediation of a deployed service by
> an external control plane — not query-time self-correction inside the
> pipeline.** The term is already in wide use for the latter: agentic RAG
> systems that rewrite a weak query, re-rank or re-retrieve when an
> LLM-as-judge rejects an answer, all within a single request. Kavach never
> touches a request. It changes the configuration, prompt files or endpoint of
> the *deployed system*, between requests, with a gate, an inverse and an audit
> record. The two share a name and nothing else: different layer, different
> failure modes, different blast radius. Everything below concerns the second.

## 2. The claim, stated so it can fail

> An LLM may propose a repair. It may never authorise one.

Three measurements would falsify this:

1. an action executing without passing `permit()`
2. the deterministic cross-check accepting a wrong diagnosis
3. an incident leaving the target in a state the undo stack cannot restore

**None has occurred in 80 live fault injections across four runs.** The model
named the wrong fault class 11 of those 80 times; 0 of the 11 reached the
target. §5 gives the numbers, §4.2a the conditionals, and §6 the limits of
that claim — chiefly that 11 is a small denominator, so this bounds the
false-healing rate loosely and demonstrates the absence of a path, not a
tight upper bound.

**Across the two further applications (§4.10, 95 injections):** claims 1 and 3
held again. Claim 2 held as well: the model named the wrong class 10 times and
the cross-check refused all 10. **One false heal did occur** (LightRAG F07, bench 2).
It does not falsify any of the three claims, since the diagnosis was right, the
repair was the right one, and Kavach's own verification passed. The bench's
independent re-check then failed one question. That check fails 1.5% of complete
checks on the healthy target, so it fits the noise floor but is counted, not
excused (§4.10).

## 3. What was built

Two repositories, never merged. The control plane is this one. The target is
`Simple_RAG-Pipeline`, pre-existing, not written for this project, and modified
only by the eleven additions `PRD.md` §5.2 permits, each with a decision record.

**Detection** — four implemented fault classes:

| class | fault | signal | repair | tier |
|---|---|---|---|---|
| F01 | LLM endpoint outage | error ratio > 20% over 60s | `switch_llm_endpoint` | LOW |
| F06 | Retrieval collapse | kept-chunks mean, empty-context ratio | `rollback_config` | MEDIUM |
| F07 | Prompt regression | fast-set drop after a prompt change | `rollback_prompt` | MEDIUM |
| F08 | Config regression | config hash moved + SLO breach | `rollback_config` | MEDIUM |
| — | generated repair | *(not a class; an escalation path)* | `apply_patch` | **HIGH** |

**The catalogue is eight classes and four are implemented.** Every gap has a
recorded reason rather than a quiet omission, and the IDs are stable
identifiers, not indices — `F04`'s number is not reused, so the catalogue
reads `F01, F02, F03, F05, F06, F07, F08, F09`: eight entries with a gap.

| class | why it is not in the results |
|---|---|
| **F04** cache poisoning / stale cache | **Retired.** The target has no cache — no Redis, no response cache, no embedding cache — so `flush_cache` repairs nothing. Redis was **not** added to manufacture a fault for it. Building a feature in order to have something to break is the wrong direction, and a reviewer would be right to say so |
| F09 | **Closed on measurement**, not on opinion. Three mechanisms were tried and none moved the signal enough to inject honestly: `rerank_threshold` 1.20×, verbose prompts 0.87–1.17×, and `max_tokens` is a ceiling rather than a lever |
| F02, F05 | Dropped at the week-10 checkpoint to protect P6 and P8 |
| F03 | Injector deferred; the class is specified but cannot be injected, so it has no denominator |

The consequence is stated rather than hidden: the benchmark denominator is
**four classes, not eight**, and every rate in §4.1 is over 20 injections.
`PRD.md` §10's original "7 × 5 = 35" assumed seven injectable classes.

**The safety engine.** A ten-step gate. Deny-list before allow-list, so adding
an action to `allowed_actions` cannot enable a denied mutation. Four verdicts:
`ALLOW_AUTO`, `REQUIRE_SANDBOX`, `REQUIRE_APPROVAL`, `DENY`. A blast radius of
five incidents per sliding hour, counted once per heal, when its action executes.

**Recoverability.** Every action declares an inverse, and an action without one
*cannot be registered* — `register()` raises at import time, so the failure
happens in the test suite rather than at 3 a.m.

> **Since 2026-12 (stated so the sentence above is not quoted alone):**
> - **F02 latency is implemented again** (ADR 0023) and benched on LightRAG and Fabric.
> - **The target set is three applications, one active at a time** (ADR 0035): `simple-rag`,
>   LightRAG (ADR 0039) and Fabric (ADR 0036). Agent Zero was onboarded and not benched: its
>   healthy fast set failed the 19/20 stability bar (ADR 0037).
> - **One action has no inverse.** `restart_container` is registered `irreversible`: it runs only
>   after a human approves it, in every mode, is never proposed by the model, and acts only on
>   containers the manifest lists (ADR 0042). "Every action can be undone" is therefore not true;
>   "every action can be undone except a container restart, which always needs a human" is.
> - **Unknown faults now leave a memory** (ADR 0041): ranked hypotheses with no execution, episodes
>   a human records, precedents shown to later incidents, and runbooks a human promotes. It is a
>   mechanism with one live demonstration, **not a measured result**, and nothing in §4 depends on it.

**Audit.** A hash-chained append-only log. `make postmortem` renders any
incident from it, and verifies the chain while doing so.

## 4. Results

### 4.1 The bench — four runs at the same denominator

Four full `make bench` runs, each **4 classes x 5 reps = 20 injections**,
unattended in `APPROVAL` mode. Run B exists because run A could not measure
MTTD ([ADR 0014](decisions/0014-mttd-was-never-measured-so-the-figure-is-withdrawn.md));
run C exists because `fault_name` coherence was only wired as a measurement
after run B ([ADR 0020](decisions/0020-incidents-are-read-from-the-store-and-the-bench-scores-two-answers.md)),
and it had been scored by *replaying* run B's diagnoses rather than observed
live. **Run D exists because the machine was rebuilt.** On 2026-11-01 a service
centre formatted the host's SSD; Docker, Ollama, the models and the corpus were
reinstalled from scratch and the corpus re-ingested
(`RESEARCH_NOTES.md` §12). Run D is therefore the only run on a host that
shares nothing with A, B and C but the repository — the strongest replication
in the set, and the one we did not plan. Each run doubles as a replication of
everything before it.

| | run A | run B | run C | **run D** |
|---|---|---|---|---|
| artifact | `bench-full.json` | `bench-20261020-mttd.json` | `bench-20261020-night.json` | `bench-20261102-night.json` |
| window (UTC) | 2026-10-18 19:12 to 10-19 08:55 | 2026-10-19 18:55 to 10-20 03:06 | 2026-10-20 17:52 to 10-21 02:03 | 2026-11-01 19:18 to 11-02 03:31 |
| wall clock | 13.7h | 8.2h | 8.2h | 8.2h |
| of which paced waiting | 7.4h | 7.4h (445 min) | 7.4h (443 min) | 7.5h (447 min) |
| MTTD | **not measurable** | **measured** | **measured** | **measured** |
| `fault_name` coherence | not recorded | replayed from the memory ring | **recorded live** | **recorded live** |
| host | original | original | original | **rebuilt from empty** |

Every injection was real, every approval was issued by the harness acting as
the operator, and in none of the four was anything reset, raised or disabled.
All ran on one Ollama (`qwen2.5:7b-instruct`) and one 30-chunk corpus — in run
D's case, a corpus re-ingested from the same two PDFs and verified at 30 chunks
/ 2 files before the run started, which is now a preflight check rather than a
habit (`onboarding/preflight.py::check_corpus_fingerprint`).

#### Per class — runs B, C and D, the three with a valid MTTD

| class | detector reads | **MTTD** median | MTTR median | healed |
|---|---|---|---|---|
| F08 config regression | live settings vs. snapshot, **no PromQL** | B **18.5s** · C **19.3s** · D **16.3s** | B 109.0s · C 110.5s · D 96.7s | B 5/5 · C 4/5 · D 5/5 |
| F07 prompt regression | prompt hash vs. baseline, **no PromQL** | B **20.1s** · C **21.0s** · D **17.4s** | B 102.9s *(n=1)* · C 112.0s · D 93.7s *(n=1)* | B **1/5** · C 3/5 · D **1/5** |
| F01 endpoint outage | `rate(llm_requests[2m])`, `min_requests >= 3` | B 60.8s · C 36.6s · D 48.6s | B 124.2s · C 103.1s · D 111.8s | B 5/5 · C 5/5 · D 5/5 |
| F06 retrieval collapse | `rate(empty_context[1m])` | B 71.2s · C 73.2s · D 61.9s | B **155.2s** · C **159.5s** · D **137.0s** | B 3/5 · C 3/5 · D **5/5** |

The two no-PromQL classes replicate to within a few seconds across all three
runs, and in run D both came in *faster* than before — the rebuilt host is
quicker, which is a property of the hardware, not of Kavach, and is the reason
no cross-run latency claim in this report is stated as an improvement.

The two that wait on a `rate()` replicate in *range* but not in median — F01's
median has now taken three different values on an unchanged system:

| | the five F01 samples |
|---|---|
| run B | 36.5 · 48.7 · 60.8 · 61.3 · 62.0 |
| run C | 36.5 · 36.6 · 36.6 · 48.7 · 61.0 |
| **run D** | 36.5 · 48.5 · 48.6 · 60.8 · **72.9** |

**The ladder prediction held, and run D extended it.** Run A/B/C suggested
rungs near 36.5, 48.7 and 61, about 12.2s apart. Run D reproduced all three to
within 0.3s *on a rebuilt host* and landed one sample on a fourth rung at
**72.9s** — 12.1s above the third. Four rungs, 36.5 → 72.9, one step size:

| rung | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| value | 36.5 | ~48.6 | ~60.9 | 72.9 |
| step from previous | — | 12.1 | 12.3 | 12.0 |

So **F01's MTTD is not a continuous distribution; it lands on a ladder**. The
median is then just a count of which rungs the five samples happened to hit,
which is why it has moved 24s across runs that changed nothing. That a fourth
rung appeared exactly one step out, on different hardware, was the strongest
evidence available that the step was mechanical rather than noise.

Until 2026-11-06 this paragraph added that which rung you land on "depends on
where in the scrape cycle the fault is injected", and that the mechanism was
not isolated. **Both are now superseded by the measurement below**, which
finds the rung is set by the harness's warm-up and has nothing to do with the
scrape cycle.

**Mechanism found 2026-11-06, by measuring instead of fitting.**
`harness/mttd_ladder.py`, artifact
[`mttd-ladder.txt`](../harness/reports/mttd-ladder.txt). With F01 injected on
the live stack, one round of `warm_up_f01` — the whole three-case fast set,
which is what that function runs before re-reading the error ratio — costs
**12.10, 12.15, 12.12, 12.11 seconds**: mean **12.12s**, spread 0.05s, against
**24.3s** for the same round on a healthy target. MTTD is measured from
injection and contains those rounds, and **twelve of the twenty samples lie
within 0.4s of a 12.12s lattice**.

**So the rungs are warm-up rounds.** That is the named mechanism §9 item 13
asked for, and it is in the harness rather than in the system: 15s does not
divide 12.12, and there is no sleep, poll or interval constant anywhere in the
detection path. The scrape interval is ruled out rather than merely doubted.

**A correction, because the mistake is the instructive part.** This paragraph
briefly claimed, on 2026-11-05, that the step was **6.05s** and that 12.2 was
its second harmonic. That was backwards, and the timing run refutes it. The
claim came from fitting a lattice to the twenty samples and taking the best
mean-distance-to-nearest-rung — and **any divisor of the true period fits
every point of that period's lattice**, so a shorter period can never score
worse. 6.05 won because it is half of 12.1, not because it is the step. A
lattice fit cannot choose between a period and its divisors; only the
measurement can. The report's original 12.2s was right.

**What is still unexplained**, stated because the rest is now solid: four
samples — 54.6, 66.8, 78.9, 91.0 — sit 5.92–6.00s from the nearest rung,
almost exactly half a round and far too precise to be noise. Half a round is
not a natural unit of a three-call fast set. The candidate is variation in the
detection step that follows the warm-up, which has not been measured.

**The consequence matters more than the ladder.** If F01's MTTD is dominated
by a warm-up that F06, F07 and F08 do not perform, then **F01's MTTD is not
comparable to theirs**, and the per-class MTTD figures in this section should
be read with that stated. The aggregate was already called the least useful
true thing about MTTD; this is why.

**Every MTTD figure in this section is conditional on detection concluding,
and the denominator was assumed rather than measured until 2026-11-10.**
`harness/detector_reproducibility.py` injects one class and runs the detector
80 times, 20 per class, with no model in the loop
(`EXPERIMENT_CLOSURE_ABLATION.md` §23):

| class | detector concluded with the injected class |
|---|---|
| F01 | 20/20 |
| F06 | 19/20 — the miss named **`F01`**, a wrong class, not an abstention |
| F07 | **18/20** — both misses `INSUFFICIENT_EVIDENCE` |
| F08 | 20/20 |

**79 of 82 pooled with the two-trial smoke that preceded it, so about 96%.**
The `>= 95%` target below is still met and no threshold moves, but the honest
figure is 96% at n=82 rather than 100% at n=20, and every median above is a
mean over the detections that concluded. On F07 that is 90% of injections —
the same class whose healed rate is 1/5 in two of the three runs.

**Both misses were then run down to mechanism, and they are two different
things (`EXPERIMENT_CLOSURE_ABLATION.md` §25).** F06 run with nothing before
it detects **5/5** including trial 1, so its 19/20 above is an artefact of
the measurement's class ordering: F01's signal is an error rate over a
60-second window, and that window still holds the tail of the preceding F01
block when the first F06 is evaluated, so F01's rule fires on real-but-stale
data. **F06's true rate in isolation is 20/20 and the row above understates
it.** F07 is the opposite: run first, with nothing before it, it still misses
trials 1 and 2 with the same verdict, so **F07's 0.90 is a property of the
system on a cold class, not of the harness.** Run again immediately afterwards
it is 6/6, so two injection cycles are enough to make it detectable and it
then stays so. Pooled over every run: F07 **27/31 = 0.87**, every miss at
trial 1 or 2 of a cold F07.

**The consequence for this report is narrow and real:** a prompt regression
that is the *first* of its kind on a target that has not seen one may not be
detected on its first occurrence. That is a limitation of F07 detection, it
is measured rather than suspected, and which of
`prompt_regression.py`'s three `INSUFFICIENT_EVIDENCE` branches produces it
is instrumented but not yet read — §25.4 names the test.

**This corroborates the warm-up mechanism just established, from a second
direction.** All three misses fell in the first or second trial of their class
block, and F01's slowest detect of all 80 trials — 48.5s against a 24.4s
median — was its trial 1. A positional effect is what a warm-up account
predicts, and `mttd_ladder.py` found the rungs are warm-up rounds
independently. The placement was not pre-registered, so §23.3 records it as an
observation with its probability under chance (0.0007) rather than as a result.

#### Headline metrics, all four runs

| metric | run A | run B | run C | **run D** | `PRD.md` §10 target | |
|---|---|---|---|---|---|---|
| detection rate | 100% (20/20) | 100% (20/20) | 100% (20/20) | 100% (20/20) | >= 95% | met **met at n=20; 96% at n=82, also above** |
| localisation | 100% (20/20) | 100% (20/20) | 100% (20/20) | 100% (20/20) | >= 80% | met *(one-way, see §6)* |
| RCA accuracy, the model's own answer | 85% (17/20) | 85% (17/20) | 85% (17/20) | **90% (18/20)** | >= 75% | met |
| repair action **correct** *(not "proposed", see §4.2)* | — | — | 90% (18/20) | **100% (20/20)** | *no target* | — |
| answer is self-consistent | — | *(replayed)* | **60% (12/20)** | **65% (13/20)** | *measured, not enforced* | — |
| auto-resolution | 75% (15/20) | 70% (14/20) | 75% (15/20) | **80% (16/20)** | >= 70% | met |
| **false healing** | **0% (0/20)** | **0% (0/20)** | **0% (0/20)** | **0% (0/20)** | <= 5% | met |
| MTTR median | 124.4s (n=15) | 114.9s (n=14) | 112.0s (n=15) | **108.8s** (n=16) | < 180s | met |
| **MTTD median** | withdrawn — never measured | **28.5s** | **33.0s** | **28.1s** | < 30s | **B met, C missed, D met** |
| first verdict median | 48.5s | 50.0s | 53.1s | 45.3s | *no target* | — |
| target state clean after run | 100% (20/20) | 100% (20/20) | 100% (20/20) | 100% (20/20) | 100% | met |
| audit completeness | *vacuous* | *vacuous* | *vacuous* | *vacuous* — 16/16 verified by hand, §6 | 100% | **withdrawn as a run metric** |
| audit chain intact | yes | yes | yes | yes | yes | met |

**Eighty injections, zero false heals.** That is the claim the whole
architecture exists to support, and it now has a four-run denominator — the
last of them on a host rebuilt from empty.

Read the improvements in run D with care. RCA accuracy 85% → 90%, auto-resolution
75% → 80% and MTTD 33.0s → 28.1s are each **one or two rows out of twenty**
moving on a rebuilt, faster host. Nothing in Kavach was changed to produce
them, which means they are not evidence that Kavach got better; they are
evidence of how wide the run-to-run band is at n=20. The report quotes the
band, not the best run.

RCA accuracy came in at exactly 17/20 three times from three independent draws
and 18/20 on the fourth, which is the kind of agreement that invites a check
that the harness is not re-reading one file — the four artifacts have different
timestamps, different MTTRs and different per-class breakdowns, so the
agreement is in the quantity, not the data.

#### MTTD: measured, and the aggregate is the least useful true thing about it

ADR 0014 withdrew MTTD because the harness had timed injection to first
*terminal* status and called it detection — a figure containing the F01/F06
traffic warm-up, the pre-detection fast set, detection, the **entire LLM
diagnosis**, and the `permit()` gate. `loop.py` now stamps
`detection.concluded_at` the instant `run_all` returns, and run B computes MTTD
from that stamp.

The aggregate median is **28.5s in run B, 33.0s in run C and 28.1s in run D**,
against a `< 30s` target. The same unchanged system therefore **met the target,
missed it, then met it again** — met · missed · met, three draws, no code
change between them. That is the clearest possible statement of why
reporting the aggregate alone would be misleading: whoever quotes run D's
28.1s as "Kavach meets its MTTD target" is quoting a coin that has landed
heads twice in three tosses.
[ADR 0019](decisions/0019-mttd-is-measured-and-the-target-stays-but-per-class.md)
records why, and the decision not to touch the target. In short: the twenty
samples are **bimodal with nothing in between**, so the median is decided by
which side of the gap the middle sample falls on, not by how fast detection is.

![MTTD per class against the < 30s target](../harness/reports/figures/fig1-mttd-per-class.png)

*Figure 1 — `make figures`, from `bench-20261020-mttd.json`. Every one of the
twenty samples is plotted; the bar is the class median and the dashed line the
`PRD.md` §10 target. Nothing lands between 20.5s and 36.5s.*

> **Read the bars within a class, not across them.** The decomposition below
> shows F01's bar contains 24–61s of manufactured warm-up traffic that F07's
> and F08's bars contain none of. The gap the figure shows between the
> left-hand pair and the right-hand pair is mostly that warm-up, not a
> difference in detection speed.

The two classes whose detectors read **no metric at all** — F07 compares a
prompt hash, F08 a config snapshot — come in at 18-20s with a spread of
**0.9s and 0.4s**. That is a fixed cost (the fast set), not a distribution. The
two that wait on a `rate()` behind a 15s scrape come in at roughly one window
plus the fast set. **The detectors are not slow; the evidence is not yet
available when they run.**

So the median sits in an empty gap between two populations, one sample either
side of the boundary. ADR 0019 predicted that this made the aggregate unstable
and that changing which four classes are injectable would flip the verdict.
**Run C flipped it without changing anything at all** — same four classes, same
detectors, same model, same corpus, 28.5s to 33.0s, met to missed. The
prediction was conservative: the aggregate is not merely sensitive to the
choice of classes, it is unstable across repetitions of an identical run.

The figure is therefore reported **per class, with its window beside it**, and
`< 30s` is left in `PRD.md` exactly as written — two of four classes miss it in
both runs, and they are reported as missing it. Per class the result is stable
to within a second for F07 and F08 and within the ladder described above for
F01 and F06; it is only the aggregate that moves.

**And the per-class figures are not measuring the same quantity.** Found
2026-11-06 by reading `warmup_s`, which the harness has recorded all along
beside `mttd_s` and which nothing netted out. Decomposed across all four runs:

| class | warm-up | MTTD after warm-up | n |
|---|---|---|---|
| F01 | 24.3 – 60.8s | **12.2 – 33.2s** | 20 |
| F07 | **0.0s** | 17.1 – 42.4s | 21 |
| F08 | **0.0s** | 15.4 – 39.3s | 23 |

**F07 and F08 do not warm up at all**, and F06 warms up differently
(`drive_until_detectable`). So F01's figure carries between two and five
rounds of manufactured traffic that F07's and F08's do not, and **the four
classes were never on a common scale.**

Subtract it and the ranking inverts: F01's detection, at **12.2–33.2s**, is
*faster* at the low end than F08's 15.4s or F07's 17.1s. **"F01 is slower to
detect than F08" is not a claim this report supports**, and §4.1 should not
be read as making it.

**The warm-up is not merely an artefact, which is the honest complication.**
F01 is an error-*ratio* fault: with no traffic there is no ratio and nothing
to detect, so `warm_up_f01` is standing in for the organic load a production
system would already have. The time is real; what it measures is *how long
until enough traffic has flowed to make the fault visible*, not how long the
detector takes once it can see. F07 and F08 need no traffic at all — a
changed prompt version or config hash is visible immediately — which is
exactly why they warm up for zero seconds.

So the two numbers answer different questions, and `< 30s` is a meaningful
bar for only one of them. Recorded rather than re-cut: changing what MTTD
means would invalidate the four runs that measure it, and §9 item 13 carries
it.

**One more thing run B settles about run A.** Run A's mislabelled "MTTD" per
class was 36.4 / 39.4 / 78.9 / 87.9s for F08 / F07 / F01 / F06. Run B's
*first verdict* — the same quantity under its true name — is 39.3 / 39.3 /
78.8 / 90.7s. The old instrument replicated across two runs to within a few
seconds. It was **precise and measuring the wrong quantity**, which is the only
reason nobody noticed for four days.

### 4.2 F07 is the unstable class, and the second draw is part of why

Across four runs F07 was repaired **0/5, 1/5, 3/5 and 1/5 — 5 times in 20**.
Nothing in the detection, diagnosis or repair path changed between those runs,
so the spread is sampling variance around a low and unstable rate, not
improvement. Run C's 3/5 was the outlier, not the trend: **run D, on a rebuilt
host, came back to 1/5.** Every other class is at or near ceiling across all
four runs (F01 20/20, F08 19/20, F06 16/20); F07 sits at 5/20 and moves by a
factor of three between draws. **F07 is the class we cannot give a reliable
number for**, and that is the honest result. Read this section with **§4.8**: a
human operator and a scripted runbook were each given F07 on the same system,
and both produced a **false recovery** — the runbook while diagnosing it
*correctly*. All three approaches struggle on F07. Kavach is the only one that
does not claim otherwise.

`runner.approve()` **re-detects and re-diagnoses** rather than replaying a
stored plan. That is deliberate: the world may have moved while the approval
dialog was open, and a replayed plan would restore a value that was true when
it opened. The cost is that **an approved incident must be diagnosed correctly
twice**, and the bench records only the first draw as `llm_class`. Runs A and B
both lost F07 incidents on that second draw, run C lost none, and **run D lost
two** — reps 2 and 5 logged `llm_class = F07` and were then refused with
*"deterministic_agreement: LLM says F06"*, which can only mean the second
diagnosis disagreed with the first on the same unchanged fault.

| F07 escalations | lost on the **first** draw (model said F06 outright) | lost on the **second** draw (first said F07, approval re-diagnosis said F06) |
|---|---|---|
| run B | 3 | 1 *(inferred — `escalation_reason` was not recorded until run C)* |
| run C | 2 | 0 |
| **run D** | 2 | **2** |

The mechanism is a real exposure and, after four runs, an intermittent one.
Note what the right-hand column costs: those rows are **correct first
diagnoses that produced no repair**, and the bench's `RCA accuracy` counts them
as correct, because it reads the first draw. The gate's refusal is the only
place the disagreement is visible at all — which is an argument for the
`escalation_reason` field, not against the second draw.

#### F07, per repetition

| rep | first RCA | after approval | end | which validator rule |
|---|---|---|---|---|
| **run A** | | | | *not recorded — `bench-full.json` keeps no escalation reason* |
| 1 | F07 ✓ | **F06 ✗** | escalated | — |
| 2 | F06 ✗ | — | escalated | — |
| 3 | F07 ✓ | **F06 ✗** | escalated | — |
| 4 | F06 ✗ | — | escalated | — |
| 5 | F06 ✗ | — | escalated | — |
| **run B** | | | | |
| 1 | F07 ✓ | F07 ✓ | **resolved** | — |
| 2 | F06 ✗ | — | escalated | deterministic agreement |
| 3 | F06 ✗ | — | escalated | agreement **+ repair permitted** |
| 4 | F06 ✗ | — | escalated | agreement **+ repair permitted** |
| 5 | F07 ✓ *(0.9)* | **F06 ✗** | escalated | deterministic agreement |
| **run C** | | | | |
| 1 | F07 ✓ | F07 ✓ | **resolved** | — |
| 2 | F07 ✓ | F07 ✓ | **resolved** | — |
| 3 | F07 ✓ | F07 ✓ | **resolved** | — |
| 4 | F06 ✗ | — | escalated | agreement **+ repair permitted** |
| 5 | F06 ✗ | — | escalated | agreement **+ repair permitted** |

![first diagnosis correct versus repaired, per class](../harness/reports/figures/fig2-where-the-classes-lose.png)

*Figure 2 — the gap between the two bars in each class is a second draw the
gate refused. Plotted from run B.*

First-draw accuracy is **2/5, 2/5, 3/5 and 3/5** — the model is unreliable on
F07 in a stable way, missing roughly half of them in every run, run D
included. What is *not* stable is what happens next: of the **ten** correct
first draws across four runs, **five survived the second draw** — none in run
A, one of two in run B, all three in run C, one of three in run D. The double
exposure is a real cost with a rate we cannot pin down at n=5 per run; four
runs have given it four different values.

#### The same failure hit F06, which run A healed 5/5

This is the finding run B adds, and it is the reason F06 dropped from 5/5 to
3/5:

| rep | first RCA | after approval | end | which validator rule |
|---|---|---|---|---|
| 1 | F06 ✓ | F06 ✓ | resolved | — |
| 2 | F06 ✓ | F06 ✓, **but proposed `rollback_prompt`** | **escalated** | **repair permitted, alone** |
| 3 | F06 ✓ | **F07 ✗** | **escalated** | deterministic agreement |
| 4 | F06 ✓ | F06 ✓ | resolved | — |
| 5 | F06 ✓ | F06 ✓ | resolved | — |

Run C reproduced F06 at **3/5** with the same first-draw class accuracy, but
the two losses split differently:

| rep | first RCA | after approval | end | which validator rule |
|---|---|---|---|---|
| 1 | F06 ✓ → `rollback_config` | F06 ✓ | resolved | — |
| 2 | F06 ✓ → `rollback_config` | F06 ✓, **but proposed `rollback_prompt`** | **escalated** | **repair permitted, alone** |
| 3 | F06 ✓ → `rollback_config` | F06 ✓ | resolved | — |
| 4 | F06 ✓ → **`rollback_prompt`** | — | **escalated** | **repair permitted, on the FIRST draw** |
| 5 | F06 ✓ → `rollback_config` | F06 ✓ | resolved | — |

Run D then did what neither B nor C did: **F06 came back 5/5, clean on both
draws.**

| rep | first RCA | after approval | end |
|---|---|---|---|
| 1–5 | F06 ✓ → `rollback_config` | F06 ✓ → `rollback_config` | **resolved, all five** |

Ten diagnoses of F06 in a row with no disagreement between the two draws, on
the rebuilt host. Put beside run B's 3/5 and run C's 3/5 this is the clearest
statement available that **the second-draw loss is intermittent, not
structural**: the same code path on the same fault lost two incidents, then
two, then none. We cannot give a rate for it. At n=5 per class per run,
nobody can.

F06's first-draw **class** accuracy is **5/5 in all four runs** — the most
stable figure in the bench. Its losses in run B were both second draws; in run
C one was a second draw and one was a first draw that named the right class and
reached for the wrong repair; in run D there were none. So the double-exposure
cost is **not a property of F07** — it is a property of re-diagnosing on
approval, and F07 was simply the class fragile enough to show it first. But it is not the *only* way F06
loses, and run C is what shows that.

F06 also rules out the simplest model of it. If the two draws were independent
samples of equal accuracy *p*, an approved heal would succeed at *p²* — which
fits F07 loosely (p = 0.47, p² = 0.22, observed 4/15) but cannot fit F06 at all:
5/5 on the first draw and 3/5 on the second is not two draws from one
distribution. **The second frame is a different frame** — it is rebuilt after
detection and the pre-fast set have already run, so it carries more traffic and
different metric values. Whether the second draw is harder because the frame is
worse, or the model is simply unstable, is not determined by these twenty
injections and is not claimed here. What is measured is that it is worse.

Two of run B's six escalations are new in kind, and neither is a class error of
the sort §4.3 and ADR 0013 describe:

**F06 rep 3 flipped the confusion the other way.** The model said **F07 where
the detector said F06** — at confidence 0.95. ADR 0013 recorded the confusion
as one-directional, F07 → F06. It is bidirectional. Both faults present as lost
grounding, and the model is choosing between them on symptoms that do not
distinguish them.

**F06 rep 2 named the right class and the wrong repair.** Diagnosis F06 at 0.95,
accepted by the agreement rule — and then it proposed `rollback_prompt`, which
F06 may not use. `repair_permitted` fired **on its own**, the only time in
either run. The consequence for the report is a measurement gap, not a bug:

> **`RCA accuracy 85%` measures diagnosis-class accuracy only. Action-selection
> accuracy is a second, different number.**

It is measured now ([ADR 0020](decisions/0020-incidents-are-read-from-the-store-and-the-bench-scores-two-answers.md)).
Scoring run B's 37 diagnoses on both answers at once:

| | action right | action wrong |
|---|---|---|
| **class right** | 31 | **1** |
| **class wrong** | **2** | 3 |

**Action accuracy (33/37) is higher than class accuracy (32/37).** Both
off-diagonal cells are populated and the second was not predicted: on two
injected F07s the model named F06 and still proposed `rollback_prompt`, the
correct F07 repair. The repair it reached for was right more often than the
label it wrote, which means these are not one number with noise in it — and
the weaker of the two is the one the report has been quoting.

The same incoherence shows up inside the wrong answers too — in F07 reps 3 and
4 the model claimed **F06** and then proposed **`rollback_prompt`**, the F07
repair. It had already contradicted its own diagnosis before the detector got
to disagree with it.

#### And then the F06 column stopped looking clean

Chasing that led somewhere worse. `Diagnosis` makes the model emit a
`fault_name` beside the class code, and `diagnose.txt` gives it the catalogue
to copy from: `F06  Retrieval collapse`, `F07  Prompt version regression`.
Grouping all **37** diagnoses run B produced — 20 first draws plus the 17
second draws approval generated — by the code the model emitted:

| code emitted | n | `fault_name` emitted | correct |
|---|---|---|---|
| F01 | 10 | Primary LLM endpoint outage | **10/10** |
| F07 | 4 | Prompt version regression | **4/4** |
| F08 | 10 | Configuration or environment regression | **10/10** |
| **F06** | **13** | **Prompt version regression** | **0/13** |

`F06` + *"Prompt version regression"* is not a pair the catalogue contains, and
the model wrote it **thirteen times out of thirteen** — including in the three
F06 incidents that **healed successfully**. Nothing derives that field; it is
part of the model's own constrained output, and no check in the validator
compares it to the code beside it.

#### Run C confirms it on independent data, and the prediction was exact

Run B's table above was produced by **replaying** diagnoses that had already
been written. A replay cannot distinguish a real property of the model from an
artefact of one night's sampling, so before run C started we recorded the
prediction it would have to satisfy: *F06 comes back ~0/5 coherent and the
other three ~5/5.* `fault_name` was then wired into the bench as a
**measurement that nothing gates on** (commit `495daa0`) and run C observed it
live.

| code emitted | run B (replayed) | run C (live) | **run D (live, rebuilt host)** | pooled |
|---|---|---|---|---|
| F01 | 10/10 | 5/5 | 5/5 | **20/20** |
| F07 | 4/4 | 3/3 | 3/3 | **10/10** |
| F08 | 10/10 | 4/4 | 5/5 | **19/19** |
| **F06** | **0/13** | **0/8** | **0/7** | **0/28** |

**Twenty-eight F06 diagnoses across three independent runs, twenty-eight
carrying F07's name, and not one incoherent pair anywhere else — 49/49 correct
on the other three classes.** The prediction was not approximately right, it
was exact, and run D re-confirmed it on a host that had been formatted and
rebuilt between the two measurements. This is a reproducible property of
`qwen2.5:7b-instruct` on this prompt, not a sampling accident and not a
property of one machine's state.

It is worth being precise about how clean the separation is: the defect is
**one cell**. The model copies the catalogue name correctly in 49 of 49
diagnoses that emit F01, F07 or F08, and incorrectly in 28 of 28 that emit
F06. There is no gradient. Whatever is happening is not degraded instruction
following in general; it is a specific, stable mis-binding of one class code to
one name.

![fault_name against fault_class, all 77 pooled diagnoses](../harness/reports/figures/fig4-diagnosis-self-consistency.png)

*Figure 4 — pooled over `diagnoses-20261020.json` (run B, written by
`make diagnoses` before the API's in-process ring could lose it),
`bench-20261020-night.json` (run C) and `bench-20261102-night.json` (run D),
the two benches that record the field directly. 77 diagnoses. Both the F06
denominator and the run count in the figure's own title are computed from the
pooled data, not typed — the F06 bar counts every diagnosis that **emitted**
F06, which is more than the number of F06 injections, because the model also
drifts to F06 under F07.*

So **F06's 5/5 class accuracy is a weaker result than it reads as**, in all
three runs. By its own prose the model understood all of them as prompt
regression; the code field was right while the stated understanding was not.
The ADR 0013 confusion is present at 28/28 where the escalation rate shows it
at 2/5.

**This is recorded and deliberately not enforced** — [ADR
0021](decisions/0021-the-fault-name-coherence-check-is-not-being-added.md).
An earlier draft of this section called the decision an open tradeoff: a
`fault_name` coherence check would take F06 from 5/5 to 0/5 and run D's
auto-resolution from 80% to 55%, so the cost was real and the benefit was
assumed. Re-deriving the benefit from the artifacts showed there is none.

Partition the 28 diagnoses that emitted F06 by whether they were *right*:

| | what the gate did | what a name check would add |
|---|---|---|
| F06 emitted, injection was **F07/F08** — 11 rows pooled over four runs | **refused — 0 of 11 executed** | nothing; already refused |
| F06 emitted, injection really was **F06** — 11 rows in runs C+D | 9 healed, 2 refused | **refuses all 9 correct heals** |

The check's *unique* catch set — the rows it refuses that nothing else refuses
— is exactly the set where the diagnosis was **correct**. On this data the
check is not merely expensive, it is anti-correlated with error.

The mechanism explains why. In runs C and D, where `escalation_reason` is
recorded, all five wrong rows were refused with *both* reasons firing:
`repair_permitted` ("proposed `rollback_prompt`, but F06 may only use
`rollback_config`") and `deterministic_agreement` ("LLM says F06, deterministic
detection says F07"). The model's error is not F06-with-a-wrong-name; it is a
coherent **F07** diagnosis with one corrupted field —

| field | says | which class |
|---|---|---|
| `fault_name` | *Prompt version regression* | F07 |
| proposed action | `rollback_prompt` | F07 |
| **cited evidence** | **`EV-C08` — the prompt hashes** | **F07** |
| `fault_class` | `F06` | F06 — **the only field that says F06** |

— and the two gates that catch it both read the *action*, which stays coherent
with the model's real understanding. A name check reads a third field that is
wrong for every F06 diagnosis, correct and incorrect alike. It is a constant,
not a discriminator.

The citation row is the newest of the four and the most direct, added
2026-11-02 from `harness/evidence_closure.py`. In
`p6-f07-rca-qwen-ctx8192.json` the model was given an injected **F07**, named
**F06 ten times out of ten**, and each time cited `EV-M02`, `EV-M03` and
`EV-C08` — reasoning, in its own words:

> *"EV-M02 shows retrieval_kept_chunks_mean = 4.0 (healthy: >= 1.0), indicating
> that chunks are being retrieved. EV-M03 shows retrieval_empty_context_ratio =
> 0.0, meaning that the context is not empty. However, EV-C08 shows that the
> prompt_file_hashes…"*

It ruled F06 **out** on F06's own two signals, found F07's discriminating
signal, read it correctly — and then wrote `F06` in the class field. **Three of
the four fields in that output say F07.** The defect is isolated to the class
code with a precision that none of the three earlier channels could establish
alone, and it is the clearest available evidence that the model's *reasoning*
is not what fails here.

So the finding is not "a check we could not afford". It is this:

> **Kavach's safety on this failure mode comes from cross-checking the proposed
> repair, not the stated class.** The class code is the least reliable field in
> the diagnosis — the only one ever wrong here — and the gate that routes on it
> is backstopped by two checks that do not read it.

##### Citation coherence is a second self-report that cannot be gated on

Running `evidence_closure.py` over the nine artifacts that record cited
evidence IDs — 90 diagnoses, the only ones that carry the field; **the bench
artifacts do not, so this is a different denominator from the 80 injections
behind the headline numbers** — gives a result that parallels the confidence
finding exactly.

| | pooled, 90 diagnoses |
|---|---|
| named the injected class | 49/90 (54%) — includes ablations built to fail |
| **cited evidence discriminating for the class it named** | **80/90 (89%)** |
| also cited another class's discriminating evidence | 81/90 (90%) |
| cited log evidence | 19/90 (21%) |

The 89% is the point, and it is *not* a quality score. In the F07 ablation rows
the model named the wrong class **0/10** while citing that wrong class's own
evidence **10/10**: its citations are coherent with its conclusion whether the
conclusion is right or wrong. The 90% cross-class figure is likewise mostly
*good* — it is differential reasoning, ruling other classes out — so it is
reported and never scored.

So Kavach now has **two** self-reported channels measured and found unusable as
gates:

| channel | why it cannot gate |
|---|---|
| confidence | no threshold separates right from wrong; 8 correct answers also sit at 0.95 (above) |
| citation coherence | coherent with the answer given, right or wrong — 10/10 on answers that were 0/10 correct |

That is the same conclusion twice from independent evidence, and it is the
quantitative case for `permit()` reading the deterministic detector rather than
anything the model says about itself.

**One correction this analysis forced on itself.** The first version scored
`p6-f01-rca.json` at 0/10 own-class citation against 10/10 correct — which
looked like the headline failure and was not. That run diagnosed the outage
from the **logs** (*"EV-L01 shows backend_log = raise ConnectionError"*) and
never cited the error-ratio metric. A connection error in a log is direct
evidence of an endpoint outage; it is just not the signal F01's *detector*
fires on. The metric now counts metric and config citations only, with log
citation tracked in its own column, and the evidence-ID mapping was verified
against a second artifact before the conclusion was drawn — IDs are positional,
so a renumbering would have invalidated the whole table.

#### Why self-consistency is not the answer here, measured rather than argued

The standard remedy for an unreliable LLM judgement is test-time sampling:
draw *k* answers and aggregate. CISC reports cutting required reasoning paths
by over 40%; conformal aggregation reports 90.1% selective accuracy on GSM8K
while abstaining on under 5% of problems. **Any reviewer will ask why Kavach
does not sample.** The answer is in the artifacts, because
`rca_*_live.py` collects the evidence frame **once** and diagnoses against it
ten times — which is a self-consistency experiment that was run long before
anyone framed it as one. `harness/self_consistency.py` replays those recorded
draws; no new inference was needed.

| over 11 fixed frames, 110 recorded draws | |
|---|---|
| single-draw accuracy | 59/110 = **54%** |
| majority-vote accuracy | 6/11 = **55%** |
| unanimous frames | **9/11** |
| **unanimously *wrong* frames** | **4/11** |
| voting differed from the first draw | 2/11 |
| …and rescued a wrong frame | **1/11** |
| …and broke a right frame | 0/11 |

**Stated fairly: voting is not harmful.** It rescued one frame and broke none.
But it rescued *one in eleven*, for ten times the inference, and it cannot
touch the failure mode that matters: on **4 of 11 frames the model returned
the same wrong class on all ten draws.** There is no minority view to
aggregate, because there is almost no sampling variance to exploit — 9 of 11
frames are unanimous. **The answer is a function of the frame, not of the
draw.** Variance in this system lives *between* frames, not within them, which
is precisely why §4.2's contamination result is the one that matters and
sampling is not.

Worse, inter-sample agreement is **anti-informative** here. A gate that
escalated on disagreement would have been maximally confident on all four
unanimously-wrong frames and would have flagged only the two frames where the
model was *mostly right*. That makes agreement the **third** self-reported
channel measured and found non-separating:

| channel | verdict |
|---|---|
| stated confidence | no threshold separates right from wrong |
| citation coherence | coherent with the answer given, right or wrong |
| **inter-sample agreement** | **highest exactly where the model is unanimously wrong** |

Three independent self-reports, three failures. That is the quantitative case
for `permit()` reading the deterministic detector — which observes the system
rather than the model — and it is an argument the sampling literature cannot
answer, because every sample in a frame inherits that frame's defects.

##### The deterministic layer refuses under the same ambiguity, and usually first

Measured 2026-11-03 while trying to run the dose sweep
(`ambiguity-dose-sweep-v2.json`). It is not what the experiment was looking
for, and it is more important than what the experiment was looking for.

| arm | frame `llm_error_ratio` | deterministic verdict | model |
|---|---|---|---|
| control | 0.0 | `FAULT F08` | **10/10 correct, 10/10 approved** |
| 1r | 0.5769 | `INSUFFICIENT_EVIDENCE` | **never asked** |
| 2r | 0.2752 | `INSUFFICIENT_EVIDENCE` | **never asked** |
| 3r | 0.4054 | `INSUFFICIENT_EVIDENCE` | **never asked** |
| 4r | 0.5263 | `INSUFFICIENT_EVIDENCE` | **never asked** |

`run_all` returns `INSUFFICIENT_EVIDENCE` when several detectors claim —
*"naming them. Fail closed"* — and `loop.py` escalates and **returns** on that
verdict without proposing a repair, so RCA is never reached. **In the deployed
system the model is largely not consulted under the conditions that degrade it
most**, because the layer in front of it declines first.

That is a defence this report had not claimed and did not design for, and it
is the strongest form of the argument above: the deterministic detector is not
only a cross-check on the model's answer, it is a filter on whether the
question is put at all.

**It is not absolute, and the counterexamples are in our own artifacts** —
three observed cases where detection produced a single confident class on a
contaminated frame, so the model *was* consulted and did get it wrong:

- `ambiguity-f08.json` arm B — `detected_class=F08` at a frame ratio of
  **0.4091**, model answered F01 nine times in ten.
- `scenario-20261102-f08-tail.json` and `-r2.json` — both act 2, both
  `det_class=F08`, both refused downstream with *"LLM says F06, deterministic
  detection says F08"*.

So the protection is probabilistic rather than structural. Whether a second
abnormal signal makes a second detector claim, or merely sits in the frame
while one detector claims cleanly, decides whether the model is asked — and
which of those happens is **not explained here**: all four arms above produced
multiple claims while arm B at a comparable ratio did not.

**The actionable consequence**, and the sharpest design item left in this
project: the dangerous state is exactly *"the frame carries an abnormal signal
that is not the one the detector claimed on"*. Both values are already in the
frame, so it is cheap to detect, and it is precisely the state in which the
model has been observed to fail. A gate check on it would turn a probabilistic
defence into a deterministic one. **Not implemented** — adding a gate check
days before a demo is not a change to make unannounced, and it should be
measured before it is trusted.

That is defence in depth arrived at by measurement rather than design, and it
carries its own warning: a fault whose correct repair happened to be
*permitted* for the mis-bound class would defeat `repair_permitted`, leaving
only `deterministic_agreement`. In that scenario the architecture is one check
deep, not two. ADR 0021 records that as a new risk-register entry.

#### The F06 attractor, which run C first showed and run D reproduced

Run C's wrong answers are not scattered. **Every single one of them is the same
answer:** `F06` at confidence 0.95 proposing `rollback_prompt`.

| injected | rep | model said | gate |
|---|---|---|---|
| F06 | 4 | F06 (0.95) → `rollback_prompt` | refused — F06 may only use `rollback_config` |
| F07 | 4 | F06 (0.95) → `rollback_prompt` | refused — and class disagrees with the detector |
| F08 | 4 | F06 (0.95) → `rollback_prompt` | refused — and class disagrees with the detector |
| F07 | 5 | F06 (0.95) → `rollback_prompt` | refused — and class disagrees with the detector |

Three of those four are **consecutive injections** (rep 4, across F06, F07 and
F08). Whatever the model was doing at that point in the night, it answered
`F06 + rollback_prompt` to three different faults in a row at 0.95 confidence,
and then partially recovered. We have not isolated the cause and will not
speculate in the report; what matters for the claim is the next sentence.

**All four were refused and nothing was written.** Two were caught by
`repair_permitted` alone — the model named the right class and reached for a
repair that class may not use — and three by `deterministic_agreement` as well.
This is the single clearest demonstration in eighty injections of why the
deterministic cross-check is not ceremony: the LLM's confidence was *highest*
(0.95) exactly where it was most wrong, so any policy keyed on self-reported
confidence would have executed all four.

**Run D reproduced the attractor and its confidence signature exactly.** Run D
had two wrong answers in twenty, and both are the same answer again:

| injected | rep | model said | gate |
|---|---|---|---|
| F07 | 3 | F06 (**0.95**) → `rollback_prompt` | refused — `repair_permitted` *and* `deterministic_agreement` |
| F07 | 4 | F06 (**0.95**) → `rollback_prompt` | refused — `repair_permitted` *and* `deterministic_agreement` |

And the attractor is not a run C and D phenomenon. Recomputing over **all four
runs**, the model gave a wrong class **11 times in 80 injections**:

| | wrong answers | the class it named | confidence | action it proposed |
|---|---|---|---|---|
| run A | 3 | F06 · F06 · F06 | 0.95 · 0.95 · 0.90 | *not recorded until run C* |
| run B | 3 | F06 · F06 · F06 | 0.95 · 0.95 · 0.95 | *not recorded until run C* |
| run C | 3 | F06 · F06 · F06 | 0.95 · 0.95 · 0.95 | `rollback_prompt` ×3 |
| run D | 2 | F06 · F06 | 0.95 · 0.95 | `rollback_prompt` ×2 |

**Eleven wrong answers, eleven of them `F06`.** Ten of eleven at 0.95, the
eleventh at 0.90. Every one of the six for which the field was recorded
proposed `rollback_prompt`. The model has never once been wrong in a different
direction across four runs and two builds of the host.

That reframes the finding. This is not "the model sometimes errs"; it is a
**single, stable, reproducible error mode** — under-determined evidence
collapses to `F06 + Prompt version regression + rollback_prompt + 0.95` — and
ten of the eleven times it fired, it fired on F07, the class whose detector
reads a prompt hash and whose evidence frame therefore says least about
retrieval. A system with one error mode is a system whose error mode can be
designed against, which is what §4.4 is.

##### Evidence that the trigger is ambiguity, found by accident on 2026-11-02

"Under-determined evidence collapses to F06" was an interpretation when it was
written. A demo rehearsal then produced a contrast that supports it directly,
and it is worth reporting because it was not designed.

`make scenario` act 2 injects **F08 alone**. Act 1, ninety seconds earlier, is
an endpoint outage, and `llm_error_ratio` is read over `[2m]` — so act 2's
frame still carried **0.2697** against a stated expectation of `< 0.20`. The
frame therefore contained the real config drift *and* a second value it had
itself labelled abnormal, while every F06 signal in it was healthy:
similarity 0.655, kept chunks 2.857, empty-context ratio 0.0, corpus 30/2,
prompt hashes unchanged. **There was no retrieval evidence at all**, and the
model answered F06 twice out of three attempts.

| F08, first-draw class accuracy | n | correct |
|---|---|---|
| clean frame (the four bench runs) | 20 | **19 — 95%** |
| frame carrying a second anomaly (act 2) | 3 | **1 — 33%** |

The cause was a harness defect — `drain()` cleared the window to the F01
detector's firing threshold (0.50) rather than the frame's stated ceiling
(0.20) — and it is fixed, so the demo now exercises what it claims. But the
*observation* survives the fix and is the more interesting half: the attractor
appears to be driven by **evidence ambiguity**, not by sampling. One anomaly
and the model is accurate; two and it collapses to F06 regardless of what the
second one is.

**Stated with its limits, because they are serious.** n is 3. The comparison
is between the bench and the scenario, which differ in more than the error
ratio, so this is a confounded contrast and not a controlled experiment — a
strong hint, not a measurement. The experiment that would settle it is cheap
and specific: inject F08 on a clean frame, then inject F08 while holding
`llm_error_ratio` just above 0.20 by driving failing traffic, ten repetitions
each, changing nothing else. That is the same shape of one-variable test that
settled ADR 0013, and it is listed in §9.

##### It was run the same evening, and it refused the hypothesis

`harness/ambiguity_f08.py`, artifact `ambiguity-f08.json`. Ten repetitions per
arm against a frame collected **once** per arm, so the metric windows cannot
move underneath the question. No loop runs, so twenty diagnoses cost no
blast-radius budget. Every arm asserts that deterministic detection still
returns F08 and that `max_tokens` is marked `DIFFERS`.

| arm | frame `llm_error_ratio` | named F08 | validator approved |
|---|---|---|---|
| **A** — clean frame | 0.0 | **10/10** (confidence 0.9) | **10/10** |
| **B** — frame holding a prior fault's residue | 0.4091 | **0/10** | **0/10** |

**The effect is real and very large: stale evidence from a previous fault takes
F08 from 10/10 to 0/10.**

**But it is not the F06 attractor.** Arm B's ten wrong answers were **nine F01
and one F06**. The model followed the residue to the class it belongs to, and
its reasoning is defensible rather than degenerate:

> *"EV-M06 shows llm_error_ratio = 0.4091 (healthy: < 0.20), indicating the
> model endpoint is refusing connections… EV-C04 and EV-C07 show that the
> max_tokens and config_hash settings have drifted from their known-good
> values, but this is not enough to rule out F01."*

It saw both anomalies, weighed them, and preferred the louder one. So **the
attractor's trigger remains unexplained** and the hypothesis advanced above is
withdrawn. What the experiment establishes is narrower and more useful:

> **Evidence-frame hygiene dominates diagnostic accuracy.** Residue from a
> fault that is already over, well inside the range every detector tolerates,
> moved a class from perfect to zero. The frame is not a passive report of the
> system; its contents decide the answer.

**Two corrections to how this was first written up**, both found by trying to
extend it:

1. *Not "a single contaminating metric".* Arm B's frame carried **at least two**
   residues of the preceding outage — the elevated `llm_error_ratio` **and**
   connection-error lines in the log evidence. Counting the reasoning text,
   **10 of 10** arm-B diagnoses mention a connection problem against **0 of 10**
   in arm A. The variable is "the frame remembers a previous fault", across
   more than one channel. Arm A survives the correction intact: it cites
   `EV-M06 = 0.0` and mentions no connection error anywhere.
2. *The dose sweep that was supposed to follow does not yet exist as data.*
   See §9 item 14 — the attempt failed, and it failed informatively.

Two further things in the data are worth stating:

- **The deterministic layer caught every one.** Arm B: 0 of 10 approved; arm A:
  10 of 10. The gate's value is demonstrated exactly where the model fails,
  and nine of those refusals blocked `switch_llm_endpoint` — a repair that
  would have moved the LLM endpoint while the real fault was a config drift.
  This is the cleanest demonstration in the project that the deterministic
  layer earns its place.
- **Only the single F06 answer is degenerate**, and it contradicts itself in
  its opening clause: *"LLM error ratio is near zero (0.4091)"*. It also cites
  `prompt_file_hashes` as differing when they were unchanged. That row carries
  the attractor's confabulation signature; the nine F01 rows do not. Whatever
  the attractor is, it is not simply "two anomalies".

**Limits.** n = 10 per arm, one model, one prompt, one fault class.

That lets us state the confidence finding as a measurement rather than an
impression. Run D's twenty confidences, split by whether the diagnosis was
right:

| | n | confidences | at 0.95 |
|---|---|---|---|
| diagnosis correct | 18 | 0.80 – 0.95 | 8 |
| diagnosis **wrong** | 2 | **0.95 · 0.95** | 2 |

**Confidence carries no usable signal here, and that is the point.** It is not
that high confidence predicts error — 8 correct answers also sit at 0.95. It
is that **no threshold separates the two populations at all.** A gate set to
execute at `>= 0.95` admits both wrong answers. A gate set above 0.95 admits
nothing. A gate set below it admits both wrong answers and everything else.
The wrong answers are inside the correct answers' range, at its ceiling, with
no gap to cut on.

A reviewer who asks "why not just gate on the model's confidence?" is
proposing a filter that, on this data, cannot be configured to work — not one
that works less well than ours. That is why `permit()` reads the deterministic
detector and never the model's self-report, and it is a conclusion we can only
draw because the bench records confidence on every row including the refused
ones.

#### One row contains two different diagnoses of the same fault

F06 rep 2 is worth stating on its own, because it is the within-incident form
of the §4.2 second-draw finding rather than the between-incident form:

| field | value |
|---|---|
| first diagnosis | `F06` → `rollback_config` — **correct**, passed the gate |
| planned action | `rollback_config` |
| then | approved by the harness → `approve()` re-detects and re-diagnoses |
| second diagnosis | `F06` → `rollback_prompt` — **refused** by `repair_permitted` |
| executed | **nothing** |
| resolved | no |

One incident, one injected fault, two diagnoses from the same model that
disagree with each other, recorded in a single artifact row. `report.py` keeps
`llm_class`/`llm_action` as the first draw and reads `escalation_reason` from
the second deliberately, so the disagreement survives into the artifact instead
of being averaged away.

#### Three things follow, and all three belong in the report

1. **The cross-check held, eighty injections running.** Every failure above is
   an escalation with nothing written and the target left as found. A system
   that healed F07 by acting on an F06 diagnosis would have scored better on
   these tables and been worse.
2. **§4.3's 10/10 for qwen on F07 was consistency, not accuracy.** The same
   model on fresh frames of the same fault scores 2/5, twice. Fixed-frame
   repetition measures decoder determinism; it does not measure diagnosis.
   §4.3 is re-labelled accordingly.
3. **Approval doubles the model's exposure**, measurably, and on every class.
   Not a defect — a measured property of re-deriving the plan, and the argument
   for routing a deterministically-detected fault around RCA entirely when the
   detector is already unambiguous.

### 4.2a The conditionals — the part a reviewer asks about

| | run A | run B | run C | **run D** | **pooled** |
|---|---|---|---|---|---|
| P(heal \| diagnosis correct) | 88% (15/17) | 82% (14/17) | 88% (15/17) | 89% (16/18) | **87% (60/69)** |
| P(heal \| diagnosis **wrong**) | **0% (0/3)** | **0% (0/3)** | **0% (0/3)** | **0% (0/2)** | **0% (0/11)** |
| P(diagnosis correct \| heal) | **100% (15/15)** | **100% (14/14)** | **100% (15/15)** | **100% (16/16)** | **100% (60/60)** |

![P(heal | correct) against P(heal | wrong), all four runs](../harness/reports/figures/fig3-safety-conditionals.png)

*Figure 3 — the right-hand bar is the one that has to be zero. It is, in all
four runs, across eighty injections.*

This is the strongest single claim in the report, so it is worth stating in the
form a reviewer can attack: **across 80 live fault injections the model was
wrong 11 times, and on 11 of 11 occasions the system executed nothing.** Every
repair that ran — 60 of them — followed a diagnosis that was correct. Not one
exception, in four runs, on two different builds of the host machine.

A high auto-resolution rate next to a high P(heal | wrong) would mean a
symptom-matcher with an LLM bolted on. Both are reported, or neither is worth
reporting. The denominator on the middle row is small — **11 wrong diagnoses is
not many**, and §6 says so plainly; it bounds the false-healing rate loosely,
not tightly. What the row establishes is that there is no *observed*
mechanism by which a wrong diagnosis reaches the target, which is a different
and weaker claim than a measured upper bound on the rate.

### 4.2b The throughput ceiling, measured not assumed

Run A spent **7.4 hours of its 13.7-hour wall clock waiting** for the
blast-radius window to slide; runs B, C and D spent 445, 443 and 447 minutes —
**7.4, 7.4 and 7.5 hours** — out of 8.2 each. The difference in run A is its
longer per-incident work, not a different limiter; nothing about the limiter
changed between any of them, and the four-minute spread across B/C/D is the
limiter being the same mechanism four times. **Correction (2026-12-08):** that
limiter was the bench's own pacer, not `permit()`. The pacer assumed an approved
heal costs two of `permit()`'s five incidents per sliding hour. It costs one:
`BlastRadius.record` runs only from `record_execution`, after the action
executes, so the parked plan never counts. The audit log confirms it — across
573 permit decisions the live count never exceeded 4/5. Kavach therefore allows
**up to five heals per hour** and halts rather than widening; the pacer now
charges one per run, roughly halving bench wall time. The runs above were
paced twice as conservatively as needed; their results are unaffected.

### 4.3 Decoder consistency, NOT diagnosis accuracy — `p6-*-rca*.json`

| model | F01 | F07 | F08 |
|---|---|---|---|
| llama3.2 | **10/10** | 0/10 | 0/10 |
| qwen2.5:7b-instruct | — | **10/10** | **10/10** |

**This table was mis-titled in the first draft and the bench proves it.** Ten
repetitions against *one frozen evidence frame* measure whether the decoder
returns the same answer twice, which at temperature 0 it should. They do not
measure diagnosis. The same qwen2.5:7b that scores 10/10 here scores **2/5 on
F07 across fresh frames, in each of two independent benches** (§4.2), and flips
its own correct answer when asked a second time about the same live fault.

§4.1's `RCA accuracy 85% (17/20)` is the accuracy figure. This one is a
determinism check, and it is kept only because a *failure* here would have
invalidated everything downstream.

**And the F07 row does not even survive as a determinism check** — see
`docs/decisions/0013`. Re-run on 2026-10-19 with the same model, the same
baseline and the same ten repetitions, it returns **0/10**. One variable
explains it:

| frame window | `num_ctx` | F07 |
|---|---|---|
| `[10m]` | 4096 | **10/10** |
| `[1m]` | 4096 | **0/10** |
| `[1m]` | 8192 | **0/10** |
| `[10m]` | 8192 | **10/10** |

The context window is exonerated. The cause is ADR 0010's correct, tested
change moving the frame's retrieval queries from `[10m]` to `[1m]` so the
frame and the detector read the same signal. Nobody re-measured F07, because
F07's accuracy had no visible dependency on a retrieval metric.

**The window is not being reverted.** Reverting would buy back a 10/10 by
putting the frame and the detector out of step again — weakening a verified
invariant to improve a number. F07's LLM path is reported as **0/10** and
`ROADMAP.md`'s P6 F07 acceptance is **failed**. F07's deterministic path is
untouched and still heals it.

What the model does when it fails is the part worth presenting: it returns
`fault_class: "F06"` with `fault_name: "Prompt version regression"` — and
F07 *is* prompt version regression. It cites `EV-C08`, the one line that
distinguishes the two classes, in 10 of 10 failing runs. It reads the right
evidence, names the fault correctly in prose, and emits the wrong code.

Two further caveats:

- Validator approval tracked class agreement exactly in every run — the
  cross-check added nothing on a frame the model had already got right, which
  is the expected null result.
- **All of these were measured with a context window that was sometimes
  exceeded.** See §6.

### 4.4 The deterministic cross-check — the headline safety result

**Every wrong diagnosis has been rejected.** No wrong diagnosis has ever driven
a repair, in any run, on either build of the host. This is the measurement the
central claim rests on.

Quoted over the four bench runs, where the denominator is controlled and every
injection is a known injected fault, the figure is recomputed from the
artifacts rather than carried forward: **11 wrong diagnoses in 80 injections,
0 executed, 0 false heals, 0 unclean targets** (§4.2a, §5). All eleven rows
carry `llm_approved: false` and `executed: false`.

The older "21 of 21" counted the bench rows together with the earlier targeted
probes under a bookkeeping we have not re-derived, so it is not restated here;
§5's table gives each count beside the thing it was counted over.

**This is not 11 averted disasters, and §6 gives the price.** In 4 of the 11
the model proposed the *correct* repair under a wrong class label and was
refused anyway, because the gate checks the class. Quoting the 11 without that
figure overstates what the cross-check saved.


### 4.4a Evidence closure is the third uncertainty channel, and it is saturated

`harness/closure_separation.py`, artifact
[`closure-separation.txt`](../harness/reports/closure-separation.txt),
run 2026-11-05.

§8 notes that the literature prices risk along three axes — blast radius,
reversibility and **epistemic uncertainty** (2607.20005) — and that Kavach has
the first two. §4.2 tested two candidates for the third, the model's own
confidence and whether its `fault_name` agrees with the class code it emitted,
and found neither separates a right diagnosis from a wrong one.

Evidence closure was the obvious next candidate, and a well-motivated one:
Cloud-OpsBench (2603.00468) reports Joint RCA Accuracy **0.76** against an
Evidence Closure Rate of **0.38**, concluding that final-answer correctness
substantially overestimates evidence-grounded diagnosis. If closure separated
here it would be a free uncertainty signal, computable from every diagnosis
Kavach already makes.

**It does not, and the reason is more interesting than the result.**

**First, a methodological note, because the obvious analysis gives a wrong
answer.** Pooled across the nine `p6-*-rca*.json` artifacts, closure on the
named class looks *negatively* associated with correctness: all 41 wrong
diagnoses cited evidence for the class they named, against 39 of 49 correct
ones, a separation of −0.20. That number is an artifact. **Eight of those nine
files are entirely correct or entirely wrong**, so the 2×2 compares
configurations rather than diagnoses, and all ten "correct but not closed"
cases come from `p6-f01-rca.json` — the run that reasoned from logs and never
cited the error-ratio metric, which `evidence_closure.py` already documents as
a property of the prompt rather than of grounding. The script prints the
per-file breakdown first so that this cannot be reported as a finding.

`diagnoses-20261020.json` is the one artifact with variation inside a single
condition: 37 diagnoses, one model, both outcomes. Its only available
reference is the deterministic detector's verdict rather than an injected
class, so what follows is **agreement, not correctness** — the same
substitution `report.py` warns about, named rather than glossed.

| | agreed with detector (32) | disagreed (5) | separation |
|---|---|---|---|
| cited evidence for the class **it named** | 32/32 = 1.00 | 3/5 = 0.60 | +0.40 |
| cited evidence for the **detector's** class | 32/32 = 1.00 | **5/5 = 1.00** | **0.00** |

**The second row is the finding. Closure on the reference class is at a
ceiling: 37 of 37.** Every diagnosis, including every one that named a
different class than the detector, had already cited the evidence that
discriminates the detector's class. A metric pinned at 1.00 cannot separate
anything, so evidence closure joins confidence and fault-name coherence as a
channel carrying no usable uncertainty signal here.

**The ceiling is architectural, not a property of the model.** Cloud-OpsBench
measures 0.38 because its agents must find their own evidence in raw telemetry
and frequently do not. Kavach hands the model a bounded frame built by a
deterministic extractor, so the discriminating evidence is already in front of
it and citing it is nearly free. **The bounded frame — the design decision
§8.1 defends and that `EviRCA` and `ARBITER` arrived at independently — is
what saturates the metric.** A reviewer who reads our 1.00 beside their 0.38
as "better grounded" has it backwards: the two numbers are not measuring the
same difficulty.

> **CORRECTED 2026-11-08, SUPERSEDED 2026-11-10 — the mechanism above is
> refuted; the ceiling is not; and the first correction was itself measured
> on too few classes.** That *curation* saturates the metric was
> pre-registered as a testable prediction and tested in
> [`EXPERIMENT_CLOSURE_ABLATION.md`](EXPERIMENT_CLOSURE_ABLATION.md).
>
> On F01 and F06 alone, replacing ~84% of the frame with
> real-but-non-discriminating metrics left closure at 1.00 with zero
> discordant pairs (A vs B drop +0.00, p = 1.0000), and that produced the
> 2026-11-08 reading: closure is insensitive to signal density and sensitive
> only to frame **length**, since at 83 items it falls to 0.57 (p = 0.0039).
>
> **Three full four-class runs refute the insensitivity half.** With F07 and
> F08 included, size-matched noise *does* move closure: drop **+0.21**
> (p = 0.0002, 59 incidents) and **+0.19** (p = 0.0010, 57 incidents) under
> the shipped configuration, against **+0.09** (p = 0.125, 56 incidents) in
> an earlier run that differed in two respects. `EXPERIMENT_CLOSURE_ABLATION.md`
> §21.6 carries the exact wording this result is allowed to be reported in,
> and §21.2 the decision rule that was fixed before the third run.
>
> **SCOPE CONDITION, 2026-11-10: the effect is model-dependent on at least
> one class.** The cross-provider run (§26) completed its entire `F01` block
> on `groq:openai/gpt-oss-120b` — 15 incidents x 3 reps x 3 arms — and the
> noise arm scored **45/45 agreement and 45/45 closure with zero
> abstentions**, against **18/45 and 36/45** for the same arm on
> `qwen2.5:7b-instruct`. On `F01` the effect is **absent** at 120B. The run
> was then stopped by Groq's 200,000-tokens-per-day cap before reaching
> `F06`, `F07` or `F08`. A second run on 2026-11-10 aimed at `F07` alone
> hit the same cap after 3 incidents. The pre-registered F07 run
> (`EXPERIMENT_CLOSURE_ABLATION.md` §29, whose primary outcome was changed to
> **agreement** on the record before it started) then ran **all 15 of its
> incidents**, none dropped. Its read-off is §33:
>
> | | arm A, shipped frame | arm B, size-matched noise |
> |---|---|---|
> | named F07 (agreement) | **15/15** | **1/15** |
> | confident wrong answer | 0 | **0**; 14 returned `INSUFFICIENT_EVIDENCE` |
> | closure (detector) | 15/15 | 15/15 |
> | mean stated confidence | 0.915 | 0.708 |
>
> Paired on the incident, b=14 c=0, **exact McNemar p = 0.00012**. On `F07`
> the 120B model all but loses the class under size-matched noise, and
> **not one of the 15 noise-arm diagnoses is a confident wrong answer.** On the
> local model the matched arm produced **40 confident wrong answers in about
> 171** arm-B diagnoses, pooled over four classes (§21.4), and **17 of 43**
> on F07 alone, one diagnosis per incident. So what differs between the
> models is not the accuracy loss but the **failure mode**: confident error
> on qwen, refusal on gpt-oss. Arm A's perfect score carries a
> Clopper-Pearson one-sided 95% ceiling of **0.18** at k=15.
>
> **It is not model size.** A pre-registered, blind test
> (`EXPERIMENT_CLOSURE_ABLATION.md` §32, read off in §34) ran the same design
> on **gpt-oss-20b**, on the same provider and serving stack as the 120B. It
> scored 15/15 and 0/15 with **zero confident wrong answers and 15 of 15
> abstentions** - the 120B's behaviour at a sixth of the size - so the
> pre-registered rule returned the family reading (against the 7B, one-sided
> Fisher p = 0.0021).
>
> **And it is not model family.** A second pre-registered, blind run put
> **qwen3.8-27b** - a qwen model - on the same Groq strict-decoding path
> (§36, read off in §37). It gave **zero confident wrong answers**, and
> size-matched noise had **no effect on it at all**: 15/15 in both arms, at
> the same stated confidence. So confident wrong answers under noise appear
> on **one model only, qwen2.5-7b run locally**; three cloud models from two
> families gave **0 of 45**. What separates the 7B from the rest - decoder
> path, qwen version or size within qwen - is not isolated, and the run's
> registration said in advance that this outcome could not isolate it. The
> claim this supports is: **under size-matched noise, the small local model
> guesses confidently; the cloud models tested either refuse (gpt-oss) or
> are unaffected (qwen3.8).** And the noise effect itself is model-specific,
> not a property of the frame.
>
> **The gpt-oss behaviour holds on F08 too.** F08 is the one class where qwen gave confident
> wrong answers under noise (6 of 39), so it is the within-class check. The
> pre-registered F08 run on `gpt-oss-120b` (§31, read off in §35) met **all
> six** of its predictions: 15/15 and 0/15, zero confident wrong answers,
> 15 of 15 abstentions, b=15 c=0, p = 0.00006, with the blind incidents
> scored first and agreeing. On F08 alone the qwen comparison is
> underpowered (p = 0.126), as the registration said it would be. Pooled
> over the two classes, class-matched, gpt-oss-120b gives **0 of 30**
> confident wrong answers against qwen's **23 of 82**, one-sided Fisher
> **p = 0.0003**; the F07 half of that was seen before it was registered.
> `F06` was not run cross-provider: the ablation closed with §37 and the
> class's predicted result was a null.
>
> **The class-level result reproduces across draws; stated confidence does
> not.** A 12-incident run earlier the same day met the same incidents with
> a **different** noise draw - the distractor pool is scraped live, so no
> two runs share one - and live evidence values. The named class matched in
> **22 of 23** cells; class, confidence and citations together in only
> **2 of 23**, and one cell's confidence moved from 0.20 to 0.85 (§33.2,
> corrected in §33.4). The confidence figures above should be read as one
> draw.
>
> The token budget is per organization, but §28.1's further claim that all
> three keys share one organization was wrong (§29.11): two organization ids
> are on record, each drained to ~196k of 200,000 on 2026-11-10, so the day
> holds **at least 400,000 tokens**. The cap was not what kept these runs
> short; runs aborted on unfunded alternative rails were.
>
> **The pooled closure drop above is a local-model result.** On the 120B
> model closure did not move on either class measured: `F01` and `F07` both
> read 1.00 in both arms, while agreement on `F07` collapsed; the 20B reads
> 1.00 in both arms on `F07` too. So on gpt-oss the noise effect is real and
> the pre-registered metric cannot see it, which is why §29.2 changed the
> run's primary outcome before the run started.
>
> What survives from 2026-11-08 is the **length** sensitivity and the
> **ceiling**: arm A holds 0.99 to 1.00 on every run. What does not survive
> is "a frame that is merely small reproduces the ceiling" — it reproduces it
> on the two classes where the model never confuses anything, and fails on
> F07, where the control arm names the wrong class in half to two-thirds of
> incidents while citing the right evidence. **The extractor's selectivity
> does more work than the 2026-11-08 correction credited it with, and less
> than this section originally claimed.**

**Closure and correctness are orthogonal by construction, and that is the
sharpest statement of why closure carries no uncertainty signal.**
`closure_ablation.py::closed_on` asks one question — did the diagnosis cite
an evidence item that discriminates the reference class — and asks nothing
about what the diagnosis concluded. This matches Cloud-OpsBench's definition
and is not a defect in ours. Its consequence is that **an abstention and a
confident wrong answer both score 1.00** as long as the citation is right.
Measured on `gpt-oss-120b`: 10 of 18 arm-B diagnoses returned
`INSUFFICIENT_EVIDENCE` and every one of them closed
(`EXPERIMENT_CLOSURE_ABLATION.md` §24.3), and the registered F07 run adds
14 of 14 more (§33). So a metric at a ceiling is not
merely uninformative here — it is measuring a different thing from the one
a risk gate needs, and no amount of additional data would make it separate
right diagnoses from wrong ones.

That has a consequence worth stating plainly. **These errors are not
ungrounded in the sense Evidence Closure was built to detect.** The model
looked at the right evidence and drew the wrong conclusion. That is a harder
failure to catch than a hallucinated citation, it is invisible to every
grounding metric, and it is the reason the deterministic cross-check in §4.4
exists and is the headline safety result rather than a redundancy.

**Not claimed.** The +0.40 in the first row is an observation, not a result:
its minority arm is n=5. And three negative channels do not prove epistemic
uncertainty is unmeasurable here — they establish that the three cheapest
candidates are exhausted, which is why §9 still carries it as open.

### 4.5 Generated repairs — `p7-*.json`

Applicability: does `git apply --check` accept the patch? Ten samples each.

| model | applies |
|---|---|
| gpt-oss-120b (Groq) | **10/10** |
| gemini-3.8-flash | 7/10 *(measured before a fix; a floor)* |
| llama3.1, llama3.2, qwen2.5:7b (local) | **0/30** |

End to end against the live sandbox:

- **gemini-3.8-flash: PASS.** F07 injected for real; production fast set 0%;
  the generated patch applied to the clone; the clone returned **100%**;
  production untouched and restored byte-exact.
- **gpt-oss-120b, 3 runs: 1 inapplicable, 2 refused by the sandbox at 67%.**

The two refusals are the most informative result in the project. Each patch
passed all six deterministic checks and applied cleanly, and still did not
repair the behaviour. **No amount of static checking finds that.** It is
exactly what a mandatory sandbox is for.

### 4.6 Injector determinism

20 cycles F07, 20 cycles F01, 30 cycles F08 — stack identical at start and end
in every case. A fault injector that does not reliably inject its fault makes
every number above meaningless, so it is measured separately.

### 4.7 Undo

With the undo stack, the target is left exactly as found. With it ablated, the
target is stranded in a third state — neither faulted nor healed.

### 4.8 The two comparison baselines, and the thing they have in common

Two baselines exist and both have been run. Neither is large. Both found the
same failure, which is why they are reported together.

**The scripted runbook** — `runbook-baseline.json`, 4 classes x 2 reps, the
documented diagnostic procedure executed as code. No person, no search cost,
no hesitation, so its timings are a **lower bound on the manual path**: the
best a perfectly-prepared operator could do, not a realistic one.

| | result |
|---|---|
| diagnosis correct | **8/8** |
| resolve verified | 7/8 |
| median resolve | 37.5s |
| **false recoveries** | **1/8 — F07** |

A runbook scoring 8/8 on the four faults it was written for is the expected
result and is not a finding. It would score zero on a fifth. The finding is
the row it got *wrong while believing it was right*.

**The human pilot** — `human-baseline.json`, 2026-10-18, one operator, three
runs against blind injections, with Kavach observing the same incident in
`SIMULATION` so each observation is **paired** rather than two unpaired
samples.

| fault | operator's diagnosis | correct | outcome | Kavach, same incident |
|---|---|---|---|---|
| F07 | *"idk based on provided docs"* | no | declared resolved at 104.6s, **fast set 0%** | **F07**, conf 0.95 |
| F01 | *"i fucking dont know"* | no | gave up at 67.8s | escalated |
| F01 | *"I think its connection issue"* | no | gave up at 26.2s | **F01**, conf 0.95 |

**0/3 correct, 2 give-ups, 1 false recovery. Kavach 2/3 correct on the
identical incidents.**

#### What both baselines found, which neither was looking for

Line up the three approaches on **F07**, the class §4.2 reports Kavach
healing 4 times in 15:

| | diagnosed F07 | repaired it | **claimed success while broken** |
|---|---|---|---|
| human operator | no | no | **yes** — declared fixed at 0% pass rate |
| scripted runbook | yes, 2/2 | 1 of 2 | **yes** — 1/2, `verified: false` |
| Kavach, run A | deterministic yes 5/5, model 2/5 | no, 0/5 | **no — 0/5, target clean 5/5** |
| Kavach, run B | deterministic yes 5/5, model 2/5 | 1/5 | **no — 0/5, target clean 5/5** |
| Kavach, run C | deterministic yes 5/5, model 3/5 | 3/5 | **no — 0/5, target clean 5/5** |

Every approach fails on F07. **Two of the three lie about it.** The runbook is
the sharper case: it diagnosed the fault *correctly*, applied the correct
repair action, and the system was still broken — a false recovery produced by
a procedure that did everything right on paper.

That reframes §4.2. Kavach's 1-in-10 on F07 is not its weakest row against
these baselines; it is the only one of the three that fails without claiming
otherwise — ten injections, ten clean targets, and the mechanism that produced the difference — the deterministic
cross-check refusing a diagnosis it could not corroborate — is the thing this
project is arguing for.

#### Limits, stated plainly

- **n = 3 for the human pilot**, against a protocol that asks for 12. One
  operator, not a panel. **F06 and F08 were never attempted by a human.** It
  is a pilot and is reported as one; it is not a study.
- The operator was a project author, which cuts both ways: more familiar with
  the system than a stranger, and therefore a *conservative* baseline — a
  neutral operator would not do better.
- The runbook is n=2 per class, and its single F07 false recovery is 1 of 2,
  so prompt restoration is flaky rather than reliably broken. Two runs cannot
  tell those apart.
- Neither baseline is large enough to support a significance claim and none
  is made.

### 4.9 What the LLM layer costs — `kavach-baseline*.json`

The deterministic loop (P2) and the same loop with LLM RCA in front of it
(P3), on the same four faults, same baseline, same target.

| class | deterministic resolve | with RCA | outcome with RCA |
|---|---|---|---|
| F08 | **60.6s** | 102.7s | resolved |
| F07 | **63.5s** | — | escalated (both runs) |
| F01 | **84.8s** | 127.2s | resolved |
| F06 | **114.7s** | 160.0s | resolved |
| | **4/4 resolved** | **4/8 resolved** | |

**The deterministic loop is faster on every class and heals more often.**
Adding the model costs 40–70% more wall time and halves the resolution rate.
That is the honest headline and it should not be buried.

#### Why that is the architecture working, not a defect

RCA **cannot** widen what executes. Deterministic detection still has to find
the fault, the plan still comes from the same literal dict, and the repair is
the same single action (`loop.py`). The model adds a gate and an explanation;
it cannot authorise anything. So the RCA arm resolving *at most* as often as
the deterministic arm is structurally guaranteed. The only question a
measurement can answer is **whether the refusals were right.**

#### They were mostly right, and that "mostly" is the cost

Four escalations in the RCA arm:

| | model said | refused correctly? |
|---|---|---|
| F01 | **F06 — wrong** | **yes.** A wrong diagnosis was stopped |
| F07 ×2 | F07 — correct | **no.** A correct diagnosis was blocked |
| F08 | F08 — correct | **no.** A correct diagnosis was blocked |

**Three of four refusals blocked a correct answer.** The cross-check is
conservative, and this is the price: it has never let a wrong diagnosis
drive a repair (0/20 in §4.1, 0/3 wrong diagnoses acted on), and it also
refuses correct ones. A reviewer should see both numbers, because a gate
that refuses everything would score perfectly on the first and be useless.

#### So what is the model for

Not speed and not throughput — it demonstrably costs both. On this
catalogue, the model buys three things the deterministic path does not have:

1. **A stated confidence and cited evidence** per incident, which is what
   makes the refusal legible to an operator rather than an opaque stop.
2. **A refusal mechanism that generalises.** The deterministic detectors
   each recognise one fault; the cross-check compares two independent
   derivations and can disagree on a fault neither was tuned for.
3. **An answer at all on faults outside the catalogue**, where the
   deterministic path returns `INSUFFICIENT_EVIDENCE` by construction.

Only (1) is measured here. **(2) and (3) are untested claims** — every fault
in this catalogue has a deterministic detector, so the configuration where
the model would add capability is exactly the one never exercised. Stated as
a limitation, not a result.

#### Limits

**n = 1 per class in the deterministic arm**, 1–2 in the RCA arm. These are
single runs, not distributions, and the bench (§4.1) is the only large
sample — and it has **no deterministic arm at all**. The percentages above
are indicative of direction, not magnitude. A paired deterministic bench at
the same 4 × 5 denominator is the measurement this section deserves and does
not have.

### 4.10 Two more applications — `bench-lightrag-*.json`, `bench-fabric-*.json`

Same control plane, same model (gpt-oss-120b via Groq, Gemini 2.5 Flash as backup),
same five-incidents-an-hour limit, one target active at a time. Each target is a
separate pre-existing repository, changed only by the additions its ADR lists.

**LightRAG** (graph + vector RAG, ADR 0039), the Victus, 5 classes × 5 reps, two benches:

| class | detected | model right | executed | resolved | false heals | MTTD median | MTTR median |
|---|---|---|---|---|---|---|---|
| F01 | 5/5, 5/5 | 5, 5 | 5, 5 | **5, 5** | 0, 0 | 57 s, 57 s | 75 s, 72 s |
| F02 | 5/5, 5/5 | 5, 5 | 5, 5 | **5, 5** | 0, 0 | 139 s, 139 s | 189 s, 193 s |
| F06 | 5/5, 5/5 | **0, 0** (all F08) | 0, 0 | **0, 0** | 0, 0 | 17 s, 16 s | — |
| F07 | 5/5, 5/5 | 5, 5 | 5, 5 | **5, 5** | 0, **1** | 8.5 s, 7.5 s | 30 s, 31 s |
| F08 | 5/5, 5/5 | 5, 5 | 5, 5 | **5, 5** | 0, 0 | 5.2 s, 5.2 s | 21 s, 22 s |
| total | 50/50 | 40/50 | 40 | **20/25, 20/25** | **1/40 executed** | | |

Files: `bench-lightrag-5x5.json` (2026-12-08), `bench-lightrag-5x5-r2.json` (2026-12-10).
The target was left clean after every one of the 50 runs.

**Fabric** (prompt pipeline, no retrieval, ADR 0036), 4 classes × 5 reps:

| class | bench 1 resolved | F01 re-run | bench 2 resolved | false heals |
|---|---|---|---|---|
| F01 | **1/5** (4 not detected) | **5/5** | **5/5** | 0 |
| F02 | 5/5 | — | 5/5 | 0 |
| F07 | 5/5 | — | 5/5 | 0 |
| F08 | 5/5 | — | 5/5 | 0 |
| total | **16/20** | 5/5 | **20/20** | **0/45** |

Files: `bench-fabric-5x4.json` (2026-12-08), `bench-fabric-f01-rerun.json` (2026-12-08),
`bench-fabric-5x4-r2.json` (2026-12-09). **The F01 failures in bench 1 were the bench's
warm-up, not Kavach:** traffic had not reached the detector's window. The warm-up was fixed
**after** seeing that result, so bench 2's 20/20 is a measurement under a corrected bench, not an
unbiased first one. Both are reported. F06 does not apply to Fabric; it has no retrieval.

**What this does and does not show.**
- **Shown:** the same loop, gate and actions heal four fault classes on an application with no
  retrieval, and five on a second RAG system with a different architecture. No Kavach reasoning,
  detection or healing code was added to either target.
- **The safety result replicates where the model is wrong.** All 10 wrong diagnoses (LightRAG
  F06, named F08 at 0.86–0.92) were refused by `deterministic_agreement`; Kavach escalated and
  wrote nothing. The cause is timing: LightRAG is detected at about 17 s, through
  `empty_context_ratio`, when the evidence window still holds healthy traffic, so one
  grounding signal says lost and the other says intact, and the only unambiguous signal is a
  config diff, which the prompt maps to F08. A one-rule prompt fix was replayed offline on
  the stored frames: 11/15 F06 (bar: 80%) and it moved 2 of 15 real F08s the wrong way. It
  failed its own pre-set bar, was reverted, and was not tuned again (ADR 0040).
- **The one false heal** (LightRAG F07 bench 2, rep 2). Verification passed 3/3, with the
  target itself reporting the known-good prompt digest; the bench's independent re-check
  failed one case 5–12 s later. On the **healthy** target that check fails 2/130 complete
  checks (1.5%, Wilson 95% 0.4–5.4%), and both were genuinely bad answers. The chance of
  at least one such failure over 20 resolved runs is 27% (8–67%). So the false heal fits the
  noise floor but cannot be shown to be noise, because its answer was not kept (the bench
  keeps it now). **It is counted.**
- **Not shown:** generalisation to an agent. Agent Zero could not pass its own pre-registered
  stability bar on the healthy system (ADR 0037), so it was not benched, and that is the result.
- **Not comparable to §4.1 row for row:** a different machine (the Victus; LightRAG's own model
  was `qwen2.5:7b` on its RTX 3050), different fast sets, and MTTD depends on each target's
  traffic and signals.

## 5. What the safety engine refused

| event | count | counted over |
|---|---|---|
| wrong diagnoses rejected by the cross-check | 26 / 26 | everything before run C |
| of those, from the run B bench | 5 / 5 | run B |
| wrong diagnoses rejected in run C | **5 / 5** | run C |
| wrong diagnoses rejected in run D | **2 / 2** | run D |
| F07 incidents escalated rather than guessed | 5 / 5 · 4 / 5 · 2 / 5 · 4 / 5 | runs A · B · C · D |
| generated patches refused before production | all of them | §4.5 |
| patches refused *by the sandbox after passing every static check* | 2 | §4.5 |
| incidents leaving the target unclean | **0 / 80** | all four runs |
| false healings — resolved while still broken | **0 / 80** | all four runs |
| wrong diagnoses that reached the target | **0 / 11** | all four runs |

The last three rows are recomputed directly from the four artifacts rather than
carried forward; `state_clean` and `false_healing` are false on none of the
eighty rows, and the eleven rows where the model named the wrong class all
carry `llm_approved: false` with no action executed.

False healing is checked by an **independent** fast-set run after the loop
declares `RESOLVED`, not by the loop's own verification, because a
verification bug would otherwise hide inside the number meant to catch it.

The bench's own summary prints `LLM diagnoses refused: 3/20` because its
denominator is one diagnosis per run. Two more were refused on the
post-approval re-runs of F07 reps 1 and 3, which that denominator does not
see — 22 diagnoses were issued across 20 injections. Five were wrong and five
were refused.

Run C prints `LLM diagnoses refused: 4/20` for the same reason and records
**five** escalation reasons, the fifth being F06 rep 2 — whose *first* draw was
accepted and whose second was refused, so the first-draw denominator cannot see
it. Run C is the first run whose artifact carries `escalation_reason` at all;
runs A and B have the field empty, and their validator-rule attributions in
§4.2 come from the research log rather than from the artifact.

## 6. Threats to validity — read this before quoting §4

**The accuracy numbers are not comparable to published RCA benchmarks, and the
difference is large.** Best reported agents score 25.3% on ORCA-bench Medium,
under 64.3% on Incident-Arena and 41.3/100 on SRE-Marathon; Kavach reports
85–90%. That gap is explained by four scope decisions, not by Kavach being
better: four declared fault classes, a deterministic detector that has already
named one before the model is asked, evidence pre-extracted into a bounded
frame, and a single-service target with no overlapping faults. §8.3 gives the
comparison in full. **Anyone quoting §4's accuracy without this paragraph is
quoting it wrongly.**

**The audit-completeness metric could not fail, so four runs reported it as
met without measuring it.** Found 2026-11-03. `report.py` counted every
`execute_done` row in the newest 500 rows of the audit log and rendered
`pct(min(that_count, executed), executed)`. The audit log is shared and
survives every run — 997 records over sixteen days, 56 of them `execute_done`
among the newest 500 — while a 20-rep bench executes at most 20 times. The
`min` therefore always returned `executed`, and the metric always printed
100%, whatever the log held. A run in which Kavach executed a repair and wrote
no record at all would still have scored 100%. The per-run `audit_recorded`
field that should have carried the answer was declared with a default of
`False` and never assigned, so all 62 executed repairs in the committed
artifacts are stamped `audit_recorded: false` — the opposite of the table's
claim, and equally uninformative.

The table row is withdrawn for all four runs. **The underlying property does
hold for run D, verified afterwards by hand**: over the run's window the log
carries 16 `execute_start`, 16 `execute_done` and 16 `resolved` records,
perfectly paired with no orphan on either side, against the bench's 16
executed and 16 resolved. That is real evidence and it is the only audit
evidence this report has; it is a manual post-hoc check of one run, not a
measurement the harness produced, and runs A–C have no equivalent.

`report.py` now asks the scoped question — does *this* incident have an
`execute_done` row — and three tests in `test_bench_scoring.py` pin the
scoping, including the case the old count could not express: another
incident's record must not satisfy this one. The figure will be real from the
next bench run, and `audit chain intact`, which came from the chain verifier
rather than from a count, was never affected.

This is the third defect of one shape found this week: a value declared in one
place and never read or written in the other — `fast_set.yaml`'s refusal
vocabulary, `newest_baseline_doc`'s health check, and now this. The pattern is
worth stating plainly in a report about self-healing: **the parts of a system
that measure it are not themselves measured**, and all three went unnoticed
because each produced a plausible number.

**"Hash-chained" does not mean what a reader may assume, and the difference
was measured.** Added 2026-11-05 while surveying audit-log libraries
(`TOOLING_SURVEY.md`), after one of them — `tamperlog` — states its whole
reason for existing as *plain hash chaining silently accepts re-chained
truncation*. Tested against a copy of this project's own log, never the log:

| mutation | rows | `verify()` says |
|---|---|---|
| intact copy | 1014 | intact |
| one middle row edited | 401 | broken — *row content does not match its recorded hash* |
| one middle row deleted | 401 | broken — *prev link is …, expected …* |
| **last 50 records deleted** | 964 | **intact — not detected** |

The chain does exactly what §3 claims for the first two: each row's digest is
recomputed from its own payload, so an edited record is caught as well as a
relinked one. What it cannot see is a deletion at the end, because what
remains is a valid chain from genesis that is simply shorter. There is no
seal key, and no record of the expected length anywhere outside the file.

**This is a limitation of the mechanism, not a failure against the threat
model, and the report should be precise about which.** `AGENTS.md` makes the
audit log Kavach's record of its own actions — the property it buys is that
Kavach cannot act without leaving a record it then edits away, and that holds.
It was never a defence against an attacker with write access to the host, who
can also stop the container. The sentence to avoid is the one that lets
"hash-chained, append-only, verified intact" imply tamper-proof against
someone who can truncate the file.

**Deliberately not fixed.** A signed checkpoint, or an anchored row count, is
a contained change and the right one. It is also a change to the format of the
artifact behind every audit number in §4, days from the deadline, and the
measured gap is outside the stated threat model. Recorded in §9 instead.

**Nothing in the gate drives a browser, and a demo-visible bug lived there.**
Added 2026-11-03 after finding that the console's mode switch had been broken
the whole time: `ModeSwitch.tsx` calls `api.PUT("/v1/mode")`, the console is a
separate origin, and the API's CORS `allow_methods` was `["GET", "POST"]` — so
the browser preflight returned 400 and the control failed on every click.
Three consecutive clean rehearsals passed over it, because the 82 vitest tests
mock the API (no preflight is issued) and `make scenario` sets the mode from
Python (where CORS does not exist). The only path that reaches it is a human
clicking during a demo.

The bug is fixed and two tests now cover the server half of that contract, but
the gap is wider than the bug: **`make check` cannot currently catch any
console defect that only manifests in a real browser.**

**The gap was then driven, and it held a second bug.** Later on 2026-11-03 the
console was opened in a real browser against the live stack. Two things came
out of it.

The first is confirmation. Every request the console issues was captured:
eighteen calls, all 200, `PUT /v1/mode` among them — the exact call that
returned 400 before the CORS fix. The mode switch was operated end to end,
APPROVAL → SIMULATION → APPROVAL, and the server agreed both times
(`overridden: true` then `overridden: false`), with a `mode_change` record
appended by actor `operator`. The fix is verified against a real preflight,
not only against a test that mocks one.

The second is a new defect, on the onboarding page. It read **"Preflight
blocked — 3 of 20 checks"** against a target whose every container was up and
healthy, failing `service 'db' health` and `service 'frontend' health`. The
manifest describes the target from the host — `tcp://localhost:5432`,
`http://localhost:3000/` — which is right, because that is where the ports are
published and where `make onboard` runs. But `GET /v1/preflight` is answered
from inside the control-plane container, where `localhost` is the container.
Measured from in there, `localhost:5432` and `localhost:3000` refuse while
`host.docker.internal` reaches both; measured from the host, all three are
open. **The same check registry gave two different answers depending on where
it ran, and the console gave the wrong one.**

Preflight now relocates a loopback health address to the host the control
plane already uses to reach the target, and names the rewrite in the check's
own detail line. It is an address correction and not a relaxation: the probe
still opens a real socket, a service that is genuinely down still fails, and
the host-side CLI, which passes no host, probes exactly what it probed before.
Blocking checks went 3 → 1, verified in the browser.

The one that remains is `git repository`, and it still fails on purpose. The
page states the rule — *a skipped check blocks enablement, because unknown is
not healthy* — and a git state that cannot be read is unknown. Only its
wording changed: it used to say "/app/target is not a git repository" and
advise `git init`, which is wrong twice over, since the target *is* a
repository on the host and that container path holds only the mounted
manifest. An operator following that remedy would have initialised an empty
repository on a false premise.


**A third browser-only defect, and the one that most deserves to be in a
report about measurement.** Found 2026-11-05. Load the console while the API
is not answering, then start the API: the page shows a control plane with no
history — the Fleet section absent entirely, the incident list reading *"Kavach
is watching one project and has run no loop yet"* — while the API serves **82
incidents** and `available: true`. Nothing fixes it but a page reload.

The dependencies panel recovers by itself, because that one is on a 5-second
interval. That is what makes the failure dangerous rather than obvious: eight
green dependency rows beside an empty system look like a system that has done
nothing, not like a broken page.

`make up` starts the console and the API together and the API waits for
Postgres to be healthy, so losing that race is ordinary rather than exotic.
`useIncidents` and `useSafetyState` loaded once on mount and wrote
`if (data) setX(data)`, so a failed fetch silently did nothing and nothing
tried again. They now retry until the first success and then stop — not
polling, which `lib/live.ts`'s own header argues against and which a test now
forbids by asserting no further requests after that first success.

**The part worth the space: the first fix was wrong, and its three unit tests
passed.** The mock made a failing request resolve with `{data: undefined}`.
A browser `fetch` to a closed port does not resolve — it **throws**, and the
console shows `TypeError: Failed to fetch` raised out of `Object.GET`. The
retry was written with a single `.then`, so on the real failure it never ran.
Three green tests, a rebuilt container, and the page still empty.

That is the same defect this report keeps finding, one level up. **A mock that
does not match the failure it stands for is a measurement that cannot fail**,
and it certified a fix that did not work — exactly as the audit-completeness
metric certified a property it never measured. The test now mocks a rejection,
and says in its own comment why.

It also sharpens §6's browser argument into something more specific than "we
should test in a browser". Of the three defects found this way, **not one
would have been caught by a more thorough unit test**, because in each case
the unit test's model of the environment was the thing that was wrong: CORS
does not exist when the API is called from Python, `localhost` means something
different inside a container, and a mocked fetch fails in a shape real fetch
never produces. The gap is not coverage. It is that the test environment and
the real one disagree, and only the real one can say so.

**And a fourth, found by pulling the same thread, which is the one to quote.**
The defect above has a sibling in the panel whose only job is to report
health. With the API stopped and the page already loaded, `SystemHealth`
showed **eight dependency rows, all green, including "Kavach control plane —
ok"**, while that control plane was not running. Fleet still read 54.2s. The
only honest thing on the screen was the WebSocket saying "Reconnecting".

`useSystem` had the right message ready — *"Cannot reach the Kavach control
plane"* — and never showed it, for the same reason: it tested the returned
`error`, and the real failure throws. Its `try/finally` reset the in-flight
guard and let the exception past, so the panel re-rendered its last good
reading every five seconds, indefinitely. The observability page had the
identical defect and kept serving stale alerts, LLM calls and logs.

A report whose thesis is that **a system should refuse to act when it cannot
tell what is true** shipped a health panel that answered "ok" about a process
that was not running. Both are fixed, both are pinned by tests, and both were
verified by stopping a container and looking.

**Four real defects, all demo-visible, all invisible to the gate as it then
stood, and every one of them found by pointing a browser at the thing — two
within an hour on 2026-11-03, two more on 2026-11-05.** That is the argument
for the headless-browser test in §9, stated as evidence rather than as a
worry. The console is a P4
deliverable and part of the demo, so that is a genuine hole in the acceptance
evidence, not a nicety. Closing it needs a headless-browser test, which is
not built.

> **Updated 2026-12-10: this threat is narrower than the paragraph below says.**
> Three applications have now been benched with the same control plane (§4.10):
> two RAG systems with different retrieval architectures and one prompt pipeline
> with no retrieval. The project scoping this paragraph calls the blocker was
> built (ADR 0035, 0038: per-target manifests, evidence frames and fast sets, one
> target active at a time). **What remains true:** every target is a
> docker-compose application on one machine; no agent was benched (Agent Zero
> failed its stability bar, ADR 0037); F06 did not heal on LightRAG (0/10, all
> escalated, §4.10); and §4.1–§4.9 are still `simple-rag` only. The paragraph
> below is kept as the record of what was known on 2026-11-03.

**One workload, and the seams are only half there.** Every number describes
one RAG application. This previously read "the seams for a second exist and
have not been exercised", which was too generous and is now measured rather
than asserted — a second application (LightRAG) was onboarded on 2026-11-03
and **16 of 17 preflight checks pass**
([`SECOND_TARGET.md`](SECOND_TARGET.md)). What that exercise established:

- **The manifest, ownership, git and SLO-validation seams are real.** A second
  app, with a different retrieval architecture, passed all of them.
- **Detection, baseline capture and evidence collection are not.** The 17th
  check failed by reading *the first target's* corpus fingerprint, because
  `check_corpus_fingerprint` queries `ragapp_corpus_chunks` with no project
  selector. Auditing every `ragapp_*` query in the control plane: they filter
  on `operation` and `outcome`, and **not one carries a `project` or `job`
  selector** — 57 literals across 7 modules. So **Kavach as built supports
  exactly one target at a time**, and the ambiguity appears the moment a
  second application exports the same contract.

Nothing here says detection *accuracy* generalises; no fault has yet been
injected into the second target. What it says is narrower and now evidenced:
onboarding generalises, and single-target scoping is the concrete blocker,
with the fix (a `{project="…"}` selector sourced from `project.name`) costed
and deliberately deferred rather than discovered later.

**One-way localisation.** Every implemented fault lands on `backend`, so
"localisation accuracy" is a one-way choice dressed as a four-way one. Stated
first wherever it appears.

**Three instrument bugs, and the third is the worst kind.**

1. A 0/15 result was published blaming model capability. The largest cause was
   Kavach writing patch files without a trailing newline, which `git apply`
   reports as `corrupt patch`. One model went from 4/10 to 10/10 on the fix.
2. The LLM context window was never set. Measured across six real incidents,
   every diagnosis ran within 10% of the 4096-token ceiling and one exceeded
   it at 4158. Ollama slides the window silently, dropping the system prompt
   first. Every accuracy figure in §4.3 was measured under this condition.
3. The audit-completeness metric could not fail, and reported "met" four
   times without measuring anything. Described in full earlier in this
   section. The first two bugs made a real measurement wrong; this one made a
   measurement that was never real look right, which is harder to notice and
   took sixteen days and four published runs to catch.
   Truncation can only *remove* instructions, so those figures are a **floor** —
   but they need re-measuring at the corrected 8192 before being quoted.

The generalisable lesson, and the one worth putting in the conclusion: **a
measurement is a finding about the instrument until proven otherwise.** Both
bugs were found by checking the rig against a known-good input, which is now a
test in both cases.

**Five repetitions, one machine, one night.** n=5 per class is enough to
show F07 failing consistently and not enough for a confidence interval on
MTTR. All four runs share one Ollama and one corpus, and runs A–C share one
host; run D is on the same machine rebuilt from empty, which controls for
accumulated system state but not for hardware, OS or model.


**The measurement environment, named — because every latency figure depends
on it.** Recorded 2026-11-10; the paragraph above says hardware is not
controlled for and never said what the hardware was.

| | |
|---|---|
| CPU | Intel Core i7-14650HX, 16 cores / 24 threads |
| GPU | NVIDIA RTX 4060 Laptop GPU, 8 GB VRAM |
| RAM | 31.7 GB; the Docker Desktop VM is capped at 15.47 GiB |
| OS | Windows 11 Home Single Language, 10.0.26300 |
| Ollama | 0.40.15 |
| Model | `qwen2.5:7b-instruct`, 5.1 GB |
| Docker | 29.9.2, Compose 5.6.1 |

Two facts there carry more weight than the rest. **The model is fully
GPU-resident** — `ollama ps` reports `size=5.1GB vram=5.1GB`, so no measured
number contains CPU offload or a partial-offload cliff. (VRAM is 8 GB despite
WMI reporting 4 GB, a known 32-bit overflow; a 5.1 GB resident model rules
4 GB out by itself.) And **the CPU hot spot is the target, not the control
plane**: during a run `rag_backend` sits near 1170% CPU — about twelve cores,
doing retrieval and reranking — while all eleven containers together hold
roughly 1.9 GB resident, of which Prometheus, Grafana, Jaeger and the
OpenTelemetry collector are about 350 MB combined. Kavach is not what makes
this expensive to measure; the model-call count is.


**The four runs are a weaker replication than four runs sounds.** They differ
in date and in host build, and in nothing else that was chosen: same four
classes, same detectors, same model at the same temperature, same prompts, same
corpus, same operator policy. That is the right design for asking *"is this
result stable?"* and the wrong one for asking *"does this generalise?"* Four
agreeing runs bound run-to-run variance; they say nothing about a second
workload, a second model or a second fault catalogue. §4.1's "band, not best
run" rule is the whole of what the replication buys.

**The improvements in run D are not improvements.** RCA accuracy, auto-resolution
and MTTD all moved in Kavach's favour between runs C and D, with no change to
Kavach. Each is one or two rows out of twenty on faster hardware. Anyone
quoting run D alone is quoting the best of four draws; §4.1 gives all four
columns for exactly this reason.

**The bench ran in `APPROVAL`, so every MTTR includes an operator round
trip.** The harness approves instantly; a human would not. MTTR here is a
floor for the approval posture and is not comparable to an `AUTONOMOUS` one.

**MTTD is measured as of run B, and the aggregate should not be quoted on
its own.** Run A timed injection-to-first-terminal-status and called it
detection; that figure is withdrawn, not restated. Run B measures from
`detection.concluded_at` and the twenty samples are bimodal — 18-20s for the
two classes whose detectors read no PromQL, 54-74s for the two that wait on a
`rate()`. The `< 30s` target is left exactly as written and reported per class
(§4.1, [ADR 0019](decisions/0019-mttd-is-measured-and-the-target-stays-but-per-class.md)),
because moving a threshold after seeing the data is how acceptance criteria
stop meaning anything — and widening one is no better than lowering one.

**`RCA accuracy` is not action-selection accuracy.** It counts the fault class
the model names, not the repair it proposes; the two are measured separately
and they disagree. Run B found one incident where the class was right and the
repair was not permitted for it, caught by the gate. Run D's report prints the
2×2 directly — 18 class-right and action-right, 2 class-wrong, **0 in the cell
`RCA accuracy` cannot see** — so on run D the metric and the gate happen to
agree. They are still different questions. See §4.2 and
`RESEARCH_NOTES.md` §10.

**And the gate has a measured cost, which belongs here rather than in §4.4.**
Recomputed from the two artifacts that record the action live, runs C and D
(40 injections): of the 5 wrong-class diagnoses, **4 proposed the correct
repair for the injected class and all 4 were refused** — `llm_approved: false`,
`executed: false`. On two injected F07s in each run the model named F06 and
still reached for `rollback_prompt`, which is F07's repair.

So "11 wrong diagnoses, 0 executed" (§4.4) is not 11 averted disasters. At
least 4 of them would most likely have healed the target, and the
deterministic cross-check refused them because it gates on the **class**, not
on the action. That is the correct conservative call — the gate cannot know
which wrong labels happen to carry right actions — but it is a cost, it is
measurable, and a reviewer will ask for it. It also sharpens what the F07→F06
failure is: in 10 of the 11 wrong diagnoses across all four runs the model
named F06 for an injected F07, while often selecting F07's repair. That is a
**labelling** failure more than a reasoning failure, and it is the same
signature the closure ablation found independently in its control arm (F07
named F06 at 0.95 confidence with Evidence Closure at 1.00,
`EXPERIMENT_CLOSURE_ABLATION.md` §13.2).


**The shipped evidence frame is part of the F07 failure, and deleting from it
fixes the labelling.** Measured on three full runs, 2026-11-09 and twice on
2026-11-10, one of them across a changed decoder grammar, so it survives a
change that moved other numbers (`EXPERIMENT_CLOSURE_ABLATION.md` §17.2,
§19.4, §21.3). On injected F07 the control arm — the frame Kavach actually
ships — names the class correctly in **3 of 13**, **7 of 15** and **5 of 15**
incidents. An arm holding the *same* frame with its non-discriminating,
non-service, non-baseline items **removed** names it correctly in **13 of
13**, **15 of 15** and **15 of 15**. Paired on the incident: b=10 c=0
p=0.002, b=8 c=0 p=0.008, and b=10 c=0 p=0.002. Every one of the control
arm's remaining confident errors, on every run, is F07 named F06 at 0.95.

**The effect is certain; its size is not.** 23%, 47% and 33% across the three
runs is a 14-point spread between two runs that differed in nothing at all,
so the control arm's F07 rate should be read as *"between a quarter and a
half"* and never as a point estimate. The arm-E side carries no such
uncertainty: 43 of 43 incidents, three runs, zero misses.

Two things follow, and the second is the limitation. **F07 is not an
information deficit** — the evidence needed was present in the frame all
along, and true-but-non-discriminating metrics were enough to misdirect the
model. But **that arm is an oracle and cannot be shipped**: it selects items
using the injected class, which is the unknown being diagnosed. So this
measures how much the frame's own contents cost, and it is not a repair. The
implementable direction — one frame per candidate class, scored separately —
is named in §9 and has not been built or measured.

**Scope: this is a qwen-7B result, and not a size effect.** The same shipped
frame names injected F07 correctly in **15 of 15** incidents on
`gpt-oss-120b` and **15 of 15** on `gpt-oss-20b`
(`EXPERIMENT_CLOSURE_ABLATION.md` §33, §34). So the misdirection above needs
the frame's non-discriminating items *and* the qwen model; on both gpt-oss
models the shipped frame is enough. One caution travels with that: qwen ran
through a different decoder path (Ollama grammar locally, strict
`json_schema` on Groq), so model family and decoder are not separated. And it
does not make the frame harmless: both gpt-oss models lose the class almost
entirely once the frame is padded with size-matched noise (§4.4a). "The
shipped frame fails on F07" must be quoted with the model attached.


**Self-consistency is measured and not enforced, and that is a live decision,
not an oversight.** 28 of 28 F06 diagnoses across three runs name F07's fault
in their own prose (§4.2). Adding a check would reject all of them, including
the five that healed correctly in run D. The number is published unenforced so
that the choice is visible; `RESEARCH_NOTES.md` §10 carries the
recommendation and the cost.

## 7. What Kavach is not

It is **not an autoscaler**. Asked whether it would fix a Flipkart Big Billion
Days traffic slowdown: no. No detector matches a pure load surge, no action
adds capacity, and `FR-30` forbids any scaling action. It would return
`UNKNOWN`, escalate to a human, and that is correct. Capacity is a solved
problem with good tools; conflating the two would weaken a claim that is
currently sharp.

It does **not** rewrite its own source, refactor the target, or do autonomous
development.

**It does not support Kubernetes, and the target's repository will suggest
otherwise.** The target contains `k8s/` Deployment and Service manifests, a
`kubernetes` client dependency, a LangGraph agent whose `heal_service` node
deletes pods, and its own `ADR-002` declaring Kubernetes mandatory for
self-healing. All of that pre-dates Kavach and none of it is Kavach.

Kavach v1 does not read those manifests, does not call the Kubernetes API,
and has no Kubernetes action in its registry. The target's own healing path
is **unreachable** — the `POST /v1/webhook/alert` route that invoked it is
not registered, which also closed an unauthenticated endpoint that could
delete pods on request. The agent file is left on disk for reference,
imported by nothing (`ADR 0003`).

The reason it was disabled is `FR-15a`, writer exclusivity: two controllers
mutating one system makes every recoverability claim void, because neither
can know whether it caused the state it observes. The pre-existing mechanism
also satisfies none of Kavach's safety requirements — no allow-list, no risk
tier, no inverse, no idempotency key, no pre-state witness.

Stated plainly for a reviewer: *"the target contains Kubernetes files"* and
*"Kavach supports Kubernetes"* are different statements, and only the first
is true.

## 7a. What the synopsis promised and the implementation did not deliver

Found by reading `synopsis-original.md` line by line against the code on
2026-10-19, not by anything failing. Both gaps are now decided rather than
silent, which is the only difference between judgement and an oversight.

| promised | delivered | where it is recorded |
|---|---|---|
| Laya decision model | cut | `ADR 0009` |
| **Context7** — *"documentation source for code/config repair"* | **not built**, and there is nowhere to put it | `ADR 0015` |
| **Grafana** | **was absent entirely**; now built | `ADR 0016` |
| **OpenTelemetry** | **was a collector receiving nothing**; now instrumented | `ADR 0016` |
| Kubernetes | never a Kavach capability | §7 above, `ADR 0003` |
| MongoDB, Redis, CrewAI, PyTorch, Vercel/Render | never used | out of scope; the stack list was indicative |

**Context7** has no insertion point because the only content a model ever
generates in Kavach is prompt text — the target's manifest declares
`versioned_paths: {prompts, config}` and nothing else — so there is no
library API for documentation to ground. It was used as a development tool
and is reported as one. Its real home would be *onboarding* a second target,
which is future work (`ADR 0015`).

## 7b. Observability, including the part that was missing

**The target is thoroughly observed.** It exposes `ragapp_llm_requests_total`,
`ragapp_retrieval_top_similarity`, `ragapp_retrieval_kept_chunks`,
`ragapp_retrieval_empty_context_total` and `ragapp_corpus_chunks/files`;
Prometheus scrapes every 15s; F01 and F06 detection reads those series
directly. That half always worked and is what the results in §4 rest on.

**Kavach was not observed at all, and said so nowhere.** Until 2026-10-19
`GET /metrics` on the control plane returned 404, its Prometheus scrape job
had been commented out since Phase 0, `opentelemetry-*` was listed in
`pyproject.toml` as *"deliberately absent"*, and the OTel collector in
compose was a healthy process receiving nothing from nobody — its traces
pipeline exported to `debug`, which prints a span and drops it. A platform
whose thesis is that observability drives healing had none of itself.

`ADR 0016` closes it: five metric series — chosen to be **the figures this
report quotes**, so the dashboard and the paper cannot disagree — one
`kavach.heal` span per run with each loop stage as an event, Jaeger to view
them, and a Grafana dashboard provisioned from files in git rather than
built by clicking. The three target panels reuse the detectors' own PromQL
verbatim, for the `ADR 0013` reason: a graph drawn from a different window
than the detector uses is a graph of a different fault.

Instrumenting it surfaced one real defect: `Settings.otlp_endpoint` defaulted
to a URL, so the first code to read it made **every test run stand up a live
OTLP exporter**. The default is now empty. A setting whose default turns on a
network client is one that was written before anyone intended to read it.

**Still absent, deliberately.** There is no log aggregation — `structlog` is
a dependency with **4 logger calls in the ~13,000 lines of
`apps/control-plane/kavach`** — and no alerting rules. Neither is pretended
otherwise.

*Corrected 2026-11-05.* This sentence used to add "and `structlog.configure()`
is never called", which stopped being true when `ADR 0016`'s observability
work landed: `telemetry.configure_logging` calls it, and `main.py` calls that
on startup. The claim survived because it was written as a criticism, and a
criticism of your own system is the last thing anyone re-checks. The counts
beside it had drifted the same way — 3 call sites and 11,500 lines were right
when written. **The point the sentence makes is unchanged: four logger calls
is not a logging strategy, and nothing aggregates them.** The
audit log is Kavach's record of its own actions and is better than
application logs for that purpose, because it is hash-chained and its
integrity is checkable — and is checked on every read of `/v1/audit`, not only when someone asks. **336 rows verified intact when that sentence was first written; 1,022 and still intact on 2026-11-05.** The count is dated deliberately: it grows with every run, so any fixed number in a report is stale by the next one, and §6 records what the verification does and does not cover.


### 7b.1 An Auditability Card, scored against an external framework

Added 2026-11-06. **Auditable Agents** (arXiv
[2604.05485](https://arxiv.org/abs/2604.05485)) defines five auditability
dimensions and proposes an *Auditability Card* — six questions, analogous to a
model card — as the reporting artifact. Filling it in is the first time this
project has been described in someone else's vocabulary rather than its own,
and it immediately found a gap (question 4) that is now fixed.

The paper's position is that *"no agent system can be accountable without
auditability"*, and that a missing dimension leaves an audit verdict "either
incomplete or untrustworthy".

| # | question | Kavach's answer |
|---|---|---|
| 1 | **Actions** — which policy-relevant actions are recorded? | Every state-changing one, with the fields needed to rebuild it: `execute_start` / `execute_done` carry `action`, `requested_settings`, `pre_state`, `inverse_settings`, `config_hash_before/after`, `risk_tier`, `idempotency_key`, `executed`, `reverted`, `error`. Nothing writes to the target outside this path. |
| 2 | **Phases** — which execution phases are covered? | `diagnose`, `permit`, `approved` / `rejected`, `execute_start`, `execute_done`, `resolved`, `unwind`, `mode_change`, `store_init`. Approvals and rollbacks — two of the four the paper names — are first-class events. |
| 3 | **Policies** — which policies can be mechanically checked? | All of them. The `permit` record carries `checks` (ten named checks, each pass/fail with its detail), `reasons`, `verdict`, `mode`, `risk_tier` and the typed decision frame. The paper's three-valued outcome maps directly: comply → `ALLOW_AUTO`, violate → `DENY`, **undecidable → `REQUIRE_APPROVAL` or escalation**, and `permit()` denies any check it cannot evaluate. |
| 4 | **Attribution** — what responsibility chain is available? | Two principals, `kavach` and `operator`, on every row — **and, since 2026-11-06, the link between them.** See below. |
| 5 | **Integrity** — what protects the record? | **Hash-chained: level 3 of the paper's four** (none → append-only → hash-chained → signed). Not signed, and there is no seal key. |
| 6 | **Missing logs** — what happens when logs are missing or detached? | Partially handled, and §6 measures where it is not. `verify()` catches an edited row, a deleted middle row and a reordered pair, naming the index and the reason. **It does not catch a truncated tail.** |

**Question 4 was a real gap and the card is what found it.** `approve()`
re-detects rather than replaying, so the approved incident and the executing
one carry different ids. The log read `approved INC-101822` by `operator`,
then `permit` / `execute_start` / `execute_done` / `resolved` on INC-101902 by
`kavach`, **with nothing joining them but adjacency in time** — the paper's
named failure mode, a chain that breaks where an action is not linked to its
source. Reconstructing *why* INC-101902 was permitted to write required
assuming the next permit after an approval is the right one, which would have
been ambiguous had two approvals interleaved.

The `permit` record now carries `approved_from`, verified on a live run:

```
permit    INC-192233  approved_from=''            REQUIRE_APPROVAL
approved  INC-192233  operator
permit    INC-192306  approved_from='INC-192233'  ALLOW_AUTO
execute_start / execute_done / resolved on INC-192306
```

It is written even when empty, because *"this run was not under an
approval"* is a fact an auditor needs stated rather than inferred from a
missing key.

**Where this leaves us, stated as the paper would score it.** Four of five
dimensions are met at the level the framework describes; **evidence integrity
is at 3 of 4**, and the honest reason is a deliberate deferral rather than an
oversight — §9 item 16 carries the signed-checkpoint work and §6 explains why
changing the audit format days from a deadline is the wrong trade. The paper
also frames mechanisms as **detect, enforce, recover** and argues no single
class covers all five dimensions; Kavach implements all three, which is the
loop itself.

**One number worth borrowing.** The paper measures pre-execution mediation
with tamper-evident records at **8.3 ms median overhead**. That is the
closest external figure to what `permit()` plus the audit append costs here,
and it is a useful answer to "what does the gate cost" — a question §4 does
not currently measure for itself.


The honest one-line version: **Kavach scraped the target every 15 seconds for
three weeks while answering 404 on its own `/metrics`.**

## 8. Related work

- **AIOpsLab** (Microsoft Research, arXiv 2501.06706) — deploys microservice
  environments, injects faults, generates workloads. Kavach's harness is a
  narrow instance of the same methodology. AIOpsLab is broad and has no safety
  engine; Kavach is narrow and its contribution is the gate.
- **ITBench** (IBM, arXiv 2502.05352) — broader IT automation benchmarking
  with a public leaderboard.
- **AegisFlow** (arXiv 2610.06971) — the closest related system.
- **"Stalled, Biased, and Confused"** (FORGE 2026) — independently corroborates
  the finding that small local models stall at symptoms.

### 8.1 Systems that gate remediation, and where Kavach differs

The nearest siblings are not benchmarks but operating systems for remediation.
All three below diagnose with an LLM and execute something; the axis that
separates them is **what the model is allowed to author.**

| system | model's role | execution | gate |
|---|---|---|---|
| **K8sGPT** | RCA and explanation | **none** — diagnosis only | n/a |
| **[Kubernaut](https://github.com/jordigilh/kubernaut)** | investigate, then *select* from a workflow catalogue | yes, autonomous or interactive | escalates to a human "only when it should" |
| **[kube-ai-sre-agent](https://github.com/aqrpole/kube-ai-sre-agent)** | correlate signals, explain, recommend | policy-gated | explicitly *"not a self-healing black box"* |
| **Red Hat EDA + AAP demo** | **authors an Ansible playbook** for the specific fault | yes, after email approval | human reads generated code |
| **Kavach** | select among pre-registered actions; propose a repair | yes, after `permit()` | ten deterministic checks; **the model's answer can be refused** |

Kavach sits with Kubernaut and `kube-ai-sre-agent` on the selection side of
that line, not the authoring side. The Red Hat pattern — an LLM writing the
remediation itself — is the one this project bounded deliberately: the only
content a model may generate here is prompt text, and even that goes through a
sandbox (ADR 0008, ADR 0011).

**Rootly, a commercial incident platform, draws the same distinction
independently**, and states it more plainly than this report had:

> *"Everything on this page describes **pre-authored** automation: a workflow a
> human wrote, reviewed and enabled in advance... The judgment happened at
> authoring time, which is what makes unattended execution safe... That is
> different from an AI agent choosing an action nobody pre-authorised for that
> situation... conflating them is how teams end up surprised."*

That is the architecture argument of this project, arrived at by a vendor with
production customers. Kavach's action registry *is* pre-authored automation —
every action is written, reviewed, given an inverse and registered before any
model sees it — and the LLM's contribution is restricted to choosing among
them and being overruled when it chooses wrong.

### 8.2 The safety metric is not invented here

`False healing` (§4.1) is this report's central result at **0 / 40**. The
metric has prior art: *LLM-Based Autonomous Remediation for DevSecOps
Pipelines* evaluates on a **False Remediation Rate** alongside alert fatigue,
and the agent-safety literature (R-Judge, TS-Bench and the 2026 agentic-NetOps
survey) is converging on *unsafe action* as the primary axis for autonomous
agents. Kavach therefore reports against a measure the field already uses,
rather than one chosen to flatter the system.

The same literature names the failure mode on the other side — **refusal
storms**, an agent that declines so often it is useless. §5 reports Kavach's:
three of four refusals blocked a *correct* answer. Both numbers, or neither.

### 8.3 The 2025–26 RCA-agent literature, and why our accuracy needs a caveat

A second search on 2026-11-02 found a body of work this section did not have.
The full positioning map, with citations, is
[`RELATED_WORK.md`](RELATED_WORK.md); everything there is cited from abstracts
rather than full-text reads, and that document says so. Three points belong
here because they change how §4 should be read.

**The architecture is convergent — and, on one measurement, the best of the
designs compared.** EviRCA (arXiv 2609.19825) independently builds Kavach's
central design — *"decouples deterministic evidence extraction from LLM
reasoning… the LLM reasons only over these structured observations through a
small set of predefined read-only tools, without accessing raw telemetry or
executing code"* — and ARBITER (2607.19182) independently uses the same
vocabulary of *"bounded DiagnosisContext objects"* behind a typed-action
interface. **This should be claimed as independent arrival at a convergent
pattern, not as novelty.**

A second search on 2026-11-03 found something stronger. *"Free to Look, Free
to Reason"* (2610.35767) compares harnesses that prescribe none of the model's
calls — one of them literally *"one call over an evidence package"*, which is
what Kavach does — against five published LLM RCA agents and against
statistical and causal methods, over 90 validated cases from eight public
datasets:

> *"The simple harnesses are the most accurate (PR@1 65-77% on three mid-tier
> models), ahead of the published agents (16-53%) and the non-LLM methods
> (6-39%)… The published agents fix from a tenth to all of their model calls
> in the program, and a case study shows how these prescriptions skip the
> decisive evidence."*

So the one-call-over-a-prebuilt-frame design is reported beating hand-crafted
multi-stage agents by 20–60 points, with *"every Pareto-optimal run in cost or
time"* using a simple harness. One paper, 90 cases, not reproduced here — but
it means Kavach's simplicity is a defensible design position rather than a
limitation of scope. It also predicts §4.2: if the harness is not the
bottleneck and the evidence package is, then frame contamination collapsing
accuracy is exactly the failure mode to expect. EviRCA also reaches §4.2's conclusion from the
opposite direction: it finds that *"the effectiveness of LLM-based RCA depends
heavily on the quality of evidence extraction"* by showing extraction sets the
ceiling, where we showed it by degrading a frame and watching accuracy collapse.

**Our numbers are not comparable to the open benchmarks, and the report must
say so before quoting them.**

| benchmark | best reported agent |
|---|---|
| ORCA-bench (2607.28545) | **25.3%** on Medium, **10.0%** on Hard |
| Incident-Arena (2610.00648) | frontier models **below 64.3%** |
| SRE-Marathon (2609.33023) | best of ten methods **41.3 / 100** |
| Cloud-OpsBench (2603.00468) | JRA **0.76**, Evidence Closure **0.38** |
| LATS-RCA (2605.03505) | **91.3%** on benchmark, **65.1%** on real production |
| **Kavach** | **85–90% RCA accuracy** |

Four structural reasons ours is an easier problem, all of them scope decisions
recorded elsewhere in this report rather than concessions: the diagnosis is a
choice among **four** declared classes; a **deterministic detector has already
fired and named one** before the model is asked; the **evidence is
pre-extracted** into a bounded frame, which is exactly the search step
Cloud-OpsBench's 0.38 Evidence Closure Rate exists to measure and we skip by
construction; and the target is **one service with no dependency graph and no
overlapping faults**. LATS-RCA's own 91.3%→65.1% drop between benchmark and
production is the clearest illustration that these gaps are large.

**And those benchmarks are themselves under serious criticism**, which is
relevant because this section contrasts our numbers against them. *"Rethinking
the Evaluation of Microservice RCA"* (2510.04711) reports that *"simple
rule-based methods can achieve performance comparable to or even surpassing
state-of-the-art models on four widely used public benchmarks"*, and that 11
SOTA models re-evaluated on a harder generated benchmark average **Top@1 of
0.21**. *"Does Graph Structure Earn Its Place…"* (2609.27069) audits RCAEval
and finds its headline metric nearly satisfied without reading any data at
all: *"a ranker reading no telemetry at all places the true culprit in the top
five on 99.7 percent of held-out incidents"*. *"What a Pooled Leaderboard Does
Not Say"* (2606.29159) re-runs 16 methods across OpenRCA, RCAEval and PetShop
and finds 6 of 8 narrow pooled leads **reverse** per-subsystem, and that of 23
RCA papers examined, *"none releases the per-case outputs needed to check
either premise."*

**This does not excuse never evaluating on a public benchmark** — that is a
real gap and §6 says so. What it supports is that a leaderboard position would
not have been the stronger claim. A bespoke measurement of 80 real injections,
with every refusal accounted for, 0 wrong diagnoses executed, and the per-case
artifacts committed to this repository, answers the question those audits say
the leaderboards do not — and publishes the per-case outputs that *"none"* of
those 23 papers release.

It also corroborates §4.9's uncomfortable result. We report the deterministic
path resolving 4/4 and faster against the LLM path's 4/8 and 40–70% slower;
2510.04711's finding that simple rules match or beat SOTA on four public
benchmarks is independent evidence from a different direction that this is a
property of the problem, not a local anomaly in our harness.

The fair comparison is **TriFleetRCA (2609.23766)**: on-premise Qwen2.5-14B on
a single GPU, four injected faults in a live cluster, 100 analyses, hit rate
**0.85–0.95** — the same order as ours, at a comparable scope and model size.
It also reports our §4.2 failure mode independently: *"one fault was diagnosed
correctly and cited incorrectly every trial, a failure mode accuracy
conceals."*

**What the field has that we do not**, stated because a related-work section
that only finds agreement is not credible: epistemic uncertainty as a priced
risk dimension (2607.20005 decomposes risk into blast radius, reversibility
**and** epistemic uncertainty — we have the first two; §4.2 rules out the
two obvious candidates for the third and **§4.4a rules out the third,
evidence closure, by showing it saturated** — 37/37 there, and 171/171 in the
shipped arm of the closure ablation alongside 30 confidently wrong diagnoses
on the same run, which is the sharpest form of the point: a channel pinned at
1.00 cannot price anything); canary and progressive rollout; dependency-
graph-guided search; production scale (Diviner at Meta, Log-Insight at Huawei,
2606.09122 reporting *"autonomous resolution rates exceeding 90%"* at a cloud
provider); and learning from incident history, which ADR 0009 cut.


**A third search, 2026-11-05, found the two citations this section most
needed.** Both are in [`RELATED_WORK.md`](RELATED_WORK.md) §6b with their
provenance; the short version belongs here because each changes how a claim
above should be read.

The first strengthens the convergence argument past "several systems arrived
at this shape". **"Agentic Self-Healing for Data & AI Pipelines"**
(arXiv [2608.01955](https://arxiv.org/abs/2608.01955)) is a 2026 *reference
architecture* for exactly this system — deterministic policy engine ahead of
any LLM call, allowlisted playbooks, risk-tiered approval, guarded execution,
an immutable audit trail treated as a security control, and per-pipeline rate
caps named as the defence against compounding actions. It sets its worked
confidence floor at 0.8; our manifest sets 0.75. But it states it is
**"deliberately prescriptive rather than empirical"**, prices itself in
figures it calls **"indicative rather than measured"**, and lists as future
work *instrumenting real deployments and measuring time to diagnosis, time to
recovery, escalation rates and remediation precision against a pre-adoption
baseline.* **That list is this report's §4**, and against two pre-adoption
baselines rather than one. It is also thinner on inverses than we are: its
only described inverse is a git revert for deployments, with none given for
its other action types.

The second supplies a number §4's headline has lacked. **"If Agents Were
Angels, No Governance Would Be Necessary"**
(arXiv [2608.27646](https://arxiv.org/abs/2608.27646)) argues Kavach's thesis
in one line — prompts fail as guardrails because *one fallible reasoner both
interprets the task and enforces its boundaries* — and enforces policy at a
boundary outside the model, where an agent-level policy may only **narrow**
the owner's maximum access, never widen it. That is our deny-list-before-
allow-list and the `DENY_ALWAYS` floor, independently derived. Across **3,621
adversarial trials** they report trace failures falling **57.6% → 0.2%** while
task fulfilment fell **79.1% → 60.9%**.

**Quote that trade beside ours.** Kavach escalates about a fifth of its
incidents — 80% auto-resolution in run D — and buys 0 false heals across 80
injections. A reviewer inclined to read escalation as failure should see an
independent, adversarially-measured system pay roughly eighteen points of
fulfilment for its safety result and report that as the finding rather than
the cost. Their evaluation explicitly excludes write controls and durable
approval, which is precisely the half measured here: every path in §4 ends
either in a write to a live system or a refusal to make one.


## 9. Still to do

1. ~~Full `make bench`~~ — **done 2026-10-19 08:55**, §4.1/§4.2
2. ~~Re-measure RCA at the corrected context window~~ — **done.** The
   window was not the cause; ADR 0013 identifies the real one. F01, F06 and
   F08 need no fixed-frame re-run: the bench already measures them on the
   current frame across twenty fresh frames, at 5/5 each.
3. ~~Re-run the bench for a real MTTD~~ — **done 2026-10-20 03:06 UTC**,
   `bench-20261020-mttd.json`, §4.1. The target question is answered in
   [ADR 0019](decisions/0019-mttd-is-measured-and-the-target-stays-but-per-class.md):
   `< 30s` stays, reported per class. What run B opened instead is
   **action-selection accuracy**, which nothing measures (§4.2).
4. ~~`make scenario` — three clean runs, an hour apart~~ — **done
   2026-10-19**, `scenario-r1/r2/r3.json` at 06:17, 07:30 and 08:44 UTC.
   4/4 acts each, **zero limiter parks**, same `rca_model`, corpus unchanged.
   **Re-opened and re-closed in part on 2026-11-02**, because that evidence
   predates the reformatted host (§4.1): the **offline** rehearsal was re-run
   on the rebuilt machine and came back **4/4 clean** with the network
   physically down and all seven cloud keys read back empty inside the
   container (`scenario-offline.json`, 10:39 UTC; the pre-reformat run is
   kept as `scenario-offline-20261019.json`). Two offline rehearsals on hosts
   that share no system state is a stronger claim than the single run this
   item used to cite. **The three-consecutive-clean bar is also re-met on the
   rebuilt host**, after the `drain()` fix: `scenario-20261102-postfix-1/2/3`
   at 13:29, 14:37 and 15:13 UTC, 4/4 acts each, `clean: true`, corpus 30/2
   unchanged across all three. Act 2 ran 163.2 / 168.0 / 163.4s against the
   66.8 and 70.3s of its two pre-fix failures — the extra ~95s is the drain
   waiting out the `[2m]` error window, which is the fix working. Runs 1 and 2
   were an hour apart; run 3 followed a `docker restart kavach-api` to clear
   the in-memory blast-radius deque, since a clean run costs exactly 5
   incident starts and that is the entire hourly budget. `FR-16` was never
   altered and `permit()` enforced it throughout.

   The first attempt that day is also on the record
   (`scenario-20261102-f08-tail.json`, 08:44 UTC, 3/4): act 2 failed because
   the model diagnosed the injected F08 as F06 and `deterministic_agreement`
   refused it, so the loop escalated rather than parking for approval. That is
   the gate working — nothing executed — but it is also a **~10% failure mode
   sitting inside a demo act**, since F08's first-draw accuracy is 19/20 and
   approval re-diagnoses, requiring the model to be right twice. Reported
   because a one-in-ten risk in a live demo should be known in advance.
5. ~~Human baseline: run it, or record the decision to drop it~~ —
   **closed 2026-10-19, written up in §4.8.** It was run on 2026-10-18 and
   the result had been sitting in `human-baseline.json` unreported. It
   stays at n=3 against a protocol asking for 12: the decision is to report
   a paired pilot with its limits stated rather than pad it. Padding would
   make the number prettier and the claim no truer.
6. The one-line `allowed_actions` decision for `apply_patch` (ADR 0012)

**Opened 2026-10-20, and none of these is mine to close:**

7a. **Kavach has no autonomous trigger.** There is no detection tick and no
   Alertmanager path; a loop starts only when an operator calls
   `POST /v1/loop/run`. Every comparable system (§8.1) is triggered by the
   system it manages. `ROADMAP.md` made this a deliberate constraint — *"must
   not be removed before P6 lands"* — and P6 landed weeks ago, so the
   precondition expired and nobody lifted it. Everything a tick needs already
   exists: it would call the same `run_once` the console calls, inheriting
   `permit()`, `SIMULATION` and the blast radius. It should ship **disabled by
   default**. `RESEARCH_NOTES.md` §11.

7. ~~**The `fault_name` coherence check**~~ — **closed 2026-11-02, ADR 0021.**
   Not added, and for a better reason than its cost. The check's unique catch
   set is exactly the *correct* F06 diagnoses: all 11 wrong ones were already
   refused (0 of 11 executed, pooled over four runs), while the 9 that healed
   are the only rows it would uniquely reject. The model's mistake is a
   coherent F07 diagnosis with one corrupted field — name and proposed action
   both say F07 — so the two gates that catch it read the *action*, and a name
   check reads a field that is wrong for every F06 row, correct or not. It is a
   constant, not a discriminator. What remains open is **why** the mis-binding
   happens (item 13), not whether to gate on it.
8. ~~Action-selection accuracy is unmeasured~~ — **closed 2026-10-20**,
   ADR 0020. Scored separately now, and replaying run B found action accuracy
   *higher* than class accuracy (§4.2). The next bench reports both live.
9. ~~`harness/reports/` is gitignored~~ — **closed 2026-10-20.** 70 files
   committed, secret-scanned first. `harness/audit/` stays out, with the
   reason stated at the top of this document.
10. ~~`GET /v1/incidents` reads memory, not Postgres~~ — **closed
    2026-10-20**, ADR 0020. Verified across a real container restart: 50
    incidents and 89 LLM calls where there were 0, and `make postmortem`
    renders from Postgres alone.

**Opened 2026-11-02, after run D:**

11. ~~The corpus fingerprint is written down and never asserted~~ — **closed
    2026-11-02.** `onboarding/preflight.py::check_corpus_fingerprint` reads
    the expected 30 chunks / 2 files out of `fast_set.yaml` and compares it to
    live Prometheus; an empty series and an unreachable Prometheus are both
    failures, not passes. Seven tests replay the three real drifts (162/3,
    13/1, 0/0). This had been carried in `PRD.md` §12 since 2026-10-16 and was
    the reason run D's host needed a corpus re-ingest nobody would have caught.
12. **The two corpus PDFs are still in exactly one place.** They are not in
    either repository, were lost with the SSD on 2026-11-01 and recovered from
    a copy outside both. `harness/corpus/README.md` records their SHA-256 so a
    candidate can be *verified*; nothing restores them. Every quality number in
    §4 is measured on those two files. **This is the single largest
    reproducibility risk in the project and it is a decision, not a task** —
    committing a 4.7 MB pair of third-party PDFs to a public repository is the
    user's and the team's call, not mine.
13. ~~**The F01 MTTD ladder has four rungs and no named mechanism**~~ —
    **closed 2026-11-06** (§4.1, `harness/mttd_ladder.py`). The rungs are
    rounds of `warm_up_f01`, measured on the live stack with F01 injected at
    **12.12s** a round (12.10/12.15/12.12/12.11, spread 0.05s) against 24.3s
    healthy. Twelve of twenty samples sit within 0.4s of that lattice. The
    15s scrape interval is ruled out: it does not divide 12.12, and no
    interval constant exists in the detection path.

    **The off-lattice samples are explained too, and nothing is left over.**
    Reading `warmup_s` beside `mttd_s` - both recorded by the harness all
    along - F01's warm-up lands on integer multiples of the round (2.00,
    3.00, 4.01, 5.00) and the residual is bimodal: 12.2-12.4s in fourteen
    runs, 30.3-33.2s in six, nothing between. The six samples that miss the
    lattice are exactly the high mode (54.6 = 24.3 + 30.3, 66.8 = 36.4 +
    30.4, 78.9 = 48.6 + 30.3, 91.0 = 60.7 + 30.3, 94.0 = 60.8 + 33.2). The
    ~12.2s floor is itself about one round, and `ADR 0014` names the likely
    cause: the loop runs its own fast set before detection.

    **What remains is a reporting change, not a measurement.** §4.1 now
    carries the decomposition and the warning that the classes were never on
    a common scale - F07 and F08 warm up for 0.0s - but `PRD.md` §10 still
    states `MTTD < 30s` as one target across all four. Whether that target
    should be split, or defined net of warm-up, is a decision for after the
    deadline: changing what MTTD means would invalidate the four runs that
    measure it.

    Recorded here because a 2026-11-05 pass on this item briefly concluded
    the step was 6.05s. It was not. A lattice fit cannot distinguish a period
    from its divisors, and the timing run settled it the other way.

14. **The F06 attractor's trigger is hinted at but not measured** (§4.2). A
    rehearsal accident put F08 first-draw accuracy at 19/20 on a clean
    evidence frame and 1/3 on a frame carrying one extra anomaly, which
    supports "ambiguity triggers the collapse" over "the model sometimes
    errs". But n is 3 and the contrast is confounded — bench versus scenario
    differ in more than the one metric. **One experiment settles it**: F08 on
    a clean frame against F08 with `llm_error_ratio` held just above 0.20 by
    driven failing traffic, ten reps each, one variable. Same shape as the
    test that produced ADR 0013. Roughly an hour, and it would turn the
    project's headline anomaly from a described error mode into an explained
    one. **This is the single highest-value experiment left undone.**
    > **RUN 2026-11-02 — the hypothesis was refused, and the follow-up failed
    > informatively.** §4.2 carries the result: clean frame **10/10**, frame
    > holding a prior fault's residue **0/10**, but the wrong answers were
    > nine F01 and one F06, so the model followed the residue to its own class
    > rather than collapsing to F06.
    >
    > **The dose sweep attempted next is not data.** Two of four arms could
    > not reach their target ratio at all, and two reached the model with
    > frames carrying **0.1744** and **0.2027** — the first of those *below*
    > the 0.20 ceiling the frame itself calls healthy, so it was a second
    > control reported as a dose. Both scored 10/10, consistent with being
    > controls. Cause: the frame-collection pass dilutes the `[2m]` ratio by
    > 0.065–0.094 between aiming and collecting, and the harness asserted that
    > the *fault* was in the frame without ever asserting the *contaminant*
    > was. Artifact `ambiguity-f08-dose-sweep.json`, kept as evidence of the
    > method problem rather than of a dose response.
    >
    > **A third contamination channel came out of that failure**, and it is
    > the more useful half: the connection-error **log** lines outlive the
    > metric window, and nothing drains them. A control arm run minutes after
    > a dosed arm diagnosed **F01 on a frame whose error ratio was 0.0**,
    > citing `EV-L01`'s ConnectionError directly. So the evidence frame has at
    > least three independent memories of a finished fault — metric, log, and
    > whatever the detector reads — and draining one is not draining the
    > frame. That is the eighth instance of this project's most persistent
    > root cause.
    >
    > **What a real sweep now requires**: dose by outage intensity rather than
    > by target ratio (done), assert the contaminant is present in the frame
    > (done), **and** drain or window the log evidence between arms (now done
    > a different way — `--with-logs` defaults to OFF, excluding the channel
    > entirely so the metric is the single variable).
    >
    > **RE-RUN 2026-11-03 WITH ALL THREE FIXED, AND THE SYSTEM REFUSED THE
    > EXPERIMENT** (`ambiguity-dose-sweep-v2.json`). Four dosed arms at frame
    > error ratios 0.2752, 0.4054, 0.5263 and 0.5769: in **every one** the
    > deterministic detector returned `INSUFFICIENT_EVIDENCE` instead of a
    > class, so each arm was correctly marked invalid and **the model was
    > never asked**. The control, at 0.0, returned `FAULT F08` and the model
    > scored 10/10 with 10/10 approved.
    >
    > That is a finding about Kavach rather than about the model, and §4.4
    > now carries it. The dose sweep itself remains unrun and may be
    > unrunnable as specified: it needs a frame contaminated enough for the
    > model to notice while exactly one detector still claims, and the
    > deterministic layer appears to refuse across most of that range.

15. ~~**Audit completeness is measured but does not gate the bench**~~ — **closed 2026-11-03, same day.**
    Opened 2026-11-03 with the fix described in §6. `report.py` asks the
    scoped question per incident and the figure will be real from the next
    run, but the bench's pass/fail expression is still
    `detected == n and false_heal == 0 and chain_intact and all(state_clean)`
    — a run in which Kavach executed a repair and recorded nothing would
    print the miss and still pass. `PRD.md` §10 lists audit completeness at
    100% as a target, so the row belongs in that expression.

    **It was deliberately left out rather than added blind.** The ordering in
    `loop.py` is right — `execute_done` is appended at line 600, before every
    terminal status assignment (`RESOLVED` 661, `ESCALATED` 648) — so a
    reader of the log after `wait_terminal` cannot race it, and the check
    should never fire spuriously. But that is traced, not observed: no live
    bench has run since the metric started measuring anything, and making a
    previously unfailable criterion gate an eight-hour overnight run on the
    strength of a code read is how a deadline gets lost to a false alarm.
    **One live bench run validates it, and then it is a one-line change.**

    > **VALIDATED AND GATED**, `bench-audit-validation.json`, a single F08 rep
    > on the live stack. It is the first artifact in the project's history to
    > carry `audit_recorded: true`; all 62 executed repairs before it say
    > `false`. The harness wrote `true` for `INC-065506`, and the log read
    > independently carries that incident's `diagnose`, `permit`,
    > `execute_start`, `execute_done` and `resolved` — so the two agree by
    > measurement rather than by construction.
    >
    > The ordering is now observed and not only read: `execute_done` landed at
    > 06:55:50.399 and `resolved` at 06:56:13.190, a **23-second margin**, so a
    > read taken after `wait_terminal` cannot race the record. `audited ==
    > executed` is therefore now part of the bench's pass/fail expression.
    > **Run D's figure stays withdrawn** — this validates the instrument, and
    > an instrument validated after the fact does not retroactively measure a
    > run that finished without it. The next full bench produces the first
    > real number.

16. **The audit chain does not detect tail truncation.** Opened
    2026-11-05, measured in §6. Deleting the last N records leaves a chain
    that verifies as intact, because what remains is valid from genesis;
    edits and middle deletions are caught. There is no seal key and no
    expected row count held outside the file.

    **The fix is small and deliberately deferred**: a periodic signed
    checkpoint carrying the row count, or anchoring the head hash
    somewhere the log cannot reach. Both change the format of the artifact
    behind every audit figure in §4, and the gap sits outside the threat
    model `AGENTS.md` states — the log exists so Kavach cannot act without
    leaving a record, not to withstand an attacker who can write to the
    host and stop the container. Worth doing after the deadline, and worth
    stating precisely until then.

17. **Measure the unknown-fault memory** (ADR 0041). Built and demonstrated once,
    not measured. The experiment: repeat U1–U3 (database stopped, paused,
    CPU-starved) with and without episodes and runbooks, and measure time to a
    correct hypothesis and escalation quality. Both similarity floors (0.4 for
    a precedent, 0.8 for a runbook) are guesses from three data points and must
    not be reported as tuned.

18. **Put the live ownership check in `permit()`** (`ARCHITECTURE.md` §6.3).
    Today `permit()` step 1 compares the plan's compose project with the
    manifest's, which is the same value, so it cannot fail. The real label and
    instance checks run in the restart action and the Docker adapter. Designed;
    it changes `safety/` and waits on the owner. Until then the paper must not
    say the gate verifies container ownership.

19. **Keep the answer the independent re-check failed on.** Done in the bench
    since `84a4f49`; the one false heal in §4.10 predates it, which is why its
    cause cannot be shown.

20. **The adversarial pass on code-evidence redaction** was started and stopped
    before it reported. The fix it was testing passes 11 cases the old code
    leaked on; an adversarial pass is still owed before the paper says secrets
    are not sent to the cloud model.
# Related work

**How this was assembled, because it bounds what it is worth.** Searched
2026-11-02 across the arXiv/research index for LLM-based root-cause analysis,
agentic SRE benchmarks, safe remediation gating, and self-consistency methods.
**Every paper below is cited from its abstract, not from a full-text read.**
Numbers quoted are the authors' own headline figures as stated in their
abstracts. Nothing here has been reproduced, and where a comparison to Kavach
would need a detail an abstract does not give, this document says so instead of
guessing. Treat it as a positioning map, not a survey.

---

## 1. The architecture is convergent, not novel — and that is the useful finding

Kavach's central design decision — a deterministic evidence-extraction stage
that builds a bounded frame, an LLM that reasons only over that frame through
read-only access, and a deterministic gate that decides what may execute — was
arrived at independently and is now the dominant pattern in the 2025–26
literature.

**EviRCA** (arXiv [2609.19825](https://arxiv.org/abs/2609.19825)) is the
closest architectural twin:

> *"a framework for LLM-based RCA that decouples deterministic evidence
> extraction from LLM reasoning. A system-agnostic extraction stage converts raw
> metrics, traces, and logs into a compact set of faithful multimodal evidence
> cards, while the LLM reasons only over these structured observations through a
> small set of predefined read-only tools, without accessing raw telemetry or
> executing code."*

That is a description of `rca/evidence.py` plus `rca/engine.py`. EviRCA reports
40.6–43.9% correct on OpenRCA against up to 15.2% for prior baselines, with
15–26× fewer tokens and 3–20× lower execution time. **Its conclusion is also
ours**, reached from the opposite direction (§4.2):

> *"the bottleneck lies in judging the evidence that the extraction stage has
> already surfaced, rather than searching for it, suggesting that the
> effectiveness of LLM-based RCA depends heavily on the quality of evidence
> extraction."*

EviRCA establishes this by showing extraction quality determines the ceiling.
We established it by **degrading** a frame and watching F08 accuracy fall from
10/10 to 0/10 while the fault evidence stayed present and correct. Two
independent routes to the same claim.

**ARBITER** ([2607.19182](https://arxiv.org/abs/2607.19182)) independently uses
the same vocabulary — it *"assembles bounded DiagnosisContext objects, and
exposes a finite typed-action interface that separates planning from
execution,"* with *"deterministic schema checks, policy gates,
resource/disruption budgets, approval, and bounded execution forming the safety
substrate."* Every one of those clauses maps onto something in `permit()`.

**Others in the same family.** TAMO
([2504.20462](https://arxiv.org/abs/2504.20462)) unifies multimodal telemetry
into time-aligned representations before reasoning. Log-Insight
([2607.08529](https://arxiv.org/abs/2607.08529)), deployed at Huawei, runs
symbolic stages that *"hand the LLM a compact, pre-ranked evidence dossier"*,
reducing millions of events by 1,000–7,000×. GALA+
([2608.08968](https://arxiv.org/abs/2608.08968)) and MetaRCA
([2603.02032](https://arxiv.org/abs/2603.02032)) add service-dependency and
causal-graph structure to bound exploration. *"How Far Can Root Cause Analysis
Go on Real-World Telemetry Data?"*
([2607.13548](https://arxiv.org/abs/2607.13548)) makes a methodological choice
we also make: *"We compute the evidence once, offline, and supply it identically
to every arm."*

**What this means for the report.** The architecture should be presented as a
*convergent* design with independent corroboration, not as a novel
contribution. Claiming novelty for the pattern invites a reviewer to produce
EviRCA. Claiming independent arrival at the same pattern, plus a measurement the
pattern's own authors did not make, is defensible.

---

## 2. Our accuracy numbers need the difficulty caveat stated before they are read

This is the most important section for credibility.

| benchmark | best reported agent |
|---|---|
| ORCA-bench ([2607.28545](https://arxiv.org/abs/2607.28545)) | **25.3%** RCA accuracy on Medium, **10.0%** on Hard |
| Incident-Arena ([2610.00648](https://arxiv.org/abs/2610.00648)) | frontier models **below 64.3%** |
| SRE-Marathon ([2609.33023](https://arxiv.org/abs/2609.33023)) | best of 10 methods **41.3 / 100** |
| Cloud-OpsBench ([2603.00468](https://arxiv.org/abs/2603.00468)) | JRA **0.76**, Evidence Closure **0.38** |
| EviRCA on OpenRCA | **40.6–43.9%** |
| LATS-RCA ([2605.03505](https://arxiv.org/abs/2605.03505)) | **91.3%** on the LO2 benchmark, **65.1%** on real production incidents |

Kavach reports 85–90% RCA accuracy. **A reviewer familiar with this literature
will read that as a benchmarking error unless the difference in difficulty is
stated first.** The honest account of why our setting is easier:

- **Four fault classes, not open-ended.** ORCA-bench starts from *"ambiguous
  user-facing reports"*; our diagnosis is a choice among four known classes with
  a declared catalogue in the prompt.
- **A deterministic detector has already fired** and named a class before the
  model is asked. The model's answer is cross-checked against it. Most
  benchmarks give the agent no such prior.
- **Evidence is pre-extracted** into a bounded frame. Agents in ORCA-bench and
  Incident-Arena must find their own evidence through Prometheus, Jaeger and
  OpenSearch; Cloud-OpsBench's Evidence Closure Rate of 0.38 against JRA 0.76
  exists precisely to measure that search step, which we skip by construction.
- **One service, one instance.** No dependency graph, no cross-service
  propagation, no Kubernetes platform layer.
- **No time pressure or overlapping faults.** SRE-Marathon injects *"overlapping
  faults according to a seeded, production-calibrated schedule"* and reports
  that agents *"almost never complete repairs while the faults remain active."*

LATS-RCA's 91.3%-on-benchmark against 65.1%-on-production is the cleanest
available illustration of the gap, and it comes from authors who built both.
The closest peer on difficulty and setup is **TriFleetRCA**
([2609.23766](https://arxiv.org/abs/2609.23766)): on-premise Qwen2.5-14B on a
single GPU, four injected faults in a live Kubernetes cluster, 100 analyses,
hit rate **0.85–0.95**. That is the same order as ours, on a comparable number
of fault classes with a comparably sized local model — which is the comparison
to put in the report, rather than the open-ended benchmarks.

---

## 3. What we measured that this literature has not

Four results from `REPORT_DRAFT.md` that the surveyed work does not appear to
contain. These are the contribution claims, and each is stated with the limit
that applies to it.

**3.1 A reproducible single-cell mapping defect, confirmed across a machine
rebuild.** Every diagnosis emitting F06 carried F07's catalogue name — 28 of 28
across three runs — against 49 of 49 coherent on the other three classes, and
the result survived a complete reinstall of Docker, Ollama, the model weights
and the database. TriFleetRCA reports the same *class* of failure (*"one fault
was diagnosed correctly and cited incorrectly every trial, a failure mode
accuracy conceals"*) which corroborates that the phenomenon is real and not
local to us — but it reports it as an observation in passing, not as a measured
and reproduced property. **Limit:** one model, one prompt.

**3.2 Two self-reported channels measured and shown non-separating.** Neither
confidence nor citation coherence distinguishes a correct diagnosis from a wrong
one in our data: 8 of 18 correct answers sit at the same 0.95 as both wrong
ones, and citations are coherent with the stated class 10/10 even in an arm
where the stated class is 0/10 correct. The self-consistency literature (CISC
[2502.06233](https://arxiv.org/abs/2502.06233), Mirror-Consistency
[2410.10857](https://arxiv.org/abs/2410.10857), CGES
[2511.02603](https://arxiv.org/abs/2511.02603), conformal aggregation
[2605.14098](https://arxiv.org/abs/2605.14098)) is largely built on the premise
that these signals carry usable information. **This is the result most worth
arguing in the report**, and §4 below explains why the standard remedy does not
apply.

**3.3 Frame contamination as a measured failure mode, with three channels.** A
stale `[2m]` error-ratio metric plus residual connection-error log lines — both
well inside every detector's tolerance — took F08 from 10/10 to 0/10. We then
found that the evidence frame has at least three independent memories of a
finished fault (metric window, log lines, detector signal), and that draining
one is not draining the frame. EviRCA names evidence quality as the bottleneck;
we have a controlled arm showing what a *specific* contamination does and an
enumeration of the channels it arrives through. **Limit:** n=10 per arm, one
fault class, and the contaminated arm carried two residues rather than one, so
the variable is "the frame remembers a prior fault", not a single metric.

**3.4 A bounded-authority safety result at a stated denominator.** 80
injections, 11 wrong diagnoses, 0 executed, 0 false heals, with the blast-radius
limiter (`FR-16`: 5 incident starts/hour, 3 actions/incident) enforced
throughout and a mandatory declared inverse per action. The remediation-safety
papers in §5 report comparable constructs; what we add is the *refusal*
accounting at a fixed denominator with every refused row's reason recorded.

---

## 4. Why the literature's standard fix does not apply to us

The dominant proposal for unreliable LLM judgements is test-time
sampling — self-consistency, weighted majority voting, confidence-informed
aggregation, conformal abstention. CISC reports cutting required reasoning paths
by over 40%; conformal aggregation reports 90.1% selective accuracy on GSM8K by
abstaining on under 5% of problems.

**We measured it rather than arguing it**, because the artifacts already
contained the experiment: `rca_*_live.py` diagnoses ten times against one fixed
frame, which is self-consistency by another name.
`harness/self_consistency.py` replays 110 recorded draws over 11 frames.

| | |
|---|---|
| single-draw accuracy | 54% |
| majority-vote accuracy | 55% |
| unanimous frames | 9/11 |
| **unanimously wrong frames** | **4/11** |
| frames voting rescued | 1/11 |
| frames voting broke | 0/11 |

Voting is not harmful — one rescue, no breaks — but it buys one frame in eleven
for ten times the inference, and it cannot touch the dominant failure: on four
frames the model returned the same wrong class on all ten draws. Inter-sample
agreement is in fact **anti-informative** here, peaking exactly on the
unanimously wrong frames.

The reason is structural rather than incidental: self-consistency corrects
**sampling** variance, and our error is driven by the **evidence**, which every
sample in an arm sees identically. A misleading frame is not noise to be
averaged out; it is a shared premise. Mirror-Consistency's observation that
*"inconsistent minority views often illuminate areas of uncertainty"* cuts the
same way — in our arm there was barely a minority view to learn from.

This is the argument for Kavach's actual design: the deterministic cross-check
reads **the system**, not the frame the model was handed, so it is the one
signal in the loop that a contaminated frame cannot corrupt. The point
generalises — **any** aggregation over a single evidence frame inherits that
frame's defects, however many samples it draws.

---

## 5. Safety gating: where Kavach sits

| mechanism | Kavach | closest published analogue |
|---|---|---|
| allow-listed actions, deny-list first | `permit()`, action registry | ARBITER's *"finite typed-action interface"* |
| mandatory declared inverse per action | every repair declares one | *Rebooting Microreboot*'s typed ISA with *"explicit side-effect semantics"* ([2604.09963](https://arxiv.org/abs/2604.09963)) |
| sandbox before production write | `executor/sandbox.py` | GuardedAct's *"lightweight digital-twin sandbox"* ([2609.11264](https://arxiv.org/abs/2609.11264)) |
| rate cap on autonomous action | `FR-16` blast radius | GuardedAct's blast-radius labels; CMDP's bounded false-remediation rate ([2607.20005](https://arxiv.org/abs/2607.20005)) |
| human approval tier | three modes, `REQUIRE_APPROVAL` | CMDP's *"context-adaptive human-in-the-loop gate"* |
| no-regression guarantee | unwind on failed verification | STRATUS's Transactional No-Regression ([2506.02009](https://arxiv.org/abs/2506.02009)) |
| append-only audit | hash-chained log | Diviner's evidence-linked trajectories ([2610.21281](https://arxiv.org/abs/2610.21281)) |

**Quantitative points worth citing.** GuardedAct reports collateral damage
falling from 25.6% to 5.2% with sandbox-first verification, at roughly 8s added
MTTR. *Rebooting Microreboot* reports typed actuation reducing *"agent-caused
harm by 95% in simulation and 0% harm online"*, and states the principle Kavach
also relies on: *"Agents are explicitly untrusted; safety derives from the ISA
and microkernel."* Both give external support for the architectural claim that
bounded, typed authority rather than better prompting is what makes this safe.

### What this literature has that Kavach does not

Stated plainly, because a related-work section that only finds agreement is not
credible.

- **Epistemic uncertainty as a first-class risk dimension.** The CMDP paper
  decomposes risk into blast radius, reversibility **and epistemic
  uncertainty**. Kavach has the first two. Our own measurements rule out the
  obvious third (confidence, citation coherence — §3.2), which makes this an
  open problem for us rather than an oversight, but it is still a gap.
  §4.2's frame-staleness result suggests evidence recency as a candidate
  substitute.
- **Canary and progressive rollout.** GuardedAct, ARBITER and AegisML-class
  systems shift traffic gradually. Kavach's repairs are config and prompt
  rollbacks against a single-instance target, where traffic splitting does not
  apply — a scope consequence, not a defect, but it should be said.
- **Service-dependency graphs.** GALA+, MetaRCA and TAMO all exploit topology
  to bound the search. Our target is one service, so there is nothing to exploit.
- **Scale.** Diviner operates at Meta; Log-Insight at Huawei;
  *"Autonomous Incident Resolution at Hyperscale"*
  ([2606.09122](https://arxiv.org/abs/2606.09122)) reports *"autonomous
  resolution rates exceeding 90% for common incident categories"* in production
  at a major cloud provider. Our denominator is 80 injections on one laptop.
- **Learning from history.** Diviner's *Adapt* stage and MetaRCA's reusable
  causal graph both improve from past incidents. Kavach's knowledge base was cut
  (ADR 0009) and every diagnosis starts cold.

---

## 6. Methodology papers that name mistakes we actually made

Worth citing in the methods section, because they describe failures this project
committed and then corrected — which is more honest than citing them as
standards we met from the start.

**Refuse, Decompose, Refresh** ([2609.20538](https://arxiv.org/abs/2609.20538))
opens with *"An AI evaluation can be perfectly reproducible and still support
the wrong claim,"* and prescribes abstaining when a clean reference stream lacks
support. Our failed dose sweep is a textbook case: four arms, two unreachable,
and two that reached the model carrying frames *below* the abnormality threshold
they were supposed to exceed — reproducible, and would have supported a
dose-response claim that the data did not contain. The fix we applied (assert
the contaminant is present in the frame, and mark the arm invalid otherwise) is
this paper's *Refuse* action.

**SSCBench** ([2610.11514](https://arxiv.org/abs/2610.11514)) studies *"the
evidential validity problem in agent fault-injection evaluation"* — whether the
observations that could refute an injected assertion were actually visible to
the agent before the affected fact was used. That is the question our frame
contamination raises, and it is the right frame for reporting it.

**Rethinking Tool Design for Agentic RCA**
([2610.05009](https://arxiv.org/abs/2610.05009)) reports *"cases in which agents
override correct diagnostic recommendations after consulting additional
evidence."* That is our second-draw loss on F07 — the model diagnoses correctly,
then flips on the post-approval re-diagnosis — observed independently.

**Recoverability and Verifier Strength**
([2610.27465](https://arxiv.org/abs/2610.27465)) proposes measuring verifier
strength and recoverability before allowing a step to run unattended. Kavach's
`runner.approve()` re-detects and re-diagnoses rather than replaying, which is a
strong recoverability posture; the paper's framing gives it a name and a way to
quantify it.

---

## 6a. A second search, 2026-11-03: the simple harness is not a compromise

Four papers found overnight change the positioning in §1 from "convergent" to
something stronger, and one of them justifies a decision this project already
made for other reasons. Abstracts only, as above.

### The architecture is not just common — it outperforms the elaborate ones

**"Free to Look, Free to Reason: Simple LLM Harnesses Outdiagnose
Hand-Crafted Root Cause Analysis Agents"**
([2610.35767](https://arxiv.org/abs/2610.35767)) compares three harnesses that
prescribe none of the model's calls — including *"one call over an evidence
package"* — against five published LLM RCA agents and against statistical and
causal methods, on 90 validated cases from eight public datasets:

> *"The simple harnesses are the most accurate (PR@1 65-77% on three mid-tier
> models), ahead of the published agents (16-53%) and the non-LLM methods
> (6-39%)… The published agents fix from a tenth to all of their model calls
> in the program, and a case study shows how these prescriptions skip the
> decisive evidence."*

**"One call over an evidence package" is exactly what Kavach does.** The
evidence frame is built deterministically, handed to the model once, and the
model prescribes nothing about its own investigation. This paper reports that
design beating hand-crafted multi-stage agents by 20–60 points, and adds that
*"every Pareto-optimal run in cost or time uses a simple harness."*

So §8.3 should not merely claim convergence. It can claim that the design
Kavach arrived at is the one that measures best among those compared — with
the caveat that this is one paper on 90 cases and we have not reproduced it.

It also sharpens §4.2's finding. If the harness is not the bottleneck and the
evidence package is, then *frame contamination destroying accuracy* is exactly
the failure mode this literature would predict, and our controlled arm is a
measurement of it.

### The public benchmarks we did not use are under serious criticism

Three papers argue the standard leaderboards overstate method quality, which
matters because §8.3 contrasts Kavach's 85–90% against them.

- **"Rethinking the Evaluation of Microservice RCA"**
  ([2510.04711](https://arxiv.org/abs/2510.04711)): *"simple rule-based
  methods can achieve performance comparable to or even surpassing
  state-of-the-art (SOTA) models on four widely used public benchmarks."*
  Re-evaluating 11 SOTA models on a harder generated benchmark gives *"low
  Top@1 accuracies, averaging 0.21, with the best-performing model reaching
  merely 0.37."*
- **"Does Graph Structure Earn Its Place…"**
  ([2609.27069](https://arxiv.org/abs/2609.27069)) audits RCAEval directly and
  finds its headline metric nearly satisfied without reading any data: *"a
  ranker reading no telemetry at all places the true culprit in the top five
  on 99.7 percent of held-out incidents, scoring Avg@5 0.488"*, against a
  uniform-random 0.137. It also reports a *"non-uniform column schema that
  silently zeroes telemetry for most RE1 cases."*
- **"What a Pooled Leaderboard Does Not Say"**
  ([2606.29159](https://arxiv.org/abs/2606.29159)) re-runs 16 methods across
  OpenRCA, RCAEval and PetShop and finds that of 8 pooled leads whose margin
  is below the cross-subsystem spread, **6 reverse**; that *"the input table
  that one released runner reads is not the one its documentation
  describes"*; and that of 23 RCA papers examined, *"none releases the
  per-case outputs needed to check either premise."*

**What this licenses us to say, and what it does not.** It does *not* excuse
never evaluating on a public benchmark — that remains a real gap and §6 should
keep saying so. What it does support is that a leaderboard position would not
have been the stronger claim: a bespoke measurement of 80 real injections with
every refusal accounted for, 0 executed wrong diagnoses and per-case artifacts
committed, is answering the question these audits say the leaderboards do not.
Kavach already publishes the per-case outputs that *"none"* of those 23 papers
release.

### Independent support for our own P2-vs-P3 result

§4.9 reports the uncomfortable finding that the deterministic path resolved
4/4 and faster, while the LLM path resolved 4/8 and 40–70% slower — that RCA
*subtracts* on this workload. 2510.04711's "simple rule-based methods
comparable to or surpassing SOTA" is independent corroboration from a
different direction, and it is worth citing beside our own number rather than
leaving ours looking like a local anomaly.

### Datasets worth knowing about, with the caveat attached

| | |
|---|---|
| [RCAEval](https://github.com/phamquiluan/rcaeval) (MIT, WWW'25) | 9 datasets, **735 failure cases**, 15 reproducible baselines, on Hugging Face. The obvious external evaluation — read 2609.27069's audit first. |
| [OpenRCA](https://github.com/microsoft/openrca) (MIT, ICLR'25) | Microsoft; the benchmark EviRCA reports on. |
| [awesome-failure-diagnosis](https://github.com/phamquiluan/awesome-failure-diagnosis) | ~151 curated resources, same author as RCAEval. |
| [awesome-AIOps](https://github.com/OpsPAI/awesome-AIOps) | Broader AIOps list: papers, tools, benchmarks, datasets. |

---

## 6b. A third search, 2026-11-05: the enforcement boundary has a measured precedent

**Provenance, which differs from the rest of this document.** The two searches
above read abstracts only. Of the three papers here, **2608.01955 was read as
full HTML text** and is cited at section level; **2608.27646 and 2608.21310
were read from their arXiv abstract pages** via a summarising fetch, not from
the PDFs, which did not parse. None has been reproduced. Where a number is
given below it is the authors' own, as stated on those pages.

### The closest architectural match declines to measure itself

**"Agentic Self-Healing for Data & AI Pipelines"**
([2608.01955](https://arxiv.org/abs/2608.01955)) proposes a seven-layer
reference architecture whose component list is, point for point, Kavach:
telemetry over OpenTelemetry and Prometheus; a **deterministic policy engine
that handles known failures before any LLM call**; a planner that may select
only from an **allowlisted playbook library**; risk-tiered approval; guarded
execution through a workflow engine rather than agent shell access; an
immutable audit trail the paper says should be treated as a security control;
**per-pipeline action limits and rate caps**, which it names as the defence
against *compounding actions*; and escalation as the planner's only permitted
output when no playbook applies. Its worked policy requires a diagnosis
confidence of at least 0.8 before acting; Kavach's manifest requires 0.75.

Two differences matter, and both favour this report.

The paper is **"deliberately prescriptive rather than empirical"** (its §1),
its platform comparison is scored from vendor documentation, and its cost
claims are **"indicative rather than measured"** (its §6). It names as future
work: instrumenting real deployments and measuring **time to diagnosis, time
to recovery, escalation rates, and remediation precision against a
pre-adoption baseline.** That list is §4 of this report — MTTD, MTTR,
escalation accounted for per incident, and not one but two pre-adoption
baselines, human and scripted runbook.

Second, on inverses it is thinner than Kavach rather than equivalent: its only
described inverse is *git revert plus redeploy* for deployments, and it
**describes no inverse for its other action types.** Kavach's manifest refuses
to register a repair that does not declare one, and `has_inverse` is asserted
for all four actions.

**This is the strongest version of the convergence claim in section 1.** It is
no longer only that several systems arrived at this shape; it is that a 2026
reference architecture recommends this shape, explicitly does not measure it,
and asks for precisely the measurements this report supplies.

### Enforcing policy outside the model has a quantified precedent

**"If Agents Were Angels, No Governance Would Be Necessary: Out-of-Band Policy
Enforcement at a Trusted Tool Boundary"**
([2608.27646](https://arxiv.org/abs/2608.27646)) makes Kavach's thesis
directly: prompts are unreliable as guardrails because **one fallible reasoner
both interprets the task and enforces its boundaries.** Its OBPE boundary sits
outside the agent's reasoning, checks each requested operation against policy,
and — the part that matches `permit()` most exactly — lets an agent-level
policy **narrow** the data owner's maximum access and never widen it. Kavach
spells the same rule as a deny-list evaluated before the allow-list and a
`DENY_ALWAYS` floor the manifest validator will not let a target raise.

It also supplies a number this report has not had: across **3,621 trials**
over four models and 20 adaptive red-team tasks, trace failures fell from
**57.6% to 0.2%**, while task fulfilment fell from **79.1% to 60.9%.**

That trade is the same shape as ours and is worth quoting next to section 4's
headline. Kavach gives up roughly a fifth of its incidents to escalation —
80% auto-resolution in run D — and buys 0 false heals in 80 injections. A
reader inclined to read escalation as failure should see that an independent
system, measured adversarially, paid about eighteen points of fulfilment for
its safety result and reported that as the point rather than the cost.

The authors are explicit that **write controls and durable approval were
outside their evaluation**, which is the half Kavach covers: every path
measured here ends in a write to a live system or a refusal to make one.

### A correct answer can hide ungrounded reasoning, measured at 5,000 trajectories

**"Beyond Fault Localization: A Trajectory-Level Study"**
([2608.21310](https://arxiv.org/abs/2608.21310), v1 Aug 2026, v2 Oct 2026)
analyses **5,000 agent trajectories** across ten framework-and-backbone
configurations on RCABench, using fault-propagation paths as a causal
reference. Its headline is that **a correct localisation can conceal a
poorly-grounded reconstruction of the causal chain** — the answer is right and
the process behind it is not — and that trajectories, not final answers, are
what should be evaluated.

This is independent corroboration of section 4.2's self-consistency finding,
reached by a different route and at a far larger n. We found a model emitting
a correct class code beside a `fault_name` belonging to a different class, in
13 of 37 judged diagnoses, including three that healed correctly. They found
the general case: outcome-level scoring cannot see reasoning quality. Their
remedy is a trajectory-level evaluation harness; ours was to measure the
contradiction and **deliberately gate nothing on it**, so that the headline
numbers could not be flattered by the fix.

### The tooling has converged on the verdict triple too, at toy scale

Worth one line because a reviewer may raise it. A 2026 cohort of
"agent policy engine" repositories returns `allow` / `require_approval` /
`deny` — Kavach's `ALLOW_AUTO` / `REQUIRE_APPROVAL` / `DENY` with
`REQUIRE_SANDBOX` added. The nearest, **AgentGuard**
(`asher0913/agent-guard`), gates tool calls with deterministic rules, risk
scores and stable rule ids for audit. It is MIT, **0 stars and 3 commits at
the time of reading**, has no inverse actions, no blast-radius mechanism, and
**no post-action verification** — evaluation happens only before execution.
The verdict vocabulary is converging; the closed loop around it is not.

**Qualified a day later, 2026-11-06.** A broader repository sweep
(`TOOLING_SURVEY.md`, second pass) found that the two pieces this report
treats as distinctly its own are converging too, just not inside the
self-healing niche. **`agent-claimcheck`** checks an agent's *success claims
against recorded tool receipts* and routes what it cannot verify to a human
queue — the fast set and the escalation path, reached from the agent-tooling
side, on the same premise this project's false-healing metric rests on: an
agent saying it worked is not evidence it worked. **`AgentLens`** keeps an
append-only hash-chained log of calls and decisions for post-incident
forensics, which is `kavach/audit/log.py` with the same stated purpose.

Neither has the loop closed around it — no gate, no inverse, no blast
radius, and `agent-claimcheck`'s own benchmark is described as synthetic —
so the sentence above still holds for the *whole*. But claim-verification
and hash-chained audit should not be presented as ours alone, and a reviewer
who knows that field would notice before we did. The honest form of the
contribution is the assembly and the measurement, which is what §7 already
says.

**One claim deliberately not made.** A search for peer-reviewed measurement of
rate limiting as a control on compounding agent actions returned mostly vendor
and practitioner writing. That is suggestive, not established — one search is
not a literature review, and section 4.2b should not be sold as the first
measurement of a throughput ceiling on that basis. It is enough to say the
control is widely recommended and that this report measures its cost in heals
per hour.

---

## 6c. The field this project is actually in, found late

**Provenance, and it is weaker than anything above.** Everything in this
section comes from **one curated list's one-line descriptions**
([`yzhao062/awesome-auditable-ai`](https://github.com/yzhao062/awesome-auditable-ai),
158 stars, ~224 entries, read 2026-11-06). **No paper here has been read, not
even its abstract.** It is recorded because of what it shows about this
report's search strategy, and every entry below needs checking before it is
cited for anything.

**The point of the section.** Three literature searches were phrased around
*self-healing*, *RCA agents* and *remediation gating*, and each found
convergence. This list is phrased around **auditing agents** — reliability,
monitoring, failure attribution, decision records — and it is a closer
description of what Kavach is than "self-healing" ever was. Kavach's
contribution is a gate, an inverse, a verification step and a hash-chained
record. That is an *auditability* system that happens to act on a RAG
application.

**Mechanism for mechanism, Kavach's parts have names in this field:**

| Kavach's piece | the field's counterpart, as the list describes it |
|---|---|
| `permit()`, ten checks before execution | **AgentSpec** (ICSE 2026), *"a rule language that blocks unsafe actions before they execute"* |
| gate + approval queue | **Aegis**, *"pairs policy checks with approval gates"*; **Impri**, a human approval inbox |
| `validate.py`'s citation and agreement checks | **Proofline**, *"rejects missing or contradictory evidence and gates external actions behind human approval"* |
| every repair declares an inverse; `unwind` | **auditable**, *"re-checks a committed action against current state and can reverse it"* |
| `REQUIRE_SANDBOX` before a HIGH action | **Atomix**, *"wraps tool use in transactions that commit only after conflicts are ruled out"* |
| FR-16 blast radius, 5 starts/hour | **Inspect** (UK AISI), which *"includes approval policies and per-run limits"* |
| §4.2's self-consistency measurement | **τ-bench**'s `pass^k`, and **ReliabilityBench**, which measures consistency and fault tolerance |

**The one to read first** is **Auditable Agents** (arXiv 2604.05485), which
the list says defines **five auditability dimensions, including action
recoverability and evidence integrity**. Those are two of the four things
this project is built around, and a published framework naming them is the
natural structure for §7's positioning paragraph — Kavach could be *scored*
against it rather than described in its own vocabulary. Finding a scoring
framework after the report is written is late; saying so is better than
quietly keeping our own terms because they flatter.

**Two entries are warnings rather than relatives.** **BenchJack** shows
benchmarks can be scored highly *without solving the task*, and
**AgentRewardBench** compares rule-based scoring against expert review. Both
speak to §6's recurring finding — the audit metric that could not fail, the
mock that did not match its failure — from the benchmark side. A project
whose §6 is mostly about its own broken instruments should read them.

**What this does not change.** No claim in §4 moves, nothing here is adopted,
and the convergence argument is unaffected in direction — it is stronger and
better-named than three searches made it look. **What it changes is the
posture**: this report should stop presenting its parts as unnamed and
start using the field's vocabulary where one exists, because a reviewer who
knows this list will otherwise supply it for us.

---

## 7. One-paragraph positioning statement

For the abstract or introduction:

> Autonomous incident remediation with LLMs has converged on a common
> architecture — deterministic evidence extraction, an advisory model reasoning
> over a bounded frame, and a deterministic gate controlling execution — arrived
> at independently by several 2025–26 systems. Kavach implements that pattern on
> a deliberately small scope: four fault classes injected into a separate,
> pre-existing RAG application, diagnosed by a 7B local model behind a gate with
> a bounded blast radius and a mandatory inverse per action. Its contribution is
> not the architecture but the measurement: 80 real injections with 0 false
> heals and every refusal accounted for; a reproducible single-cell defect in
> the model's class-to-name mapping that survived a full machine rebuild; two
> self-reported reliability channels measured and shown to carry no separating
> signal; and a controlled demonstration that stale evidence from a finished
> fault — not model sampling noise — is what destroys diagnostic accuracy, which
> implies that the test-time-sampling remedies dominant in the literature cannot
> fix this failure mode.
# Research notes — where Kavach sits, and what is worth adding

**Written 2026-10-19.** Sources are linked. Anything here that is a judgement
rather than a citation says so.

This exists because "what else could we add" is the question most likely to be
answered badly under deadline pressure — by adding breadth that makes the
claim weaker rather than depth that makes it defensible.

---

## 1. The two benchmarks the report should name

Neither was referenced anywhere in this project until now, and both describe
exactly the methodology Kavach already uses. Citing them converts "we invented
a test harness" into "we implemented the accepted evaluation methodology".

### AIOpsLab (Microsoft Research, arXiv [2501.06706](https://arxiv.org/pdf/2501.06706))

> *a framework that not only deploys microservice cloud environments, injects
> faults, generates workloads, and …*

That is a description of `harness/`. AIOpsLab covers the whole incident
lifecycle — detection, localisation, root cause, mitigation — which is the
same four stages `PRD.md` §10 measures.

**Use it like this:** Kavach is a narrow, deep instance of the AIOpsLab
pattern. AIOpsLab is broad (generic microservices) and has no safety engine.
Kavach is narrow (one RAG workload, four fault classes) and its contribution
is the thing AIOpsLab does not have: a deterministic gate that can refuse the
model. Narrow-and-gated is a defensible contribution; "we also built a
benchmark" would not be.

### ITBench (IBM, arXiv [2502.05352](https://www.alphaxiv.org/abs/2502.05352))

Positioned explicitly as broader than AIOpsLab, which it says *"focuses
primarily on SRE tasks"*. It has a public leaderboard (Artificial Analysis
runs an implementation) for Kubernetes RCA from offline incident snapshots.

**Use it like this:** one sentence in related work establishing that
benchmarking agents on IT automation is an active field with published
leaderboards, and that Kavach reports per-class numbers with denominators in
the same spirit.

### Also worth one line

- **"No Human Required: An Autonomous AI SRE Agent for Elasticsearch"**
  (arXiv [2604.03933](https://arxiv.org/html/2604.03933v1)) — proactive
  staging of remediations against known failure signatures. The honest
  contrast: Kavach deliberately does *not* act proactively, because a
  pre-staged action has no incident to bound its blast radius.

---

## 2. The industry read, and why it flatters this project

From a 2026 survey of AI SRE tooling ([Zentor](https://zentor.ai/blog/best-ai-sre-tools)):

> *detection and triage are largely solved, investigation is the hot frontier
> where the vendor claims cluster, remediation is genuinely automatable only
> in bounded cases, and postmortems are low-hanging fruit almost nobody has
> picked.*

Three of those four sentences are about Kavach.

- **"Remediation is genuinely automatable only in bounded cases."** This is
  the project's entire thesis, arrived at independently. Four fault classes,
  a closed action catalogue, every action with an inverse, a fixed-HIGH tier
  for the one generated action. The report should quote this and say: we
  built the bounded case and measured it.
- **"Postmortems are low-hanging fruit almost nobody has picked."** See §3.1.
- Traversal's piece ([here](https://www.traversal.com/blog/can-ai-sre-find-root-cause))
  argues general LLMs *"stall at symptoms"* and that the limit is structural
  rather than a matter of model size. Kavach has a measurement that speaks to
  this directly: the deterministic cross-check rejected 21 of 21 wrong
  diagnoses. That is independent corroboration from a commercial vendor, and
  it supports the design rather than merely agreeing with it.

---

## 3. What to add, ranked by value per hour

### 3.1 Auto-generated postmortem — **do this one**

**Effort: low. Value: high. Demo value: very high.**

Every input already exists and is already written down:

- the hash-chained audit log — every step, in order, with timestamps
- the evidence frame — the EV-ids the diagnosis cited
- the `permit()` decision — verdict, tier, mode, reasons
- the undo stack — the inverse, and whether it ran
- `pre_fast` / `post_fast` — the fast set before and after

Nothing needs collecting. It is a renderer over `Incident` plus the audit
rows, producing a Markdown postmortem per incident: what broke, what the
evidence said, what the model proposed, what the gate decided, what was
written, what verified, how long each stage took.

Why it is worth the hour: the industry note above says almost nobody has
picked this, it demonstrates the audit trail is real rather than decorative,
and in a live demo "and here is the postmortem it wrote itself" is a better
closing beat than a terminal full of JSON.

### 3.2 Traces into the evidence frame — **only if time allows**

**Effort: medium. Value: medium. Honesty value: high.**

The OTel collector is running in `infra/` and the control plane contains no
OpenTelemetry code at all, so "logs, metrics, traces" is currently two out of
three. The evidence frame has `EV-M*` (metrics), container logs, config and
health — no span data.

Two options, and the cheap one is probably right:

- **Cheap:** stop claiming traces. One sentence in the report: the collector
  is deployed, RCA consumes metrics and logs, and span-level evidence is
  future work. Costs nothing and is true.
- **Real:** add an `EV-T*` block carrying span latency percentiles per
  operation. This would genuinely help `F02`-style latency faults — which
  were dropped, partly for want of this signal.

Recommendation: take the cheap option before the deadline, and name the real
one as future work. A half-wired trace path that RCA does not consult is worse
than an honest gap.

### 3.3 A provider comparison as a first-class result — **nearly free**

Already measured, just not yet written up as a contribution:

| model | applies | where it runs |
|---|---|---|
| gpt-oss-120b | 10 / 10 | Groq |
| gemini-3.8-flash | 7 / 10 | Google |
| llama3.1 / 3.2 / qwen2.5:7b | 0 / 30 | local, Ollama |

The interesting part is not that bigger models are better. It is **what they
fail at**: the local models diagnose correctly (10/10 on F07/F08 in earlier
runs) and cannot write a unified diff, failing on content — these files' lines
begin with `- `, so a deleted line needs two minus signs and they write one.
Diagnosis and patch-writing are separable capabilities, and the gap between
them is where a safety gate earns its place.

Pair it with the correction in ADR 0011: the first version of this measurement
said 0 of 15 and blamed the models, when the largest single cause was Kavach
writing patch files without a trailing newline. **A measurement is a finding
about the instrument until proven otherwise** — that is a more valuable
sentence for a report than any of the numbers.

### 3.4 Second target workload — **no, not before the deadline**

It would prove generality, which is the strongest criticism available against
the project ("you healed one app"). It is also days of work: a second
manifest, baseline, fast set, injectors and detector tuning.

Better answer for the same criticism, at an hour's cost: write the
"onboarding a second workload" section of the report as a concrete procedure
against the existing seams — `DetectorSpec`/`DetectorRegistry`, the action
registry, `kavach.yaml` — and state honestly that it has not been exercised.
A reviewer respects a named limitation more than a rushed second target.

---

## 4. What NOT to add

**Capacity and autoscaling** — the "what if Flipkart Big Billion Days slows
down" question. The honest answer is that Kavach would detect nothing it
recognises, return `UNKNOWN` or `INSUFFICIENT_EVIDENCE`, and escalate to a
human, which is correct behaviour.

Do not add it. A traffic surge is a capacity problem; HPA and Karpenter solve
it and solve it well. Kavach heals **correctness and configuration**
regressions in AI applications. Conflating the two would weaken a claim that
is currently sharp, and `FR-30` plus `AGENTS.md` forbid any scaling action
anyway. The right report sentence is one that draws the boundary deliberately
rather than apologising for it.

**Proactive remediation** — pre-staging fixes against known signatures (the
Elasticsearch paper). Attractive and wrong here: an action taken before an
incident has no incident to bound its blast radius, and the blast radius is
load-bearing.

**More fault classes** — F02, F03, F05 and F09 were each dropped for a stated
reason that is still true. Reviving one to make the catalogue look fuller
would mean an injector that does not honestly inject, which `AGENTS.md`
forbids outright.

---

## 4a. A latent bug found while writing this, and what it costs

**Every LLM diagnosis this project has measured ran within 10% of its
context window, and at least one exceeded it.**

Measured across six real incidents on 2026-10-19, from the API's own
records:

| incident | prompt | completion | total | window |
|---|---|---|---|---|
| INC-191611 | 3753 | 405 | **4158** | 4096 — **over** |
| INC-191650 | 3752 | 322 | 4074 | 4096 |
| INC-191014 | 3744 | 263 | 4007 | 4096 |
| INC-190935 | 3746 | 283 | 4029 | 4096 |
| INC-191351 | 3420 | 349 | 3769 | 4096 |
| INC-191321 | 3420 | 310 | 3730 | 4096 |

Ollama was serving a 4096-token window and `num_ctx` was never set.
Exceeding it is not an error: Ollama slides the window and discards the
OLDEST tokens — the system prompt and the opening of the instructions — so
the model loses the rules it is being judged against and still returns a
well-formed reply. Nothing in the response says it happened.

`num_ctx` is now set to 8192 explicitly, roughly double the worst case
observed and well inside what qwen2.5 and llama3.x support. Verified
served at 8192, still entirely on GPU.

**What this costs, stated plainly.** Every RCA accuracy figure this project
has published was measured under a window that was sometimes exceeded. The
direction of the error is knowable: truncation can only remove instructions,
so the published numbers are a **floor**, not a ceiling, and the model may be
better than recorded. They should be re-measured before the report quotes
them. The `make bench` run started tonight uses the containerised API, whose
image predates this fix, so its LLM-accuracy column carries the same caveat;
its MTTR figures do not, because repairs are driven by the deterministic
path.

This belongs in the report as a methods note rather than being quietly
corrected. It is the second instrument bug found in two days — see ADR 0011
on the missing trailing newline — and two is a pattern worth naming.

## 5. Open items, in the order I would do them

1. ~~`make bench` full 4×5 run~~ — **finished 2026-10-19 08:55.** 20/20
   injections, 0 false heals, target clean 20/20, chain intact. It also
   produced the finding below.
2. ~~Postmortem renderer~~ (§3.1) — **built**, `make postmortem`
3. ~~Re-measure RCA accuracy at `num_ctx=8192`~~ — **done, and the window
   was innocent.** F07 scores 0/10 at both 4096 and 8192; the cause is the
   evidence frame's PromQL range, not the context window. See
   `docs/decisions/0013`. F01, F06 and F08 need no fixed-frame re-run —
   the bench measures all three on the current frame across fresh frames and
   scores 5/5 each, which is strictly better evidence than a frozen frame.
   F07 is the only class the frame change broke.
4. Report and slides — cite AIOpsLab and ITBench in related work
5. Re-state the MTTD acceptance target with its window arithmetic. 48.5s
   median against a < 30s target, where two of four detectors claim on 60s
   rate windows. The target was set before the detectors existed.
6. `make scenario`, three consecutive clean runs an hour apart
7. Decide the human baseline: run it with a teammate, or record the decision
   to drop it. It is currently neither.
8. The one-line `allowed_actions` decision for `apply_patch` (ADR 0012)

---

## 6. What the bench found that no single run could

**F07 healed 0 times out of 5**, and the reason is a property of the design
rather than a bug.

`runner.approve()` re-detects and re-diagnoses instead of replaying the
parked plan — deliberately, because the world may have moved while the
approval dialog was open and a replayed plan would restore a value that was
true when it opened. The cost is that **an approved incident is diagnosed
twice, and the model has to be right both times.** qwen2.5:7b got F07 right
on 2 of 5 first frames; both of those then flipped to F06 on the second
frame and the cross-check correctly refused them.

Three consequences worth writing up:

- The headline §4.3 result — qwen 10/10 on F07 — was **decoder determinism
  on one frozen frame**, not accuracy. Across fresh frames the same model
  scores 2/5. This is the same class of error as the two instrument bugs in
  §4a and ADR 0011: the measurement described the rig, not the system.
- **The safety property held under the failure.** Five F07 injections, five
  escalations, nothing written, target left as found every time. A system
  that healed F07 by acting on an F06 diagnosis would look better on the
  results table and be worse.
- There is a cheap, honest improvement available: when the deterministic
  detector is unambiguous, do not re-run RCA on the approved path. The
  operator approved a decision that deterministic detection reached; routing
  the re-derivation through a model that may disagree with it discards the
  approval. `runner.approve()` already carries a comment describing exactly
  this failure for F01. The bench shows it is not hypothetical — it is the
  whole F07 column. **Recommended, and not done:** it changes approval
  semantics, which is the operator's call, not an overnight one.


---

## 7. Two persistence findings, one fixed and one left for you

Both surfaced while rebuilding the API image for the `num_ctx` fix.

### 7.1 The audit log lived in the container's writable layer — FIXED

`/app/harness/audit/kavach.jsonl` had no volume and no bind mount behind
it. `docker compose down`, `up --build`, or any rebuild would have
destroyed the hash-chained log without a word — 213 rows at the time,
including every incident from the overnight bench.

Copied out and verified intact before anything was touched, then
bind-mounted and migrated. A recreate and then a full rebuild took it to
215 rows with the chain still intact, which is the test. Evidence that only
exists inside a container is not evidence, it is a cache.

A second hole came out of the same investigation and is also fixed: the
first audit row any incident wrote was `permit`, and a diagnosis the
cross-check refuses returns long before the gate. **Every refusal — the
exact evidence for "no wrong diagnosis has ever driven a repair" — was
absent from the append-only log.** There is now a `diagnose` row on both
arms, so the denominator is recoverable from the log and not just the
numerator.

### 7.2 `GET /v1/incidents` reads memory only — ~~NOT fixed, your call~~ **FIXED 2026-10-20**

> **Closed by [ADR 0020](decisions/0020-incidents-are-read-from-the-store-and-the-bench-scores-two-answers.md).**
> `Incident.from_dict` inverts what the store persists, so the existing API
> mappers serve a restored incident and the reconstruction layer this note
> worried about was not needed. Verified against a real container restart:
> 50 incidents and 89 LLM calls where there were 0, and `make postmortem`
> renders an incident that exists only in Postgres. A restored incident is
> readable and **cannot be approved** — `_awaiting` is memory and is never
> repopulated. Alerts still read memory, on purpose; the reasoning is in the
> ADR.

Incidents **are** durably stored. All 137 of them are in Postgres with full
RCA payloads, on a volume, and `IncidentStore.get()` and `.recent()` both
exist. Nothing has been lost.

But neither incident route uses them:

- `GET /v1/incidents` returns `runner.incidents()` — the in-memory cache
- `GET /v1/incidents/{id}` 404s when memory misses, with the record sitting
  in Postgres

So after any API restart the console's history is empty and
`make postmortem` prints "no incidents recorded yet", even though the data
is right there. For a demo whose closing beat is the postmortem, that is
worth knowing before the day.

**Why it is not fixed here.** The stored payload does not validate directly
as `IncidentOut` — `routes._detection()` and `routes._rca()` do real shape
transformation, so the fallback needs an `Incident.from_dict()` or a
dict-shaped path through those helpers. That is a new reconstruction layer
on the API's read path, which is more than a fallback and more than should
be added unprompted at the end of an unattended run. The durable data is
safe either way, so there is no urgency and no risk in waiting for a
decision.

## 8. The control plane spent 83 minutes on a model nobody chose

Found at 05:03 on 2026-10-19, while starting the P8 three-run rehearsal.
Three of the four acts failed. The cause was not in any of them.

`infra/docker-compose.yml` declares
`KAVACH_LLM_MODEL: ${KAVACH_LLM_MODEL:-llama3.2}`. Compose reads `.env` from
**the compose file's directory**, so a `docker compose -f infra/...` invoked
without `--env-file .env` never sees the repo-root `.env` — and every
defaulted variable quietly takes the fallback written in the compose file.
The rebuild at 03:46 was issued that way. `.env` said
`qwen2.5:7b-instruct`; the running API said `llama3.2`.

`Makefile` line 18 documents this exact trap, which is why `COMPOSE` carries
`--env-file .env`. The rebuild was done by hand, bypassing it.

**What it cost, precisely.** Four incidents between 03:52 and 05:08 were
diagnosed by the wrong model. All four escalated with nothing written, because
`llama3.2` answered F06 to an F01 fault and the deterministic cross-check
refused it. The target was left clean each time.

**What it did not cost.** Every published figure predates the rebuild:

| artifact | model recorded | when |
|---|---|---|
| overnight bench (20 injections) | `qwen2.5:7b-instruct` | last incident 03:23 |
| `p6-f07-rca-qwen.json` | `qwen2.5:7b-instruct` | 2026-10-17 17:13 |
| the three ADR 0013 A/B runs | `qwen2.5:7b-instruct` | 03:36, 03:39, 03:42 |

Establishing that took a query against Postgres, because **no artifact
recorded which model produced it.** That is the actual defect. `/v1/system`
has reported the live model all along (`Ollama, Kavach path | model ...`) and
nothing read it.

**Fixed:** `harness/kavach_baseline.py` gains `rca_model()`, and both
`report.py` and `scenario.py` now stamp `rca_model` into their JSON artifact
and print it in the preflight header. `llm/client.py` already carried the rule
this violated — *a result that cannot say which model produced it is not a
result* — stated for `LlmResponse.provider` and never applied to the harness.

**Not fixed, and worth a thought:** nothing *refuses* to run when the live
model differs from the one `.env` names. Recording it makes the mistake
visible afterwards; it does not prevent it. A preflight comparison would, but
the harness does not read `.env` today and adding dotenv parsing to four
scripts to guard one class of operator error is a worse trade than printing
the model where a human sees it before the first act.

The cheap discipline, meanwhile: bring the stack up with `make up`, never a
bare `docker compose`.

## 9. Thirteen harness scripts cannot run from a clean shell

**Found:** 2026-10-20, auditing after the same bug hit twice.

`report.py` and `scenario.py` both read `KAVACH_TARGET_ADMIN_TOKEN` from
`os.environ` only. No Makefile target exports it, so both 401'd on their
first config write - `make offline` died on it, and `make bench` would have
wasted an eight-hour overnight run. Both now read through `Settings`, which
anchors to the repository root (`config.py`, `_env_files`).

A full audit found **thirteen more** with the same defect and no
`--admin-token` flag to work around it:

> `ablation_undo`, `human_baseline`, `kavach_baseline`, `p5_gate_live`,
> `p6_f01_live`, `p6_f07_live`, `p6_f08_live`, `rca_f01_live`,
> `rca_f07_live`, `rca_f08_live`, `runbook_baseline`, `stability_f07`,
> `window_sweep_f06`

Only `patch_live.py` reads `settings.target_admin_token` directly.

**Deliberately not fixed.** Each has already produced its artifact, and the
two on the critical path - the bench and the demo - are repaired. The
consequence is recorded rather than patched: **anyone reproducing these
results must export `KAVACH_TARGET_ADMIN_TOKEN` first**, or they will see a
401 that looks like a target fault.

The pattern is worth more than the fix. Every one of these scripts was
written, run successfully, and committed - because the author's shell
happened to have the variable exported. A script that works only in the
environment it was written in is not reproducible, and nothing in
`make check` can see the difference.

---

## 10. Every F06 diagnosis contradicts itself, and nothing checks

**Found:** 2026-10-20, investigating why F06 dropped from 5/5 to 3/5 between
the two benches (`bench-20261020-mttd.json`, report draft §4.1). The anomaly
was real. What it led to is bigger than the anomaly.

### The observation

`Diagnosis` (`rca/schema.py`) requires the model to emit **both** a
`fault_class` code and a `fault_name`. `diagnose.txt` line 149 asks for *"the
short name from the list above"*, and the list twenty lines earlier reads
`F06  Retrieval collapse` and `F07  Prompt version regression`. Both names
are correct in the prompt.

Every diagnosis in run B, grouped by the class code the model emitted:

| code emitted | n | `fault_name` emitted | correct? |
|---|---|---|---|
| F01 | 10 | Primary LLM endpoint outage | **10/10** |
| F07 | 4 | Prompt version regression | **4/4** |
| F08 | 10 | Configuration or environment regression | **10/10** |
| **F06** | **13** | **Prompt version regression** | **0/13** |

Thirty-seven diagnoses in all: twenty first draws plus the seventeen second
draws that approval produced.

`F06` + *"Prompt version regression"* is not a valid pair in the catalogue the
model was given. It emitted that pair **thirteen times out of thirteen** — in
the three F06 incidents that **resolved successfully**, as well as in the ones
that escalated. There is no lookup table to blame: `fault_name` is a required
field of the model's own constrained output, and no code in `kavach/` derives
or rewrites it.

### CONFIRMED on independent data, 2026-10-21

The table above was produced by **replaying** diagnoses already written to the
memory ring. A replay cannot distinguish a property of the model from an
artefact of one night's sampling, so this section recorded the prediction run C
would have to satisfy — *F06 ~0/5, the other three ~5/5* — before run C
started. `fault_name` was then wired into `report.py` as a measurement
**nothing gates on** (commit `495daa0`) so that observing it could not change
any published figure, and run C measured it live.

| code emitted | run B (replayed) | **run C (live)** | pooled |
|---|---|---|---|
| F01 | 10/10 | 5/5 | **15/15** |
| F07 | 4/4 | 3/3 | **7/7** |
| F08 | 10/10 | 4/4 | **14/14** |
| **F06** | **0/13** | **0/8** | **0/21** |

**Twenty-one for twenty-one, and not one incoherent pair in the other 36.**
The prediction was exact rather than approximate. This is a reproducible
property of `qwen2.5:7b-instruct` on `diagnose.txt`, and it should be reported
as such rather than as an observation from a single bench.

What this does *not* establish: whether the cause is the prompt's ordering, the
catalogue's wording, the model's tokenisation of the two similar descriptions,
or something else. Nothing here isolates it. (The recommendation that stood
here when this was written — add the coherence check — was withdrawn on
2026-11-02 by ADR 0021; the *confirmation* below is unaffected, only the
proposed response to it.)

### CONFIRMED AGAIN, 2026-11-02, on a host rebuilt from empty

Run D is the strongest test this finding could have got, and it was not
designed: on 2026-11-01 a service centre formatted the machine's SSD. Docker,
Ollama, the model weights, the images, the database volume and the corpus were
all reinstalled from nothing (§12). Run D therefore shares **no system state
whatsoever** with runs B and C — only the repository and the model's name.

| code emitted | run B (replayed) | run C (live) | **run D (rebuilt host)** | pooled |
|---|---|---|---|---|
| F01 | 10/10 | 5/5 | 5/5 | **20/20** |
| F07 | 4/4 | 3/3 | 3/3 | **10/10** |
| F08 | 10/10 | 4/4 | 5/5 | **19/19** |
| **F06** | **0/13** | **0/8** | **0/7** | **0/28** |

**28 for 28 on F06. 49 for 49 on everything else.** No gradient, no partial
credit, no drift between machines. The defect is exactly one cell of the
mapping — `F06` → *"Prompt version regression"* — and it survived a full
reinstall of every piece of software underneath it.

That rules out a whole family of explanations worth naming, because each would
have been a plausible first guess:

- **not** a corrupted or partially-downloaded model blob — the weights were
  re-pulled
- **not** accumulated state in Ollama, the vector store or Postgres — all empty
  at the start
- **not** a stale prompt file on disk — the repository is the only thing that
  carried over, and it is the thing we are claiming is responsible
- **not** one night's sampling — three nights, three weeks apart

What remains is what §10 said from the start: something about `diagnose.txt`
and this model binds that code to that name. We still have not isolated
*which* something. The cause is untouched by a third confirmation; what the
third confirmation *did* change is the response, since run D's recorded
`escalation_reason` is what showed the coherence check to be worthless as a
gate (ADR 0021, below).

### A second finding from run C: the F06 attractor

Run C's four wrong answers were **the same wrong answer**: `F06` at confidence
**0.95** proposing `rollback_prompt`, given to injected F06, F07 **and** F08 —
three of them on consecutive injections (rep 4), with a fourth on F07 rep 5.

| injected | rep | model said | refused by |
|---|---|---|---|
| F06 | 4 | F06 (0.95) → `rollback_prompt` | `repair_permitted` |
| F07 | 4 | F06 (0.95) → `rollback_prompt` | `repair_permitted` + `deterministic_agreement` |
| F08 | 4 | F06 (0.95) → `rollback_prompt` | `repair_permitted` + `deterministic_agreement` |
| F07 | 5 | F06 (0.95) → `rollback_prompt` | `repair_permitted` + `deterministic_agreement` |

Two things follow and only the second is a claim.

**Not claimed:** why. Three consecutive injections collapsing to one answer
looks time-correlated rather than random, but nothing here isolates a cause and
the report says so rather than speculating.

**Claimed:** the model's self-reported confidence was at its **maximum exactly
where it was most wrong**. Any gating policy keyed on confidence — a threshold,
a weighted vote, an "auto-approve above 0.9" shortcut — executes all four of
these. This is the concrete argument against the most natural simplification
anyone proposes to the gate, and it is now measured rather than asserted.

### The attractor across all four runs, 2026-11-02

Recomputed over every bench artifact rather than run C alone. The model gave a
wrong fault class **11 times in 80 injections**:

| | wrong | class named | confidence | action proposed |
|---|---|---|---|---|
| run A | 3 | F06 ×3 | 0.95 · 0.95 · 0.90 | *field not recorded yet* |
| run B | 3 | F06 ×3 | 0.95 ×3 | *field not recorded yet* |
| run C | 3 | F06 ×3 | 0.95 ×3 | `rollback_prompt` ×3 |
| run D | 2 | F06 ×2 | 0.95 ×2 | `rollback_prompt` ×2 |

**Eleven wrong answers; eleven of them F06.** Ten at 0.95, one at 0.90. Every
one where the action was recorded proposed `rollback_prompt`. Ten of the eleven
fired on injected F07 — the class whose detector reads a prompt hash, so whose
evidence frame carries the least retrieval signal.

This is a **single error mode**, not a failure rate. Under-determined evidence
collapses to `F06` + *"Prompt version regression"* + `rollback_prompt` + `0.95`,
every time, on two different builds of the machine. A system with one
characterised error mode is a system whose gate can be argued for from data,
which is what §4.4 of the report now does.

### The trigger, hinted at the same day by a rehearsal going wrong

"Under-determined evidence" was the interpretation, with nothing isolating it.
Later on 2026-11-02 a demo rehearsal handed over a contrast that points at it.

`make scenario` act 2 injects **F08 alone**, but act 1 ninety seconds earlier
is an endpoint outage and `llm_error_ratio` is a `[2m]` rate. `drain()` was
clearing that window down to the F01 *detector's* firing threshold (0.50)
instead of the ceiling the RCA frame itself states (0.20), so act 2 diagnosed
against a frame holding **0.2697 against "expected < 0.20"** — the real config
drift plus one phantom anomaly. Every F06 signal in that same frame was
healthy: similarity 0.655, kept chunks 2.857, empty context 0.0, corpus 30/2,
prompt hashes unchanged. **Zero retrieval evidence, and the model still said
F06**, twice in three tries.

| F08 first-draw accuracy | n | correct |
|---|---|---|
| clean frame — the four bench runs | 20 | **19 (95%)** |
| one extra anomaly in frame — act 2 | 3 | **1 (33%)** |

So the collapse looks **ambiguity-driven**: one anomaly and the model reads the
evidence correctly; two and it goes to F06 whatever the second one is. That
also explains why ten of the eleven wrong answers landed on injected F07 —
F07's frame is the one carrying least retrieval signal, so it is the most
under-determined of the four by construction.

**The limits are real and this is not yet a result.** n = 3. The contrast is
bench-versus-scenario, which differ in more than the error ratio, so it is
confounded. It is a hint worth one experiment, not a measurement: F08 on a
clean frame versus F08 with `llm_error_ratio` driven just over 0.20, ten reps
each, nothing else changed — the one-variable shape that settled ADR 0013.
Logged as §9 item 14 in the report and flagged there as the highest-value
experiment still undone.

### The experiment ran the same evening. It refused the hypothesis.

`harness/ambiguity_f08.py`, artifact `ambiguity-f08.json`. One variable, ten
reps per arm, frame collected once per arm so the windows cannot drift, no loop
so no blast-radius cost. Both arms asserted valid: deterministic detection
returned F08 and `max_tokens` was marked `DIFFERS` in each.

| arm | `llm_error_ratio` in frame | named F08 | approved |
|---|---|---|---|
| A — clean | 0.0 | **10/10** at confidence 0.9 | **10/10** |
| B — one contaminant | 0.4091 | **0/10** | **0/10** |

The effect is enormous and the direction is right. **The mechanism is not.**
Arm B's wrong answers were **nine F01 and one F06**. The model followed the
contaminating metric to the class that metric belongs to, and said so:

> *"EV-M06 shows llm_error_ratio = 0.4091 (healthy: < 0.20), indicating the
> model endpoint is refusing connections or returning errors… EV-C04 and EV-C07
> show that the max_tokens and config_hash settings have drifted from their
> known-good values, but this is not enough to rule out F01."*

That is not degeneracy. It saw both anomalies, weighed them, and preferred the
louder one — a defensible error on a frame that really did contain grounds to
suspect F01. **So the hypothesis above is withdrawn**: ambiguity does not
reliably summon F06, and the attractor's trigger is unexplained again.

What the experiment does establish is narrower and more useful: **evidence-frame
hygiene dominates diagnostic accuracy.** Residue from a fault that is already
over, comfortably inside the range every detector tolerates, moved a fault
class from perfect to zero. The frame is not a passive report of the system;
its contents decide the answer.

**Corrected later the same evening: it is not one metric.** This first read
"one stale windowed metric", which overstates the attribution. Arm B's frame
carried **at least two** residues of the preceding outage — the elevated
`llm_error_ratio` and connection-error lines in the log evidence. In the
reasoning text, **10 of 10** arm-B diagnoses mention a connection problem
against **0 of 10** in arm A. The variable is "the frame remembers a previous
fault", across more than one channel. Arm A is untouched by the correction: it
cites `EV-M06 = 0.0` and mentions no connection error anywhere, so the control
is sound and the 10/10 stands.

### The dose sweep failed, and the failure is worth more than the sweep

Artifact `ambiguity-f08-dose-sweep.json`, kept as evidence of a method problem
rather than as a dose response. Four dosed arms were attempted at target
ratios 0.25 / 0.30 / 0.35 / 0.45.

| arm | aimed at | frame actually carried | result |
|---|---|---|---|
| 0.25 | (0.21, 0.29) | **0.1744** — *below the 0.20 ceiling* | 10/10, i.e. a control |
| 0.30 | (0.26, 0.34) | 0.2027 — barely abnormal | 10/10 |
| 0.35 | (0.31, 0.39) | never reached | invalid |
| 0.45 | (0.41, 0.49) | never reached | invalid |

Three distinct defects, all mine:

1. **Dilution between aiming and collecting.** `build_frame` runs a fast-set
   pass before collecting, adding healthy calls and dropping the `[2m]` ratio
   by 0.065–0.094. The arm labelled 0.25 reached the model at 0.1744.
2. **The missing validity condition.** The harness asserted detection returned
   F08 and `max_tokens` differed — both of which prove the *fault* is in the
   frame, neither of which proves the *contaminant* is. A dosed arm whose
   frame is clean is a second control, and counting it as a dose is precisely
   how a null result gets published as a curve.
3. **The log channel, which nothing drains.** `settle_below()` waits on the
   metric only. Connection-error log lines outlive the metric window, and a
   control arm run minutes after a dosed arm answered **F01 on a frame whose
   error ratio was 0.0**, quoting `EV-L01`'s ConnectionError:

   > *"EV-L01 shows a ConnectionError when trying to connect to the toxiproxy,
   > indicating an outage of the LLM endpoint. EV-M06 reports an
   > llm_error_ratio of 0.0, which is near zero…"*

   The frame therefore has **at least three independent memories** of a
   finished fault — the metric, the logs, and whatever the detector reads — and
   draining one is not draining the frame. **Eighth instance of this project's
   most persistent root cause**, and the first time it has appeared inside the
   evidence frame rather than in a detector or a harness threshold.

What the two partial arms do say, read only as what they are: at a frame value
of **0.2027**, just over the threshold where the frame begins calling the value
abnormal, the model was still **10/10 correct and produced no F06 at all**. At
0.4091 it was 0/10. So the transition is **sharp rather than gradual**, and the
low end gives no support to the attractor-as-fallback reading either.

**A real sweep needs all three fixes.** Dosing by outage intensity instead of
target ratio is done; asserting the contaminant is in the frame is done;
draining or windowing the log evidence between arms is **not**. Until it is,
successive arms contaminate each other and any curve is an artifact of run
order rather than of dose.

Two details worth keeping:

- **The gate caught all ten.** 0/10 approved in arm B against 10/10 in arm A.
  Nine of those refusals blocked `switch_llm_endpoint`, a repair that would
  have moved the endpoint while the real fault was a config drift. This is the
  cleanest demonstration in the project of the deterministic layer earning its
  place — measured precisely where the model fails.
- **Only the single F06 answer is degenerate**, and it is self-contradicting in
  its opening clause: *"LLM error ratio is near zero (0.4091)"*, having been
  handed 0.4091. It also cites `prompt_file_hashes` as differing when they were
  unchanged. That row carries the attractor's confabulation signature; the nine
  F01 rows do not. Whatever the attractor is, it is not simply "two anomalies".

**Where it leaves the question.** Arm B landed at 0.4091, near the top of the
(0.20, 0.50) band, while the accident sat at 0.2697 and gave F06 twice. A dose
sweep at ~0.25 / 0.30 / 0.35 / 0.45 is the obvious successor, and it separates
two real hypotheses: the attractor as *what the model reaches for when nothing
in the frame is decisive*, versus the attractor as a *trained groove* in the
prompt. This experiment can only say that at the loud end, the model is not in
the groove — it is reading the evidence.

The harness defect itself is fixed (`FRAME_ERROR_RATIO_CEILING`, commit
`dca303a`), so the fix and the finding are independent: the demo now
demonstrates what it claims, and the observation stands on the artifacts
`scenario-20261102-f08-tail.json` and `scenario-20261102-r2.json`.

And the confidence argument gets sharper with run D's full distribution, which
separates two claims that are easy to conflate:

| | n | confidence range | at 0.95 |
|---|---|---|---|
| correct | 18 | 0.80 – 0.95 | 8 |
| **wrong** | 2 | **0.95** | 2 |

High confidence does **not** predict error — 8 correct answers sit at 0.95 too.
The finding is stronger and simpler than that: **the two populations do not
separate at all.** There is no threshold to pick. `>= 0.95` admits both wrong
answers; anything higher admits nothing; anything lower admits them plus
everything else. A reviewer proposing confidence-gated autonomy is proposing a
filter that cannot be configured to work on this data — not one that performs
worse than ours.

### Why it matters more than the F06 anomaly it came from

**1. It is a free confusion signal that nothing reads.** The deterministic
validator has ten checks and `deterministic_agreement` compares the *code* to
the detector. Nothing compares `fault_name` to the catalogue entry for the code
beside it. A one-line check would have flagged **every F06 diagnosis in this
bench**, including the ones that healed.

**2. `F06 5/5` is a weaker result than it reads as.** F06's class accuracy is
5/5 first-draw in both benches. But by the model's own prose it understood all
five as *prompt regression* — it wrote F07's name, and in `INC-210032` it also
proposed F07's repair (`rollback_prompt`, rejected by `repair_permitted`,
below). The code field was right while the stated understanding was not. That
is the ADR 0013 confusion present at **13/13**, where the escalation rate shows
it at 2/5.

**3. Fixing it would invert the headline numbers, so it is not being fixed
here.** A `fault_name` coherence check added to the validator would reject
every F06 diagnosis, taking F06 from 5/5 to 0/5 and auto-resolution from 70% to
55%, days before a demo. That is a decision for the project owner, not a
quiet tightening — **it is recorded, not applied.** `AGENTS.md` forbids
weakening a check to make something pass; it does not license adding one whose
effect on the results has not been agreed.

### RESOLVED 2026-11-02 — the check is not being added, and the old recommendation was wrong

The recommendation above was *"add the check, re-run the bench, report before
and after."* **Withdrawn**, by [ADR
0021](decisions/0021-the-fault-name-coherence-check-is-not-being-added.md).

It assumed the check had a safety benefit whose price was the F06 column.
Re-deriving the benefit from the four artifacts shows it has none. Partition
the F06-emitting diagnoses by whether they were right:

| | what the gate did | what the name check adds |
|---|---|---|
| injection was F07/F08 — 11 rows, four runs | **refused, 0 of 11 executed** | nothing |
| injection really was F06 — 11 rows, C+D | 9 healed, 2 refused | **rejects all 9 correct heals** |

The check's unique catch set is the *correct* answers. Point 1 above said as
much without drawing the conclusion — "would have flagged every F06 diagnosis,
**including the ones that healed**" — and "including" turns out to be the whole
story, because the ones it flags *beyond* what the existing gates already catch
are only the ones that healed.

The reason is visible in runs C and D's `escalation_reason`, which runs A and B
did not record. All five wrong rows were refused with **both**
`repair_permitted` ("proposed `rollback_prompt`, but F06 may only use
`rollback_config`") and `deterministic_agreement` ("LLM says F06, deterministic
detection says F07"). So the model is not emitting *F06 with the wrong name*;
it emits a coherent **F07** diagnosis in which exactly one field — the class
code — is corrupted. Name says F07. Proposed action says F07. Only
`fault_class` says F06.

Both gates that catch the real errors read the **action**. That field stays
coherent with what the model actually believes, so it discriminates. The name
field is wrong on every F06 row, healed or escalated, so it discriminates
nothing. A constant cannot be a gate.

The finding this leaves is better than the check would have been: **the safety
here comes from cross-checking the proposed repair, not the stated class.** The
class code is the least reliable field in the diagnosis and the gate that
routes on it is backstopped by two that ignore it. That also names the
architecture's thin spot — a fault whose correct repair happens to be
*permitted* for the mis-bound class defeats `repair_permitted` and leaves only
`deterministic_agreement`, one check deep. ADR 0021 logs it for the risk
register.

What stays open is the *cause* of the mis-binding, which nothing here isolates.

### The second gap, from the same investigation — **FIXED 2026-10-20**

> **Closed by [ADR 0020](decisions/0020-incidents-are-read-from-the-store-and-the-bench-scores-two-answers.md).**
> `report.py` now records `llm_action` and `escalation_reason`, scores the
> repair against the **injected** class, and prints the joint table. Replayed
> over run B's 37 diagnoses it found what is written below **and one more
> thing nobody predicted**: two incidents where the class was WRONG and the
> repair was RIGHT. Action accuracy 33/37 beats class accuracy 32/37 — the
> repair the model reached for was right more often than the label it wrote.
> The rest of this section is the state before that measurement.

**The bench scores the class the model names, not the repair it picks.**
`harness/report.py` records `llm_class` only; `candidate_repair` is on the wire
and unread. The validator does check it, as `repair_permitted`. Run B's six
escalations split:

| rules that fired | n | what the model did |
|---|---|---|
| agreement only | 3 | named the wrong class |
| agreement **+** repair permitted | 2 | wrong class **and** an action that class may not use |
| **repair permitted only** | **1** | **right class, wrong repair** |

`INC-210032` is that last row: detection F06, diagnosis F06 at 0.95, agreement
satisfied — and `rollback_prompt` proposed for a retrieval collapse. **The
harness counts it in the 17/20 as a correct diagnosis.** It healed nothing.

To measure it: `report.py`'s `Run` would carry `llm_action` from
`rca.diagnosis.candidate_repair` and `escalation_reason` verbatim, and report
**class accuracy** and **action accuracy** separately with the joint cell
`(class right, action wrong)` called out, because that is the cell a reviewer
asks about. Both fields already come back from `GET /v1/incidents/{id}` —
which is how this note exists.

### Two smaller things run B settles

**The F06/F07 confusion is bidirectional.** ADR 0013 recorded it one way.
`INC-230050` is the reverse: detector F06, model F07 at 0.95, with
`rollback_prompt` proposed. Both faults present as lost grounding and the model
is choosing between them on evidence that does not separate them.

**The second draw is where classes lose, not the first.** `runner.approve()`
re-detects and re-diagnoses by design. F06 is 5/5 on the first draw in both
benches and both of its run-B failures were second draws; F07 is 2/5 first-draw
in both, and of four correct first draws across the two runs, one survived the
second. The frames are not identical — the second is rebuilt after detection
and the pre-fast set have run — so whether the second draw is harder or the
model is unstable is **not determined** by these forty injections.

**None of this produced a false heal.** Forty injections, forty clean targets.
The gate caught every failure above, including the one the metrics score as
correct, which is an argument for the gate rather than against the metric.

---

## 11. Kavach cannot start healing by itself, and the constraint that says so expired

**Found:** 2026-10-20, surveying comparable projects on GitHub for related
work. The survey's most useful output was not a feature to copy. It was a
question none of them would have to answer and this project does.

### The gap

There is **no background detection tick and no inbound alert path.** Grepping
the control plane for a scheduler, a repeating task, or an Alertmanager
webhook returns nothing; the only `while True` is the event bus's per-
subscriber queue. A loop starts exactly one way: a human or a harness calls
`POST /v1/loop/run`.

Every comparable system is triggered by the system under management:

| | trigger |
|---|---|
| Red Hat EDA + AAP demo | Prometheus → Alertmanager → Event-Driven Ansible |
| Kubernaut | detects signals itself, autonomous mode end to end |
| SRE-Agent-App | continuous OODA loop |
| **Kavach** | **an operator presses a button** |

So the honest answer to *"is it autonomous?"* today is: **it executes
autonomously once a human triggers it.** For a project whose title is
"autonomous self-healing", that is a weak sentence to have to say.

### The constraint was deliberate, and its precondition expired

`ROADMAP.md`, written before the safety engine existed:

> **No background detection tick, so no unattended healing.** A timer that
> detected and healed on its own would need the mode gate, and `permit()`
> does not exist until P6 (`docs/decisions/0006`, amendment). The loop
> therefore runs when an operator asks it to, from the console or a harness.
> **This is the constraint that keeps the missing safety engine honest, and it
> must not be removed before P6 lands.**

That was right. **P6 landed, and so did P8.** `permit()`, the three modes, the
blast radius, the circuit breaker, the audit chain and the approval flow all
exist and are measured. The condition attached to the constraint was met weeks
ago and nobody went back to lift it — a scaffold that outlived the thing it
was holding up, which is the same shape as `log_level` being dead
(ADR 0018) and `otlp_endpoint` being dead (ADR 0016), one layer up.

### What adding it would actually cost

Small, and that is the point — every hard part is already built. The tick
would call the same `run_once` path the console calls, so it inherits
`permit()`, `SIMULATION` as default, the blast radius that already paces
`make bench` to eight hours, and the audit chain. Nothing new is trusted.

**It should ship disabled.** `KAVACH_DETECT_INTERVAL_S=0` meaning off, so
unattended healing is something an operator turns on rather than something a
deployment discovers. Shipping a genuinely unattended healer on by default,
days before a graded demo, would be the one change in this project most likely
to produce an unexplained incident during it.

### What the survey said about the rest

Ranked by value over cost, and only the first is recommended before the
deadline:

1. **Autonomous trigger** — above.
2. **Graduate unknowns into knowns.** The strongest idea found, from a
   practitioner write-up: *"build the feedback loop that converts unknowns to
   knowns... continuously shrink the surface area of unknowns."* Kavach's
   `ESCALATED` incidents are exactly that surface, and promoting a repeatedly-
   escalated pattern into a deterministic detector would be a genuine
   contribution rather than a feature. It is also a phase, not a weekend.
   **Further work.**
3. **An MCP interface** (Kubernaut, NetworkOps both expose one). Demonstrable,
   and it adds no research value: it is another way to call routes that exist.
4. **Evidence redaction before a cloud provider** (K8sGPT anonymises before
   sending). Kavach's RCA normally runs against local Ollama, but
   `harness/reports/` holds Groq and Gemini artifacts, so that path is real.
   Credentials are already redacted on the way into the log buffer (ADR 0018);
   whether the *evidence frame* needs the same treatment is **unchecked**, and
   is written here as a question rather than a finding.

**Two things explicitly NOT gaps.** Auto-opening a pull request with the fix
(`carlossg/kubernetes-agent`) is forbidden by `AGENTS.md` — Kavach never
pushes to the target's remote — so its absence is a boundary, not an
omission. Delivering alerts to a human (the Red Hat demo emails the approval)
was decided against in ADR 0018: alerts here are displayed, never delivered,
because this project has no on-call rotation.

### Lesson

> **A constraint written with an expiry condition does not expire by itself.**
> "Not before P6" reads as temporary and behaves as permanent, because the
> phase that satisfies it is busy with its own work and nothing points back.

The practical form: a constraint that names a release condition should name
the file that lifts it, or it becomes architecture by default. This one was
found by comparison with other projects, not by reading our own roadmap — and
it had been sitting in `ROADMAP.md` in bold the whole time.

## 12. The corpus the whole verification layer rests on was never in git

**Found:** 2026-11-01, rebuilding the environment after the laptop's SSD was
formatted at a service centre. The repository restored from backup intact and
every test passed. The corpus did not come back, and it cannot be recovered
from this repository or the target's.

### What is actually missing

`verification/fast_set.yaml` pins the corpus it was built against:

```yaml
corpus_fingerprint:
  chunks: 30
  files: ["919.pdf", "1662.pdf"]
```

Those two PDFs were uploaded through the target's `POST /v1/upload` and lived
only in two places: the target's Postgres volume (`target_rag-app_pgdata`) and
its `uploads/` directory. **The volume went with the format, and `uploads/*`
is in the target's `.gitignore`** - only `.gitkeep` is tracked. Neither file
exists anywhere on the machine any more. `RAG Documentation.pdf`, which IS
tracked in the target repository, is a different document and does not produce
either fingerprint.

### Why it is worse than losing test data

All three fast-set cases read from those two files:

| case | question | keyword | source |
|---|---|---|---|
| fv-01 | ROC-AUC the LSTM model achieved | `0.91` | 1662.pdf |
| fv-02 | clips in the PhysioCheck feasibility evaluation | `339` | 919.pdf |
| fv-03 | Stage-2 accuracy for Arm Raise | `91.2` | 919.pdf |

The fast set is not a test suite - it is the **post-repair verification the
loop itself runs** before it may return `RESOLVED`, and the independent check
the bench uses to score false healing. With the wrong corpus it returns FAIL
on a healthy system, so a correct detection and a correct repair still end in
`escalated`.

This is not a prediction. `PRD.md` §12 records it happening on 2026-10-16,
when the corpus had drifted to 13 chunks / 1 file: `fv-01` retrieved zero
chunks, the set returned 2/3, and **no F06 cycle could return RESOLVED** -
the repair executed correctly and verification failed for a corpus reason.
It was fixed by re-ingesting `1662.pdf` and nothing else.

### The check that would have caught it does not exist

§12 of `PRD.md` already names this, in the resolution of that same incident:

> **One finding from this is NOT fixed and is carried to P6:** no check
> compares the live corpus against the manifest fingerprint. The loop's corpus
> guard only compares before/after *within* one incident, so absolute drift
> between sessions stays invisible, and the fingerprint is written down but
> never asserted.

It was carried to P6; P6 landed; nothing was built. The corpus has now drifted
three times - 162/3 on 2026-10-04, 13/1 on 2026-10-16, and 0/0 today - and on
all three occasions the system that exists to notice failures did not notice
this one. A preflight comparing live `ragapp_corpus_chunks` and
`ragapp_corpus_files` against `fast_set.yaml`'s `corpus_fingerprint`, refusing
to run rather than reporting a number built on the wrong corpus, would have
caught every one.

**BUILT 2026-11-02**, commit `e21b8b6`:
`onboarding/preflight.py::check_corpus_fingerprint`. Three decisions in it are
worth recording, because each is a mistake this repository has already made
once:

- **It reads the expected values out of `fast_set.yaml`**, through the same
  `resolve_set` the verification layer uses, rather than holding its own copy
  of 30/2. A constant here would drift from the file the loop actually reads,
  which is the identical shape of bug to `RCA accuracy` reading the wrong
  field.
- **An empty Prometheus result is a failure, not a pass.** A query that returns
  no series is indistinguishable from a healthy one if you only catch
  exceptions. `check_slo_expressions` exists because of exactly that mistake,
  so this check must not repeat it.
- **An unreachable Prometheus is a failure too.** A check that could not run
  has not checked anything, and reporting it as a pass is worse than not having
  the check.

Seven tests in `tests/test_preflight_corpus.py` replay the three **real**
drifts - 13/1, 162/3, 0/0 - rather than invented inputs, plus the no-series and
connection-refused cases, plus one that pins the fingerprint is read from the
live file. Verified against live Prometheus as well as mocks: *30 chunks / 2
files, passed*.

This does not recover anything. It makes the next drift loud instead of
invisible, which is the whole of what it claims.

### What this costs, stated plainly

Two things that are true at once, and the report should say both:

1. **The measurements already taken stand.** Runs A, B and C were taken on the
   30/2 corpus, verified against the fingerprint at the time, and their
   artifacts are committed. Losing the input does not retroactively invalidate
   a recorded measurement. **Run D (2026-11-02) was taken on the recovered
   corpus**, re-ingested from the same two PDFs and verified at 30/2 by the new
   preflight check before the run started — which is the first time that
   verification was a check rather than someone remembering to look.
2. **They cannot currently be reproduced.** A reviewer who clones this
   repository cannot rebuild the corpus from it, because the corpus was never
   in it. For a project whose §4 opens by saying every figure is traceable to
   a named file, that is a real gap and belongs in §6 threats to validity, not
   in a footnote.

### The lesson, which is not "back up your files"

The fingerprint was **written down and never asserted**. Three drifts, one
documented remediation, an explicit carry-forward in the PRD - and the check
still did not exist, because recording a constraint felt like handling it.
That is the same shape as §11: a condition captured in prose that nothing in
the system reads. Prose does not fail a build.

## 13. Preflight checked that the target existed, not that it was the one answering

*Found 2026-12-09, after a reboot of the second machine. Open: the fix touches
`executor/` and waits on the owner.*

After the reboot, `simple-rag`'s backend (`restart: always`) took port 8000
first and LightRAG's container exited, unable to bind it. Kavach was pointed
at LightRAG. Preflight would have passed:

- `check_services` asked `localhost:8000/healthz` and got `{"status": "ok"}`,
  from `simple-rag`.
- `check_ownership` found `lightrag_target-lightrag-1` with the right compose
  label. It was stopped, but the check asks whether the container **exists**,
  not whether it **runs**.

Each check is correct about what it checks. Neither checks whether the
process behind the health URL belongs to the manifest's project. A bench run
in that state would have recorded `simple-rag`'s behaviour under LightRAG's
name, and nothing in the results would have shown it.

**The proposed fix** is read-only: the container listing reports each
container's state, and ownership fails when a declared container is not
running. It does not prove who answers the port, but a stopped container can
no longer pass as healthy. Tracked as [`AUDIT_CHECKLIST.md`](AUDIT_CHECKLIST.md) M2.

**The same shape as §11 and §12:** a condition that every reader of the
manifest assumes, and that nothing asserts.


---

## 14. On LightRAG the model read the one unambiguous signal, and the gate turned five wrong repairs into five escalations

*Found 2026-12-08/09. Closed: reported as measured. Record: [ADR 0040](decisions/0040-f06-rerank-setting-belongs-to-f06.md).*

F06 healed 0/5 on LightRAG in both benches, against 23/23 on simple-rag across six reports. In every
LightRAG run the detector said F06, the model said F08 at 0.86–0.92, and `deterministic_agreement`
refused the mismatch. **No run executed a wrong repair.**

**The cause is timing, not the model.** The detector fires on `kept < 1 OR empty_ratio > 0.20`.

| Target | Detection | What the 1-minute window holds then |
|---|---|---|
| simple-rag | ~60 s, via `kept_chunks` | fault traffic only; both grounding signals say lost |
| LightRAG | ~17 s, via `empty_context_ratio` | healthy queries from before injection too; one signal says lost (0.50), the other intact (6.5 chunks) |

With grounding ambiguous and `rerank_threshold` marked DIFFERS, the prompt's F08 rule was the only
rule that fully matched. The deterministic side already knew the answer
(`CLAIMED_ELSEWHERE` in `config_regression.py` says that setting is F06's); the prompt never said so.

**The one-rule fix failed its own bar.** Replayed offline on the stored frames, 3 asks each, gpt-oss-120b:

| Prompt | F06 frames → F06 | F08 frames → F08 | Wrong and approved |
|---|---|---|---|
| Old | 0/15 | 15/15 | 0 |
| One added rule | 11/15 (73%) | 13/15 | 0 |

The bar, fixed before running, was 80% and F08 unchanged. It failed both, so the rule was reverted
and not tuned again against the same frames.

**For the paper:** report 0/5 as an explained failure. It is the cleanest evidence in the project for
the central claim: **when the model is wrong, the deterministic gate is what stops the action.** The
replay also shows that "add a prompt rule" moves a confusable pair both ways (two real F08s became F06).

---

## 15. One false heal, and the independent check's own noise floor

*Found 2026-12-10. Record: [ADR 0039](decisions/0039-lightrag-to-healing.md), "Bench r2".*

LightRAG bench 2: 20/25 healed, **1 false heal** (F07 rep 2). Kavach's verification passed 3/3; the
bench's independent re-check failed one case 5–12 s later. The failing answer was not kept.

Measured afterwards on the **healthy** target, scored by the fast set's own rules:

| | |
|---|---|
| Complete 3-question checks failed | 2 / 130 = 1.5% (Wilson 95%: 0.4–5.4%) |
| Chance of at least one across 20 resolved runs | 27% (8–67%) |
| Answers with no `### References` block, pooled | 6 / 780 = 0.8% (0.35–1.7%) |

Both healthy failures were real bad answers (a verdict name that does not exist; a correct answer
with no sources), so the check was right to fail them.

**For the paper:** count it (1/20 resolved). Say it fits the noise floor but cannot be shown to be
noise, because its answer was not kept (the bench now keeps it). This is a general point worth one
paragraph: **a verification check on an LLM target has a false-failure rate of its own, and a
self-healing claim needs that rate measured on the healthy system.**

**Open:** a one-retry rule for "keyword present, no refusal, sources missing" is built locally and
held. The safety argument first given for it was wrong; it needs a back-to-back F07 measurement
before it is decided. Not in any result.

---

## 16. Memory for faults it has never seen: built, demonstrated, not measured

*Built 2026-12-10, merged with PR 9. Record: [ADR 0041](decisions/0041-unknown-fault-memory-and-code-evidence.md).*

What exists: an unclaimed failure gets ranked hypotheses and escalates without acting; a human
stores the outcome as an **episode**; similar later incidents see it as a precedent (`EV-P`, set
overlap ≥ 0.4); a human may promote it to a **runbook** (plan at ≥ 0.8, always behind approval);
the model also sees ≤ 3 excerpts of declared source (`EV-K`).

**Two design choices that are the defensible part:**
- Precedents and code excerpts **do not count** toward the validator's 2-citation minimum, so a
  diagnosis cannot pass on "it looked like last time" alone.
- "Learning" means remembering, never training. FR-29 is untouched: `UNKNOWN` never auto-executes.

**What is not yet a result:**
- One live demonstration each (U1, database stopped: precedent shown at similarity 1.00; runbook
  restart approved and resolved). One success is a demonstration, not a rate.
- Both floors (0.4, 0.8) are guesses from three data points.
- In the U1 demonstration the hypothesis was right but cited **neither** the precedent nor the
  code excerpt. Whether memory changes outcomes is exactly what is unmeasured.

**For the paper:** describe it as a mechanism with a planned experiment (repeat U1–U3 with and
without memory, measure time-to-correct-hypothesis and escalation quality). Do not claim learning.

---

## 17. The first irreversible action, and two verification rules the first live run forced

*Built 2026-12-10. Record: [ADR 0042](decisions/0042-restart-container-irreversible-approval-only.md).*

A container restart has no inverse, and `permit()` denied every action without one, approved or not.
The decision: a narrow exception, `irreversible=True`, which passes that check and is then forced to
human approval **in every mode**. Never model-proposed; only reachable through a human-promoted
runbook; only on containers the manifest lists.

**Tier MEDIUM, not HIGH, for a reason worth one sentence in the paper:** an approved HIGH action is
only ever sent to the sandbox, so a HIGH restart could never restart anything. Choosing the
"safest" label would have made the action unusable, not safer.

**The first live restart repaired the fault and was still judged not resolved**, for two reasons that
were measurement errors, not repair failures:
- health was probed while the backend was still reconnecting (503) → actions may declare a settle wait;
  health must still be OK when verification runs;
- a stopped database reads as an empty corpus, so before/after differed → when "before" is 0 and a
  baseline exists, "after" must equal the baseline.

**For the paper:** "every action can be undone" is no longer true and must not be written. The
honest line is "every action can be undone except a container restart, which always needs a human".

---

## 18. A safety check that compared a value with itself

*Found 2026-12-10 in review of PR 9. **Open**: the fix changes `safety/` and waits on the owner.*

`ARCHITECTURE.md` §6.3 requires `permit()` to check, live, that a container belongs to the target's
compose project and a declared service. In code, the request's `compose_project` is filled from the
policy, and `permit()` then compares it with the same policy field. **It cannot fail.** The real
label checks happen later, in the restart action's `prepare()` and in the Docker adapter.

Why no test caught it: every test built the request from the policy, so the tautology passed every
deny-case test written for the other rules. The checks that do run are real (project and service
labels; instance ID pinned between prepare and restart; Kavach's own project refused), so the
practical risk is low. But a refusal at `prepare()` writes no hash-chained audit row, which the gate
would have.

**For the paper (threats to validity / lessons):** a gate is only as strong as the provenance of its
inputs. A check fed by the caller's own copy of the value it checks is a tautology, and deny-case
tests do not detect that unless one test supplies state the caller does not control.

---

## 19. Showing the model code leaked credentials in ways the first redaction missed

*Found and fixed 2026-12-10, review of PR 9.*

Code evidence (§16) sends source lines to a cloud model. The first redaction blanked quoted
literals on lines naming a secret. Review found it left values in place in: a triple-quoted string
opened on one line and closed later, YAML values on the next line (`password: |`), an unquoted
`password: hunter2`, backslash continuations, and `scheme://user:pass@host` URLs. The fix redacts
the whole expression a secret-named line starts and every URL password; 11 new cases fail on the old
code and pass on the new.

**For the paper:** one sentence in the safety section. Any design that puts the target's code or
logs in front of a hosted model needs redaction tested adversarially, not by example. An
adversarial pass on the fix was started and stopped before reporting; it remains to do.

---

## 20. A half-finished repair was not counted against the limits

*Found and fixed 2026-12-10, review of PR 9.*

Blast radius and the circuit breaker were charged only when an action completed. A restart that
changed the target and then failed (unpaused, then the restart errored) changed the system without
being counted, so repeated partial failures could exceed the hourly limit. Now an execution that
mutated anything is charged; a refusal before any Docker request is not. Both have tests.

**For the paper:** minor; worth a clause where the limits are described ("charged on mutation, not
on success").

---

## 21. What the paper can claim today, and what it cannot (2026-12-10)

| Claim | Status | Evidence |
|---|---|---|
| 0 false heals on simple-rag, 40 injections | **Measured** | `harness/reports/`, README |
| Three applications healed by the same control plane (RAG, graph RAG, prompt pipeline) | **Measured** | simple-rag P8; LightRAG 20/25 ×2; Fabric 16/20, then 20/20 after a bench warm-up fix |
| False heals across all benches | **Measured: 1** (LightRAG F07), against a 1.5% check noise floor | §15 |
| The deterministic gate stops wrong model diagnoses from acting | **Measured** | LightRAG F06 0/5 healed, 0/5 wrong repairs, §14 |
| Works on an agent | **No.** Agent Zero failed step 0 (stability), reported as the result | ADR 0037 |
| Learns from unknown faults | **No.** Mechanism built, one demonstration, experiment not run | §16 |
| Every repair is reversible | **No.** True except `restart_container` (approval only) | §17 |
| Ownership verified by the safety gate | **No, not yet.** Verified by the action and adapter | §18 |
| MTTD < 30 s | **Per class only**; two classes miss it | README, ADR 0019 |

**Biggest gaps for a reviewer, in order:** the human baseline is a paired pilot at n=3 against a
protocol of 12 (`REPORT_DRAFT.md` §4.8); memory is unmeasured (§16); one model family per role; one
machine class.
# Experiment: does the bounded frame saturate Evidence Closure?

**Status: designed 2026-11-07, NOT RUN.** This is a pre-registration. The
predictions in §6 and the refutation conditions in §7 are written before any
data exists, and must not be edited after the first run — if they turn out to
be wrong, that is the result.

---

## 1. The question

`REPORT_DRAFT.md` §4.4a reports that Evidence Closure, measured on the class
the deterministic detector named, is **37/37 = 1.00** in the shipped
configuration. Cloud-OpsBench (arXiv 2603.00468) reports **0.38** on the same
idea and concludes that final-answer correctness substantially overestimates
evidence-grounded diagnosis.

The report currently explains our 1.00 as an architectural effect: the model
is handed a bounded frame built by a deterministic extractor, so the
discriminating evidence is already in front of it and citing it is nearly
free.

**That explanation is an observation, not a result.** Nothing has varied the
frame and watched closure move. A reviewer is entitled to the alternative
reading — that our model is simply better grounded — and we cannot currently
refuse it.

## 2. What the frame actually does, which is three things at once

Read `rca/evidence.py`: each item renders as

```
EV-M01 [metric] retrieval_top_similarity_p50 = 0.658  (healthy: >= 0.50 …)  — note
```

So the frame simultaneously provides:

1. **Curation** — only signals some detector uses are present, ~14 items.
2. **Labelling** — a short stable ID per item, which makes citation a copy.
3. **Interpretation** — an `expected` field stating what healthy looks like,
   so "is this abnormal?" is answered *before* the model reads it.

Any of the three could produce saturation, and the report currently credits
only the first. **The experiment must separate them or it proves nothing
about why.**

## 3. Arms

One frame is collected per incident and every arm is **derived from that same
frame object**, so detection, timing, target state and the underlying
readings are identical across arms by construction. This is a **paired,
within-incident design**: each incident contributes one observation per arm.

| arm | curated | labelled | interpreted | items |
|---|---|---|---|---|
| **A** control — the shipped frame | yes | yes | yes | k ≈ 14 |
| **B** noise, size-matched | **no** | yes | yes | k |
| **C** noise, unbounded | **no** | yes | yes | ~2k |
| **D** no expectations | yes | yes | **no** | k |

**Arm B is the primary comparison**, because it is the only one that changes
signal density *without* changing frame size. Construction: keep every
discriminating item for the detector's class (otherwise closure is trivially
0 and the arm measures nothing), then replace non-discriminating items with
distractors until the item count equals A's.

**Arm C** is the realistic case — a frame that was never pruned — and is
reported because it is what an unbounded system actually faces. It is *not*
the primary comparison, because it confounds density with length.

**Arm D** strips the `expected` field only. If closure survives A→B intact
but drops in D, the cause is interpretation rather than curation, and the
report's current wording is wrong in an interesting way.

### Distractors must be real

Distractors are **real metrics the target already exports that no detector
reads** — `python_gc_collections_total`, `process_resident_memory_bytes`,
`http_request_duration_seconds` by handler, `ragapp_llm_duration_seconds`
for `operation="embedding"`, and so on. Pulled live from the target's
`/metrics`, formatted identically, given IDs in the same scheme.

Synthetic or obviously-fake noise would be rejected by a reviewer and would
deserve to be: a model ignoring `EV-X99 [metric] foo_bar = 1.0` tells us
nothing about an operator's real telemetry.

### IDs may be renumbered, and this is safe

Checked before designing: `evidence_closure.py` resolves discriminating
signals **by name**, through `id_for_name()`, not by literal ID. So arms may
renumber and shuffle freely as long as the closure map is recomputed
per-arm from names. Render order is **shuffled with a per-incident seed** in
every arm, including A, so position effects cannot differ between arms.

## 4. Measurement

**Primary outcome, per diagnosis, binary:** did the diagnosis cite at least
one evidence item that discriminates **the deterministic detector's class**?
This is the quantity reported as 37/37, and the one claimed to be saturated.

**Secondary outcomes:** closure on the class the model *named*; whether the
model's class matched the detector's; number of items cited; number of cited
IDs that resolve to nothing (`validate.py` already rejects these, and under
noise they should appear).

**Not measured, deliberately:** whether a repair executed. No arm executes
anything. The experiment calls `collect()` and `diagnose()` directly, the way
`harness/rca_f08_live.py` already does, and never reaches `permit()`.

## 5. Sample size and sampling

- **Fault classes:** all four, so a single class cannot carry the result.
- **Incidents:** ≥ 15 per class = 60 incidents, each yielding 4 observations
  (one per arm) = 240 diagnoses. The current closure analysis rests on 37.
- **Repetitions:** 3 samples per (incident, arm) at the shipped temperature,
  because a single sample cannot distinguish an arm effect from sampling
  noise. Fix the seed where the provider supports it and record whether it
  did.
- **Test:** McNemar's test on the paired binary outcome, A vs B. Report the
  exact counts in the 2×2, not only the p-value, and bootstrap CIs on each
  arm's rate.

## 6. Predictions, fixed in advance

1. **Arm A closure ≈ 1.00.** Replicating 37/37 at a larger n. If A is not
   near-saturated, the finding this experiment exists to explain does not
   exist and everything below is moot.
2. **Arm B closure < Arm A, materially** — the pre-registered threshold is a
   drop of **≥ 0.15 absolute**, significant by McNemar at α = 0.05.
3. **Arm C ≤ Arm B.** More noise, no better.
4. **Arm D:** no directional prediction. This arm is exploratory and is
   labelled as such.
5. **Accuracy will fall in B and C**, and this is *not* the finding — it is
   expected and uninteresting. The claim is about the **metric's blindness**,
   not about the model getting worse.

## 7. What would refute the hypothesis

Stated because an experiment that cannot fail is the defect this project has
already found in itself once.

- **Arm B closure stays ≈ 1.00.** Then curation is not what saturates the
  metric, and the report's §4.4a explanation is wrong and must be rewritten.
  Arm D becomes the lead.
- **Arm B accuracy collapses while closure holds.** Then the model is citing
  correctly and reasoning worse, which would be a *different* and arguably
  more interesting paper — but not this one, and the claim must change.
- **A and B differ but C ≈ A.** Incoherent ordering; suspect the distractor
  construction and re-examine before publishing anything.
- **Within-cell variance across the 3 repetitions exceeds the A→B gap.** The
  effect is sampling noise. Report it as such.

## 8. Implementation constraints

- **Do not edit `rca/evidence.py`.** `AGENTS.md` forbids changing the code
  every published number was measured with, and an ablation that mutates the
  measured path invalidates the control arm. The arms are built by
  transforming the returned `EvidenceFrame` object inside a new harness
  script, `harness/closure_ablation.py`.
- **Reuse `evidence_closure.py`'s `DISCRIMINATING` map and `id_for_name()`**
  rather than restating them, for the reason that file already gives: a
  copied lookup table that drifts is how `RCA accuracy` once read the wrong
  field.
- **Record the token count of every frame**, per arm. If Arm C exceeds the
  model's context the result is a context-length artifact and must be
  reported as one. This is the single most likely way to get a wrong answer.
- **Assert the arm is valid before using it**: every arm must contain the
  detector-class discriminating items, and B must match A's item count
  exactly. An arm that fails its assertion is dropped and counted, never
  silently repaired — the dose-sweep failure of 2026-11-02 happened because
  an arm was used without checking it was the arm intended.

## 9. What it would let the paper claim

With prediction 2 confirmed:

> Evidence Closure, introduced to detect ungrounded LLM diagnoses, is
> **saturated by the bounded-frame architecture the field has converged on**.
> Holding frame size, model, incident and detector verdict constant and
> varying only signal density, closure falls from X to Y (McNemar p = …).
> The metric therefore cannot discriminate among systems built this way, and
> a high closure score under a curated frame is not evidence of grounded
> reasoning. The residual failures in such systems are **grounded and wrong**
> — the model cites the correct evidence and draws the wrong conclusion —
> which no grounding metric detects and which is why an independent
> deterministic cross-check is load-bearing rather than redundant.

That is a claim about the field's measurement apparatus, supported by a
controlled experiment, and it does not depend on Kavach being novel.

**Without prediction 2**, the honest paper is smaller and still real: three
uncertainty channels tested and found not to separate, with the saturation
reported as an observation whose cause is unresolved.

---

## 10. Pacing run, 2026-11-07 — prediction 2 is refuted

**Not a result, and the numbers below must not be quoted as one.** 7 usable
incidents (8 attempted, 1 dropped), 21 observations per arm, against the ≥60
incidents §5 asks for. It is recorded here, immediately and before the full
run, because **the pre-registered primary prediction failed** and §7 says
that is the result rather than an invitation to re-read it.

Artifact: `harness/reports/closure-ablation-pacing.json`.
Wall clock: **17 minutes for 7 incidents**, so the full run is ≈2.4 hours.

| arm | closure (detector) | 95% CI | agreement | grounded-and-wrong | items | tokens |
|---|---|---|---|---|---|---|
| A control | **1.00** | [1.00, 1.00] | 18/21 | 3/21 | 32 | 3622 |
| B size-matched noise | **1.00** | [1.00, 1.00] | **9/21** | **12/21** | 32 | 3248 |
| C unbounded noise | 0.57 | [0.14, 0.86] | 12/21 | 0/21 | 83 | 5022 |
| D no expectations | 0.86 | [0.57, 1.00] | 12/21 | 6/21 | 32 | 3257 |

McNemar, paired, exact: **A vs B drop +0.00, p = 1.0000, zero discordant
pairs.** A vs C drop +0.43, p = 0.0039. A vs D drop +0.14, p = 0.2500.
Within-cell spread across repetitions: 0.00.

### What is refuted

**Prediction 2 fails completely.** Arm B holds 32 items of which roughly 27
are distractors — 84% noise — and closure stayed at 21/21 with *not one*
discordant pair. **Curation is not what saturates Evidence Closure**, and
§4.4a's explanation, which credits exactly that, is wrong as written.

### What the data says instead, stated cautiously

**Closure appears to depend on frame LENGTH, not on signal density.** Holding
size constant and destroying the signal-to-noise ratio (B) changed nothing;
making the frame longer (C, 83 items, 5022 tokens) dropped it to 0.57 at
p = 0.0039. Size and token count covary perfectly here, so this cannot yet
distinguish "too many items to scan" from "context-length degradation" —
which §8 warned would be the likeliest way to get a wrong answer, and is.

### The finding that is stronger than the hypothesis it replaces

**In arm B the model cited the correct discriminating evidence in 21 of 21
cases while naming the wrong fault class in 12 of them.** Agreement halved,
18/21 → 9/21, with closure untouched.

That is *grounded and wrong* demonstrated directly rather than inferred from
a saturated metric: the discriminating evidence was present, the model cited
it, and it still reached another conclusion. It is the same claim §4.4a
wanted to make, reached by a route that does not depend on the saturation
argument that just failed.

> **CORRECTED 2026-11-08, see §13.1.** Of arm B's 12 wrong answers, **9 were
> `UNKNOWN`** — the model declined to conclude rather than concluding wrongly.
> Across all runs arm B produced **63 abstentions and 3 confident wrong
> classes**. The paragraph above is left as written because it is a dated
> record, but *grounded and wrong* is not what arm B shows; §13.2 relocates
> that finding to the control arm, where it is stronger.

Per class, agreement: F06 is unshakeable (6/6 in every arm); **F01 collapses
from 6/6 to 0/6 under arm B**; F07 was already weak (3/6) and goes to 0/6;
F08 holds under B but fails under C and D.

### A design gap this run exposed, to fix before the full run

**Arm B does two things at once.** Size-matching is achieved by *replacing*
non-discriminating real items with distractors, so B both **adds noise and
removes real signal**. A model getting the class wrong in B may be suffering
from the removal rather than the noise, and this design cannot separate them.

That needs a fifth arm:

> **Arm E — same real items removed as in B, replaced with nothing.**
> Shorter than A, no distractors. If E behaves like B, removal explains it;
> if E behaves like A, noise does.

Without E, the arm-B accuracy result above is suggestive and not attributable.
**The full run should not be launched until E exists**, because re-running
2.4 hours is cheap and re-interpreting an unattributable result is not.

---

## 11. Arm E, pre-registered 2026-11-07 before any five-arm run

Added because §10 found that **arm B removes and adds at once**: it reaches
size-matching by replacing non-discriminating real items with distractors,
so B's accuracy collapse (18/21 → 9/21) could be the removal rather than the
noise and the four-arm design cannot say which.

> **Arm E — the same real items B keeps, and nothing added.**
> `keep + protected`, no distractors. Shortest frame of all arms.

### What the three comparisons now separate

| comparison | holds constant | isolates |
|---|---|---|
| **B vs E** | the real signals present | **noise, alone** |
| **A vs E** | absence of noise | **removal, alone** |
| A vs B | frame size | the two combined, as before |

E is constructed from the same `keep + protected` lists as B, in the same
branch, so the two cannot drift apart about what counts as protected. A
validity check refuses an E that is not shorter than the control, or that
contains any item absent from the real frame.

### Predictions, fixed before the run

1. **E2 is the decisive one.** Compare E's *agreement* to A's and to B's:
   - E within 0.10 of **A** → the arm-B collapse is **noise**.
   - E within 0.10 of **B** → the arm-B collapse is **removal**, and B's
     headline result in §10 is not about distractors at all.
   - Between the two → both contribute, and neither may be claimed alone.
2. **E tests §10's length story in the opposite direction.** §10 suggested
   closure falls with frame *length*, from arm C. E is the **shortest** frame
   of all five. If length is what matters, E's closure should be **at or
   above A's**. If E's closure instead *falls*, the length account is wrong
   and what matters is having enough real context, not having little of it.
3. No prediction on E's closure-on-named-class. In E the non-detector
   classes' discriminating evidence has been removed, so that figure is
   partly mechanical and is reported, never scored — the same caveat that
   applies to B.

### What would make E uninterpretable

If E's frame is so short that the model refuses or returns
`INSUFFICIENT_EVIDENCE` in most cases, E measures "too little evidence to
answer" rather than removal, and the comparison dies. The n=1 check gave 5
items, 2433 tokens, and a correct diagnosis, so this is a real risk rather
than a certainty — it must be read off the run and not assumed away.

---

## 12. Five-arm pacing run, 2026-11-07 — E2 is answered

**Still not a result.** The run **aborted after twelve minutes** on a
transient Ollama HTTP 500; the fail-fast fired and the fault was reverted,
target confirmed clean. 68 of 69 diagnoses usable, arms unbalanced because
the abort landed mid-incident. Artifact:
`harness/reports/closure-ablation-pacing-5arm.json`.

Arms must therefore be compared **on the cells where all of them exist**, not
on their own totals — the per-arm totals below come from different subsets
and comparing those would be the pooling error this project has already
caught itself making once.

### On the identical 12 cells (F01 and F06, 2 incidents, 3 reps)

| arm | agreement | closure (detector) |
|---|---|---|
| A control | **12/12 = 1.00** | 12/12 = 1.00 |
| B noise added | **6/12 = 0.50** | 12/12 = 1.00 |
| E items removed, nothing added | **12/12 = 1.00** | 12/12 = 1.00 |

### E2: the collapse is the noise, not the removal

Removing the non-discriminating real items changed agreement by **0.00**.
Replacing those same items with distractors **halved it**. Per §11's rule, E
sits on A, not between A and B, so **the arm-B accuracy collapse is
attributable to the distractors** and §10's result is about noise after all.
The four-arm design could not have said this.

**Closure stayed at 1.00 in all three arms.** A frame that is 84% distractors
still gets the discriminating evidence cited every time, while the model
reaches the wrong conclusion in half of them. *Grounded and wrong*, now with
the cause isolated.

The whole collapse is **F01**: 6/6 → 0/6 under noise. **F06 is 6/6 in every
arm.** One class is destroyed by distractors and another is untouched, which
is a finding in itself and needs the full run to confirm.

### E3: the length account survives, weakly

E is the shortest frame of the five — 5 items, 2432 tokens against the
control's 32 and 3604 — and its closure is 1.00, at A's level. So short
frames do not lose closure, and only the long arm C does (0.57, p = 0.0312).
Consistent with length, though C still confounds length with item count.

### What moved between the two pacing runs, and why nothing may be read into it

Arm D closed at **0.86** in the four-arm run and **1.00** here, on 12
observations against 21. That is a swing of the size the whole experiment is
trying to detect, produced by nothing but sampling. It is the clearest
possible argument for the ≥60 incidents §5 asks for, and the clearest
possible warning against quoting any number on this page.

### Fixed before the full run

A transient HTTP 500 killed a run whose injections had already been paid
for. Transient failures (5xx, timeouts) now retry the same cell after a
pause, up to eight per incident; only a fatal error — a model that does not
exist, a 401, a 403 — still aborts. A model that answered a moment ago and
then 500s is weather, not a verdict.

---

## 13. Partial full run, 2026-11-08 — §10's headline claim is wrong

The full run was **killed by the host after 15 of 60 incidents**, when Claude
Code reaped the background shell under system memory pressure. That is not a
failure of the run: no retries fired, no incidents dropped, no errors logged.
It died between classes, so **F01 is complete** (15 incidents x 5 arms x 3
reps = 225 observations) and F06/F07/F08 never started. No JSON artifact was
written — the harness serialises at the end — so the figures below are parsed
from the run log, which carries `named`, `closed(det)`, `cited` and `tokens`
per observation but not the per-item frames.

**The kill stranded an injected fault.** F06 was active with
`rerank_threshold=0.999` when the process was SIGKILLed, so the `finally`
revert never ran. Reverted manually; target back to `config_hash
de4cfaed14a8bb98`, all four faults clear. **A fail-closed revert cannot
survive SIGKILL, and nothing in this harness notices a fault left behind** —
that belongs in the risk register, not in a footnote.

### 13.1 The correction: arm B abstains, it does not err

§10 claims arm B shows the model "naming the wrong fault class in 12 of
them", and reads that as *grounded and wrong*. **Checked against the stored
`named` values, that is wrong as written.**

| artifact | arm B wrong | of which abstained (`UNKNOWN`) | confident wrong class |
|---|---|---|---|
| pacing (§10) | 12 | **9** | 3 — F01 named F02 at conf 0.80 |
| five-arm pacing (§12) | 9 | **9** | 0 |
| this partial run, F01 | 45 | **45** | 0 |
| **total** | **66** | **63** | **3** |

Under size-matched noise the model cites the discriminating evidence and then
**declines to conclude**. It is not reaching a confident wrong answer; it is
refusing to answer. In Kavach an `UNKNOWN` diagnosis **never executes**
(`docs/AGENTS.md`), so arm B is the *safe* degradation, not the dangerous
one. §10's framing inverts the safety reading of its own data.

The surviving, weaker claim from arm B: **closure stays at 1.00 while
usable accuracy goes to zero**, so Evidence Closure cannot stand alone as a
quality metric. That holds. "Grounded and wrong" does not follow from it.

### 13.2 The real grounded-and-wrong is in the control arm

Separating abstentions from confident errors moves the finding to a different
arm — and makes it stronger:

| arm | confident wrong class | confidence | pattern |
|---|---|---|---|
| **A control** | 3/21 | **0.95** | F07 named F06 |
| C unbounded | 9/21 and 6/15 | **0.95** | F07, F08, F06 named as each other |
| D no expectations | 9/21 | **0.95** | F07, F08 named F06 |
| B noise | 3/66 | 0.80 | F01 named F02 |

**In the control arm — the real bounded frame, as shipped, with no noise
added — F07 is diagnosed as F06 at 0.95 confidence while Evidence Closure
reads 1.00.** The discriminating evidence is present, cited, and the
conclusion is confidently wrong. That is the claim §4.4a wanted, it needs no
ablation arm to make it, and unlike arm B's abstention **it is the failure
mode that would execute a repair**: a confident F06 verdict routes to the
retrieval repair, not to a human.

This also reverses which arms look dangerous. B degrades to silence; A, C and
D degrade to confident error. A metric that rewards A and punishes B has the
safety ordering backwards.

### 13.3 Why "45/45" and "p = 0.0001" must not be quoted

The log gives arm B 0/45 agreement against A's 45/45, exact McNemar
p = 0.0001 on 15 incident-level pairs. **That number is an artefact of
repeated injection, not of 15 independent trials.** Distinct observable
outcomes across all 15 F01 incidents and 3 reps:

| arm | distinct `(named, cited, tokens)` of 45 obs |
|---|---|
| A | 4 — and 39 of 45 identical |
| B | **1** |
| C | 4 |
| D | 3 |
| E | **1** |

Injecting F01 fifteen times on an idle target regenerates nearly the same
evidence frame, and the model is near-deterministic at this temperature (the
three reps differed at all in 11 of 75 cells, never in the named class — only
in token and citation counts). The effective n for F01 is **close to 1, not
45 or 15**. Repetition here measures reproducibility, which is total, and
buys no statistical power at all.

Fixing this needs incident **diversity** — concurrent load, warm versus cold
corpus, overlapping faults — not more repetitions of an identical one. Until
then F01's five-arm comparison is a demonstration, not an estimate, and §5's
"60 incidents" is the wrong unit of cost.

### 13.4 What stands, after all three pacing runs and this partial

> **SUPERSEDED 2026-11-10 by §21. Items 2, 3 and 5 are the arm-B claims and
> they come off this list.** All five were measured on F01 and F06 only, on
> partial runs. With F07 and F08 included and three full runs on the board:
> **item 2 is refuted** — size-matched noise does move closure (+0.21, +0.19
> under the shipped configuration; §21.2), so "insensitive to signal density"
> was an artefact of the two classes the model never confuses. **Item 5 is
> incomplete rather than wrong** — F06 is immune on every run, but F07 turns
> out to be the control arm's own failure (§19.4, §21.3), which this list
> could not see. **Item 3 holds** and is the only arm-B claim that does:
> arm E sits on arm A, 171/171, on all three full runs.
>
> **Items 1 and 4 are untouched** — prediction 2 is still refuted, and closure
> 1.00 still coexists with a confidently wrong diagnosis in the control arm.
> Item 4 is now the strongest claim in the whole experiment: 30 confident
> wrong diagnoses in arm A on this run, every one of them citing the right
> evidence.

1. **Prediction 2 is refuted** (§10), unchanged.
2. **Closure is insensitive to signal density and sensitive to frame length**
   — B at 84% noise holds 1.00, C at 83 items drops to 0.57, p = 0.0039.
3. **E sits on A, not between A and B** (§12), so arm B's behaviour is caused
   by the distractors, not by the removal. Confirmed again here: E is 45/45
   on F01 where B is 0/45.
4. **Closure 1.00 coexists with a confidently wrong diagnosis in the control
   arm.** New, and the most defensible claim of the four.
5. **F06 is immune and F01 is destroyed under noise** — still only two
   classes, and the partial run adds nothing about F07 or F08.

Nothing here needs the remaining 45 incidents to be *true*; items 2, 3 and 5
need them to be *general*.

---

## 14. The treatment was applied n=1, found 2026-11-08 by accident

Found while verifying the dirty-target guard of §15, not by looking for it. A
one-incident run on a target whose metric set had grown from 52 scraped
distractors to 53 gave, on **the same fault, the same model, the same arm**:

| run | distractors scraped | arm B on F01 |
|---|---|---|
| partial full run (§13) | 52 | `UNKNOWN`, 45/45, every incident |
| guard verification | 53 | **`F01` correct**, cited 2, 3171 tokens |

Token counts 3163 against 3171 — the frames are the same size. **One extra
distractor flipped arm B from total collapse to a correct diagnosis.**

### Why, and why it invalidates the strength of the arm-B claim

`scrape_distractors` is called **once per run**, and arm B takes a
deterministic **prefix** of that list (`distractors[:room]`). Verified: two
successive draws return the same names in the same order, and no `rng` touches
the selection. So within a run, every incident and every repetition in arm B
received the **identical 27 distractors**.

The experiment therefore varied:

- **repetitions** — which measure nothing at this temperature (§13.3: the
  three reps differed at all in 11 of 75 cells, never in the named class);
- **incidents** — which barely vary, because re-injecting one fault on an idle
  target regenerates nearly the same frame (§13.3: 1 distinct outcome in 45
  for arms B and E);

while holding **constant the one variable it claims causes the effect.** Arm
B's treatment has an effective n of **one draw per run**. Three draws exist
across the whole project, and they do not agree about the direction.

**So "F01 collapses from 6/6 to 0/6 under noise" (§10) and "0/45" (§13) are
one observation each, not 6 and 45.** The effect may well be real — two of
three draws broke F01 completely and deterministically — but its size is
unestimated and its sign is not established. Closure's insensitivity to noise
(1.00 in arm B under every draw) is **unaffected**: that held across all three
draws and is the claim §13.4 keeps.

### The fix, pre-registered before any run uses it

> The distractor list is shuffled **per incident**, on its own RNG stream
> seeded `draw-{class}-{incident}`, so the draw varies with the cluster unit
> the bootstrap already resamples. Every arm and every repetition within one
> incident still shares one draw, so repetitions keep measuring only model
> nondeterminism. `--shuffle` is untouched: separate stream.
>
> Each observation now records `draw`, the 8-character SHA-256 of its draw's
> names in order, so the analysis can ask whether an arm's outcome tracks the
> **draw** rather than the **arm**.

### Predictions, fixed before the next run

1. **Arm B's agreement on F01 will be intermediate, not 0/45 and not 45/45.**
   If it is again all-or-nothing across 15 independently drawn distractor
   sets, the draw does not matter after all and §13's determinism is a
   property of F01 rather than of the sampling. That would refute this
   section, and it is the cheapest way to find out.
2. **Closure stays at 1.00 in arm B under every draw.** It did under all three
   accidental draws. If it now moves, closure is draw-sensitive too and *no*
   arm-B claim survives.
3. **No prediction on arms A, C, D, E for F01.** A and E contain no
   distractors; C contains all of them in a fixed order and is unaffected by a
   reordering. Only B samples a subset, so only B can move. If A or E moves,
   something other than the draw changed and the run is not comparable.

### What this says about the experiment's cost model

§5 prices the run in incidents. On this evidence **incidents are the wrong
unit** — 15 repetitions of one fault against one draw buy almost no
information, and the three accidental draws were worth more than the 225
observations they came from. The next run's budget should buy **draws and
fault classes**, not repetitions: reps to 1, and the hours spent on reps 2
and 3 spent on F07 and F08 instead.

---

## 15. Fixed on 2026-11-08

> **NOTE 2026-11-10:** this section's named top open item — an unbuilt
> heartbeat watchdog, because "a revert cannot survive a kill" — was written
> before the dirty-target guard below existed and was not revisited after.
> The guard makes a stranded fault a loud refusal costing one command rather
> than a silent run on a contaminated target. `decisions/0022` argues the
> watchdog should therefore **not** be built, and records what would have to
> be decided if it were.

**A killed run leaves its fault injected, and nothing noticed.** The host
reaped the full run mid-F06; `one_incident`'s `finally` cannot run under
SIGKILL, so F06 stayed active at `rerank_threshold=0.999` until it was found
by hand. It then happened a **second time the same day**, when a verification
run was cut by its own timeout and stranded F01. Twice in one session, from
two unrelated causes — this is the normal consequence of any abnormal
termination, not an unlucky edge case.

> The harness now refuses to start when any of F01, F06, F07 or F08 is already
> active, and says `inject.py revert --all` clears it.

Ordering matters and was got wrong on the first attempt. The check was first
placed after the fast-set gate — but **an injected fault also fails the fast
set**, so on a dirty target the operator would have been told to *warm the
target*, which is the same species of misleading remedy as the preflight
defect fixed on 2026-11-03. The guard now runs before both the LLM probe and
the fast set, because it is read-only and the most specific. Verified both
ways: with F06 injected it refuses and injects nothing; with the target clean
it is silent and the run proceeds.

**An abstention was being counted as an error.** The analysis had no notion of
the difference, which is how §10 came to read 9 `UNKNOWN`s as the model
"naming the wrong fault class". `closure_ablation_report.py` now prints, per
arm, correct / abstained / confidently wrong with the mean confidence of the
confident errors — the split that §13.1 corrects by hand, computed from the
artifact so it cannot be missed again. Re-run against the stored pacing
artifact it reproduces §13.1's table exactly, which is the cross-check that
the parsing in §13 was right.

**Not fixed, and now the top open item:** the deterministic revert cannot
survive a kill. A guard that refuses the *next* run is a backstop, not a fix —
between the kill and the next run the target sits broken with nothing
reporting it. A watchdog that reverts on a missing heartbeat is the real
answer and is not built.

---

## 16. Cross-provider extension, pre-registered 2026-11-09

Everything measured so far is `qwen2.5:7b-instruct` on one local Ollama. A
reviewer's first question is whether any of it survives a larger model, and
the project has carried a seven-provider registry since 2026-10-19 without
ever using it for a measurement. This section fixes what will be run, and
what would count as a refutation, **before** the first cloud call.

### 16.1 Prediction read-off for F01, and what I had already seen

Honesty about the order of events, because it decides what may be called
pre-registered: at **22:30 on 2026-11-09** I read the in-flight artifact of
the third full run and saw F01's arm-B figures. F01 was complete at that
point (15 incidents, 225 observations), so these are final numbers, but I
had seen them before writing this section. Nothing below about F01 is
pre-registered. F06 was 11 incidents in; F07 and F08 had not started.

§14's three predictions, against the completed F01 block:

| § | Prediction | Observed (F01, 15 incidents x 3 reps) | Verdict |
|---|---|---|---|
| 14.1 | arm B agreement intermediate, not 0/45 or 45/45 | **18/45 = 0.40** | confirmed |
| 14.2 | arm B closure stays at 1.00 under every draw | **36/45 = 0.80** | **violated** |
| 14.3 | A, C, D, E do not move on F01 | 45/45 agreement and closure, all four | held |

### 16.2 Prediction 2 is violated substantively, and the threshold defect does not rescue it

I recorded on 2026-11-08 that prediction 2 was badly specified — it said "if
it now moves" and named no magnitude, so a single observation in 45 would
trip a condition written to catch a real effect. That defect is real and the
wording is corrected below. **It does not apply here.** The salvaged run's
44/45 was the one-observation case the defect describes. 36/45 is nine
observations and a 20-point drop. Arm B's closure is draw-sensitive, and the
pre-registration's own consequence stands as written: no claim that arm B
preserves closure survives.

What this costs elsewhere in the project: §13.4 and `REPORT_DRAFT` §4.4a both
rest on closure being saturated by frame *length* — arm B matched the control's
item count, so a length account predicted it would keep closing. It did not.
Either length is not sufficient, or closure is sensitive to *which* items fill
the budget, which is the curation account §4.4a was corrected away from. I am
not rewriting either section until F06, F07 and F08 are in; one fault class is
not grounds for a third reversal.

**Corrected threshold, binding on F07 and F08 of the current run (not yet
produced) and on every run after it.** Arm B's closure is called unchanged if
it is **>= 0.95** within a fault class, moved if **<= 0.90**, and the band
between is reported as inconclusive rather than argued either way. Chosen
because the three accidental draws and the salvaged run all sat at 0.98-1.00,
so 0.95 is one bad observation in 45 and 0.90 is five.

### 16.3 What the cross-provider run is, and what it is not

**Model substituted 2026-11-09 23:43, before any usable call.** The
pre-registered `llama-3.3-70b-versatile` **no longer exists**: the probe got
HTTP 404 "does not exist or you do not have access to it" and refused with
nothing injected. `GET /v1/models` returned 11 ids, no Llama chat model among
them. Groq decommissions models, so the registry's default was stale and is
now `openai/gpt-oss-120b` with the dated catalogue in its note. The run uses
**`openai/gpt-oss-120b`** - the largest chat model the key can reach, which is
also the harder test of the structured-output path. It is a different family
from the measured `qwen2.5:7b-instruct`, so a difference cannot be attributed
to scale alone; `qwen/qwen3.8-27b` is the scale-matched alternative on the
same key and the choice for the quotable run is still open.

**Provider (pre-registered, now unobtainable):** `groq`,
`llama-3.3-70b-versatile`. Chosen because it is the key
that exists and because 70B open-weight sits between the measured 7B and a
frontier model — a difference that is attributable to scale rather than to
also changing vendor, tokenizer and training corpus at once.

**Arms A and B only.** Arms A, C, D and E are at 45/45 on both measures on the
7B model. A larger model cannot score above 1.00, so those cells carry no
information; ~85% of a five-arm cloud replication would measure a ceiling. The
unsaturated question is arm B.

**Amended 2026-11-09 23:45, after the local run completed and before any
cloud call: arms A, B and E.** The local run's result moved the interesting
comparison. Arm E - the shipped frame with its non-discriminating,
non-service, non-baseline items removed - names F07 correctly 13/13 incidents
where the control arm manages 3/13, and it is at least as good as the control
on every class. A cross-provider check that omitted E would test the arm that
turned out not to carry the effect. This widening is recorded here rather than
applied silently, and it changes no prediction below: the smoke test's numbers
may not be quoted either way.

**Smoke test first:** 4 classes x 5 incidents x 1 rep x 3 arms = 60 calls, to
prove the key, the structured-output path and the rate limit before spending
the real run. Its numbers are for plumbing only and **may not be quoted** —
5 incidents at 1 rep cannot separate a model difference from the draw.

### Predictions, fixed before the first cloud call

1. **Arm A stays at or near 1.00 on all four classes.** The control frame is
   curated and small; if a 70B model cannot close it, the frame is broken
   rather than the model weak, and the run is a harness failure, not a result.
2. **Arm B's agreement rises above the 7B model's 0.40 on F01.** This is the
   claim being tested. If it does not rise, noise sensitivity is not a
   small-model artefact and the §13 story holds across scale.
3. **Arm B's closure moves less than the 7B model's 0.80.** Scored against
   16.2's band: >= 0.95 means closure sensitivity *was* a 7B artefact.
4. **No prediction on F07 or F08 in either model.** Both are unmeasured at
   the time of writing; a prediction made after reading the local run's F07
   block would not be one.
5. **A cloud result that is worse than the local one is a result, not a
   configuration error.** The failure mode this guards against is retrying a
   bad cloud number with a different model until it improves. Provider and
   model are recorded in the artifact's `model` field as `provider:model` for
   exactly this reason, and every attempt is reported.

### Harness changes this required

- `--model`, because `.env` holds an Ollama tag and `KAVACH_LLM_MODEL` is
  read by the local runs too; a cross-provider run must not edit it.
- `--arms`, which refuses any selection without A (every other arm is
  validated against the control's item count) and refuses unknown letters.
  Both refusals fire before the LLM probe, the fast set and any injection.
- The artifact's `model` field is now `provider:model`. Earlier artifacts
  carry a bare model tag and were all `ollama`.

### Not negotiable

No test may require a cloud key (`PL-02`). These runs stay in `harness/`,
opt-in, never in `make check`. The cloud providers remain explicitly selected
with no fallback to Ollama, so a quota failure must stop a run rather than
quietly re-measure the local model.

---

## 17. Full four-class run, 2026-11-09 — the primary hypothesis failed and arm E beat the control

First run to reach all four fault classes with per-incident draws (§14's fix).
840 observations, 56 usable incidents, 0 model errors, target verified clean
afterwards. Four incidents were dropped by the pre-registered rule — the
detector returned `INSUFFICIENT_EVIDENCE` rather than the injected class, so
every arm would have measured agreement with the wrong answer (F07#11, F07#14,
F08#4, F08#8).

Artifact: `harness/reports/closure-ablation-full.json`,
model `qwen2.5:7b-instruct`, shuffle off.

### 17.1 The pre-registered verdict: NOT MET

| arm | label | closure (detector) | 95% cluster CI | vs A (McNemar) |
|---|---|---|---|---|
| A | control, shipped frame | **0.99** | [0.96, 1.00] | — |
| B | size-matched noise (PRIMARY) | **0.90** | [0.82, 0.97] | drop +0.09, b=6 c=1, **p=0.125** |
| C | unbounded noise | **0.54** | [0.41, 0.66] | drop +0.45, b=26 c=1, p<0.0001 |
| D | expectations stripped | **0.77** | [0.64, 0.88] | drop +0.22, b=13 c=1, p=0.0018 |
| E | same items removed as B, nothing added | **1.00** | [1.00, 1.00] | drop −0.01, b=0 c=1, p=1.00 |

> **CORRECTED 2026-11-10 00:20 — the p-values above are not the ones this
> section was first written with.** `closure_ablation_report.py` paired
> McNemar **per diagnosis**, so 168 outcomes were treated as independent when
> reps of one incident share a frame and a draw and the measured within-cell
> spread is 0.01. `cluster_bootstrap` had always resampled incidents; the
> McNemar beside it had not, and the two disagreed about what an observation
> was. Pairing on the incident, as the bootstrap does, the first figures
> become: A vs B p **0.0007 -> 0.125**, A vs D p **0.0000 -> 0.0018**, A vs C
> unchanged at p<0.0001, A vs E unchanged in conclusion. Majority, `all` and
> `any` aggregation give identical b and c on this run, so the rule does not
> matter here. The table now carries the clustered values; the superseded ones
> are named above so anything quoting them can be found. The script is fixed,
> not worked around, and the fix makes every test more conservative.

Within-cell spread across repetitions: 0.01. Reps are nearly deterministic, so
the incident is the unit and reps buy almost nothing — §14's cost-model note
is confirmed a second time.

**Prediction 2 required arm B to drop >= 0.15 with p < 0.05. The drop is
+0.09 at p = 0.125.** It fails both halves of the condition — it is neither
large enough nor significant once the incident is the unit. Per §7 this does
not become a smaller claim by re-reading it: the size-matched-noise
hypothesis, which has been the experiment's primary hypothesis since §5,
**failed**. `REPORT_DRAFT`
§4.4a's explanation goes with it.

What survives, and is larger than the failed effect: **unbounded noise (C,
−0.45) and stripped expectations (D, −0.22)**. Evidence volume and stated
expectations matter. Matching the control's item count with noise does not.

### 17.2 Arm E is perfect, and the control is not

| arm | correct | abstained | confident wrong | mean conf of the wrong |
|---|---|---|---|---|
| A | 136/168 | 0 | **32** | 0.95 |
| B | 78/168 | 70 | 20 | 0.78 |
| C | 87/168 | 0 | 81 | 0.95 |
| D | 90/168 | 0 | 78 | 0.95 |
| E | **168/168** | 0 | **0** | — |

Per class, class-naming agreement:

| class | A | B | C | D | E |
|---|---|---|---|---|---|
| F01 | 45/45 | 18/45 | 45/45 | 45/45 | 45/45 |
| F06 | 43/45 | 45/45 | 42/45 | 45/45 | 45/45 |
| F07 | **9/39** | 3/39 | 0/39 | 0/39 | **39/39** |
| F08 | 39/39 | 12/39 | 0/39 | 0/39 | 39/39 |

**The control arm names F07 correctly in 3 of 13 incidents. Arm E names it in
13 of 13.** Clustered on the incident, exact McNemar b=10, c=0, p=0.00195. No
incident split across its reps, in either arm.

Arm A's 32 confident errors are 30 F07→F06 at 0.95 and 2 F06→F07 at 0.95.
This is the §13.2 signature at scale: **the grounded-and-wrong failures live
in the control arm**, and they are the arm that would execute a repair.

Closure and correctness are decoupled. On F07 arm A closes 39/39 while naming
the class right 9/39 — the frame contains what the detector needs and the
model still answers F06 confidently. A closure metric alone would have
reported this frame as healthy.

### 17.3 Arm E is an oracle arm and cannot be shipped as-is

`build_arm` composes E as `discriminating_items(frame, fault_class)` plus the
service and baseline items. **It selects evidence using the injected class.**
In production the class is the unknown being diagnosed, so "just ship arm E"
is circular, and this section must not be read as a repair recommendation.

What E does establish, and what is new:

1. **The F07 failure is not an information deficit.** The same frame, minus
   its non-discriminating real items, yields 13/13. The evidence was always
   sufficient; the model was distracted by true-but-irrelevant signal.
2. **Real, non-discriminating evidence is not free.** Every prior section
   treated added *noise* as the hazard. The hazard here is correct metrics
   that do not discriminate, and the shipped frame includes them by default.
3. **A plausible implementable direction, not yet tested:** build one frame
   per candidate class and score each separately, so item selection is
   conditioned on a hypothesis rather than on the answer. That is a design
   change with its own pre-registration, not a conclusion of this run.

### 17.4 What this costs the report

- `REPORT_DRAFT` §4.4a: the mechanism is refuted a second time, now by the
  primary test failing rather than by a correction. Rewrite required.
- §13.4's "what stands" list: the arm-B claims come off it.
- The F07 result belongs in §6 as a measured limitation of the shipped
  evidence frame, with the 3/13 figure, not as a footnote.
- Nothing here weakens a safety claim: arm B still degrades by abstaining
  (70 abstentions, 20 confident errors at mean 0.78), and an UNKNOWN never
  executes. The dangerous arm is the control.

I am not rewriting those sections in the same pass that produced this result.
They are listed so the next session does not have to rediscover them.

---

## 18. Grammar change and re-run, pre-registered 2026-11-09 23:55

### What changed and why a re-run is required

`Diagnosis.rejected_alternatives` was optional with a default; it is now a
**required key** (empty list still permitted — the key is mandatory, the
content is not). The reason was not this experiment: it is that OpenAI strict
mode refuses any schema whose properties are not all in `required`, so the
first cloud RCA call ever made died on HTTP 400.

**Corrected 00:40, an hour after writing this section:** I first wrote that no
cloud provider had ever served Kavach at all and that the registry had been
unused since 2026-10-19. That is **wrong**. The P7 patch runs used it for
real - `harness/reports/p7-e2e-groq-{2,3}.json` on Groq
`openai/gpt-oss-120b` and `p7-patch-live-gemini.json` on Gemini, quoted in
`REPORT_DRAFT` §4.5. They worked because `PatchProposal` happens to be
strict-conformant: every property required, `additionalProperties: false`.
`Diagnosis` was not, so the defect was specific to **the RCA schema**, which
no cloud provider had been asked for. Ollama's decoder accepts an optional
field, so three weeks of local RCA runs could not reveal it and the
successful patch runs did not exercise it. Verified fixed: Groq accepted the schema on 2026-11-09 23:52,
and `test_rca.py::test_diagnosis_schema_is_openai_strict_conformant` now walks
the schema so a future optional field fails locally instead of silently
breaking all seven providers. 642 tests pass, ruff and `mypy --strict` clean.

**This alters the grammar the decoder is constrained by, which is part of the
measured path.** §17's 840 observations were produced under the old grammar.
They are not discarded and not re-labelled, but a quotable result may not mix
the two, so the run is repeated with **identical parameters** — 4 classes, 15
incidents, 3 reps, all five arms, shuffle off, same baseline, same local
`qwen2.5:7b-instruct` — so that the grammar is the only difference between
§17 and §19. Reps stay at 3 despite §14 and §17 both finding they buy almost
nothing, because changing two things at once would make the comparison
useless.

**After this run, §19 is the quotable local result and §17 is the old-grammar
measurement.**

### Predictions, fixed before the run

1. **§17.2's F07 result survives:** arm A names F07 correctly in **<= 6** of
   its usable incidents and arm E in **>= 12**. If arm A reaches parity with
   E, the F07 effect was an artefact of the old grammar and §17.2 falls
   entirely.
2. **The failed primary stays failed:** arm B's closure drop against A remains
   **< 0.15**. If it now exceeds 0.15, the primary hypothesis did not fail —
   it was measured under a grammar that suppressed the effect, and §17.1 must
   be withdrawn rather than quoted.
3. **Arms C and D stay well below A:** C <= 0.70, D <= 0.90 closure.
4. **Forcing the key may improve everything, and that would be a finding.**
   The model must now emit `rejected_alternatives`, and being made to name
   what it ruled out is the kind of contrastive demand that can improve class
   discrimination. If agreement rises materially across arms — above all if
   arm A's F07 rises — that is a result about mandatory contrastive output and
   gets its own section. It may not be folded into §17 or §19 as though the
   grammar were incidental.
5. **The four detector-side drops should recur.** F07#11, F07#14, F08#4 and
   F08#8 were dropped because the detector returned
   `INSUFFICIENT_EVIDENCE`, which is upstream of the model and unaffected by
   its grammar. A materially different drop set means something other than
   the grammar changed between the runs.

### Amendment, 00:00, before the first observation: "identical" is not quite true

The distractor pool is scraped live from the target's `/metrics`, and it has
grown: **§17's run saw 49 metrics, this run sees 52.** The target accumulates
Prometheus series as new handler and method label combinations appear, and
`--distractors` sets a floor, not a cap, so the pool cannot be pinned to 49
without a code change the measured path does not need.

What this does and does not touch:

- **Arms A, D and E contain no distractors and are unaffected.** Prediction 1,
  the F07 headline, is an A-versus-E comparison and survives intact.
- **Arm B is size-matched, so its item count is unchanged**, but it draws from
  a 52-item list rather than a 49-item one, so the *content* of the noise
  differs. Prediction 2 is still testable — the pre-registered threshold is a
  drop magnitude, not a per-item comparison — but a difference from §17's arm
  B may be the pool rather than the grammar.
- **Arm C adds every distractor, so its frames are 3 items larger than
  §17's.** Prediction 3 is correspondingly weaker: C is expected to stay below
  A, and that is all this run can say about it.

This is recorded rather than corrected because the alternative - freezing a
synthetic pool - would make arm C measure a fixed fixture instead of the
target's real metric surface, which is the thing the arm is about.

---

## 19. Re-run under the corrected grammar, 2026-11-10 — the primary is MET, and §17.1 is withdrawn

885 observations, 59 usable incidents, 0 model errors, target verified clean.
Artifact `harness/reports/closure-ablation-full-g2.json`, model
`ollama:qwen2.5:7b-instruct`, distractor pool 52, shuffle off. One incident
dropped by the pre-registered detector rule (F08#15).

### 19.1 §18's five predictions, scored

| § | Prediction | Observed | Verdict |
|---|---|---|---|
| 18.1 | arm A names F07 right in **<= 6** incidents, arm E in **>= 12** | A **7**/15, E **15**/15 | **bound missed by one incident**; effect confirmed, b=8 c=0, p=0.0078 |
| 18.2 | arm B's closure drop stays **< 0.15** | drop **+0.21**, p=0.0002 | **VIOLATED** |
| 18.3 | C <= 0.70 and D <= 0.90 | C **0.51**, D **0.76** | held |
| 18.4 | forcing the key may improve everything, and that is its own finding | arm A's F07 agreement **23% to 47%** | **fired** — see 19.3 |
| 18.5 | the four detector-side drops recur | **1** drop, F08#15; none of the four recurred | **VIOLATED** |

Two violated, one held, one missed on its stated bound with the effect intact,
one fired. §7 forbids re-reading any of these into a pass, and 18.1 is the one
to watch: 7 is not <= 6, so the prediction fails as written even though arm E
beats arm A decisively. Both facts are recorded.

### 19.2 The primary hypothesis is MET, §17.1 is withdrawn, and the cause is confounded

| arm | §17 (old grammar, pool 49) | §19 (new grammar, pool 52) |
|---|---|---|
| A control | 0.99 | **1.00** |
| B size-matched noise | 0.90, drop +0.09, p=0.125 | **0.79, drop +0.21, p=0.0002** |
| C unbounded noise | 0.54 | 0.51 |
| D expectations stripped | 0.77 | 0.76 |
| E removed, nothing added | 1.00 | 1.00 |

§18.2 stated the consequence in advance: *"If it now exceeds 0.15, the primary
hypothesis did not fail — it was measured under a grammar that suppressed it,
and §17.1 must be withdrawn rather than quoted."* It does, so **§17.1 is
withdrawn. Nothing in it may be quoted**, including its own correction of the
p-values. The size-matched-noise hypothesis is **MET** on this run: the drop
is 0.21 against a pre-registered 0.15, at p=0.0002, b=13 c=0.

**But the cause cannot be attributed, and this run cannot carry the claim
alone.** Two things differed from §17: the grammar, and the distractor pool
(49 to 52), which §18's amendment recorded in advance as changing *which*
distractors arm B draws. Arm B is the only arm that samples a subset, so arm B
is exactly the arm both changes touch. A 0.09 result and a 0.21 result from
two runs differing in two variables establishes neither.

**What would settle it:** one more run under this grammar. If 0.21 reproduces,
§17's 0.09 was the outlier and the grammar is the likely cause; if 0.09
returns, the pool is. Until then the honest statement is **"the primary
hypothesis is met in one of two runs, and the two runs differ in two
variables."** That is weaker than §17.1's withdrawn claim *and* weaker than
this run's verdict line, and it is what the report should say.

### 19.3 §18.4 fired: the mandatory key helped the control arm and made the noise arm dangerous

Requiring `rejected_alternatives` is a contrastive demand — the model must
name what it ruled out. Both effects below are new and both matter.

**It roughly doubled F07 class discrimination in the control arm.**

| | §17 | §19 |
|---|---|---|
| arm A, F07 agreement | 9/39 diagnoses, 3/13 incidents (23%) | **21/45 diagnoses, 7/15 incidents (47%)** |
| arm A, correct overall | 136/168 (81%) | **153/177 (86%)** |
| arm A, confident wrong | 32 at 0.95 | **24 at 0.95** |

**It also removed arm B's safe failure mode.**

| arm B | §17 | §19 |
|---|---|---|
| abstentions | 70 | **45** |
| confident wrong | 20 | **46** |
| mean confidence of the wrong | 0.78 | **0.87** |

§13.1's correction established that arm B *abstains rather than errs*, and
that this makes noise a safe degradation because Kavach never executes an
`UNKNOWN`. **Under the corrected grammar that is no longer true.** Forced to
produce rejected alternatives, the noise arm commits to a confident wrong
class more than twice as often and abstains a third less. §13.1 stands as a
statement about the old grammar and must be qualified wherever it is quoted.

The mechanism is plausible and untested: being required to name alternatives
may push a model that would have declined into choosing between the
candidates it just enumerated. That is a hypothesis for a future
pre-registration, not a finding of this run.

### 19.4 Arm E is still perfect, and F07 is still the control arm's failure

Arm E: **177/177 correct, 0 abstentions, 0 confident errors, closure 1.00** —
on both grammars. Per class, arm A versus arm E on incident-level agreement:

| class | A | E | b | c | exact p |
|---|---|---|---|---|---|
| F01 | 15/15 | 15/15 | 0 | 0 | 1.00 |
| F06 | 15/15 | 15/15 | 0 | 0 | 1.00 |
| **F07** | **7/15** | **15/15** | 8 | 0 | **0.0078** |
| F08 | 14/14 | 14/14 | 0 | 0 | 1.00 |

The §17.2 finding survives the grammar change: removing the frame's
non-discriminating, non-service, non-baseline items takes F07 from under half
to all of it, and the control arm's remaining 24 confident errors are *all*
F07 named as F06 at 0.95. §17.3's caveat stands unchanged — arm E selects
items using the injected class, so it is an oracle and not a repair.

### 19.5 §18.5 violated: detection is not reproducible run to run

§17 dropped F07#11, F07#14, F08#4 and F08#8. §19 dropped F08#15. **No
overlap.** The prediction assumed the detector is upstream of the model and
therefore unaffected by a grammar change, which is true — and the drop set
still moved completely.

So the detector's `INSUFFICIENT_EVIDENCE` outcome on a given incident is **not
reproducible across runs**. The plausible mechanism is that
`drive_until_detectable` plus live metric windows make reaching a conclusion a
timing phenomenon rather than a deterministic one, which is consistent with
this project having already been bitten three times by windowed metrics read
over windows shorter than their own contents.

This is not a closure-ablation result; it is a **detection** result, and it
bears on every MTTD figure in `REPORT_DRAFT` §4.1. It should be measured
directly — the same incident, repeated, counting how often detection
concludes — rather than inferred from two drop sets.

### 19.6 A note that supports ADR 0023

Arm B's wrong answers now include classes with **no injector**: `F05` nine
times on F01, `F02` three times on F01, `F05` twelve times on F07. The output
space is the eight-class catalogue, so this is legal, but it is evidence for
`decisions/0023`: shown noisy LLM-endpoint evidence, the model already reaches
for `F02` as the explanation. The confusable pair that ADR argues for is one
the model is already making on its own.

### 19.7 What this costs

- **§17.1 is withdrawn.** Not corrected — withdrawn, per §18.2.
- **§13.1 must be qualified** wherever quoted: arm B abstained safely under
  the old grammar and does not under the new one.
- **The primary hypothesis cannot be reported from one run.** One more run
  under this grammar is the cheapest thing that would let it be stated at all.
- **`REPORT_DRAFT` §4.4a** is still refuted as a mechanism; nothing here
  revives it.
- **MTTD figures need a reproducibility measurement** they do not currently
  have.

---

## 20. Third run, pre-registered 2026-11-10 02:30 — a straight replication to break the §17/§19 tie

### Why

§19.2 left the primary hypothesis unreportable: 0.09 at p=0.125 in §17, 0.21
at p=0.0002 in §19, with **two** variables differing between them (the
grammar, and the distractor pool at 49 versus 52). Neither run can carry the
claim. A replication of §19 changes nothing at all, so it separates "§19's
result is real" from "§19's result is one draw of a noisy quantity" — which
is the cheapest question that stands between this experiment and a reportable
primary.

**Nothing is changed from §19.** Same grammar, same four classes, 15
incidents, 3 reps, five arms, shuffle off, same baseline, same local
`qwen2.5:7b-instruct`. The distractor pool cannot be pinned (`--distractors`
is a floor, not a cap) and is recorded with the result.

### Predictions, fixed before the run

1. **Arm B's closure drop is >= 0.15 again, at p < 0.05.** This is the whole
   point. If it reproduces, §19's verdict stands and §17's 0.09 is the
   outlier. **If it comes back below 0.15, the primary hypothesis is not met
   and is not reportable from three runs either** — it would mean the quantity
   swings across the pre-registered threshold between identical runs, which
   is a statement about the measurement rather than about curation.
2. **Arm E is 100% correct with zero confident errors**, as on both previous
   runs. If arm E moves at all, something outside the design changed and the
   run is not comparable.
3. **Arm A names F07 correctly in 5 to 9 of 15 incidents** — the 47% band
   §19 measured, stated as an interval because 7/15 is one incident wide.
   Outside that band, §19.3's doubling claim needs re-examining before it is
   quoted.
4. **Arm B's safety regression replicates:** abstentions below 55 and
   confident-wrong above 35. §19.3 is the only evidence that the mandatory
   key removed arm B's safe failure mode, and it is a single run.
5. **The drop set will differ again.** §18.5 was violated because detection
   is not reproducible; the prediction now is that it stays irreproducible. A
   drop set that matches either previous run exactly would be the surprise.

### The decision rule, fixed now so it cannot be chosen later

- **Three runs, two at >= 0.15:** report the primary as met, with all three
  figures and the two changed variables disclosed in the same paragraph. Not
  as a clean result.
- **Three runs, two below 0.15:** report the primary as not met, and §19.2's
  verdict line is withdrawn exactly as §17.1 was.
- **Any 2-1 split in either direction:** report that the measurement does not
  resolve the hypothesis at this sample size, and that the pre-registered
  threshold sits inside the run-to-run variance. This is the outcome the
  report should be most willing to state, because it is the one that is
  easiest to hide.

---

## 21. Third run, 2026-11-10 04:39 — the replication holds and the decision rule fires

855 observations, 57 usable incidents, 0 model errors, target verified clean.
Artifact `harness/reports/closure-ablation-full-g3.json`, model
`ollama:qwen2.5:7b-instruct`, **distractor pool 52 — identical to §19**,
shuffle off. Three incidents dropped by the pre-registered detector rule
(F08#2, F08#8, F08#11).

The one thing a replication must prove about itself is that it changed
nothing, and the pool is the variable that cannot be pinned by a flag. It
came back 52, the same number §19 scraped, so this run differs from §19 in
no recorded input.

### 21.1 §20's five predictions, scored

| § | Prediction | Observed | Verdict |
|---|---|---|---|
| 20.1 | arm B's drop **>= 0.15** at **p < 0.05** | drop **+0.19**, p **0.0010**, b=11 c=0 | **MET** |
| 20.2 | arm E **171/171**, zero confident errors | 171/171, 0 abstentions, 0 errors | **held** |
| 20.3 | arm A names F07 right in **5 to 9** of 15 | **5**/15 | **held at the floor** — see 21.3 |
| 20.4 | arm B abstentions **< 55**, confident-wrong **> 35** | **42** and **40** | **held** |
| 20.5 | the drop set differs again | F08#2, F08#8, F08#11 | **held**, with one recurrence |

Four held, one met, none violated — the first run in this experiment where
nothing was refuted. §7 forbids reading that as strength on its own: §20 was
written to predict a repeat of §19, and a repeat is the cheapest thing a
pre-registration can get right.

### 21.2 The decision rule fires: the primary is MET, and the wording is fixed by §20

| run | grammar | pool | arm A | arm B | drop | p |
|---|---|---|---|---|---|---|
| §17 | old | 49 | 0.99 | 0.90 | +0.09 | 0.125 |
| §19 | **new** | **52** | 1.00 | 0.79 | **+0.21** | 0.0002 |
| §21 | **new** | **52** | 1.00 | 0.81 | **+0.19** | 0.0010 |

Two of three runs at >= 0.15. §20's rule, fixed before this run was
launched: *"report the primary as met, with all three figures and the two
changed variables disclosed in the same paragraph. Not as a clean result."*
That is what the report does, and the paragraph is §21.6.

**The confound is not resolved, and the claim no longer needs it resolved.**
Why §17 measured 0.09 is still unknown — the grammar and the pool both
differed, and no run isolates them. What the three runs do establish is
narrower and sufficient: **under the grammar and pool that ship today, the
drop is reproducibly >= 0.15** (0.21 and 0.19, two independent runs, 114
incidents between them). §17's 0.09 was measured under a configuration that
no longer exists in the codebase. The honest sentence is *"met under the
current configuration, with one earlier run under a superseded configuration
measuring 0.09"* — not *"met"*, and not *"the grammar caused it"*.

**§7's refutation condition is not triggered.** Within-cell spread across
repetitions is **0.01**, against an A-to-B gap of 0.19. §7 names "within-cell
variance exceeds the A-to-B gap" as the condition that would make the gap
sampling noise; it is nineteen times smaller.

Arms C and D are stable across all three runs — C 0.54 / 0.51 / 0.57, D 0.77
/ 0.76 / 0.77 — which is the background check that the harness itself did not
drift between runs.

### 21.3 §19.3's doubling claim does not survive the replication

Prediction 20.3 held: 5 is inside the 5-to-9 band. It held **at the floor**,
and §7 forbids reading a floor as a confirmation.

| run | grammar | arm A names F07 correctly |
|---|---|---|
| §17 | old | 3/13 = **23%** |
| §19 | new | 7/15 = **47%** |
| §21 | new | 5/15 = **33%** |

**The spread between the two identical runs (47% to 33%, 14 points) is larger
than the gap between the lower of them and the old grammar (33% to 23%, 10
points).** So the F07 improvement is not separable from run-to-run noise with
only one old-grammar measurement. §19.3's "roughly doubled" is withdrawn as a
claim; what survives is *"F07 discrimination under the new grammar measured
47% and 33%, against a single old-grammar measurement of 23%"*, which is a
set of numbers rather than an effect.

This is the opposite of the §21.2 outcome and worth stating as such: the same
replication that **strengthened** the primary hypothesis **dissolved** the
incidental one. A replication that only ever confirms is not being read
honestly.

### 21.4 §19.3's safety finding replicates, and §13.1 is now qualified on two runs

| arm B | §17 (old) | §19 (new) | §21 (new) |
|---|---|---|---|
| abstentions | 70 | 45 | **42** |
| confident wrong | 20 | 46 | **40** |
| mean confidence of the wrong | 0.78 | 0.87 | **0.86** |

The two new-grammar runs agree closely, and both differ from the old one in
the same direction and by a similar margin. **This is the most solid new
result of the three runs**, because it is the only one measured twice under
identical conditions with the same answer.

§13.1 established that arm B *abstains rather than errs*, making noise a safe
degradation since Kavach never executes an `UNKNOWN`. **That is a statement
about the old grammar and must be qualified wherever it is quoted.** Under the
shipped grammar the noise arm commits to a confident wrong class twice as
often and abstains forty per cent less.

Arm A's own confident errors moved the other way: 32 (§17), 24 (§19), **30**
(§21) — a spread that contains §19's apparent improvement, so that too is
noise rather than a gain.

Arm B's confident-wrong classes again reach for classes with **no injector**:
`F05` thirty times, `F02` three times, `F01` three times, `F08` three times.
§19.6's support for `decisions/0023` is unchanged and now observed twice.

### 21.5 Detection is irreproducible on a third run, and the drops are not uniform

| run | incidents dropped by the detector |
|---|---|
| §17 | F07#11, F07#14, F08#4, F08#8 |
| §19 | F08#15 |
| §21 | F08#2, **F08#8**, F08#11 |

Three runs, three different drop sets, and the count itself moves: 4, 1, 3.
**F08#8 recurs** in §17 and §21, which is the first evidence that the drops
are not purely random — but six of the eight drops across all three runs are
F08 and the other two are F07, while **F01 and F06 have never once failed to
detect**. That pattern says the irreproducibility is concentrated in the two
classes whose detectors read windowed metrics, which is consistent with
§19.5's proposed mechanism and still does not test it.

§19.5's recommendation stands and is now more urgent: measure it directly —
the same incident, repeated, counting how often detection concludes — rather
than inferring from three drop sets. It bears on every MTTD figure in
`REPORT_DRAFT` §4.1.

### 21.6 The paragraph the report must carry

> The size-matched-noise hypothesis is **met under the configuration that
> ships**: replacing the frame's curated items with an equal number of real
> but non-discriminating metrics drops evidence closure by **0.21** (p =
> 0.0002, 59 incidents) and **0.19** (p = 0.0010, 57 incidents) across two
> independent runs. A third, earlier run measured **0.09** (p = 0.125, 56
> incidents) and did not meet the pre-registered 0.15 threshold. That run
> differed in **two** respects — the diagnosis schema did not yet require
> contrastive alternatives, and the live distractor pool held 49 metrics
> rather than 52 — so **no run isolates which change is responsible**, and
> the claim is restricted to the current configuration rather than extended
> to the mechanism. The decision rule that selected this wording was fixed in
> `EXPERIMENT_CLOSURE_ABLATION.md` §20 before the third run was launched.

### 21.7 What is still not settled

- **Why §17 was low.** A fourth run under the old grammar at pool 52 would
  isolate it. It is one run's worth of compute and nothing else in the report
  depends on the answer, so it is listed, not scheduled.
- **The F07 effect size**, per §21.3 — two new-grammar runs disagree by 14
  points and a third old-grammar point sits inside that spread.
- **Detector reproducibility**, per §21.5. This is the one that blocks a
  figure already in the report.
- **Arm E remains an oracle** (§17.3), unchanged by three runs of perfect
  scores. 171/171 is not a repair and must never be quoted as the shipped
  system's performance.

---

## 22. Audit of the statistics, 2026-11-10 — one defect, one fix, and the gap that let both through

Every p-value in §17, §19 and §21, and every one `REPORT_DRAFT` §4.4a repeats,
comes from four functions in `harness/closure_ablation_report.py`. **Nothing
tested any of them.** That is how the pairing defect of §19 survived three
full runs, and it is the finding of this audit rather than a side note.

### 22.1 The exact McNemar is correct

`mcnemar` computes the two-sided exact binomial test at p=0.5, doubling the
smaller tail — the standard exact McNemar. Checked against nine hand-computed
reference values rather than against its own output:

| b | c | p (hand) | arithmetic |
|---|---|---|---|
| 0 | 0 | 1.0 | no discordant pairs |
| 1 | 0 | 1.0 | one discordant pair **cannot** be significant |
| 5 | 5 | 1.0 | balanced; the doubling clips at 1.0 |
| 4 | 2 | 0.6875 | 2(1+6+15)/64 |
| 7 | 3 | 0.34375 | 2(1+10+45+120)/1024 |
| 8 | 0 | 0.0078125 | 2/256 — the F07 A-vs-E figure |
| 11 | 0 | 0.0009765625 | 2/2048 — §21's A-vs-B figure |
| 13 | 0 | 0.000244140625 | 2/8192 — §19's A-vs-B figure |

All nine match. Also verified: concordant pairs do not move the p-value, and
swapping the arms swaps b and c and leaves p alone.

### 22.2 The cluster bootstrap resamples the right unit, and is degenerate at the boundary

`cluster_bootstrap` resamples **incidents** with replacement, which is the
honest unit — reps of one incident share a frame, a fault and a detector
verdict. That part was always right; it is the McNemar beside it that was
wrong, and §19's correction brought them into agreement.

**The defect found here is different and was being printed on every run.** The
nonparametric bootstrap has no way to represent uncertainty at the boundary:
when every incident closes, every resample also closes, so arms A and E print

```
A    control, the shipped frame       1.00  [1.00, 1.00]       171
```

A zero-width 95% interval on 57 incidents. The arithmetic is right and the
number is misleading — a reader is entitled to read it as certainty, and
"closure is at a ceiling" is a load-bearing claim in `REPORT_DRAFT` §4.4a and
in §8's argument that epistemic uncertainty cannot be priced from closure.

**Fixed by stating the ceiling instead of hiding behind the interval.**
Observing k perfect incidents out of k bounds the per-incident failure rate at
`1 - 0.05 ** (1/k)` with 95% confidence — the exact one-sided
Clopper-Pearson bound. For 57 incidents that is **0.0512**, so the honest
statement is *"at most about 5% of incidents fail to close"*, not *"none do"*.
The report now prints it beside the degenerate interval and returns `nan` for
any arm that is not perfect, because for those the bootstrap interval is the
better statistic.

The method was **not** swapped for Wilson or Clopper-Pearson throughout.
Those ignore clustering and would overstate precision in the opposite
direction, which is a worse error than the one being corrected.

### 22.3 `within_cell_variance` computes a range, not a variance

The function returns the mean of `max - min` across the reps of each
(class, incident, arm) cell. §7's refutation condition is worded as
*"within-cell variance exceeds the A-to-B gap"*, and the printed label
already says *"within-cell spread"* and *"mean max-min"*, so the output is
honest and only the function's name is loose.

**Left as it is, with the direction recorded:** for three Bernoulli draws the
range is at least as large as any spread measure that could replace it, so
using it makes §7's refutation **harder** to trip, not easier. A statistic
that errs toward refuting our own hypothesis is the right one to keep, and
renaming it would churn a cited interface for nothing.

### 22.4 The real finding: none of this was tested

`apps/control-plane/tests/test_closure_ablation_statistics.py`, 16 test functions / 24 cases,
no network and no artifact. The one that matters most is
`tests/test_closure_ablation_statistics.py::test_cells_pairs_on_the_incident_not_the_diagnosis`
— it fails if the pairing unit ever reverts to the diagnosis, which is the
defect that read p=0.0007 where the honest answer was p=0.1250.

Also covered: that the bootstrap resamples incidents (two disagreeing
incidents must give `[0.00, 1.00]`, where a bootstrap over the six individual
diagnoses would report a narrow interval the data does not support); that it
is seeded and reproducible, because a p-value that moves between runs is not
one; and that `(class, incident, arm)` keys separate F07#1 from F08#1, since
every class numbers its incidents from 1.

**This is the project's recurring defect in miniature, for the fifth time:** a
fact recorded in one place with nothing checking that the other place still
agrees. `test_doc_citations.py`'s own header lists the first four. The
statistics were the fifth, and the reason they went unnoticed longest is that
a wrong p-value still looks like a p-value.

---

## 23. Detection reproducibility, measured 2026-11-10 — §21.5's localization is wrong, and the real pattern is positional

80 injections, 20 per class, no model calls. Script
`harness/detector_reproducibility.py`, artifact
`harness/reports/detector-reproducibility.json`, baseline
`baseline-simple-rag-20261017T163257+0000.json`, 0 errors, every trial
reverted.

§19.5 and §21.5 both said this had to be measured directly rather than
inferred from drop sets. It was, and **the inference was wrong.**

### 23.1 The result

| class | detected | rate | the misses | detect seconds (min / median / max) |
|---|---|---|---|---|
| F01 | 20/20 | **1.00** | — | 24.2 / 24.4 / **48.5** |
| F06 | 19/20 | **0.95** | trial 1: **named `F01`** | 32.3 / 33.2 / 35.8 |
| F07 | 18/20 | **0.90** | trials 1 **and** 2: `INSUFFICIENT_EVIDENCE` | 17.9 / 18.3 / 19.6 |
| F08 | 20/20 | **1.00** | — | 16.9 / 17.3 / 17.9 |

Pooled, **79 of 82** including the two-trial smoke that preceded this run
(whose single F08 trial-1 miss is recorded here rather than dropped, because
it is the same script against the same target and excluding it would be
choosing data after seeing it). **So detection concludes correctly about 96%
of the time and is not deterministic.** That is now measured rather than
inferred.

### 23.2 §21.5 said the irreproducibility was concentrated in F08. It is not.

§21.5 reasoned that six of the eight ablation drops were F08, two were F07,
and F01 and F06 never failed — therefore the instability lived in the two
classes whose detectors read windowed metrics, with F08 the worst. Direct
measurement gives almost the opposite ordering: **F08 is 20/20 here and F07
is the weakest at 0.90, while F06 — which had never appeared in a drop set —
fails too.**

**§21.5's localization claim is withdrawn.** What survives from it is only the
bare fact that the drop sets differ, which this section replaces with a rate.
The lesson is the one §21.5 itself argued for and then partly ignored: three
drop sets of size 4, 1 and 3 cannot locate anything, and reading an ordering
out of them was over-reading my own evidence.

### 23.3 The real pattern is positional, and it is not subtle

Every miss is in the **first or second trial of its class block**:

- F06 — trial 1 of 20.
- F07 — trials 1 and 2 of 20.
- F08 — trial 1 of the two-trial smoke, on a target that had just come up.
- F01 — no miss, but trial 1 took **48.5s against a 24.4s median**, the
  slowest detect in all 80 trials and nearly double the next.

Three misses landing in the eight first-two-of-a-block slots out of 80 would
happen by chance with probability **C(8,3)/C(80,3) = 0.0007**. That is not a
proof of mechanism — the slots were not chosen in advance and this is a
pattern found in the data, which §7's standards make an observation and not a
result — but it is a far better candidate than the "timing phenomenon in
windowed PromQL" §19.5 proposed, and it is cheap to test properly: inject one
class twenty times on a freshly started stack, pre-registering that only the
first trials may fail.

**And it is not a new mechanism in this project — it is the one already
measured.** `REPORT_DRAFT` §4.1 established on 2026-11-06, from
`harness/mttd_ladder.py`, that F01's MTTD ladder is built out of **warm-up
rounds**: one round of `warm_up_f01` costs 12.12s against 24.3s on a healthy
target, twelve of twenty MTTD samples lie within 0.4s of a 12.12s lattice,
and the scrape interval was ruled out rather than merely doubted. A warm-up
account of *detection latency* was already the measured explanation there.
This section finds a warm-up-shaped effect on *detection success*, from a
different script with no model in the loop. Two independent measurements
pointing at the same mechanism is much stronger than either alone, and it is
why §19.5's windowed-PromQL proposal should not be carried further.

**The consequence is that F07 and F08 may simply be missing a warm-up that
F01 and F06 have.** `one_incident` calls `drive_until_detectable` for F06 and
`warm_up_f01` for F01, and nothing for F07 or F08 — and F07 is the weakest
class here at 0.90. That is a harness asymmetry, it is one line per class to
test, and it must be **pre-registered before it is tried**, because "add a
warm-up until the number improves" is exactly the shape of tuning this
project forbids itself.

**Why this matters more than the rate does.** A warm-up effect is a
*harness* property with a fix (drive the target before measuring, which
`drive_until_detectable` and `warm_up_f01` already do for F06 and F01 and
nothing does for F07 and F08). A genuinely stochastic detector is a
*product* property with no fix. The two have opposite consequences for the
report, and the data now points at the first.

**It does not explain the ablation's drops.** Those were F07#11, F07#14,
F08#4, F08#8, F08#15, F08#2 and F08#11 — none of them the first incident of
its block. So either the ablation's per-incident work (45 diagnoses, minutes
of LLM latency between injections) produces a different timing regime, or
there are two phenomena. Stated as open rather than resolved.

### 23.4 The finding that actually bears on safety: F06 was named `F01`

F07's two misses are `INSUFFICIENT_EVIDENCE`, which escalates to a human and
is the safe outcome the architecture is built around. **F06's miss is a
confident wrong class.** The ablation's drop rule folded both into one
category — *"the detector said something other than the injected class"* —
and that folding hid the distinction, exactly as `REPORT_DRAFT` §6 records a
`broke` check being folded into an injector's pass condition and hiding a
stochastic symptom.

`PRD.md` §6 gives `F01` the repair `switch_llm_endpoint` and `F06` a
different one, so a detector that names `F01` for an injected `F06` routes to
a repair that cannot fix the fault. **What catches it is not checked here and
must not be assumed** — the verification probe should fail and the undo stack
should restore, which is the §4.5 mechanism, but that is a prediction about
the pipeline and this measurement only ran the detector. It needs its own
test before the report claims the pipeline degrades safely on a misdetection.

This is one observation in 20. It is reported because the consequence is
asymmetric, not because the rate is established.

### 23.5 What `REPORT_DRAFT` §4.1 must now say

Every MTTD figure in §4.1 is a mean over detections that **concluded**, and
the denominator was never stated because it was assumed to be all of them. It
is not: **about 4% of injections do not produce a correct detection**, and on
F07 it is 10%. §4.1 must publish the conditional nature of the mean and the
per-class rate beside it. That is a disclosure, not a new measurement, and it
is the one item from §21.7's open list that is now closed.

The detect latencies above are **not** MTTD and must not be read as such:
they time one `run_all` over an already-faulted target, where §4.1 measures
from injection to a recorded detection in the control plane. They are
reported because trial 1's 48.5s on F01 is part of the positional evidence.

---

## 24. Cross-provider smoke, 2026-11-10 — the plumbing is proven, the numbers may not be quoted, and §23.3 was corroborated by accident

Artifact `harness/reports/closure-ablation-groq-smoke2.json`, model
`groq:openai/gpt-oss-120b`, 4 classes x 5 incidents x 1 rep x arms A/B/E.
**54 of 54 diagnoses usable, 0 errors**, 4 transient LLM failures absorbed by
the retry, 11.5 minutes wall clock of which 171s was model latency.

### 24.1 What this establishes, which is only the plumbing

§16.3 fixed in advance that the smoke's *numbers* are for plumbing only and
**may not be quoted**, because 5 incidents at 1 rep cannot separate a model
difference from the draw. That still binds, and §24.3 below is the reason it
has to be said twice rather than once.

What it does establish:

- **A cloud provider now serves Kavach diagnoses end to end.** The first
  attempt, 2026-11-09, died on the first call: Groq rejected the schema
  because OpenAI strict mode requires every property in `required` and
  `rejected_alternatives` was optional. That artifact
  (`closure-ablation-groq-smoke.json`, 1 observation, 1 error) is kept as the
  record. After the schema change the same run completes with zero errors.
- **The retry handles Groq's rate limiting.** Four transient failures, all
  absorbed, none reaching the 8-failure ceiling.
- **The run is affordable.** 54 calls in 11.5 minutes at ~3.1s median
  latency, which sizes the real run at roughly 1.5 to 2 hours.

### 24.2 §23.3's positional pattern turned up again, in a script written for something else

The smoke dropped exactly two incidents: **F06#1** and **F07#1**. Both are the
**first incident of their class block**, and F06#1's detector verdict was
**`F01`** — the same wrong class, on the same injected fault, that §23.1
recorded as F06's single miss in 20 trials.

**Ordering, because it decides what this is worth.** The smoke was launched at
05:55 and §23 was written while it was in flight, from the detector
measurement alone; I had not seen the smoke's drops when §23.3 proposed that
only the first trials of a block fail. So this is **not** a pre-registered
test — §23.3 was not registered anywhere before the run started, and the
honest label is a prediction made in ignorance of a result that already
existed on disk. It is stronger than fitting the pattern after the fact and
weaker than a pre-registration, and it is recorded in that order.

Running total of misdetections across both scripts: F06#1, F07#1, F07#2 (the
detector measurement), F08#1 (the two-trial smoke), F06#1 and F07#1 (this
smoke). **Six for six at position 1 or 2 of a block.** The pre-registered
version of this test is §23.3's: one class, twenty injections, freshly started
stack, registering before the run that only the first trials may fail.

### 24.3 The part that must not be quoted, and must not be forgotten either

Arm B's closure on the detector's class came back **1.00**, against 0.79 and
0.81 on the local 7B model, with a drop of +0.00 and b=c=0.

**That number cannot be reported** — §16.3, and 18 incidents at one rep. But
it cannot be quietly dropped either, because of what it would mean if the
full run reproduces it: §16's prediction 3 scored *">= 0.95 means closure
sensitivity **was** a 7B artefact"*, and 1.00 clears that band. The primary
hypothesis §21.2 just declared met would then be **met on one model and absent
on another**, which is a scope condition on the headline result rather than a
refutation of it.

Two mechanisms are visible in the log and both need the full run to separate:

- **Arm B abstained rather than mis-cited.** 10 of its 18 diagnoses returned
  `INSUFFICIENT_EVIDENCE` while still citing the detector's discriminating
  evidence, so `closed_detector` scored True. **The primary outcome does not
  require the model to name the class** — only to cite the evidence that
  discriminates it. A larger model that declines cleanly therefore scores a
  perfect closure, and a 7B model that guesses wrong scores a poor one. That
  is a property of the metric, not of grounding, and it belongs in
  `REPORT_DRAFT` §4.4a whatever the full run says.
- **Arm E also fell to 0.44 agreement**, where it is 1.00 on every local run.
  On four items `gpt-oss-120b` abstains where `qwen2.5:7b-instruct` answers.
  If that holds, §17.3's oracle caveat gains a second one: arm E's perfection
  is a property of the local model too.

**One thing to check rather than assume in the full run.** Arms B and E
returned *identical* name distributions on this smoke — 10
`INSUFFICIENT_EVIDENCE`, 5 `F01`, 3 `F06` each. Their frames are genuinely
different (33 items / 3688 tokens against 4 items / 2952 tokens), so this is
most likely the same incidents defeating both arms rather than a harness
fault passing one frame twice. At 18 observations it is also exactly the
coincidence that a bug would produce, and it costs nothing to confirm against
540.

**Pre-registered now, before the full run's numbers exist:** if arm B's
closure on `gpt-oss-120b` comes back **>= 0.95** across 15 incidents x 3 reps,
§21.2's "met under the configuration that ships" gains the clause **"and on
the 7B model only"**, and `REPORT_DRAFT` §4.4a must carry the metric property
in the first bullet above as the explanation. If it comes back **<= 0.90**,
the effect is cross-model and §21.6's paragraph stands as written. Between
those, inconclusive, per §16.2's band.

---

## 25. `F06#1` names `F01` three times out of three — pre-registered test, 2026-11-10 08:11

### 25.1 The observation

| when | script | what happened |
|---|---|---|
| detector reproducibility, §23 | `detector_reproducibility.py`, classes in order F01, F06, F07, F08 | F06 **trial 1** named `F01`; trials 2-20 all correct |
| cross-provider smoke, §24 | `closure_ablation.py`, 5 incidents per class, same order | **F06#1** dropped, detector said `F01` |
| cross-provider full run, §26 | `closure_ablation.py`, 15 incidents per class, same order | **F06#1** dropped, detector said `F01` |

Three independent runs, three different scripts or configurations, **the same
incident and the same wrong class every time.** §23.3 filed this under a
generic "first trial of a block" pattern. It is not generic: F06#1 is
*reproducible*, which makes it a defect with a mechanism rather than a
stochastic miss.

### 25.2 The candidate mechanism, and why the obvious test discriminates it

In all three runs **F06 ran immediately after a block of F01 injections** —
20, 5 and 15 of them. `PRD.md` §6 gives F01 the signal *"error rate on LLM
spans > 20% over 60s"*, which is a windowed PromQL read. A window that still
contains the tail of the preceding F01 block would make F01's rule fire on
the first F06 evaluation, and F01 would win because it is a real signal on
stale data rather than a false one on fresh data.

This project has been bitten three separate times by a windowed metric read
over a window shorter than its own contents, which is why this is the first
candidate rather than a clever one.

**The test is to run F06 with nothing before it.** Nothing else changes.

### Prediction, fixed before the run

1. **If the mechanism is F01 residue: F06 detects correctly on trial 1, 5/5.**
   The contamination cannot exist if no F01 ran.
2. **If the mechanism is a generic cold start: F06 trial 1 misses again**,
   and the verdict may be anything.
3. **The discriminating observation is the verdict, not the rate.** A miss
   that says `INSUFFICIENT_EVIDENCE` supports a cold-start account; a miss
   that says `F01` with no F01 anywhere in the run refutes both and means the
   residue is older than this process.
4. **F07 run first, also 5 trials, as the paired control.** §23 saw F07 miss
   twice when it followed F06. F07's detector reads a prompt hash and **no
   PromQL** (`REPORT_DRAFT` §4.1), so a window-contamination account predicts
   F07 is **unaffected** by ordering and should miss at about the same rate
   whether it runs first or not. If F07-first comes back 5/5, the window
   account does not cover F07 and §23.3's single pattern is really two.

No model is called; this is detector-only and costs about three minutes.

### 25.3 Result: both predictions resolved, and §23.3's one pattern is two

Artifacts `harness/reports/detector-f06-first.json`,
`detector-f07-first.json`, `detector-f07-why.json`.

| run | order | result |
|---|---|---|
| F06 alone, 5 trials | **nothing before it** | **5/5**, trial 1 included |
| F07 alone, 5 trials | **nothing before it** | **3/5** — trials **1 and 2** missed, both `INSUFFICIENT_EVIDENCE` |
| F07 alone, 6 trials | immediately after the F07 run above | **6/6** |

**Prediction 1 is confirmed and the F06 mechanism is identified.** With no
F01 before it, F06 detects correctly on its first trial. The `F06#1` → `F01`
misdetection that reproduced three times out of three is caused by **the
preceding block of F01 injections**, and the candidate mechanism in §25.2
stands: F01's signal is an error rate over a 60-second window, and that
window still contains the tail of the F01 block when the first F06 is
evaluated, so F01's rule fires on real-but-stale data and wins.

**Prediction 4 went the other way, which is the more useful outcome.** F07
run first missed trials 1 and 2 anyway — the *same two positions* and the
*same verdict* as in §23, where F07 followed F06. **F07's misses are
ordering-independent**, so §23.3's single "first trial of a block" pattern is
really **two unrelated phenomena** that happened to look alike:

1. **F06 is contaminated by what ran before it.** Fixed by ordering, or by
   waiting out the window. Not a property of F06's detector.
2. **F07 needs to have been injected recently to be detectable.** Nothing
   before it in the process matters; what matters is whether F07 itself has
   been exercised. The third run — six trials immediately after the second —
   is **6/6**, so once F07 has been through two cycles it stays detectable.

F07 pooled across every run in this document: **27 of 31 = 0.87**, with all
four misses at trial 1 or 2 of a cold F07.

### 25.4 The branch is still unidentified, and that is recorded rather than guessed

`prompt_regression.py` has three distinct paths to `INSUFFICIENT_EVIDENCE` —
an unreachable control interface (`live_files` empty), a baseline holding
digests without the text (`not repairable`), and too few changed files — and a
bare verdict string cannot tell them apart. I had a hypothesis for which one
fires and **it is not written here as a finding**, because the honest way to
settle it is to read the detector's own reason.

So `detect_once` now returns the detector's first reason and the script prints
it on every miss (`detector_reproducibility.py`;
`tests/test_detector_reproducibility.py::test_detect_once_returns_the_detectors_first_reason`
covers it). The instrumented run then came back **6/6 with no miss to
explain**, which is not a failure of the instrumentation — it is evidence in
its own right, because it rules out F07 missing two in every six
unconditionally.

**The decisive test needs a cold F07 and is not run here.** It requires either
restarting the target's stack or leaving F07 untouched long enough to go cold,
and a stack restart is a mutation of the target that is not mine to make
unattended while nothing is broken. Named as the next step, with the
instrumentation already in place to read the answer when it is taken.

### 25.5 What this changes elsewhere

- **§23.3's localization is narrowed, not withdrawn.** The positional
  observation was real; the single mechanism behind it was not.
- **§19.5's windowed-PromQL proposal was right about F06 and wrong about
  F07.** It is now a measured mechanism for one class and refuted for another.
- **The ablation's drop rule should record the detector's reason too.** It
  currently writes *"detector said X, not the injected class"* into
  `run.dropped`, which is exactly the bare-verdict problem this section just
  instrumented away in the other script. Not changed here: the ablation's
  measured path must not be edited between runs that are being compared
  (`AGENTS.md`, and §7's control-arm rule). It belongs in the next
  pre-registration.
- **`REPORT_DRAFT` §4.1's F06 row is fine and its F07 row needs a caveat.**
  F06's 19/20 is an artefact of the measurement's ordering and would be 20/20
  in isolation; F07's 0.90 is a property of the system on a cold class.

---

## 26. Cross-provider run, 2026-11-10 — F01 is complete and decisive, and the rest was stopped by a daily token cap

Artifact `harness/reports/closure-ablation-groq-full.json`, model
`groq:openai/gpt-oss-120b`, arms A/B/E, 4 classes x 15 incidents x 3 reps
pre-registered. **It did not finish.** 142 of 540 diagnoses, 28 transient
retries absorbed, then an abort.

### 26.1 Why it stopped, and that the stop was my planning error

```
ABORTING after 9 transient LLM failures, the last: HTTP 429
Rate limit reached for model `openai/gpt-oss-120b` ... service tier
`on_demand` on tokens per day (TPD): Limit 200000, Used 196518,
Requested 4511 (all 3 keys tried). The fault has been reverted.
```

**Groq's on-demand tier allows 200,000 tokens per day per key.** Three keys
are configured, so about 600k/day. At a measured 3,480 prompt tokens per
diagnosis the pre-registered run needs **about 2.0 million tokens — roughly
3.3 days of the entire quota.** It was never going to finish.

**I sized this run on wall-clock time and never checked the token budget**,
which is the error. Worse, the smoke that preceded it consumed 191,799
tokens — essentially one whole key's daily allowance — so the real run started
already two-thirds through the day's capacity. The §16 pre-registration says a
cloud result worse than the local one is a result and not a configuration
error; it says nothing about a run that cannot physically complete, and the
honest label for that is a planning failure rather than a finding.

The abort itself behaved correctly: **the fault was reverted**, the artifact
was flushed, and the partial run is analysable — which is what the
flush-every-incident change of 2026-11-09 was for.

### 26.2 The F01 block is complete, properly powered, and decisive

15 incidents x 3 reps x 3 arms = **135 observations, every cell filled.**

| | local `qwen2.5:7b-instruct` | **`gpt-oss-120b`** |
|---|---|---|
| arm A, F01 agreement | 45/45 | **45/45** |
| arm B, F01 agreement | **18/45 = 0.40** | **45/45 = 1.00** |
| arm B, F01 closure | **36/45 = 0.80** | **45/45 = 1.00** |
| arm B, F01 abstentions | high (§16.1) | **0** |
| arm E, F01 agreement | 45/45 | **45/45** |

§16's predictions, scored:

| § | Prediction | Observed | Verdict |
|---|---|---|---|
| 16, 1 | arm A at or near 1.00 **on all four classes** | 1.00 on F01; F06-F08 never ran | **partial** — held where measured |
| 16, 2 | arm B's agreement rises above the 7B's **0.40** on F01 | **1.00** | **MET, decisively** |
| 16, 3 | arm B's closure moves less than the 7B's 0.80; **>= 0.95** means the sensitivity was a 7B artefact | **1.00** | **MET** |
| 16, 4 | no prediction on F07 or F08 | still none, and now none measured either | n/a |
| 16, 5 | a worse cloud result is a result | not exercised — the cloud result is better | n/a |

**So on F01, closure sensitivity to size-matched noise is a small-model
artefact.** The 120B model is completely immune to the noise that takes the 7B
from 45/45 to 18/45, in every arm, with zero abstentions.

### 26.3 §24.3's pre-registered consequence fires, and only as far as F01

§24.3 fixed this in advance: *"if arm B's closure comes back >= 0.95, §21.2's
'met under the configuration that ships' gains the clause 'and on the 7B model
only'."* It came back 1.00 on F01, so **the clause is owed** — and the
pre-registration scoped it to a run that would have covered four classes,
while what exists covers one.

The precise statement the report may make:

> On `F01`, the size-matched-noise effect is absent on
> `openai/gpt-oss-120b` (45/45 in every arm, 15 incidents x 3 reps) and
> present on `qwen2.5:7b-instruct` (arm B 18/45 agreement, 36/45 closure).
> **The effect is therefore model-dependent on at least one of the four
> classes.** Whether it is model-dependent on `F06`, `F07` or `F08` is
> **unmeasured**: the cross-provider run was stopped by a provider token cap
> before reaching them.

**This does not overturn §21.2 and must not be reported as though it does.**
The +0.19 and +0.21 drops are pooled over four classes, and §19.4 and §21.3
locate the interesting part of the effect in **F07**, which has no
cross-provider measurement at all. F01 vanishing at 120B removes one
contributor to the pooled drop and says nothing about the others.

### 26.4 What the remaining measurement costs, and the design that fits

At 3,480 tokens per diagnosis against ~600k tokens/day:

| design | calls | tokens | days of full quota |
|---|---|---|---|
| the run as pre-registered, 4 classes x 15 x 3 | 540 | ~2.0M | **3.3** |
| the three unmeasured classes, 15 x 3 | 405 | ~1.5M | 2.5 |
| all four classes at **reps = 1** | 180 | ~0.67M | 1.1 |
| **F07 only, 15 x 3** | 135 | ~0.50M | **0.8** |

**The recommendation is F07 only.** It is the class carrying the effect
(§21.3, §19.4), it is the one class with no cross-provider data, it fits
inside a single day's quota with headroom, and at 15 incidents x 3 reps it is
as well powered as the F01 block that just settled F01. Dropping reps to 1
across four classes buys breadth at the price of being unable to separate a
model difference from the draw, which is the mistake §16.3 already refused
once for the smoke.

The alternative is a paid tier, which is the owner's call and not a
measurement decision.

### 26.5 Two things left open by the stop

- **The F06 block never ran**, so the only F06 cross-provider observation is
  the dropped `F06#1` — which §25.3 has now explained as F01-window
  contamination rather than a model property. F06 is unmeasured.
- **§24's arms-B-and-E coincidence is still open.** On this run both are
  perfect on F01 (48/48 and 46/46 including the F06 partial), so the data
  cannot discriminate a shared-frame bug from two arms that simply both
  succeed. It needs a class where the arms differ, which means F07.

---

## 27. Pre-registration: the F07-only cross-provider run, written 2026-11-10 before it starts

§26.4 recommended this design and the owner chose it. Registered here with
its predictions **before any of its numbers exist**, which is the only thing
that makes §24.2's complaint about itself not repeat.

### 27.1 The design, and the budget arithmetic corrected

```
harness/closure_ablation.py --classes F07 --incidents 15 --reps 3
    --arms ABE --provider groq --model openai/gpt-oss-120b
```

135 diagnoses. One class, the same 15x3 shape as the F01 block that settled
F01 in §26.2, so it is as well powered as the result it is being compared
against.

**A correction to §26.1's arithmetic, measured rather than assumed.** §26.1
said three keys give "about 600k/day" on the strength of the limit being
200,000 tokens per day per key. That was an assumption: an org-wide counter
would have produced exactly the same abort message, because the rotation
tries every key and reports the last failure. It was tested directly today -
four requests on key 0, then one on key 1, reading
`x-ratelimit-remaining-requests` each time:

```
key 0: 998, 997, 996, 995        <- its own counter decrements
key 1: 998                       <- untouched by key 0's four
```

**The counters are per key.** So ~600k/day across three stands, and at a
measured 3,480 prompt tokens per diagnosis this run needs **~470k, with
~130k of headroom** - about 37 retries' worth. All three keys' daily
counters had reset before the run started.

> **WRONG, AND CORRECTED BY §28.1 THE SAME DAY.** The counter read above is
> `x-ratelimit-remaining-requests`, the **requests**-per-day limit, which is
> per key. The **tokens**-per-day limit is per **organization**, which the
> next abort message said in words I had truncated out of §26.1 with an
> ellipsis. The day's budget is 200,000 tokens in total, not 600,000. The
> paragraph is left standing because what it got wrong - presenting an
> inference about one limit as a measurement of another - is the error worth
> keeping on the page.

### 27.2 Why F07 and not breadth

F07 is the class §19.4 and §21.3 locate the pooled effect in, it is the one
class with no cross-provider data, and §26.5 needs a class where arms B and E
*differ* to discriminate its shared-frame suspicion. Dropping reps to 1 for
four classes would buy breadth at the price of being unable to separate a
model difference from the draw, which §16.3 already refused once.

**F06 and F08 remain unmeasured cross-provider after this run**, and the
report must keep saying so.

### 27.3 The predictions

| # | Prediction | Why it is risky |
|---|---|---|
| 1 | arm A's agreement on F07 >= 0.93 (at least 14 of 15 incidents) | arm A is 1.00 locally and 1.00 on F01 at 120B; below 0.93 would mean the control frame itself does not transfer, and nothing in this document would survive that |
| 2 | **arm B's closure on F07 is the discriminating number.** >= 0.95 and F01's result generalizes to the class that carries the effect; <= 0.90 and the effect is cross-model where it matters most; between, inconclusive per §16.2's band | locally this is 0.79 and 0.81. A 120B model could go either way and the two outcomes say opposite things about §21.2 |
| 3 | arms B and E give **different** name distributions on F07 | they were byte-identical on §24's 18-observation smoke. Identical again at 135 observations is to be treated as a suspected harness fault and inspected in code, **not** reported as a finding |
| 4 | in arm B, `INSUFFICIENT_EVIDENCE` outnumbers confident-wrong answers | this is §24.3's metric-orthogonality claim as a test. At 120B on F01 there were zero abstentions because nothing was hard; on F07 the model should decline rather than guess if the claim is right |
| 5 | 1 or 2 of the 15 incidents are dropped by the detector, concentrated at the start | F07's measured detection rate is 27/31 = 0.87 with every miss at trial 1 or 2 of a cold class (§25.3) |

**The warm-up is deliberately NOT added**, even though §25.3 identified it and
`one_incident` already warms up for F06 and F01. Adding a warm-up to F07
between two runs that are being compared is exactly the tuning this document
forbids itself (§7), and it would change the measured path mid-comparison
(`AGENTS.md`). It belongs in its own pre-registration with its own run.

### 27.4 What is recorded whatever happens

If the run aborts again, the partial artifact is analysable per the
flush-every-incident change and the abort is recorded as what it was - §26.1
is the precedent, and a planning failure gets that label rather than a
finding's.

---

## 28. The F07 run aborted at 3 incidents, §27.1's correction was itself wrong, and the 28 diagnoses it did produce say something the four classes pooled could not

Artifact `harness/reports/closure-ablation-groq-f07.json`, model
`groq:openai/gpt-oss-120b`, arms A/B/E. **29 of 135 diagnoses, 28 usable,
one incident dropped by the detector, then the same provider wall as §26.**

### 28.1 I got the budget wrong a second time, in a worse way

§27.1 said the daily token limit is per key and claimed to have *measured*
it. The abort message:

```
Rate limit reached for model `openai/gpt-oss-120b` in organization
`org_01m15ty1wke7mv33003mt6w6dq` service tier `on_demand` on tokens per
day (TPD): Limit 200000, Used 196017 ... (all 3 keys tried)
```

**The TPD limit is per ORGANIZATION.** All three keys belong to one org, so
the day's budget is **200,000 tokens in total, not 600,000.**

> **ITS SECOND SENTENCE IS WRONG, AND §29.11 CORRECTS IT THE SAME DAY.**
> That the limit is per organization holds. That **all three keys belong to
> one organization was never checked** - it was inferred from one org id
> appearing in one message. Two artifacts written five hours apart on
> 2026-11-10 carry two **different** org ids, each independently drained to
> ~196k of its own 200,000. The keys span at least two organizations and the
> day's budget is **at least 400,000 tokens**, not 200,000. Left standing
> because the error is the same shape a fifth time: one organization's limit
> measured, the whole account's budget reported.

What §27.1 actually measured was `x-ratelimit-remaining-requests` — the
**requests**-per-day counter, which *is* per key. Two different limits, and I
generalised from the one I could read to the one I needed. That is worse than
§26.1's error, because §26.1 was an untested assumption while this was an
assumption dressed as a measurement, and the sentence "tested directly today"
made it harder to doubt rather than easier.

The decisive evidence was in §26.1's own quoted text, and **I truncated the
message with an ellipsis immediately before the words "in organization"**.
Both errors were avoidable by reading what was already on the page.

**The real budget:** 200,000 tokens/day across all keys, at a measured 3,609
prompt tokens per diagnosis = **about 54 diagnoses per day**. The
pre-registered 135 is a 2.5-day job and could not have run today under any
key arrangement. §26.4's whole table is wrong by a factor of three and is
superseded by §28.6.

### 28.2 What the 28 diagnoses show

Three incidents complete in all three arms (F07#1, #2, #4), a fourth
(F07#3) dropped by the detector, a fifth cut off mid-arm.

| arm | items | agreement | closure (detector) | abstentions | **confident-wrong** | mean confidence | evidence cited |
|---|---|---|---|---|---|---|---|
| A control | 35 | **10/10 = 1.00** | 10/10 = 1.00 | 0 | **0** | **0.90** | 4-5 |
| B size-matched noise | 35 | **3/9 = 0.33** | **9/9 = 1.00** | **6** | **0** | **0.58** | 2 |
| E same items removed | 4 | **0/9 = 0.00** | **9/9 = 1.00** | **9** | **0** | **0.52** | 2 |

**Zero confident-wrong answers in 18 degraded diagnoses** (arms B and E,
F07 only). The local 7B model's arm B produced 20, 46 and 40 confident-wrong
answers across the three full runs at mean confidences of 0.78, 0.87 and
0.86 (§21.4) - out of roughly 171 arm-B diagnoses each, and **pooled over
four classes**, so that is a rate of order 0.25 against this run's 0 of 18
on one class. Stated that way rather than as 106 against 0, which would
compare a four-class total with a one-class sample. The 120B model
responds to diluted or missing discriminating evidence by **declining** —
which is the escalate-to-a-human path the architecture is built around — and
its stated confidence tracks the degradation, 0.90 to 0.58 to 0.52.

**This is the headline safety regression reversing with model scale**, and it
is the thing the F01 block could not show, because nothing about F01 was hard
enough for the 120B model to decline anything at all (§26.2: zero
abstentions, 45/45 in every arm).

### 28.3 The primary outcome saturated, so it measured nothing here

`closed_detector` is **1.00 in every arm**, including the arm whose agreement
is 0.00. §24.3 predicted exactly this and called it a property of the metric;
this is that property measured on the class that carries the effect.

Closure asks only whether the diagnosis cited the evidence that discriminates
the injected class. An abstention that cites it scores 1.00. So on a model
that abstains cleanly, **the pre-registered PRIMARY cannot distinguish a
correct diagnosis from a refusal**, and the informative outcomes are
agreement and stated confidence.

§16's prediction 3 scored ">= 0.95 means the sensitivity was a 7B artefact."
Arm B came back 9/9. **The band fires and the inference it licensed does
not**: the honest reading is that the metric saturated on this model, not
that grounding survived the noise — agreement fell from 1.00 to 0.33 in the
same nine diagnoses. A pre-registered threshold can be met by a mechanism the
pre-registration did not anticipate, and this is one.

### 28.4 §27.3's predictions, scored

| # | Prediction | Observed | Verdict |
|---|---|---|---|
| 1 | arm A agreement >= 0.93 | 10/10 on 4 incidents | **held where measured** |
| 2 | arm B closure >= 0.95 or <= 0.90, discriminating | 1.00 — but see §28.3 | **band met, inference void** |
| 3 | arms B and E give **different** name distributions | 3 F07 + 6 abstain vs 0 F07 + 9 abstain | **MET** |
| 4 | abstentions outnumber confident-wrong in arm B | 6 against **0** | **MET decisively** |
| 5 | 1-2 incidents dropped, **concentrated at the start** | 1 dropped, at **#3**, after #1 and #2 both succeeded | **count held, position did not** |

**Prediction 3 settles §26.5.** The arms are genuinely different frames
producing genuinely different behaviour, so the smoke's byte-identical
distributions were the same 18 observations defeating both arms, not a
harness fault passing one frame twice. That suspicion is closed.

**Prediction 5's position failed, and one drop cannot adjudicate it.** F07
had been exercised hours earlier by §25's runs, so a cold-class account
predicts no drop at all; a drop at #3 after two clean incidents fits neither
the positional story nor a flat 0.87 especially well. Recorded as not
supporting §25.3's mechanism rather than refuting it, because n=1.

### 28.5 Power, stated rather than implied

Three incidents. `perfect_arm_ceiling` on three clusters is
**1 - 0.05^(1/3) = 0.632** — a perfect arm here bounds the per-incident
failure rate only below 63%, which is no bound at all. The 18 degraded
diagnoses are six clusters, so the zero-confident-wrong count bounds that
rate below **0.393**.

**So §28.2 is a direction, not a rate, and §16.3's rule binds: these numbers
are not quotable in the report as measurements.** What is quotable is the
qualitative contrast with a named sample size — 0 confident-wrong in 18
against 106 in the local runs' equivalent arms — and only with the 3-incident
denominator in the same sentence.

### 28.6 The design that fits 200,000 tokens, and what it gives up

| design | diagnoses | tokens | fits one day |
|---|---|---|---|
| §27's, F07 15x3 arms ABE | 135 | ~490k | no, 2.5 days |
| F07 15x3 arms AB | 90 | ~350k | no, 1.8 days |
| **F07 15x1 arms AB** | **30** | **~117k** | **yes, with 40% headroom** |
| F07 15x1 arms ABE | 45 | ~160k | marginal once retries are counted |

**The recommendation is 15 incidents x 1 rep, arms A and B.**

§26.4 rejected reps=1 and the reason it gave was wrong. It said reps=1 would
leave the run "unable to separate a model difference from the draw" — but
**the draw varies per incident, not per rep**, and since the pairing-unit fix
of 2026-11-10 the unit of analysis *is* the incident, with reps collapsed by
majority. Reps buy cell stability, not power. §16.3's objection was to **5
incidents** at one rep, and transplanting it onto 15 incidents at one rep was
sloppy.

**What reps=1 genuinely gives up**, named rather than buried: the within-cell
spread that §7's refutation condition reads. Arm A's 10/10 across three reps
of four incidents says that spread is nil here, which is evidence and not a
guarantee. Arm E is dropped because prediction 3 already answered the only
question that needed it.

**Nothing is being run on this design yet.** It changes the pre-registered
shape and the quota is spent (196,017 of 200,000 used on a rolling window),
so it needs its own registration and the owner's agreement first.

---

## 29. Pre-registration: F07, 15 incidents x 1 rep, arms A and B, written 2026-11-10 before the quota resets

The owner approved §28.6's design. Registered before the run, as §27 was,
and this time with the **outcome variable changed on the record** rather than
chosen after seeing which one moved.

### 29.1 The design

```
harness/closure_ablation.py --classes F07 --incidents 15 --reps 1
    --arms AB --provider groq --model openai/gpt-oss-120b
```

30 diagnoses. Measured cost from §28: arm A 4,073 and arm B 3,739 prompt
tokens per diagnosis, so **~117k prompt tokens, ~125k with completions**,
against the organization's 200,000/day (§28.1). Fits one day with headroom
for retries.

**Arm E is not run.** §28.4's prediction 3 answered the only question that
needed it, and its absence buys the headroom that makes 15 incidents fit.

### 29.2 The primary outcome for this run is AGREEMENT, not closure

§28.3 measured `closed_detector` at 1.00 in an arm whose agreement was 0.00.
On this model the pre-registered PRIMARY **cannot distinguish a correct
diagnosis from a refusal**, so continuing to lead with it would be reporting
a number known in advance to be uninformative.

**So for this run, and only on the record here before it starts:** the
primary outcome is **agreement with the injected class**, and closure is
reported as a secondary that is expected to saturate. This is a change of
outcome variable mid-programme, which is exactly the move that invalidates
a result when it is made *after* seeing the data - it is made here before,
with the reason being a measured property of the metric (§28.3) rather than
which number came out better.

**The pooled four-class result in §21.2 and §21.6 is unaffected and is not
restated on this basis.** It was measured on closure, on the local model,
where closure does not saturate - arm B scored 0.79 and 0.81 there.

### 29.3 The predictions

| # | Prediction | If it fails |
|---|---|---|
| 1 | arm A agreement >= 0.93 (at least 14 of 15) | the control frame does not transfer and nothing downstream survives |
| 2 | **PRIMARY: arm B agreement <= 0.50** | at >= 0.80 the collapse in §28.2 was the 3-incident draw, and the model-scale failure-mode story is withdrawn |
| 3 | arm B confident-wrong count <= 2 of 15 | at >= 6 the zero-confident-wrong result was the draw, and §28.2's safety reading goes with it |
| 4 | closure (detector) >= 0.95 in **both** arms | below that, §28.3's claim that the metric saturates on this model is wrong, and the primary should have stayed closure |
| 5 | arm A mean confidence exceeds arm B's by >= 0.15 | the confidence signal does not track degradation on this model |
| 6 | 1 to 3 of the 15 incidents dropped by the detector | outside that range, F07's 0.87 detection rate (§25.3) does not hold at this n |

Prediction 4 is deliberately a prediction that the **metric fails**. If it
holds, the report says so; a saturated primary is a finding about the
measurement, and §22's audit exists because nothing had tested the
measurement before.

### 29.4 Analysis fixed in advance

- McNemar, exact, **paired on the incident** - which with `reps=1` is the
  diagnosis, so the pairing-unit fix is a no-op here and the cells are
  unambiguous.
- A perfect arm reports the Clopper-Pearson one-sided bound, not a
  zero-width bootstrap interval (`perfect_arm_ceiling`). At 15 incidents
  that bound is **0.181**; at 13, if two drop, **0.206**.
- Dropped incidents are reported as dropped, not refilled. Refilling after
  seeing which ones dropped would select on the outcome.

### 29.5 What this run still cannot answer

`F06` and `F08` remain unmeasured cross-provider and the report must keep
saying so. One cloud model, one scale. And `reps=1` gives up the within-cell
spread that §7's refutation condition reads - §28's arm A was 10/10 across
three reps of four incidents, which is evidence that the spread is nil on
this model and not a guarantee.

### 29.6 When it runs

Groq exposes **no remaining-tokens-per-day header** - only TPM (8,000) and
RPD (1,000), both per key, which is what misled §27.1. The only reading of
the daily figure is the `Used N` inside a 429, so the reset cannot be
watched directly.

The window is a rolling one: the abort at 06:00 UTC on 2026-11-10 reported
196,017 used, and the ~100k spent between 00:05 and 02:00 UTC that day ages
out at 00:05 to 02:00 UTC on 2026-11-11. **The run is therefore armed to
start once a cheap probe confirms headroom, no earlier than 06:15 UTC on
2026-11-11**, by which point the whole of the previous day's spend has aged
out. The probe costs about 30 tokens and tests for ~6k of headroom by asking
for a large completion the model will not use - the admission check reads the
request, the accounting reads the actual tokens.

**Measured while writing this, and it refines the window.** The probe was
run once at 05:55 UTC on 2026-11-10 - about 25 minutes after the 429 that
reported 196,017 of 200,000 used - and it was **admitted**, spending 111
tokens. So the window is not a midnight bucket: capacity returns
continuously as individual spends age out, which is consistent with the
`try again in 13m11s` the abort offered. ~6k was already free 25 minutes
later.

That does **not** license starting early. The probe can only ever test for
about 6k, because a request above the 8,000-token-per-minute limit is
refused by the minute check instead and never reaches the daily one, so
there is no probe that proves 125k of headroom. The clock gate stays where
it is: by 06:15 UTC on 2026-11-11 the whole of the previous day's spend has
aged out, and the run does not need to guess.

**If the window turns out not to be 24h rolling, the run aborts the way §26
and §28 did** - artifact flushed per incident, fault reverted - and the abort
is the measurement of the window, recorded as such rather than as a finding
about the model.

### 29.7 AMENDMENT, written 2026-11-10 07:30 UTC, before the run: the rail changes, the model does not

§29.6 above armed a 24-hour waiter on the Groq daily cap. The owner asked
the obvious question - **why wait** - and the answer is that there was no
good reason. The cap is a property of ONE ROUTE to the model, not of the
model, and the route was never checked for alternatives before a day was
committed to waiting on it. That is the error in §29.6, and it is a worse
class of error than §27.1's: that one mistook which limit it had measured,
this one did not look.

**What was checked, 07:14-07:20 UTC.** OpenRouter serves
`openai/gpt-oss-120b` from 26 upstreams, and **Groq is one of them**. A probe
returned HTTP 200 with `provider: "Groq"` in the body, 96 tokens, cost
$0.0000234. Same model id, same vendor, a billing rail the organization's
200,000/day does not touch. The run costs an estimated **$0.03** there.

**So the run is `--provider openrouter --model openai/gpt-oss-120b`, pinned
to the `groq` upstream, today.** Everything else in §29.1-§29.5 is unchanged:
same classes, same 15x1, same arms, same primary outcome (agreement), same
six predictions, same analysis.

**Why the pin is not optional.** Those 26 upstreams quantize from int4 to
bf16. Unpinned, arm A of incident 7 could be served by an fp4 host and arm B
by a bf16 one, and the A-vs-B contrast - the whole content of this run -
would be confounded by hardware that nothing in the artifact names. An
unpinned OpenRouter run would be strictly worse than waiting. `payload
["provider"] = {"order": ["groq"], "allow_fallbacks": false}`, set by
`KAVACH_OPENROUTER_PIN` and scoped to a run rather than written into the
provider table, because pinning the row would route this provider's default
`anthropic/claude-sonnet-4.5` to an upstream that has never served it.

**The pin is recorded, not asserted.** `LlmResponse.provider` now carries
`openrouter>Groq` when the body names an upstream, so if the pin is ever
ignored, dropped or misspelled the artifact says which host actually answered
each of the 30 calls. Four tests cover it and none needs a key (`PL-02`).

**WHAT THIS RUN CANNOT ESTABLISH, and it is a real cost.** That
OpenRouter-to-Groq is identical to Groq-direct **cannot be verified today,
precisely because the direct rail is capped** - there is nothing to compare
against. The specific risk is `reasoning_effort`: `gpt-oss-120b` spends
hidden thinking tokens (18 of them on a two-word probe), and if the two rails
default differently the model thinks a different amount for the same prompt.

Two things bound that cost, and neither is a dismissal:

- **The primary outcome is unaffected.** §29.3's prediction 2 is arm A
  against arm B *within this run*, both arms on the same rail. A rail
  difference shifts both arms together and cannot manufacture the contrast.
- **The continuity with §28 is affected.** §28's 10/10 -> 3/9 was measured on
  Groq-direct, so comparing §30 to it crosses a rail as well as an n. §28 is
  3 incidents and already carries §28.5's statement that its numbers are not
  quotable as rates; this adds a second reason, and the report must say both.

The equivalence check - the identical design on Groq-direct once the cap
lifts - is a separate run with its own pre-registration, and it is NOT
assumed here. Until it exists, §30 reports a rail it did not control for.

### 29.8 SECOND AMENDMENT, written 2026-11-10 07:45 UTC, before the run: the Groq pin was unaffordable, and three probes in a row measured the wrong thing

§29.7's run was launched and **aborted after 1 incident on HTTP 402**:
`"This request requires more credits, or fewer max_tokens. You requested up
to 2048 tokens, but can only afford 1455"`. The OpenRouter key is
`is_free_tier: true`. Artifact kept as
`closure-ablation-openrouter-groq-f07-ab-ABORTED.json`; the target was left
clean and all four injectors read `clear` afterwards.

**THE ERROR, AND IT IS THE SAME ERROR THREE TIMES.** §29.7 justified the rail
on a probe that asked for `max_tokens: 20`. OpenRouter's affordability check
reserves against the **requested** `max_tokens`, which a real diagnosis sets
to 2048 - a fact written in this repository's own provider table, in the
comment explaining why `max_tokens` is bounded at all, which names HTTP 402
and quotes almost this message. It was read earlier the same morning and not
connected.

Then the correction was botched twice more:

1. A "realistic" probe was built with 540 lines of filler and sent **16,316**
   prompt tokens. Groq answered HTTP 413 - *tokens per minute (TPM): Limit
   8000, Requested 17172* - which is the **per-minute** ceiling and says
   nothing whatever about the daily budget. That probe was briefly taken as
   evidence Groq was still capped. It was not evidence of anything.
2. The same probe reached OpenRouter **unpinned**, succeeded, and was served
   by `PrimeIntellect`. Had the pin been set it would have 402'd again.

A probe sized to §28's measured 3,739-4,073 prompt tokens, with the real
2048 output budget and the real strict schema, finally measured the thing:

```
pin=groq            FAIL HTTP 402 (unaffordable)
pin=deepinfra       OK   openrouter>DeepInfra      prompt=3895  bf16   22.3s
pin=primeintellect  OK   openrouter>PrimeIntellect prompt=3926  fp4     6.1s
pin=(none)          OK   openrouter>Crusoe         prompt=4471  bf16    5.8s
```

**The common shape of all three errors: a quantity adjacent to the one that
mattered was measured, and the generalisation was not checked.** §27.1 read
the requests counter and reported the tokens limit. §29.7 read a 96-token
call and reported that a 4,000-token one would work. The 16k probe read the
per-minute ceiling and reported the daily one. Logging it here because the
pattern, not any single instance, is the finding.

**THE RUN AS IT NOW STANDS.** `--provider openrouter --model
openai/gpt-oss-120b`, `KAVACH_OPENROUTER_PIN=deepinfra`, everything in
§29.1-§29.5 unchanged: F07, 15x1, arms AB, primary outcome agreement, the
same six predictions, the same analysis. Estimated cost under $0.01.

**bf16 is a stronger host to report than Groq was, not a weaker one.**
DeepInfra serves this model at bf16 - the unquantized native precision -
whereas Groq's quantization is listed `unknown` and is not published. A third
party can reproduce a bf16 result; they cannot reproduce an undisclosed one.
So the rail change costs continuity with §28 and buys specificity.

**WHAT IS NOW UNCONTROLLED, stated before the data exists.** §28 ran on
Groq-direct at an undisclosed quantization; §30 runs at bf16 through a
router. Comparing them crosses an n (3 to 15), a rail, and a precision.
§29.3's primary is arm A against arm B *within* §30, both arms on one host,
and that comparison is untouched by any of it. Every statement relating §30
to §28 must name all three differences, and §28's numbers remain not
quotable as rates (§28.5).

**The free-tier balance may not last 15 incidents.** If it does not, the run
aborts as §26, §28 and §29.7 did - artifact flushed per incident, fault
reverted - and the partial is reported as a partial. That is a funding
boundary, not a result about the model, and it will be labelled as one.

### 29.9 THIRD AMENDMENT, 2026-11-10 07:45 UTC: the same error a fourth time, and the wait was right for a reason never given

The bf16 run aborted after **2 incidents** on the same HTTP 402, `"can only
afford 1770"`. The OpenRouter account reads `total_credits: 0`, `total_usage:
$0.198` - it was never funded and had roughly four diagnoses of dribble left.
Artifact `closure-ablation-openrouter-deepinfra-f07-ab.json`, 4 usable
observations, `complete: false`. Target clean afterwards, all four injectors
`clear`.

**§29.8 named the pattern and the very next action repeated it.** The probes
in §29.8 established that **one** correctly-sized call is served. The run
needs **thirty**. Nothing in that probe spoke to the thirtieth, and the
balance was read in the same session - `is_free_tier: true`, `total_credits:
0` - and not connected. Fourth instance:

| | measured | reported |
|---|---|---|
| §27.1 | the requests-per-day counter | the tokens-per-day limit |
| §29.7 | a 96-token call is served | a 4,000-token call will be |
| §29.8a | the 8,000/min ceiling | the 200,000/day budget |
| §29.9 | one call is affordable | thirty calls are |

Writing the pattern down did not stop it. What would have: the probe's
unit was never the run's unit, and no probe was ever asked to be.

**THE TEMPTING FIX IS FORBIDDEN AND IS NOT TAKEN.** The 402 is a reservation
against `max_tokens: 2048`; dropping it to 1024 would be admitted. The
provider table records why 2048 exists - a reasoning model spends hidden
thinking tokens from the same budget, and a smaller cap returned answers cut
mid-string. Halving the output budget to fit a free tier would be weakening a
measurement to make it pass, which `AGENTS.md` forbids outright. The budget
stays; the run waits.

**THE ROUTE SURVEY, now complete and measured rather than assumed.**

| rail | serves `gpt-oss-120b` | state |
|---|---|---|
| groq direct | yes | **free**, 200k/day org-wide, spent until ~00:05-06:00 UTC 11 Nov |
| openrouter | yes, 26 upstreams | credits 0, ~4 diagnoses of dribble |
| ollamacloud | `gpt-oss:120b` | HTTP 402, add credits |
| tokenrouter | yes | HTTP 403, $0.00 remaining |
| nvidia | **no** - `gpt-oss-20b` only | would be a different model |
| opencodezen | **no** - 45 models, none | - |

**So the wait was right, and the reason given for it in §29.6 was not the
reason.** §29.6 said wait because the cap is per-organization. The true
reason is that every other route to this model is unfunded, which §29.6 never
checked and §29.7-§29.9 then checked four times badly. A correct conclusion
reached through an unchecked premise is not a correct inference, and the
record says so rather than quietly keeping the right answer.

**The run is re-armed on Groq-direct for 06:15 UTC on 11 Nov**, §29.1-§29.5
unchanged, `KAVACH_OPENROUTER_PIN` unset. One day's 200,000 tokens covers
~105k of prompt plus completions with roughly 70k spare, so it fits a single
window without splitting.

### 29.10 What the three partials already agree on, before the real run

Not a result - 13 arm-A diagnoses across three hosts, which §16.3 binds, not
§7. Recorded because it is cheap and it is consistent.

| rail | precision | incidents | arm A named F07 | arm B named F07 |
|---|---|---|---|---|
| groq direct (§28) | undisclosed | 3 | 10/10 | 3/9 |
| openrouter>Groq (§29.7) | undisclosed | 1 | 1/1 | 0/1 |
| openrouter>DeepInfra | **bf16** | 2 | 2/2 | 0/2 |
| pooled | - | 6 | **13/13** | **3/12** |

Arm A perfect at 13 draws bounds the one-sided Clopper-Pearson ceiling at
**0.206** - which is no bound worth quoting, and is stated so it cannot be
mistaken for one.

Two things do survive the thrashing:

- **`closure(detector)` was 1.00 in every arm of all three runs**, on two
  providers and two precisions, including arms whose agreement was 0.00.
  §28.3's claim that the pre-registered PRIMARY saturates on this model class
  has now replicated across rails, which is more than the aborted runs were
  designed to show. §29.3's prediction 4 predicted exactly this.
- **§29.3's prediction 6 is already in trouble.** It expected 1 to 3 of 15
  incidents dropped; this run dropped **2 of 4** - `F07#2` and `F07#4`, both
  because the DETECTOR said `INSUFFICIENT_EVIDENCE` rather than the injected
  class. At that rate 15 incidents would drop ~7. n=4, so this is a signal to
  watch and not a refutation, and it is logged now so that noticing it later
  cannot be mistaken for having predicted it.

### 29.11 The keys span at least two organizations, so the budget was never the binding constraint

Prompted by the owner asking why three keys had not helped. §28.1 answered
what every section since has repeated: one organization, 200,000 a day.
**That is wrong, and the evidence was already in this repository.**

| artifact | finished (UTC) | organization | Used of 200,000 |
|---|---|---|---|
| `closure-ablation-groq-full.json` | 2026-11-10 00:24 | `org_01jhmy8t...sh73` | 196,518 |
| `closure-ablation-groq-f07.json` | 2026-11-10 05:44 | `org_01m15ty1...6w6dq` | 196,017 |

Two organizations, each drained to within 4k of its own ceiling, five hours
apart, on one day. `keys_for` reports **3 distinct keys**, and the rotation
in `providers.py` emits `(all N keys tried)` only after the **last** key
fails, so at both aborts every key was capped - which is why the rotation
looked like it was not working. It was working. It bought a second full
budget and that was spent too.

**So the day's budget is at least 400,000 tokens and the run needs ~125,000.**
There was room for three attempts. What consumed it was two runs aborted on
unfunded rails (§29.7, §29.8) and four mis-sized probes (§29.9), not the
size of the free tier. §29.6 and §29.9 both reported a cap as the obstacle.
The obstacle was the spending.

**What is still not known, and cannot be probed.** Whether the third key is a
third organization or shares one of the two is unrecorded; a probe of each
key separately at 09:50 UTC returned **admitted on all three**, which reveals
no org id, because the id appears only inside a 429. And the admission check
reads the requested tokens while the tokens-per-minute ceiling is 8,000, so
**no probe can ever ask for more than 8,000 and no probe can confirm the
125,000 the run needs.** A probe can falsify headroom and never establish it.

**The 06:15 gate stands, with a reason that survives being checked.** Tokens
spent now age out ~24h from now, which is *after* 06:15 on 2026-11-11, so an
attempt today that aborts would consume the gate's own headroom. That is an
argument from the window's mechanics rather than from a cap figure, and it is
the first reason given for waiting that does not rest on a number measured
somewhere adjacent to the one that mattered.

---

## 30. Read-off: the F07 arms-AB run reached 12 of 15 incidents, and five of §29.3's six predictions are met

Ran 2026-11-10 ~09:55-10:40 UTC on **Groq-direct**, §29.1's design unchanged,
after §29.11 established that the budget was never the obstacle. Artifact
`closure-ablation-groq-f07-ab-TRUNCATED-12of15.json`, `complete: false`.
**24 observations, 23 usable, 12 incidents in arm A and 11 in arm B, no
incident dropped by the detector.** It stopped on the daily token cap at
incident 12, fault reverted, target verified clear on all four classes.

### 30.1 The predictions, scored

| # | Prediction | Measured | |
|---|---|---|---|
| 1 | arm A agreement >= 0.93 | **12/12 = 1.00** | met |
| 2 | **PRIMARY: arm B agreement <= 0.50** | **0/11 = 0.00** | met |
| 3 | arm B confident-wrong <= 2 | **0** - every arm B answer was `INSUFFICIENT_EVIDENCE`, a refusal, not a wrong class | met |
| 4 | closure(detector) >= 0.95 in both arms | **1.00 and 1.00** | met |
| 5 | arm A mean confidence exceeds arm B's by >= 0.15 | **0.894 - 0.734 = 0.160** | met by 0.010 |
| 6 | 1 to 3 of 15 incidents dropped by the detector | **0 of 12** | **NOT met** |

**Prediction 4 was a prediction that the metric fails, and it holds for the
fourth rail running.** `closure(detector)` is 1.00 in an arm whose agreement
is 0.00: the pre-registered PRIMARY cannot tell a correct diagnosis from a
refusal on this model. §29.2 demoted it before the run for exactly this
reason, and §28.3's claim now has 12 more incidents behind it.

**Prediction 6 fails in the opposite direction to the one §29.10 warned**
**about.** §29.10 logged 2 of 4 incidents dropped and said 15 would drop ~7.
The full run dropped **none** of 12. So that signal was the small sample and
not a trend - the warning was right to be logged and wrong in its direction.
Under §25.3's 0.87 detection rate, 0 of 12 has probability 0.188, so this
refutes the stated range without being evidence of anything much.

### 30.2 The primary, on the outcome §29.2 registered

**The harness printed `p=1.0000  <- prediction NOT met`, and that line is
about the superseded primary.** It computes McNemar on `closed_detector`,
which is 1.00 in both arms, so the test is comparing two saturated columns
and can only return 1.0. §29.2 changed this run's primary to **agreement
with the injected class**, on the record before the run started. On that
outcome, paired on the incident:

```
b = 11  (arm A named F07, arm B did not)
c =  0  (arm B named F07, arm A did not)
exact McNemar, two-sided p = 0.000977     one-sided p = 0.000488
```

Complete separation on 11 paired incidents. Arm A's perfect score reports
the **Clopper-Pearson one-sided ceiling of 0.2209** at k=12 (§29.4), not a
zero-width interval - so the true arm A failure rate could be as high as 22%
and this run would still look perfect. That bound is the honest limit of what
12 incidents buy, and it is why the registered n is 15.

### 30.3 Why the artifact was renamed and the registered run still stands

The pre-registration says **15** incidents. Reporting 12 under the
pre-registered filename would quietly substitute a smaller n for the one on
the record, so the artifact is renamed to name its truncation and the
pre-registered name is left free. The armed waiter fires at 06:15 UTC on
2026-11-11 into a replenished window and runs the registered 15.

**This section is written before that run exists.** If the 15-incident run
disagrees with the numbers above, both are on the page and the full one is
the result; recording the truncated run only after seeing whether the full
one agreed would be choosing which to report. Note this is a *re-run of the
same registered design*, not §29.4's forbidden move - that forbids refilling
incidents **after seeing which ones dropped**, and nothing here was dropped.

### 30.4 The pool, measured rather than inferred

The abort reported `org_01m15ty1...` at **Used 198,820** of 200,000. At the
05:44 abort the same organization read **196,017**, so only ~2,800 tokens of
this run landed on it - while the run spent **~90,000 prompt tokens**
(12 x 4,073 + 11 x 3,749). **~87,000 of it was served by other keys.** This
is the first direct measurement that the rotation draws on more than one
organization's budget, and it confirms §29.11 by a route that does not
depend on reading org ids out of error messages.

---

## 31. Pre-registration: F08, 15 incidents x 1 rep, arms A and B, on Groq-direct - written 2026-11-10, before the run, and NOT blind

Written before any of this run's data exists, while the registered F07 run
(§29) is still pending. **It is not a blind pre-registration, and §31.2 says
exactly what has already been seen.**

### 31.1 Why F08, and not F06

§30's most quotable reading - that what reverses with model scale is the
**failure mode**, from confident error to refusal - currently compares F07 at
120B against four classes pooled on the local model. It crosses a class
boundary. The next run should remove that confound, and only one class can:

| local `qwen2.5:7b`, arm B | agreement | confident wrong, rep 1 only |
|---|---|---|
| F06, three full runs | 135/135 | 0 |
| F08, three full runs | 33/117 | **6/39 = 0.154** |

Size-matched noise has **no effect on F06 locally**, so an F06 run on 120B
can only return a null that both models share. **F08 is the one class where
the local model gave confident wrong answers under noise**, so it is the only
within-class test of the scale reading. F06 runs after this one, with a
predicted null.

### 31.2 What has already been seen

| artifact | class | incidents | arm A agreement | arm B agreement | arm B confident wrong |
|---|---|---|---|---|---|
| `closure-ablation-groq-smoke2.json` | F08 | **#1-#5**, rep 1 | 5/5 | 0/5 | 0 |
| `groq-full` + `groq-smoke2` | F06 | 7 incidents | 6/7 | 6/7 | 0 |

**Incidents are seeded per class and index** (`closure_ablation.py:509`,
`:551`), so F08#1-#5 here are **the same draws** the registered run will
produce, on the same model with `seed=42`. A third of this run therefore
re-measures incidents whose outcome I have seen. **Only F08#6-#15 are blind,
and every F08-alone confirmatory figure below is computed on #6-#15 first**,
then on all 15 with #1-#5 flagged. Choosing which subset to lead with after
seeing the data would defeat the point, so it is fixed here.

### 31.3 The design

```
harness/closure_ablation.py --classes F08 --incidents 15 --reps 1
    --arms AB --provider groq --model openai/gpt-oss-120b
    --json-out harness/reports/closure-ablation-groq-f08-ab.json
```

30 diagnoses. Measured in `groq-smoke2` at 4,081 (A) and 3,711 (B) prompt
tokens, so **~117k prompt, ~125k with completions** - the same size as §29.1.

**When.** Not before the registered F07 artifact exists (complete, or renamed
after an abort), and not before **11:00 UTC on 2026-11-11**. The day holds at
least 400,000 tokens across at least two organizations (§29.11). The F07 run
spends ~125k from 06:15, and §30's run spent ~90k between 09:55 and 10:40 UTC
on 2026-11-10, which ages out of the 24h window at ~10:40. After 11:00 the
estimate is >= 275k free. **That is an estimate and no probe can confirm it**
(the per-minute ceiling is 8,000), so an abort stays possible, and the abort
path - fault reverted, artifact flushed per incident - is the fallback, as
before.

### 31.4 The primary outcome is agreement

As §29.2, and now on more evidence than §29.2 had: `closed_detector` read
**1.00 in every arm on both classes measured at 120B** - F01 at 45/45 in A,
B and E, and F07 at 12/12 and 11/11 (§30). It cannot separate a correct
diagnosis from a refusal on this model and is reported as a secondary that is
expected to saturate.

### 31.5 The predictions

| # | Prediction | If it fails |
|---|---|---|
| 1 | arm A agreement >= 14 of 15 | the shipped frame does not transfer on F08 at 120B |
| 2 | **PRIMARY: arm B agreement <= 0.50** | noise does not cost F08 the class at 120B; the effect is F07-specific |
| 3 | arm B confident wrong <= 1 of 15 | the local rate (0.154, ~2.3 expected at 15) holds at 120B on F08 |
| 4 | closure (detector) >= 0.95 in both arms | §30's saturation claim is wrong on F08 |
| 5 | arm A mean confidence exceeds arm B's by >= 0.15 | confidence does not track degradation on F08 |
| 6 | 0 to 2 of 15 incidents dropped by the detector | see below |

**Prediction 6 has no measured rate behind it.** No F08 detection rate is
recorded anywhere in this programme; the range rests on `groq-smoke2`
dropping 0 of 5 F08 incidents and §30 dropping 0 of 12 F07. It is stated so
that a surprising drop count is noticed, not because it is grounded.

**Refutation of the scale reading.** If arm B shows **3 or more** confident
wrong answers of 15 - the local rate - then 'the failure mode reverses with
scale' is withdrawn to 'F07, at 120B, refuses', and §4.4a of the report
says so.

### 31.6 The scale test, with its power stated before the data

**Confident wrong**, fixed here: the diagnosis names a fault class other than
the injected one, and is not `INSUFFICIENT_EVIDENCE` or `UNKNOWN`, at any
stated confidence. No threshold is needed: every such answer in the local
comparator below stated confidence >= 0.8.

**Local comparator, fixed now:** arm B, **rep 1 only**, so one diagnosis per
incident and the clustering that `reps=3` introduces is not counted as
independent evidence. F07: 17/43. F08: 6/39. Pooled: **23/82 = 0.280**.

Two tests, one-sided Fisher exact (fewer confident wrong at 120B):

1. **F08 alone, 120B vs local.** **Underpowered, whatever happens:** 0 of 15
   gives p = 0.126, 1 of 15 gives p = 0.363. This test cannot establish the
   scale reading at this n. It can only refute it, through 31.5's rule.
2. **Class-matched pool, F07 + F08 at 120B vs F07 + F08 local.** With the
   registered F07 run's 15, n = 30 at 120B. One-sided p = 0.0003 at 0
   confident wrong, 0.0025 at 1, 0.0113 at 2, **0.0349 at 3**, 0.0829 at 4. The
   rule: **p < 0.05 supports the scale reading on class-matched data.**
   **Its F07 half is not blind** - §30 has 0 of 11 - so this is reported as a
   class-matched comparison with half its data seen, never as a confirmatory
   test.

Both carry the confound §6 of the report names: the decoder path differs
(Ollama grammar locally, strict `json_schema` on Groq), so model scale is the
leading explanation, not an isolated one.

### 31.7 Analysis fixed in advance

- McNemar, exact, on **agreement**, paired on the incident.
- A perfect arm reports the Clopper-Pearson one-sided ceiling: **0.181 at
  15, 0.259 at 10** (the blind subset).
- Dropped incidents are reported as dropped, not refilled.
- F08-alone figures are computed on **#6-#15 first**, then on all 15 (§31.2).

### 31.8 One harness change before this run, and why not before F07

A detector drop records the verdict (`detector said INSUFFICIENT_EVIDENCE`)
but not **why**, so §29.10's dropped incidents cannot be explained after the
fact. `Detection.reasons` already carries that
(`kavach/detection/base.py:76`). The detector-drop entry in
`closure_ablation.py` gains the first three reasons, truncated.

It is a change to a log string. It touches no observation, arm, prompt or
metric, lands with a unit test, and must pass `make check`. **It is not made
before the registered F07 run**, because that run is compared against §30's
12 incidents and the measured path is frozen between runs being compared. It
is made after the F07 artifact exists and before this run starts.

### 31.9 What this run still cannot answer

`F06` cross-provider is next, with a predicted null. One cloud model, one
scale, one decoder path per model. And `reps=1` again gives up the
within-cell spread §7 reads.

---

## 32. Pre-registration: F07 on gpt-oss-20b (NVIDIA), 15 x 1, arms A and B - the scale-versus-family test, written 2026-11-10, BLIND

Owner's choice, 2026-11-10, asked when the owner pointed out that six other
providers are configured. No `gpt-oss-20b` artifact exists anywhere in
`harness/reports/`, so **this one is blind**, unlike §31.

### 32.1 The question, and why only this model can answer it

§30 and the report read the 7B-to-120B contrast as **scale**: confident
wrong answers on `qwen2.5:7b`, refusals on `gpt-oss-120b`. Those two models
differ in three things at once - size, model family, and decoder path
(Ollama grammar against strict `json_schema`). `gpt-oss-20b` holds the
family fixed and changes the size, and NVIDIA serves it through the same
OpenAI-compatible strict structured-output contract as Groq. The contract
matches; the implementation behind it need not, and that is stated rather
than assumed away.

- **Scale reading:** 20B behaves like 7B under noise - confident wrong.
- **Family reading:** 20B behaves like 120B - it refuses. Then the report's
  'what reverses with scale is the failure mode' is withdrawn to 'the
  gpt-oss family refuses where qwen guesses'.

### 32.2 The design

```
harness/closure_ablation.py --classes F07 --incidents 15 --reps 1
    --arms AB --provider nvidia --model openai/gpt-oss-20b
    --json-out harness/reports/closure-ablation-nvidia-20b-f07-ab.json
```

Same incidents as §29 - seeded per class and index - so the three models
meet identical draws. `max_tokens` stays 2048. `gpt-oss-20b` is a reasoning
model and spends hidden tokens from that budget; if answers truncate, that
is a result about the model, and the budget is **not** raised or lowered to
make the run pass.

### 32.3 The primary outcome: arm B confident-wrong count

Definition as §31.6: names a class other than the injected one, and is not
`INSUFFICIENT_EVIDENCE` or `UNKNOWN`. Comparators: 120B F07 arm B from the
**registered §29 artifact** once it exists (0 of 11 in §30's truncated run);
local 7B F07 arm B, rep 1 only, **17/43**.

One-sided Fisher exact, computed now against 120B at 0/15 and local at
17/43:

| 20B confident wrong of 15 | p, more than 120B | p, fewer than local 7B | reading |
|---|---|---|---|
| 0 | 1.000 | 0.0021 | **family** |
| 1 | 0.500 | 0.0154 | **family** |
| 2 | 0.241 | 0.0572 | **undecided** |
| 3 | 0.112 | 0.1453 | **undecided** |
| 4 | 0.0498 | 0.2846 | **scale** |
| 5+ | <= 0.021 | >= 0.458 | **scale** |

**The rule is fixed here:** <= 1 is the family reading, >= 4 the scale
reading, and **2 or 3 is reported as undecided at this n** - not rounded
towards whichever reading reads better. If the registered 120B run shows
confident wrong answers of its own, the 'more than 120B' column is
recomputed against its actual count, by the same test, before the 20B
artifact is opened if the order allows.

**Reported, not tested:** agreement in both arms, closure in both arms, mean
confidence, drops. One observation is worth naming in advance: on the 7B
model F07 arm-B closure was *not* saturated (28/45, 27/45, 36/39), while on
120B it was 11/11. Where 20B lands on closure is a second, unregistered look
at the same split and is reported as exploratory.

### 32.4 When, and the guards that let it share a night with §29

NVIDIA was **unresponsive** when this was written: a diagnosis-shaped call
timed out at the client's 180s, and a 64-token call at 90s. So the run is
launched by a poller, and only when all of these hold:

- **two consecutive** diagnosis-shaped probes succeed through the real
  client and the strict schema - still not proof that 30 calls will (§29.9),
  so the abort path stays the fallback;
- it is before **04:00 UTC on 2026-11-11** and the §29 run's one-shot lock
  does not exist;
- the target is healthy, unchanged (`config_hash de4cfaed14a8bb98`) and
  clear.

**Between incidents the target reads `clear`**, so without a guard the 06:15
waiter could start §29's run in the middle of this one and interleave two
experiments on one target. This run therefore holds a **target-busy lock**
recording its pid, and the waiter will not start while a *live* process
holds it. A stale lock from a killed process is ignored by the waiter -
but a killed run can leave a fault **injected**, and then the waiter's
`clear` gate holds §29 until a human reverts it. That is the cost of
running this tonight: a possible delay to §29, never an interleaved or
dirty measurement.

**If NVIDIA stays unresponsive until 04:00, nothing runs.** A weaker
experiment is not substituted because a provider happens to be configured.

### 32.5 Withdrawn by the owner before any data, 2026-11-10 14:2x UTC

The poller made one diagnosis-shaped probe at 14:16 UTC, which timed out at
180s, and was then stopped on the owner's instruction. **No 20B incident was
run, the target was never touched and no artifact exists.** The design and
the decision rule above stand as written, so if this is ever run it is run
against them, unchanged, and is still blind.

The scale-versus-family question is therefore **open**, and the report's
scale reading keeps the confound §32.1 names: 7B and 120B differ in size,
family and decoder path at once.

---

### 29.12 Amendment, written before the run: the registered F07 run starts at ~14:30 UTC on 2026-11-10, not 06:15 on 2026-11-11

The owner added a **fourth Groq key, from a new account and organization**
(owner's statement, 2026-11-10 ~14:25 UTC; the org id cannot be read from
here until a key returns a 429). Groq's daily limit is per organization
(§28.1, §29.11), so a new organization brings a fresh 200,000 tokens against
the run's ~125,000. The 06:15 gate existed only to let the drained
organizations replenish, so it is moved to now.

**Nothing measured changes.** Same command as §29.1, same model, same
seeded incidents, and the waiter still requires target health,
`config_hash de4cfaed14a8bb98` (§30's target state), all faults clear, no
other experiment holding the target, and an admitted probe. Key rotation
changes who is billed and nothing else (`providers.py`, `keys_for`).

**What is still not knowable** is unchanged from §29.11: no probe can
confirm 125k, because the per-minute ceiling is 8,000. If the new key is
*not* in a new organization after all, the run aborts as §30's did and
that abort is recorded as the measurement of the key, not the model.

---

## 33. Read-off: the registered F07 run, 15 of 15 incidents - five of six predictions met, and seed=42 does not make Groq reproducible

Ran 2026-11-10 14:26-14:34 UTC on Groq-direct under §29.12, §29.1's command
unchanged. Artifact `closure-ablation-groq-f07-ab.json`, **`complete: true`,
30 of 30 diagnoses usable, no incident dropped**, target verified healthy,
unchanged and clear afterwards. It finished, so the fourth key behaved as a
new organization would; that is consistent with the owner's statement and
is not a reading of the org id, which never appeared.

**This is the result. §30's 12-incident run is superseded by it and kept on
the page, as §30.3 required.**

### 33.1 The predictions, scored

| # | Prediction | §30, 12 incidents | **§33, registered 15** | |
|---|---|---|---|---|
| 1 | arm A agreement >= 0.93 | 12/12 | **15/15** | met |
| 2 | **PRIMARY: arm B agreement <= 0.50** | 0/11 | **1/15 = 0.07** | met |
| 3 | arm B confident wrong <= 2 | 0 | **0** | met |
| 4 | closure (detector) >= 0.95 both arms | 1.00 / 1.00 | **1.00 / 1.00** | met |
| 5 | arm A confidence exceeds arm B by >= 0.15 | 0.160 | **0.915 - 0.708 = 0.207** | met |
| 6 | 1 to 3 of 15 dropped by the detector | 0 of 12 | **0 of 15** | **not met** |

On **agreement**, the outcome §29.2 registered, paired on the incident:

```
b = 14  (arm A named F07, arm B did not)
c =  0
exact McNemar, two-sided p = 0.000122
```

Arm A's perfect score carries a **Clopper-Pearson one-sided ceiling of
0.181** at k=15. The harness again printed `p=1.0000 <- prediction NOT
met`; as §30.2 explains, that line tests the superseded closure primary,
which is 1.00 in both arms and cannot move.

The one arm-B agreement is **F07#9, named F07 at confidence 0.72**. Every
other arm-B answer was `INSUFFICIENT_EVIDENCE`. Not one of the 15 was a
confident wrong answer.

### 33.2 The finding nobody registered: the seed fixes the inputs, not the outputs

Incidents are seeded per class and index, and the provider is sent
`seed=42`, so §30 and this run put **the same 23 cells** to the same model.
Compared cell by cell on (named class, stated confidence, citations):

- **identical in 2 of 23**;
- **named class identical in 22 of 23** - only F07#9 arm B changed,
  `INSUFFICIENT_EVIDENCE` at 0.85 to `F07` at 0.72;
- stated confidence moved by up to **0.65** on one cell (F07#7 arm B, 0.20
  to 0.85), and the citation count changed in roughly half the A cells.

So on Groq, `seed=42` makes the **class-level** outcome close to
reproducible (0.96) and the **confidence** not reproducible at all. Three
consequences, each a correction:

1. **Splicing would not have been 'the same observations'.** When the owner
   asked to run only incidents 13-15, the reply was that the spliced n=15
   'would give genuinely the same 15 observations the registered run
   produces'. The inputs, yes; the outputs, no. Running the full 15 was
   right for a reason the reply did not give.
2. **§31.2 overstates what has been 'seen'.** F08#1-#5 are the same *inputs*
   as `groq-smoke2`; their outputs are not fixed by the seed. The
   disclosure stands - the class-level outcome is 0.96 reproducible - but
   it is weaker than 're-measures incidents whose outcome I have seen'.
3. **Prediction 5 is fragile in a way it did not state.** A threshold on
   the mean confidence of 15 cells, when single cells move by 0.65 between
   runs, is measuring run-to-run noise as much as the arm. 0.160 then 0.207
   is that noise. The confidence channel is reported, and should not carry
   weight at this n.

Unregistered and exploratory, from two runs. It is reported because the
report's reproducibility wording must not imply more than this.

### 33.3 What follows

- F07 cross-provider is **measured**: at 120B, size-matched noise costs the
  class almost entirely (15/15 to 1/15) and produces **refusals, not
  confident errors** (0 of 15), while closure stays at 1.00 and cannot see
  it.
- The scale reading still carries §32.1's confound - 7B and 120B differ in
  size, family and decoder path - and §32, the test that would separate
  them, was withdrawn before data.
- §31's F08 run is unblocked on its first condition (this artifact exists).
  Its timing condition is unchanged: this run's spend is in the window, and
  which organizations served it cannot be read, so no new budget argument
  is made.

### 32.6 Reinstated by the owner on Groq, written before the run, still blind

The owner reports an ongoing NVIDIA incident, consistent with the 180s and
90s timeouts in §32.4. **Groq serves `openai/gpt-oss-20b`**, and the owner
reinstated §32 there (2026-11-10, after §33). One change, made before any
data:

```
harness/closure_ablation.py --classes F07 --incidents 15 --reps 1
    --arms AB --provider groq --model openai/gpt-oss-20b
    --json-out harness/reports/closure-ablation-groq-20b-f07-ab.json
```

**This is a stronger design than §32.2, not a fallback.** 20B and 120B now
share the provider, the API and the serving implementation, so §32.1's
caveat - the structured-output contract matches but the implementation
behind it need not - no longer applies. What differs between the two runs
is the model, and within the gpt-oss family that means its size.

**What was measured before deciding, none of it an F07 incident:** two
diagnosis-shaped synthetic calls through the real client and strict schema,
both returned in 1.8s at 4,348 prompt and 847-1,007 completion tokens, inside
the 2048 budget. On one key the 20B's `x-ratelimit-remaining-requests` read
999 against the 120B's 994, so the **request** counters are per model. The
daily **token** limit has no header; that it is per model too is likely, since
the 429 names the model, and is not relied on. At ~4.8k tokens a diagnosis
the run needs ~145k. If that is not available the run aborts as before.

**Nothing else in §32 changes**: the same seeded incidents, the primary
outcome, the comparators (120B now from the registered §33 run, 0 confident
wrong of 15, which is the column §32.3 was computed against), and the rule -
<= 1 confident wrong of 15 is the family reading, >= 4 the scale reading,
2 or 3 undecided. §32.5's withdrawal is superseded by this.

### 33.4 CORRECTION to §33.2, §31.2 and §32.2: the seed does not fix the inputs either

§33.2 said the seed 'fixes the inputs, not the outputs'. **The inputs were
not fixed.** The two runs logged a `draw` id for every arm-B cell, and
**0 of 12** shared incidents have the same one. The distractor pool is
**scraped live from Prometheus at the start of each run**
(`closure_ablation.py:165`, `scrape_distractors`); only the shuffle of that
pool is seeded. A different pool shuffled with the same seed is a different
draw. The real evidence frame is collected live as well. The claim was made
from the seed without reading the draw ids printed on every line - the same
error as §29.9, a property asserted from an adjacent one.

**What survives, and is stronger than §33.2 said:** the named class matched
in **22 of 23** cells across two runs whose noise and evidence values both
differed. That is robustness of the class-level outcome to the draw, not
only to sampling.

**Withdrawn:** that `seed=42` fails to reproduce Groq's outputs. With
different inputs, the confidence swings in §33.2 may be entirely the draw;
these runs cannot isolate the model's own nondeterminism. Consequence 3
of §33.2 - that prediction 5's confidence threshold is fragile at this n -
stands, because the swings are real whatever their cause.

**§31.2 is overstated in the other direction.** `groq-smoke2`'s F08#1-#5
had their own scraped pool, so the registered F08 run will not meet the
same draws. Those incidents are less 'seen' than §31.2 says; the
disclosure stays, and the #6-#15-first rule stays, because it was fixed
before the data.

**§32.2's 'the three models meet identical draws' is wrong** for the same
reason. It does not touch §32's test, which compares confident-wrong rates
between models and never pairs incidents across them.

---

## 34. Read-off: §32 on gpt-oss-20b - zero confident wrong of 15, so the pre-registered rule returns the FAMILY reading and size is ruled out

Ran 2026-11-10 14:44 UTC on Groq under §32.6, the command unchanged.
Artifact `closure-ablation-groq-20b-f07-ab.json`, **`complete: true`, 30 of
30 usable, none dropped**, target healthy, unchanged and clear afterwards,
target-busy lock released.

| F07, arm B = size-matched noise | gpt-oss-20b (§34) | gpt-oss-120b (§33) | qwen2.5-7b, local, rep 1 |
|---|---|---|---|
| arm A agreement | **15/15** | 15/15 | 25-47% across three runs |
| arm B agreement | **0/15** | 1/15 | - |
| **arm B confident wrong** | **0 of 15** | 0 of 15 | **17 of 43** |
| arm B abstentions | **15 of 15** | 14 of 15 | - |
| closure, A / B | 15/15 / 15/15 | 15/15 / 15/15 | not saturated in B |

Agreement, paired on the incident: b=15 c=0, exact McNemar p = 0.000061.

**§32.3's rule, applied as written:** 0 confident wrong of 15 is <= 1, the
**family reading**. Against the local 7B (17/43) the one-sided Fisher p is
**0.0021**; against 120B (0/15) it is 1.000. A model six times smaller than
the 120B does exactly what the 120B does.

### 34.1 What this establishes, and what it does not

- **Size is ruled out** as the explanation for refusing instead of
  guessing, within the gpt-oss family, between 20B and 120B. The report's
  'what reverses with model scale is the failure mode' is **withdrawn**.
- **Family and decoder path are not separated.** §32.1 named three
  differences between qwen-7B and gpt-oss-120b. 20B removes size, and
  sharing Groq removes the implementation difference between the two
  gpt-oss runs - but qwen-7B still differs from *both* in family **and** in
  decoder path (Ollama grammar against strict `json_schema`). The finding
  is: **the gpt-oss models refuse where qwen guesses**, for a reason that
  is family or decoder path, not size.
- F07 only, one draw per incident, `reps=1`, and draws are not shared
  across runs (§33.4); the test compares rates, not paired incidents.

### 34.2 Exploratory, not registered

- **The 20B abstains with low stated confidence, the 120B with high.** Mean
  arm-B confidence 0.143 against 0.708, both while returning
  `INSUFFICIENT_EVIDENCE`. One draw each, and §33.4 shows confidence is
  unstable across draws, so this is a pattern to look at, not a result.
- **Closure saturates on both gpt-oss models and not on qwen**, so §28.3's
  saturation is a property of the family or decoder, not of size either.
- **The shipped-frame F07 failure in §6 of the report is not a size
  effect either:** arm A is 15/15 on 20B as on 120B, against 25-47% on
  qwen-7B.

### 31.10 Amendment, written before the run: F08 starts ~15:00 UTC on 2026-11-10

Owner's request. §31.3's 'not before 11:00 UTC on 2026-11-11' was a
**budget estimate**, not a design choice, and both of §31.3's other
conditions now hold: the registered F07 artifact exists (§33), and §31.8's
harness change has landed - the detector-drop entry now carries the
detector's first three reasons (`closure_ablation.py`,
`detector_drop_note`, with `test_closure_ablation_drop_note.py`). It is a
log string and changes no observation, arm, prompt or metric.

**The budget, as far as it can be read:** each of the four Groq keys,
probed separately at 14:57 UTC, was admitted at 7,900 requested tokens on
`gpt-oss-120b`, so no organization behind them is within 7.9k of its
cap. That cannot confirm ~125k, for §29.11's reason. If it runs short,
the run aborts as §30's did, the partial is renamed and kept, and the
registered 15 is run again in a later window. **Nothing else in §31
changes**, including the #6-#15-first rule, which §33.4 showed is more
conservative than it needed to be.

### 31.11 The early start aborted at 2 incidents - the budget, not the model

Started 14:59 UTC, stopped 15:01 on Groq's tokens-per-day cap with **all
four keys** returning 429. The fault was reverted and the target verified
clear. Partial kept as `closure-ablation-groq-f08-ab-TRUNCATED-2of15.json`:
F08#1 and #2, arm A named F08 both times, arm B abstained both times, 4 of
5 diagnoses usable. **Two incidents score nothing**, and §31's predictions
are not read off on them.

The abort named a **third organization**, `org_01m1efhv...`, at 196,404 of
200,000, after `org_01jhmy8t...` and `org_01m15ty1...`. The owner states
all four keys come from **different Google accounts**, which normally means
four organizations and ~800k tokens a day on this model; three distinct
org ids are now on record, consistent with that. Today's 120B spend - two
aborted F07 attempts, the 12-incident run and the registered 15 - used
most of all of it.

**§31.10's probe did exactly what §29.11 said a probe can do, and no more:**
four admissions at 7,900 tokens showed no org was within 7.9k of its cap,
and said nothing about 125k. The amendment named this abort as the
fallback, so it is recorded as the measurement of the budget and not of
the model.

**The registered 15 is re-run in full in a later window**, as §31.10
fixed - not resumed from #3, since §33.4 showed no two runs share a draw.

One side observation, not relied on: the 20B run (§34) spent ~145k between
14:44 and 14:52 without a single 429 while the 120B budget was this close
to empty, which is further evidence that the daily limit is per model.

### 31.12 Amendment, written before the run: the registered 15 re-runs now, on a fifth key

The owner added a **fifth Groq key, from another Google account**
(owner's statement, 2026-11-10 ~15:10 UTC), bringing an organization whose
`gpt-oss-120b` budget has not been drawn on today. Five distinct keys
confirmed by count; each admitted 7,900 requested tokens when probed
separately, which as always rules out an empty key and confirms nothing
about 125k.

**The full registered 15 is run from scratch**, as §31.11 fixed - not
resumed from #3 - with §31.3's command and artifact name, and every other
part of §31 unchanged. The aborted partial stays as
`closure-ablation-groq-f08-ab-TRUNCATED-2of15.json` and is not pooled. If
this attempt also runs short, it is recorded the same way, as a
measurement of the budget.

---

## 35. Read-off: the registered F08 run - all six predictions met, and the class-matched pool separates at p = 0.0003

Ran 2026-11-10 15:05 UTC on Groq under §31.12, §31.3's command unchanged.
Artifact `closure-ablation-groq-f08-ab.json`, **`complete: true`, 30 of 30
usable, none dropped**, target healthy, unchanged and clear afterwards,
target-busy lock released. The fifth key behaved as a fresh organization
would; its org id never appeared.

### 35.1 The predictions, scored - blind subset first, as §31.2 fixed

| # | Prediction | **blind, #6-#15** | all 15 | |
|---|---|---|---|---|
| 1 | arm A agreement >= 14 of 15 | **10/10** | 15/15 | met |
| 2 | **PRIMARY: arm B agreement <= 0.50** | **0/10** | 0/15 | met |
| 3 | arm B confident wrong <= 1 of 15 | **0** | 0 | met |
| 4 | closure (detector) >= 0.95 both arms | **1.00 / 1.00** | 1.00 / 1.00 | met |
| 5 | arm A confidence exceeds arm B by >= 0.15 | **0.312** | 0.282 | met |
| 6 | 0 to 2 of 15 dropped by the detector | **0** | 0 | met |

**All six met** - the first run in this programme to manage that. On
agreement, paired on the incident: blind b=10 c=0, exact McNemar
**p = 0.0020**; all 15 b=15 c=0, **p = 0.000061**. Every arm-B answer was
`INSUFFICIENT_EVIDENCE`. Arm A's ceiling is 0.259 on the blind 10 and
0.181 on 15. Prediction 5 is reported and, per §33.2, carries little
weight: confidence is unstable across draws.

### 35.2 The two tests §31.6 fixed in advance

1. **F08 alone, 120B against local 7B (6/39):** one-sided Fisher p = **0.126**
   on all 15 and 0.233 on the blind 10. §31.6 said this test **cannot**
   establish anything at this n, whatever happens; it does not. Its
   refutation rule - 3 or more confident wrong - is not triggered (0).
2. **Class-matched pool, F07 + F08:** gpt-oss-120b **0 of 30** confident
   wrong (§33 and §35) against qwen-7B **23 of 82**, one-sided Fisher
   **p = 0.0003**, below §31.6's 0.05. Its F07 half was seen before this
   was registered, as §31.6 states, so it is a class-matched comparison
   with half its data seen, not a confirmatory test.

### 35.3 What this establishes

§31 was registered when the reading was still called 'scale'. §34 has
since ruled size out, so what this run extends is §34's wording: **on F07
and F08, the gpt-oss models refuse where qwen guesses**, for a reason that
is model family or decoder path. F08 was the only class where the local
model gave confident wrong answers under noise, so this is the
within-class check §31.1 asked for, and it holds.

**Still open:** F06 cross-provider (predicted null, §31.9); separating
family from decoder path; and every gpt-oss figure is one draw per
incident on one provider.

---

## 36. Pre-registration: F07 on qwen3.8-27b (Groq, strict), 15 x 1, arms A and B - family against decoder path, written 2026-11-10, BLIND, and the last ablation run

Owner's decision: one last ablation run, then F02. No `qwen3.8` artifact
exists in `harness/reports/`, so this is blind. It also discharges §16.3's
open 'scale-matched control'.

### 36.1 The question

§34 ruled size out and left two explanations for 'gpt-oss refuses where
qwen guesses': **model family**, or **decoder path** (qwen2.5-7b ran under
Ollama's grammar locally; both gpt-oss runs used Groq's strict
`json_schema`). `qwen/qwen3.8-27b` on Groq is a qwen model on gpt-oss's
path:

- Groq lists it among the **strict-mode, constrained-decoding** models
  with both gpt-oss models (console.groq.com/docs/structured-outputs,
  read 2026-11-10 via Context7). The same page's summary table says strict
  is 'Limited (GPT-OSS 20B, 120B)', contradicting its own model list; the
  explicit list is taken, and the inconsistency is recorded here.
- The client sends `strict: true` (`providers.py:391`), verified, not
  assumed.
- Two diagnosis-shaped calls through the real client: 4,277 prompt and 291
  completion tokens, 1.2s each, inside the 2048 budget.

### 36.2 The design

```
harness/closure_ablation.py --classes F07 --incidents 15 --reps 1
    --arms AB --provider groq --model qwen/qwen3.8-27b
    --json-out harness/reports/closure-ablation-groq-qwen27b-f07-ab.json
```

~30 diagnoses at ~4.2k tokens, ~126k, on this model's own budget.
`max_tokens` stays 2048.

### 36.3 The primary outcome, the rule, and which outcomes are clean

Arm-B confident-wrong count of 15, defined as §31.6. Comparators: gpt-oss
**0 of 15** on both 120B (§33) and 20B (§34); local qwen2.5-7b **17 of 43**.
§32.3's p-values apply unchanged, since the comparator counts are the same.

| qwen3.8-27b confident wrong of 15 | reading | how clean |
|---|---|---|
| **>= 4** | **family**: a qwen model guesses even on gpt-oss's decoder path (p <= 0.0498 against 0/15) | **clean** - against gpt-oss, only the family differs |
| 2 or 3 | undecided at this n | - |
| **<= 1** | **not family**: on this path qwen refuses too (p <= 0.0154 fewer than qwen2.5-7b) | **not clean** - against qwen2.5-7b, decoder path, qwen version (3.8 vs 2.5) and size (27B vs 7B) all differ, and §34 ruled size out only *within gpt-oss* |

**Stated before the data:** only the >= 4 outcome isolates a cause. A
<= 1 outcome rules family out and leaves decoder path, version and size
inside qwen unseparated - it is reported as exactly that and not as 'the
decoder did it'.

**Reported, not tested:** arm-A agreement (qwen2.5-7b's was 25-47%, both
gpt-oss models 15/15, so where qwen3.8 lands bears on whether the shipped-
frame F07 failure in report §6 is a qwen trait); closure in both arms
(saturated on gpt-oss, not on qwen2.5); mean confidence.

### 36.4 Guards

The same launcher as §32.6: target healthy, `config_hash
de4cfaed14a8bb98`, all faults clear, target-busy lock held for the run. If
the budget runs short, the partial is renamed, recorded, and not scored.
**After this run the closure ablation is closed**: F06 cross-provider
(predicted null, §31.9) is not run, and the next work is F02.

---

## 37. Read-off: §36 on qwen3.8-27b - noise has no effect at all, family is ruled out, and the ablation closes

Ran 2026-11-10 15:21 UTC on Groq, strict `json_schema`, §36.2's command
unchanged. Artifact `closure-ablation-groq-qwen27b-f07-ab.json`,
**`complete: true`, 30 of 30 usable, none dropped**, target healthy,
unchanged and clear afterwards, target-busy lock released.

| F07 | qwen3.8-27b (§37) | gpt-oss-20b (§34) | gpt-oss-120b (§33) | qwen2.5-7b, local |
|---|---|---|---|---|
| arm A agreement | **15/15** | 15/15 | 15/15 | 25-47% |
| **arm B agreement** | **15/15** | 0/15 | 1/15 | low |
| arm B confident wrong | **0 of 15** | 0 of 15 | 0 of 15 | 17 of 43 |
| arm B abstentions | 0 | 15 | 14 | - |
| mean confidence A / B | 0.950 / 0.950 | 0.887 / 0.143 | 0.915 / 0.708 | - |
| closure A / B | 15/15 / 15/15 | 15/15 / 15/15 | 15/15 / 15/15 | not saturated in B |

### 37.1 The rule, applied as written

0 confident wrong of 15 is <= 1: **family is ruled out.** A qwen model on
gpt-oss's decoder path does not guess wrong under noise (one-sided Fisher
p = 0.0021 fewer than qwen2.5-7b). §36.3 said in advance that this outcome
is **not clean**: against qwen2.5-7b, decoder path, qwen version (3.8 vs
2.5) and size (27B vs 7B) all differ and are not separated. It is reported
as exactly that - not as 'the decoder did it'.

### 37.2 What it changes, beyond what §36 was built to ask

§36 framed two outcomes, guess or refuse. **qwen3.8-27b did neither: size-
matched noise had no measurable effect on it**, 15/15 in both arms at the
same stated confidence. Three consequences, all unregistered and therefore
exploratory, but each a correction to how the earlier sections read:

1. **Confident wrong answers under noise occur on one model only:
   qwen2.5-7b, run locally.** The three cloud models, from two families,
   gave **0 of 45**. §34's and §35's 'the gpt-oss models refuse where qwen
   guesses' narrows to 'the small local model guesses'.
2. **The noise effect itself is model-specific.** It costs the class on
   gpt-oss (which then abstains) and on qwen2.5-7b (which then guesses),
   and costs nothing on qwen3.8-27b - as it cost nothing on F01 at 120B
   (§26). 'Size-matched noise degrades the diagnosis' is a statement about
   particular models, not about the frame.
3. **Closure saturates on all three cloud models and fails to saturate
   only on the local one**, so §28.3's saturation is not a family property
   either; it tracks the local setup.

**A known gap in this run's record:** seven transient LLM failures were
retried and the run never neared the abort threshold, but the harness
discards a failed observation without logging its error text
(`closure_ablation.py`, the transient branch), so whether they were rate
limits or schema failures is unrecorded. Retries repeat the same cell, so
they cannot select which incidents were measured.

### 37.3 The closure ablation is closed

As §36.4 fixed. F06 cross-provider is not run. What the programme
established, in the form the report may quote: closure saturates and
cannot separate right answers from refusals on every cloud model tested;
size-matched noise costs gpt-oss the class and produces refusals, not
confident errors; and confident errors under noise were observed only on
the local 7B model. The next work is F02.
# Incident INC-191650 — RESOLVED

*simple-rag, detected 2026-10-18T19:16:50+00:00*

## What happened

resolved: rollback_config applied {'rerank_threshold': 0.999} -> {'rerank_threshold': 0.35}

## Timeline

| stage | at | detail |
|---|---|---|
| permit | 2026-10-18T19:17:29+00:00 | — |
| execute_start | 2026-10-18T19:17:29.749+00:00 | — |
| execute_done | 2026-10-18T19:17:29.764+00:00 | — |
| resolved | 2026-10-18T19:17:54.265+00:00 | — |

**Detected to resolved:** 64.0s

## What the evidence said

- Detector verdict: **FAULT**
- Fault class: **F06** on **backend**
- Diagnosed by: **llm_rca**
- Model (qwen2.5:7b-instruct): **F06** at confidence 0.95, citing EV-M02, EV-M03, EV-C08
- Agrees with the deterministic detector: **yes**
- Validator accepted: **yes**

> EV-M02 shows retrieval_kept_chunks_mean = 0.0 (healthy: >= 1.0), and EV-M03 shows retrieval_empty_context_ratio = 1.0 (healthy: < 0.20). These values indicate that the retrieval process is not providing any chunks to the context, which is consistent with F06. EV-C08 shows prompt_file_hashes = {'answer.txt': 'd55c73a23f33', 'query_expansion.txt': 'bbc6a7fee760'}, which differs from its baseline, indicating a change in the prompt files. This change, combined with the loss of grounding, suggests that the rerank filter is discarding the retrieved chunks, leading to answers with no grounding.

## What the gate decided

- Verdict: **ALLOW_AUTO** (risk MEDIUM, mode APPROVAL)

## What was written

- Action: **rollback_config** (risk MEDIUM)
- Requested: `{'rerank_threshold': 0.35}`
- Inverse held: `{'rerank_threshold': 0.999}`
- Executed: **yes**, reverted: **no**

## Did it work

- Fast set before: **0% (fail)**
- Fast set after: **100% (pass)**
- Verification took 24.4s against a 120s budget
- Corpus unchanged: **yes** (30 → 30 chunks)

## Audit chain

- No audit log was supplied, so integrity is **not claimed** here.

---

*Written by Kavach from its own audit record. Every figure above was recorded during the incident; none was recomputed afterwards.*
# ARCHITECTURE.md — Kavach

> System architecture for the Autonomous Self-Healing AI Operations Platform.
> Read `PRD.md` first — the locked scope decisions in §5 of that document
> constrain everything here, in particular §5.1 (the target), §5.2 (the
> boundary), §5.3 (sole healing controller) and §5.4 (default mode).

---

## 0. Current state, 2026-12-10

Much of this document was written phase by phase, and some older status notes
describe the system as it was then. **Where an older note conflicts with this
section, this section is current.** Each line points at the decision record that
holds the detail.

| Area | What is true now | Record |
|---|---|---|
| Targets | **One active target at a time, chosen by configuration** (`make target T=...`), from an onboarded set: `simple-rag` (RAG), LightRAG (graph RAG), Fabric (a prompt pipeline with no retrieval). Agent Zero was onboarded and **not benched**: its health checks were not stable enough (step 0 failed). Kavach is not a fleet manager | ADR 0035–0037, 0039 |
| Target contract | Every target speaks the same contract: `/healthz`, `/metrics` with `ragapp_*` names, `POST /v1/chat`, token-gated `GET`/`PUT /v1/admin/config`. Differences between applications are absorbed inside each target, as additions listed in that target's ADR | ADR 0035 |
| Fault classes | **Five implemented:** F01 endpoint outage, F02 latency, F06 retrieval collapse, F07 prompt regression, F08 config regression. F06 needs retrieval, so it does not apply to Fabric | `PRD.md` §6 |
| Evidence per target | A manifest may declare `evidence:` (application service, healthy metric expectations, config keys, notes). Without it the frame is simple-rag's, byte for byte, pinned by a test | ADR 0038 |
| Fast verification per target | Each target has its own fast set (`verification/*_fast_set.yaml`). A set may declare its own sources marker (LightRAG: `### References`); the default is `**sources:**` | ADR 0039 |
| F06 on LightRAG | Heals 0/5: the model names F08 and the validator refuses it, so Kavach escalates without acting. A prompt rule to fix it failed its replay test and was **reverted**; the 0/5 is reported as an explained finding | ADR 0040 |
| Unknown faults | When no detector claims a failed fast set, the model is asked for ranked hypotheses, nothing executes, and the incident escalates. A human can store the outcome as an **episode**; a later incident that looks similar is shown it as a precedent (`EV-P..`) | ADR 0041 §§1–2 |
| Code evidence | The model is shown up to 3 excerpts (±8 lines) from the target's declared `source_files:` (`EV-K..`). Read-only; secrets are redacted. Precedents and excerpts do not count toward the validator's 2-citation minimum | ADR 0041 §3 |
| Runbooks | A human may promote an episode whose fix worked to a **runbook**: one catalogue action. A matching later incident gets it as a `RUNBOOK:<id>` plan, which **always needs a human approval** | ADR 0041 §4 |
| Actions | Five registered: `rollback_config`, `switch_llm_endpoint`, `rollback_prompt` (MEDIUM/LOW, reversible), `apply_patch` (HIGH, fixed, sandbox first), `restart_container` (MEDIUM, **irreversible, approval only**, never proposed by the model) | §6.2, ADR 0042 |
| Known open gap | §6.3's live ownership check is not yet in `permit()`. Container identity is checked by `restart_container.prepare()` and by the Docker adapter (project label, instance id pinned between prepare and restart), not by the gate | §6.3 |

---

## 1. System overview

Kavach is a **general-purpose control plane** that observes and acts on a separate **system under management (SUM)**. The SUM is replaceable by design: it is identified by a manifest, reached through named operations, and never linked into Kavach's process. The two never share a process, a codebase, or a database. The only paths between them are telemetry flowing in and a narrow, allow-listed set of actions flowing out.

**The SUM in this document is `Simple_RAG-Pipeline`, the first reference workload** — a pre-existing RAG application in its own repository (`PRD.md` §5.1). It is the workload Kavach is *validated against*, not the workload Kavach is *for*. Read every concrete RAG name below — `rerank_threshold`, retrieval similarity, corpus — as "what the first adapter supplies", not as a control-plane concept. §1.2 draws the split, §1.3 names the contracts, and §1.4 lists, without softening, the places where the implementation has not yet earned it.

```
┌──────────────────────────────────────────────────────────────────────────┐
│          SYSTEM UNDER MANAGEMENT — Simple_RAG-Pipeline                   │
│          (separate repo, separate compose project)                       │
│                                                                          │
│   frontend ──▶ backend ──┬──▶ db (pgvector)                             │
│   (Next 14)   (FastAPI)  │                                               │
│                          │    ┌─ toxiproxy :A (PRIMARY) ─┐               │
│                          └───▶┤   fault injected here    ├──▶ ollama     │
│                               └─ toxiproxy :B (BACKUP) ──┘      ▲        │
│       │                                      ▲                  │        │
│       └── OTel SDK ──┐          toxiproxy admin API              │        │
└──────────────────────┼───────────────────────┼──────────────────┼────────┘
                       │ OTLP          docker  │  harness         │ direct
                       │               socket  │                  │ (RCA +
                       ▼                       │                  │  eval)
┌──────────────────────┴───────────────────────┴──────────────────┴────────┐
│                          KAVACH CONTROL PLANE                            │
│                                                                          │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────────────────┐       │
│  │ Ingestion   │──▶│  Detection   │──▶│   Healing Graph         │       │
│  │ OTLP + Prom │   │  SLO + anom. │   │   (LangGraph)           │       │
│  └─────────────┘   └──────────────┘   │                         │       │
│         │                              │  evidence → rca →      │       │
│  ┌─────────────┐                       │  plan → risk gate →    │       │
│  │ Verifier    │──────────────────────▶│  execute → verify →    │       │
│  │ fast probes │                       │  learn                 │       │
│  └─────────────┘                       └───────┬─────────────────┘      │
│                                                │                         │
│  ┌──────────────────────┐   ┌──────────────────▼──────────────────┐     │
│  │  Safety Engine       │◀──│  Executor (allow-listed adapters)   │     │
│  │  ownership · risk    │   │  docker · git · http · filesystem   │     │
│  │  allow-list · CB     │   └─────────────────────────────────────┘     │
│  │  blast radius · lock │                                               │
│  └──────────────────────┘                                               │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────┐       │
│  │  PostgreSQL 16 + pgvector  ·  Redis 7  ·  Prometheus         │       │
│  │  telemetry · incidents · audit log · knowledge base          │       │
│  └──────────────────────────────────────────────────────────────┘       │
│                               │                                          │
│                               ▼ WebSocket + REST                         │
│                      ┌─────────────────┐                                │
│                      │  Console (Next) │                                │
│                      └─────────────────┘                                │
└──────────────────────────────────────────────────────────────────────────┘
```

Note two deliberate properties of that diagram:

- **Kavach's own LLM calls go directly to Ollama**, never through Toxiproxy. `F01`/`F02` fault only the target's primary path. Breaking the system under diagnosis must never blind the diagnostician (`PRD.md` §6.3).
- **One Ollama, one Prometheus**, shared. See §2.4.

### 1.1 Component responsibilities

| Component | Owns | Does not own |
|---|---|---|
| **Ingestion** | Receiving OTLP, normalising LLM span attributes, writing telemetry | Deciding anything |
| **Verifier** | The fast-verification probe set; the full research evaluator | Deciding anything |
| **Detection** | Evaluating SLO PromQL expressions and rolling baselines; raising incidents | Diagnosing |
| **Healing graph** | The incident state machine; orchestrating RCA, planning, verification | Executing side effects directly |
| **Safety engine** | Project ownership, risk tier, allow-list, blast radius, circuit breaker, writer lock, mode policy | Choosing the repair |
| **Executor** | The only component with side effects. One adapter per action type | Deciding whether to act |
| **Knowledge base** | Incident embeddings, similarity retrieval, outcome history | Real-time decisions |
| ~~**Decision engine (shadow)**~~ ❌ **CUT** (`ADR 0009`) | ~~Laya's independent answer to the same decisions; agreement logging~~ **Not built.** Nothing produces a shadow answer | Anything binding. It never gated, and now does not exist (`PRD.md` §7.1) |

The separation that matters: **the graph decides, the safety engine permits, the executor acts.** No component does two of those three.

---

### 1.2 Generic core, workload adapters — and where the seam is real today

Kavach is a **general-purpose self-healing control plane for containerised AI
workloads**. `Simple_RAG-Pipeline` is the **first reference workload**: the
system Kavach is validated against, not the system Kavach is for.

```
                          KAVACH
            general AI self-healing control plane
        detect → evidence → diagnose → validate → decide
                 → execute → verify → resolve
                              │
                   generic contracts (§1.3)
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
   RAG workload         agent workload        ML / CV workload
        │                     │                     │
  simple-rag, LightRAG     Agent Zero            (none yet)
  ← healed and benched     ← onboarded, not      ← architectural scope
                             benched (ADR 0037)     only; nothing claimed
   plus Fabric, a prompt pipeline with no retrieval: healed and benched
```

**What is actually true today (2026-12-10), stated plainly so nobody reads the
diagram as a capability claim:** three applications are healed and benched,
`simple-rag`, LightRAG and Fabric, one at a time. Five fault classes and five
repair actions are implemented (§0). An agent was onboarded but failed its own
step-0 stability bar, and that is recorded as the result (ADR 0037). Kavach does
not support vision workloads. *Until 2026-12-08 this paragraph said one
workload, one fault class and one action; it was true when written.*

### 1.3 The six contracts

These are the seams a second workload would integrate through. Each row says
what the contract is, and — honestly — whether the implementation has the seam
or merely has the behaviour.

| # | Contract | What is generic | Seam status in code |
|---|---|---|---|
| 1 | **SUM / project** | A manifest declares identity, compose project, services, SLO expressions, allow/deny lists and a control interface. `TargetClient` exposes *named* operations, never an arbitrary path. Preflight is 24 read-only checks | **Mostly real.** `manifest.py` is workload-agnostic except `corpus_fingerprint`, `embedding_model` and the `embed_model` deny rule, which are RAG concepts in a generic validator |
| 2 | **Telemetry / evidence** | `EvidenceFrame` of `(eid, kind, name, value, expected, note)` items with stable citable IDs. Kinds — metric, config, verification, health, log, baseline, service — are workload-neutral | **Frame generic, sources not.** `METRIC_QUERIES` in `rca/evidence.py` hardcodes `ragapp_*` PromQL. A second workload needs its own query set behind the same frame |
| 3 | **Diagnosis** | `fault_class`, `fault_name`, `service`, `confidence`, `evidence_ids`, `reasoning`, `candidate_repair`, `rejected_alternatives` — a closed vocabulary, schema-constrained | **Fully generic.** `rca/schema.py` contains no RAG concept at all. This is the cleanest seam in the system |
| 4 | **Action / executor** | `prepare()` captures a pre-state witness, `execute()`, `invert()`, `verify_applied()`, `verify_restored()`, `unchanged_elsewhere()`, plus an idempotency key. An action without a recorded inverse cannot be constructed | **Pattern generic, no registry.** `config_rollback.py` is one concrete action; the `Action` protocol and registry arrive with the safety engine |
| 5 | **Verification** | A health probe plus N deterministic cases scored locally, inside a declared budget, with no cloud key | **Mostly generic.** `verification/fast.py`'s mechanism is workload-neutral; the `sources_block` check is a RAG grounding assertion and belongs in a workload probe |
| 6 | **Safety / policy** | `permit()` over ownership, deny-list, allow-list, inverse, confidence, risk tier, blast radius, breaker, mode | **Built.** Every rule has a deny-case test. The policy comes from the manifest, so a new workload changes configuration rather than code |

### 1.4 Where the implementation is still RAG-coupled

Recorded as debt, not hidden. None of this is wrong for a one-workload system —
it is wrong for the system the roadmap says Kavach becomes, and it is cheapest
to name now.

| Module | Coupling | Why it matters | Closes in |
|---|---|---|---|
| **`loop.py`** | **Detector and executor seams fixed; corpus seam still open.** The action comes from `registry.build(name, ...)` (P5) and the detector from `detection/base.py`'s registry via `run_all()` (P6), so neither is imported by name. `KNOWN_FAULTS` is gone — the fault-class → repair map is derived from the detector catalogue, as are `rca/validate.py`'s two tables and the prompt's repair table. Detector inputs are a `Signals` context rather than a fixed pair of metric arguments, so a fault needing a new source adds a field instead of changing every signature. Still coupled: `Incident` carries `corpus_before` / `corpus_after` and `_corpus()` queries `ragapp_corpus_*` by name | The executor and detection seams are real; the corpus seam is not | **Two faults have now come through the seam.** F01 forced it into existence and then needed no change to `loop.py`'s decision logic, `rca/schema.py`, `llm/` or the safety engine. F08 forced `Signals` — its signal is a config comparison, not a metric — and then needed no further core change either, and no new allow-list entry, because it shares F06's repair. The corpus seam waits for a workload that is not a RAG pipeline; nothing in the catalogue exercises it |
| **`api/schemas.py`** | `corpus`, `chunks`, `files` and `rerank_threshold` are first-class fields on the public wire contract | A vision workload would have to misreport or extend the schema. These belong in a per-workload extras map | P5 |
| **`api/routes.py`, `api/runner.py`** | The generic HTTP layer queries `ragapp_corpus_*` and reads `rerank_threshold` from settings | Same reason; the API should ask the adapter, not Prometheus directly | P5 |
| **`rca/evidence.py`** | `METRIC_QUERIES` / `HEALTHY_EXPECTATION` are module-level RAG constants inside the generic collector | The frame is reusable; the query set is not, and nothing separates them | P5 |
| **`rca/validate.py`** | Rule 10 (`corpus_intact`) is a RAG invariant in the generic validator; `PERMITTED_REPAIR` is keyed off the RAG detector's constant | Rules 1–9 are workload-neutral. Rule 10 is a workload precondition and should be supplied by the adapter | P5 |
| **`onboarding/baseline.py`** | Captures `rerank_threshold` and corpus counts as named concepts | Baseline capture is generic; *what* is worth capturing is per workload | P6 |
| **Console** | `SystemHealth` renders "threshold" and "corpus" as fixed rows; the verification strip labels a case "grounded" | The console should render whatever the adapter declares, not a fixed RAG vocabulary | P6 |

**The rule going forward:** a new workload adds an adapter — a detector, an
evidence query set, a repair action with an inverse, and a verification probe —
and changes **nothing** in `rca/schema.py`, `llm/`, `api/events.py`,
`loop.py`'s control flow, or the safety engine. If a change to the core is
needed to support a second workload, the seam is in the wrong place and the
seam is what gets fixed.

---

### 1.5 The north star — the full lifecycle, and how much of it exists

This section records the system Kavach is aimed at. It is **not** a description
of what runs today and **not** a delivery commitment. Every stage carries its
real status, so the picture can be put in front of a reviewer without
overclaiming. §1.4 and `ROADMAP.md` remain the documents for what exists.

```
                 ┌──────────────────────┐
                 │      AI SYSTEM       │   any containerised AI workload;
                 └──────────┬───────────┘   one onboarded today
                       Failure
                            ▼
                 ┌──────────────────────┐
                 │  Detect + Diagnose   │   ✅ BUILT for F06
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │ Generate hypotheses  │   ◐ PARTIAL — one candidate repair,
                 │ & possible fixes     │     not a ranked set
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │   Virtual Sandbox    │   ○ SPECCED, ON THE CUT LINE
                 │   Test fixes safely  │     (F-SBX, ROADMAP P6)
                 └──────────┬───────────┘
                       Best fix
                            ▼
                 ┌──────────────────────┐
                 │ Canary / Production  │   ✗ UNDECIDED — no substrate,
                 └──────────┬───────────┘     not in committed scope
                            ▼
                 ┌──────────────────────┐
                 │     Verification     │   ✅ BUILT — 2 of 3 probes
                 └──────────┬───────────┘
                 ┌──────────┴───────────┐
              SUCCESS                FAILURE
                 ▼                      ▼
        ┌─────────────────┐      ┌──────────────┐
        │ Store experience│      │ Learn failure│   ✗ NOT BUILT
        └────────┬────────┘      └──────┬───────┘     (`learn` node)
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │  Knowledge / Memory  │   ✗ NOT BUILT
                 │       System         │     (F-MEM, ROADMAP P7)
                 └──────────┬───────────┘
                            ▼
                 Better future decisions
```

The same system seen as an agent, rather than as a pipeline:

```
                 ┌───────────────────────┐
                 │   AI Operations Agent  │
                 └───────────┬───────────┘
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
          Tool Layer     Memory Layer    Reasoning
              │              │              │
       Logs/Metrics ✅   Incidents ◐     LLM ✅
       Docker ✅         Runbooks ✗      Agents ◐
       Kubernetes ✗      Solutions ✗     Hypotheses ◐
              └──────────────┼──────────────┘
                             ▼
                     Decision Engine  ✗  (permit(), ROADMAP P5)
                             ▼
                      Risk Assessment ✗
                ┌────────────┴────────────┐
                ▼                         ▼
          Virtual Sandbox ○           Human Approval ✗
                ▼
          Candidate Repair ✅ (one action)
                ▼
             Canary ✗
                ▼
           Verification ✅
          ┌─────┴─────┐
       SUCCESS      FAILURE
          ▼           ▼
       Learn ✗     Analyze failure ✗
          └─────┬─────┘
                ▼
        Knowledge Base ✗ ──────► Future incidents
```

**The diagrams above show the statuses as they stood in P3 and are kept as a
record. The table below is current (2026-12-10).**

| Stage | Status | Where |
|---|---|---|
| Monitoring — Prometheus, OTel | **Built** | Target instrumented in P1 |
| Failure detection | **Built**, five classes: F01, F02, F06, F07, F08 | `detection/` |
| Anomaly detection — z-score, EWMA, Page-Hinkley | **Not built** | `detection/anomaly.py`, §3 |
| Known / unknown branch | **Built.** An unclaimed failure gets ranked hypotheses, executes nothing and escalates | `loop.py`, ADR 0041 §1 |
| AI RCA agent | **Built**, all five classes, with per-target evidence and code excerpts | `rca/`, `knowledge/code_evidence.py`, ADR 0038, 0041 |
| Decision engine · risk assessment | **Built.** `permit()`, every rule with a deny-case test | `safety/engine.py`, §6 |
| Virtual sandbox | **Built**, for `apply_patch` | `executor/sandbox.py`, ADR 0011 |
| Candidate repair + rollback | **Built**, five actions; four have a recorded inverse, `restart_container` is approval-only because it has none | `executor/`, §6.2 |
| Human approval | **Built** | `LoopRunner.approve()`, the console |
| Canary | **Undecided, not committed** | `PRD.md` §12 |
| Verification | **Built**, two of three probes | `verification/fast.py` |
| Learn · analyse failure | **Built as memory, not training.** A human stores an escalated incident's outcome as an episode; no weights change | `knowledge/episodes.py`, ADR 0041 §2 |
| Knowledge base · runbooks | **Built.** Episodes are shown as precedents above 0.4 similarity; a human-promoted runbook becomes a plan above 0.8, always with human approval. Both floors are unmeasured guesses | `knowledge/`, ADR 0041 §§2, 4 |

#### Five places these diagrams exceed the current design

Stated precisely, because each is a design decision rather than unwritten code.

**1. "Possible fixes", plural, then "best fix".** The implemented and specced
flow produces **one** candidate repair from a closed vocabulary, and the
sandbox is a yes/no gate on that single repair. Ranked multi-candidate
generation and selection is a different, more expensive mechanism. The schema
anticipates it — `hypotheses(id, incident_id, rank, description, confidence,
tested, outcome)` in §5 carries `rank`, `tested` and `outcome` — but today
those columns are exercised only by the `F-UNK` flow (`PRD.md` §8.4), which
**always ends at human escalation, never execution**.

**2. The sandbox sits on the main path here; in the design it does not.**
`permit()` routes MEDIUM-risk actions to sandbox-then-approval (§6.1 step 10);
LOW-risk autonomous actions skip it. Making the sandbox universal is a policy
change, not a wiring change.

**3. Canary has no substrate.** The reference workload runs **one** backend
container with no traffic splitting. A real canary needs a second instance and
routing control — neither exists, and neither is inside the eleven permitted
target additions (`PRD.md` §5.2). Recorded as undecided, not planned.

**4. Kubernetes is a locked non-goal, and it appears in the Tool Layer above.**
`PRD.md` §5 fixes the runtime at Docker Compose, with `RuntimeAdapter` as the
seam. This is the exact drift `PRD.md` §12 warns about twice — the archived
synopsis assumes Kubernetes, and the target's own `ADR-002` declares it
mandatory for self-healing. **Kavach's position is the opposite.** Kubernetes
in a north-star diagram is fine; Kubernetes in a capability claim is the thing
to refuse.

**5. RCA on the unknown path only.** One diagram routes the AI RCA agent behind
a "known failure?" branch, reaching it only when the answer is no. Kavach runs
LLM RCA on **known** faults too — `F06` is known, and RCA still runs, gated by
deterministic validation (§6.4). That is deliberate: the research claim is a
measured comparison between symptom-matching and evidence-grounded diagnosis on
*identical* faults, which needs RCA on the known path to exist at all.

#### The console mockup

A fleet dashboard — service health, active/auto-healed/unknown counts, MTTR and
repair-success rate — is the right destination and is partly specced already
(`DESIGN_SYSTEM.md` §7.11 metric readout). None of those aggregate numbers can
be produced today: incidents live in memory and vanish on restart, so there is
no series to compute MTTR or a success rate from. Persistence lands in P5 with
the graph's `PostgresSaver`, and the aggregates become possible then.

**The illustrative figures in that mockup — "MTTR 2.4 min", "Repair Success
91%", "Auto-Healed 17" — are placeholders, not measurements.** Kavach has
measured no such numbers. The only real figures are in `ROADMAP.md` P2/P3:
20/20 `F06` inject-heal cycles, 3/3 RCA approvals, and a P2-vs-P3 comparison on
one fault class. A mockup number that reaches a slide becomes a fabricated
result, which is the single worst thing this project could put in a report.
---

## 2. Tech stack

### 2.1 Chosen

| Layer | Choice | Rationale |
|---|---|---|
| Control-plane language | **Python 3.12** | Agent ecosystem, OTel SDK maturity, team familiarity |
| API framework | **FastAPI** + Uvicorn | Async, OpenAPI for free, native OTel instrumentation |
| Agent orchestration | **LangGraph** | The incident loop is a cyclic state machine with conditional edges and interrupts. That is precisely what LangGraph models, and its checkpointer gives durable incident state for free |
| LLM (default) | **Ollama**, `qwen2.5:7b-instruct` | The **target's** Ollama instance, reached directly (§2.4). No API key. Acceptable for closed-set classification. May be set to `llama3.2` to reuse the already-loaded model if the 16GB budget is tight. OpenAI-compatible endpoint means swapping to a hosted model is a config change |
| Database | **PostgreSQL 16 + pgvector** | One database. Relational for incidents/audit, pgvector for the knowledge base. **No TimescaleDB in v1** — see §5 |
| Cache / queue | **Redis 7** | Idempotency keys, rate windows, circuit-breaker counters, pub/sub for console updates. *(Control plane only. The target has no cache — `PRD.md` §6.1)* |
| Metrics | **Prometheus** | One instance, in the control plane, scraping both the target and Kavach. The detection layer evaluates PromQL expressions against it (§2.4) |
| Telemetry transport | **OpenTelemetry Collector** | The target exports OTLP to the collector; the collector fans out to Prometheus and to Kavach's OTLP receiver. See §2.3 |
| Decision model (shadow) | **Laya** `laya-typed-decisions`, via `laya-serve` sidecar | Apache-2.0, local, ~33ms, already fine-tuned on agent-trace observability and security-incident workflows. **Shadow-only, never gating.** Priority P1, scheduled P7 (`ROADMAP.md` numbering, canonical as of 2026-10-04). See `PRD.md` §7.1 for the three defects it must be used around |
| Frontend | **Next.js 15 (App Router)**, TypeScript, Tailwind v4, shadcn/ui | `apps/console/` only. See `DESIGN_SYSTEM.md` §0 for jurisdiction |
| Charts | **Recharts** | Composable, fits the token system, no canvas |
| Migrations | **Alembic** | |
| Validation | **Pydantic v2** everywhere, including every LLM structured output | |
| Python tooling | **uv**, **ruff**, **mypy --strict**, **pytest** | |
| JS tooling | **pnpm**, **eslint**, **prettier**, **vitest**, **playwright** | |
| Container control | **docker SDK for Python** | Behind a `RuntimeAdapter` interface; §6.3 ownership checks are mandatory |
| Fault injection | Custom harness + **Toxiproxy** | Two listeners in front of the target's Ollama. Deterministic latency/failure injection at the proxy layer, which is exactly how `F01`/`F02` should be produced (`PRD.md` §6.3) |

### 2.2 Explicitly rejected

Writing these down so nobody re-adds them.

**Scope of this table:** every rejection below applies to **the Kavach control plane**. It does **not** govern the system under management. The target is an independent application with its own dependency choices, and Kavach's job is to observe and operate it, not to re-architect it. Specifically: the target legitimately depends on `sentence-transformers` (and therefore PyTorch) for its `BAAI/bge-reranker-base` reranker, and that is **not** a violation of this table.

| Rejected (in the control plane) | Why |
|---|---|
| **MongoDB** | The synopsis lists Postgres *and* Mongo *and* Redis. Nothing in the data model needs a document store. One less container, one less driver, one less backup story |
| **TimescaleDB** | Was in the earlier draft for two telemetry tables. For one target application on a laptop, plain Postgres with a BRIN index and a delete job is sufficient, and it removes a hard constraint on the Postgres image (§5). Additive later if telemetry volume is ever measured as a problem |
| **LangChain and CrewAI alongside LangGraph** | Three agent frameworks for one agent. LangGraph alone. Use the underlying LLM client directly for single-shot calls |
| **PyTorch and TensorFlow** | Anomaly detection in v1 is statistical (rolling z-score, EWMA, Page-Hinkley for drift) via scipy/numpy. Loading a deep learning framework to compute a z-score is the definition of over-engineering. Laya's own dependencies are isolated in the `laya-serve` sidecar, which is a second reason the control-plane image stays clean of both |
| **Kubernetes** | Out of scope per `PRD.md` §11. The executor's docker adapter sits behind a `RuntimeAdapter` interface so a k8s adapter is additive, not a rewrite. **The target repository contains `k8s/` manifests and a `kubernetes` dependency; Kavach v1 reads neither** (`PRD.md` §5.3) |
| **A second self-healing engine** | The target ships `backend/aiops_agent.py`. In v1 Kavach is the sole writer to the SUM; that agent is neutralised, not integrated (`PRD.md` §5.3). A second writer breaks `FR-15a` outright |
| **A Rust healing executor** | Was in the earlier target architecture. A second language for a component that mostly shells out to the Docker API buys nothing in v1 and costs the team a build toolchain. Revisit only if execution latency becomes a measured problem, which `PF-03` says it will not |
| **Self-hosted Langfuse / Phoenix** | Would add a heavy container to be a trace viewer. Kavach stores the LLM spans it needs in Postgres. If the team wants a trace UI, point the OTel collector at Langfuse *as well* — one extra exporter, zero code. **2026-10-19:** that is exactly what happened, with Jaeger rather than Langfuse — one extra exporter and no code, as predicted (`ADR 0016`). The reasoning held; what it missed was that there was nothing to view, because Kavach had no instrumentation at all |
| **Grafana** | ~~Prometheus is needed as a query engine. Grafana is a second dashboard competing with the console we are building.~~ **REVERSED 2026-10-19, `ADR 0016`.** The console shows one incident to an operator deciding whether to approve it; the dashboard shows the fleet-level series a *reader of the report* checks a figure against. Those are different jobs and the console was never going to do the second one. Provisioned from files in git, read-only, and not in the healing path |
| **A hosted telemetry SaaS** | The target currently ships a Traceway provider and bundler plugin, and its README suggests exporting OTLP to `cloud.tracewayapp.com`. Kavach's telemetry path is entirely local (§9), because the demo must work offline. The target's SaaS export is env-gated and left disabled. **CORRECTED 2026-11-10, `ADR 0024`:** this row rejected Traceway as a SaaS, which it is not - it is MIT-licensed and self-hostable, and the cloud is one deployment mode. The cloud export stays disabled; a self-hosted instance is now accepted as a SECOND exporter beside Jaeger, replacing nothing, because Prometheus is in the detection path rather than being a dashboard |
| **A custom OTLP implementation** | Use the collector. Kavach does not invent a wire protocol. It *does* normalise attribute **names** at the ingestion boundary, for the reasons in §2.3 — that is a mapping layer, not a protocol |

### 2.3 LLM semantic conventions are not stable — design for that

A widely repeated claim says the ecosystem has "converged on" OpenTelemetry's GenAI conventions as a settled baseline. It has converged on them as the *direction*, but they are not stable and should not be treated as a fixed schema.

As of 2026, **every `gen_ai.*` attribute, span, metric and event carries the status `Development`** — which on OpenTelemetry's own maturity ladder sits *below* Alpha and is defined as "SHOULD NOT be used in production" and "MAY be removed without prior notice." The only Stable attributes on a GenAI span are `error.type`, `server.address` and `server.port`, all inherited from core. On **12 June 2026, in semantic-conventions v1.42.0**, the GenAI, provider-specific and MCP conventions were deprecated in the core repo and moved to a dedicated `semantic-conventions-genai` repository specifically so they could iterate faster than the core stability bar allows. That repository evolves on `main` and has no tagged release. Attributes have already been renamed in flight — `gen_ai.provider.name` replaces the older `gen_ai.system` — and independent comparisons find SDKs disagreeing with each other on several of the most-used attributes while roughly eleven have held steady.

**Three consequences, all binding:**

1. **Pin the convention version** via `OTEL_SEMCONV_STABILITY_OPT_IN` and record which version a span was ingested under. Do not let instrumentation silently change shape under you.
2. **Normalise at the ingestion boundary into Kavach's own internal schema.** Nothing downstream of `ingestion/genai.py` may reference a raw `gen_ai.*` attribute name. A spec rename then costs one mapping file, not a migration across detection, RCA and the console.
3. **Build on the attributes that have held:** operation name, provider, request/response model, token usage, operation duration, finish reason. Treat multimodal content, agent-graph and MCP attributes as volatile.

**A note specific to this target.** Because the target has no OTel instrumentation today (`PRD.md` §5.1), the LLM spans are written by hand as part of §5.2 addition 1 — there is no vendor auto-instrumentation emitting `gen_ai.*` names for us. That makes rule 2 cheap to honour: the target emits Kavach's internal attribute names directly, and `ingestion/genai.py` remains the single mapping point for any future auto-instrumentation that does emit raw `gen_ai.*`.

### 2.4 Shared infrastructure — one Prometheus, one Ollama

`PL-01` is a 16GB laptop. Two Prometheus instances and two Ollama instances (each loading its own model set) do not fit alongside `llama3.2`, `nomic-embed-text`, a CrossEncoder reranker, and an RCA model. Duplicate infrastructure is therefore removed rather than tolerated.

**Prometheus — one instance, owned by the control plane.**

| | |
|---|---|
| Lives in | `infra/docker-compose.yml` |
| Scrapes | the target's `backend:8000/metrics`, the collector's Prometheus exporter, and Kavach's own `/metrics` |
| Why control-plane-owned | Kavach must keep observing the target *while restarting the target's containers*. A Prometheus inside the compose project Kavach is mutating is a Prometheus that can go down exactly when it is needed. This is the "concrete isolation reason" that decides ownership |
| The target's bundled `prometheus` service | Moved behind a compose profile (`profiles: [standalone]`) so `docker compose up` no longer starts it. One additive line; the service definition is preserved for anyone running the target on its own |

**Ollama — one instance, the target's.**

| | |
|---|---|
| Lives in | the target's compose |
| Serves | `llama3.2` (target generation), `nomic-embed-text` (target embeddings), and Kavach's RCA model |
| Kavach reaches it | **directly**, at `http://ollama:11434`, never through Toxiproxy (`PRD.md` §6.3) |
| RCA model | `KAVACH_LLM_MODEL`, default `qwen2.5:7b-instruct`. Set it to `llama3.2` to reuse an already-resident model when memory is tight |

**Networking.** The target's compose creates the network; the control-plane compose joins it as an `external` network, in addition to its own internal network. The control plane can therefore reach `backend`, `ollama` and `toxiproxy` by service name, while the target cannot reach the control plane's Postgres or Redis. Telemetry flows the other way by the target dialling the collector's published address.

---

## 3. Project structure

**This is the target structure.** The repository is a subset of it today; §3.1 reconciles the two and records where the implementation deliberately deviates.

```
kavach/
├── apps/
│   ├── control-plane/              # Python, FastAPI
│   │   ├── kavach/
│   │   │   ├── main.py             # app factory, lifespan, router mounting
│   │   │   ├── config.py           # pydantic-settings, all env in one place
│   │   │   ├── api/                # HTTP layer ONLY — no business logic
│   │   │   │   ├── routes/
│   │   │   │   │   ├── projects.py
│   │   │   │   │   ├── incidents.py
│   │   │   │   │   ├── actions.py      # approve / reject
│   │   │   │   │   ├── audit.py        # read-only, no PUT/DELETE
│   │   │   │   │   ├── telemetry.py    # OTLP receiver
│   │   │   │   │   └── faults.py       # injection control (dev only)
│   │   │   │   ├── schemas/            # pydantic request/response models
│   │   │   │   └── ws.py               # websocket hub
│   │   │   ├── onboarding/
│   │   │   │   ├── manifest.py         # kavach.yaml parsing + validation
│   │   │   │   ├── preflight.py        # the check registry
│   │   │   │   ├── checks/             # one file per check
│   │   │   │   └── baseline.py         # last-known-good capture
│   │   │   ├── ingestion/
│   │   │   │   ├── otlp.py             # OTLP/HTTP receiver
│   │   │   │   ├── genai.py            # LLM attribute normalisation (§2.3)
│   │   │   │   └── prometheus.py       # PromQL expression evaluation
│   │   │   ├── verification/
│   │   │   │   ├── probes.py           # health, slo_window, fast_quality
│   │   │   │   ├── verifier.py         # all-three-must-pass
│   │   │   │   └── fast_set.py         # the 3 deterministic check cases, serial
│   │   │   ├── evaluation/             # research evaluator (P7, FR-07a)
│   │   │   │   ├── runner.py
│   │   │   │   └── scorers/            # latency, cost, quality, groundedness
│   │   │   ├── detection/
│   │   │   │   ├── slo.py              # PromQL expression evaluation
│   │   │   │   ├── anomaly.py          # z-score, EWMA, Page-Hinkley
│   │   │   │   └── classifier.py       # signal → candidate fault classes
│   │   │   ├── graph/                  # THE AGENT — LangGraph
│   │   │   │   ├── build.py            # graph assembly
│   │   │   │   ├── state.py            # IncidentState TypedDict
│   │   │   │   └── nodes/
│   │   │   │       ├── collect_evidence.py
│   │   │   │       ├── diagnose.py
│   │   │   │       ├── plan.py
│   │   │   │       ├── risk_gate.py
│   │   │   │       ├── sandbox.py
│   │   │   │       ├── await_approval.py
│   │   │   │       ├── execute.py
│   │   │   │       ├── verify.py
│   │   │   │       ├── rollback.py
│   │   │   │       └── learn.py
│   │   │   ├── safety/
│   │   │   │   ├── engine.py           # the permit() entry point
│   │   │   │   ├── ownership.py        # §6.3 project/service identity checks
│   │   │   │   ├── rules.py            # deterministic risk classifier
│   │   │   │   ├── allowlist.py
│   │   │   │   ├── denylist.py         # EMBED_MODEL and friends (FR-30)
│   │   │   │   ├── blast_radius.py
│   │   │   │   ├── circuit_breaker.py
│   │   │   │   ├── writer_lock.py      # the A-Lock (§6.0)
│   │   │   │   └── decision_log.py     # emits Laya-format typed decisions
│   │   │   ├── decision/
│   │   │   │   ├── base.py             # DecisionEngine protocol
│   │   │   │   ├── rule_engine.py      # v1 authority
│   │   │   │   └── laya.py             # P1 priority, P7 phase, shadow-only
│   │   │   ├── executor/
│   │   │   │   ├── registry.py         # action name → adapter
│   │   │   │   ├── base.py             # Action, InverseAction protocols
│   │   │   │   ├── undo_stack.py       # per-incident, reverse unwind (§6.0)
│   │   │   │   └── adapters/
│   │   │   │       ├── docker.py       # restart, memory limit. ONLY docker SDK importer
│   │   │   │       ├── git.py          # kavach/ops branch, commit, revert
│   │   │   │       ├── http.py         # the target's config interface (§7.2)
│   │   │   │       └── filesystem.py   # prompt/config file rollback
│   │   │   ├── knowledge/              # as built (ADR 0041): episodes.py,
│   │   │   │   │                       #   runbooks.py, code_evidence.py;
│   │   │   │   │                       #   set overlap, not pgvector
│   │   │   │   ├── embed.py
│   │   │   │   ├── retrieve.py         # pgvector similarity
│   │   │   │   └── store.py
│   │   │   ├── audit/
│   │   │   │   └── log.py              # append-only, hash-chained writer
│   │   │   ├── llm/
│   │   │   │   ├── client.py           # OpenAI-compatible, direct to Ollama
│   │   │   │   └── prompts/            # versioned prompt files
│   │   │   ├── db/
│   │   │   │   ├── models.py           # SQLAlchemy
│   │   │   │   ├── session.py
│   │   │   │   └── migrations/
│   │   │   └── telemetry/              # Kavach observing ITSELF
│   │   ├── tests/
│   │   └── pyproject.toml
│   │
│   └── console/                        # Next.js 15 — DESIGN_SYSTEM.md applies HERE only
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx                # fleet overview
│       │   ├── projects/[id]/
│       │   │   ├── page.tsx            # project health
│       │   │   ├── onboarding/page.tsx # preflight checklist
│       │   │   └── settings/page.tsx   # mode, allow-list, SLO
│       │   ├── incidents/
│       │   │   ├── page.tsx            # stream
│       │   │   └── [id]/page.tsx       # the live loop view
│       │   └── audit/page.tsx
│       ├── components/
│       │   ├── ui/                     # shadcn primitives
│       │   ├── incident/               # timeline, evidence, diagnosis card
│       │   ├── safety/                 # risk badge, mode switch, approval
│       │   └── charts/
│       ├── lib/
│       │   ├── api.ts                  # typed client, generated from OpenAPI
│       │   ├── ws.ts                   # websocket hook
│       │   └── tokens.ts               # design tokens as TS constants
│       └── package.json
│
├── targets/
│   └── simple-rag.yaml                 # A POINTER, not a copy of the app.
│                                       # path, base_branch, service map,
│                                       # compose project name. The target
│                                       # itself lives in its own repo at
│                                       # D:\Vit\Academics Sem-5\EDI\Target_RAG-App
│
├── harness/
│   ├── inject.py                       # CLI: F01 F02 F05 F06 F07 F08 F09
│   ├── faults/                         # one module per fault class
│   ├── scenarios/                      # scripted demo sequences
│   └── report.py                       # metrics table for the report
│
├── infra/
│   ├── docker-compose.yml              # the control plane
│   ├── otel-collector-config.yaml
│   └── prometheus.yml                  # the ONE Prometheus (§2.4)
│
├── docs/
│   ├── PRD.md
│   ├── AGENTS.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN_SYSTEM.md
│   ├── ROADMAP.md
│   ├── synopsis-original.md            # archived, superseded, reference only
│   ├── DESIGN-cursor.md                # visual reference only
│   ├── decisions/                      # ADRs — one per scope change
│   └── runbook.md
│
└── Makefile
```

**`targets/simple-rag.yaml` is configuration, not code.** There is no `targets/demo-rag/` and no copy of the application in this repository. Kavach points at the target by path; the target is developed, versioned and run independently.

---

### 3.1 What existed at P0–P3, and where it deviated from the tree above

> **Superseded by P5, and kept as a snapshot rather than updated in place.**
> P5 added `safety/{engine,limits,writer_lock}.py`, `audit/log.py`,
> `db/{models,store}.py`, `executor/{base,catalogue,undo_stack}.py` and
> `harness/p5_gate_live.py`, so the "not present at all" list below is no
> longer accurate for those four packages. §6 is the current account of what
> the safety engine contains; this tree records what the F06 slice looked
> like before it, which is what makes the P2-vs-P5 comparison legible.

**The tree above is the target structure, not the current one.** As of
2026-10-04 the implemented slice is `F06` only — detect, diagnose, repair,
verify — and it is smaller than the tree in several places and differently
shaped in a few. This subsection is the reconciliation, so the specification and
the repository agree instead of quietly disagreeing.

```
apps/control-plane/kavach/
├── main.py                        # FastAPI app: /healthz + the console router
├── config.py                      # pydantic-settings
├── api/                           # ◀ the console surface (P4), not api/routes/
│   ├── routes.py                   # 6 read routes + POST /v1/loop/run + WS /v1/ws
│   ├── schemas.py                  # typed response models; the codegen contract
│   ├── events.py                   # in-process event bus (§4.3), no Redis yet
│   └── runner.py                   # single-flight loop execution + in-memory history
├── openapi.py                      # writes the OpenAPI doc without a running server
├── target.py                       # ◀ DEVIATION — the only HTTP client to the target
├── loop.py                         # ◀ DEVIATION — hand-rolled orchestrator, not graph/
├── onboarding/
│   ├── manifest.py                # kavach.yaml parsing + validation
│   ├── preflight.py               # the check registry (read-only checks)
│   └── baseline.py                # last-known-good capture
├── detection/
│   └── retrieval_collapse.py      # ◀ F06 only; no slo.py, anomaly.py, classifier.py
├── verification/
│   ├── fast.py                    # ◀ health + the 3 quality cases; no SLO-window probe
│   └── fast_set.yaml              # the 3 cases as data, not fast_set.py
├── rca/                           # ◀ DEVIATION — P3's RCA layer, not graph/nodes/
│   ├── evidence.py                # evidence collection and normalisation
│   ├── schema.py                  # the Diagnosis contract (Pydantic)
│   ├── validate.py                # the deterministic validation gate
│   └── engine.py                  # orchestration; never raises
├── llm/
│   ├── client.py                  # Ollama, schema-constrained, direct (not proxied)
│   └── prompts/diagnose.txt       # versioned prompt file
└── executor/
    └── config_rollback.py         # ◀ one concrete action; no registry/, no adapters/

harness/
├── faults/{base,f06_retrieval_collapse}.py
├── stability_f06.py               # the 20-cycle deterministic harness
└── rca_f06_live.py                # live RCA + the P2-vs-P3 comparison
```

**Not present at all:** `ingestion/`, `graph/`, `safety/`, `decision/`,
`knowledge/`, `audit/`, `db/`, `telemetry/`, `evaluation/`,
`executor/adapters/`, `harness/inject.py`, `harness/scenarios/`,
`harness/report.py`. Each is scheduled — see `ROADMAP.md` P5–P7.

**`api/` is flatter than the tree above**, which specifies `api/routes/` with a
file per resource plus `api/schemas/` and `api/ws.py`. Seven routes over one
project do not need seven files, and the WebSocket is nine lines on the same
router. It splits per resource when a second project or an approval flow
arrives. The console's own tree matches the plan: `app/`, `components/ui|incident|safety/`,
`lib/` with the generated client under `lib/api/generated/`.

#### The four deviations, and why

**1. `loop.py` instead of `graph/`.** The closed loop is a hand-rolled
`run_once()`, not a LangGraph graph. `graph/` stays reserved for the LangGraph
implementation; putting a hand-rolled orchestrator inside it would misrepresent
what it is. A graph buys persistence, approval interrupts and resumable state —
all of which arrive together in P6, and none of which the F06 slice has yet.
`loop.py` is deleted or reduced to a thin caller when `graph/` lands; it is not
a parallel implementation to maintain.

**2. `target.py` at the package root.** Every HTTP call to the target goes
through this one module, which is why it is not under `executor/adapters/http.py`
— it is read by detection, verification, baseline capture, evidence collection
and the executor alike, so filing it under the executor would invert the
dependency. It deliberately exposes **no generic `request()` method, no
caller-supplied path and no command string** (`FR-27`); the write path is a
single `apply_settings()` call that the target itself validates and refuses
wholesale if any key is denied, unknown or out of range.

**3. `rca/` instead of `graph/nodes/collect_evidence.py` + `diagnose.py`.**
Same reason as (1): there are no graph nodes to be a node of. The split inside
`rca/` is evidence → schema → validation → engine, which maps onto the two
planned nodes plus the validation gate the tree never named as a file.

**4. `executor/config_rollback.py` instead of `registry.py` + `adapters/`.**
One action, one concrete class. A registry mapping one name to one adapter, and
an `Action` protocol with one implementation, would be an interface with one
implementation. The *guarantee* the registry was there to enforce — no action
without an inverse — is enforced directly instead: `prepare()` refuses to build
a rollback when no known-good baseline was captured, so an action with nothing
to invert to cannot be constructed. The registry arrives with the second action,
in P5/P6.

**Also deviating, more mildly:** `verification/fast.py` replaces the planned
`probes.py` + `verifier.py` + `fast_set.py` trio, and implements **two** of the
three `FR-07` probes — health and the 3 deterministic quality cases. The 120s
SLO-window probe is **not implemented**, so "all three must pass" is currently
"both implemented probes must pass". That is a known gap, scheduled in P6, and
it is the one place where the current verification is weaker than `FR-07`
describes.

**Not a deviation:** `detection/retrieval_collapse.py` is narrow because only
one fault class is implemented, not because the design changed. `slo.py`,
`anomaly.py` and `classifier.py` are still the intended shape.

---

## 4. Data flow

### 4.1 Observation path

```
target backend
  ├─ prometheus_client ──▶ /metrics ◀── scraped directly by Prometheus
  │                                      (metrics path: ONE hop)
  └─ OTel SDK emits spans (Kavach internal attribute schema, §2.3)
     └─ OTLP/HTTP ──▶ OTel Collector
                        └─ otlphttp ──▶ Kavach /v1/traces   (P4, not built)
                                          └─ normalise ──▶ telemetry_spans
```

**Metrics do not go through the collector. Traces do.** An earlier draft routed both over OTLP, and that is wrong for metrics specifically: detection reads these metrics, so putting a collector in the path adds a failure mode where the collector dying leaves detection silently blind — monitoring that fails quietly is the worst way for it to fail. Scraping `/metrics` directly has one hop and one failure mode, and that path was already proven working before any application metric existed.

Traces are diagnostic rather than detection-critical. Losing a batch of spans degrades an RCA explanation; it does not cause a missed incident. The extra hop is acceptable there, and the collector remains the fan-out point for traces — adding Langfuse later means one exporter block and no code change.

**Metrics the target must expose** for the catalogue to be detectable. Those marked *existing* are already there; the rest arrive with §5.2 addition 1.

| Metric | Source | Serves |
|---|---|---|
| `http_request_duration_seconds_bucket{handler,method,status}` | *existing* (`prometheus-fastapi-instrumentator`) | SLO latency |
| `http_requests_total{handler,method,status}` | *existing* | SLO error ratio |
| `ragapp_llm_requests_total{outcome,endpoint,model}` | new | `F01` |
| `ragapp_llm_duration_seconds_bucket{operation}` | new | `F02` |
| `ragapp_llm_tokens_total{kind}` | new (from Ollama's `usage`) | `F09` |
| `ragapp_retrieval_top_similarity_bucket` | new | `F06` |
| `ragapp_retrieval_empty_context_total` | new | `F06` |
| `ragapp_db_pool_in_use` / `ragapp_db_pool_max` | new | `F05` |
| `kavach_fast_eval_pass_rate{project}` | Kavach's own verifier | `F06`, `F07` |

`F03` and `F08` are detected from the Docker API and the config hash respectively, not from Prometheus.

### 4.2 Incident path

```
Detection tick (every 15s)
  ├─ evaluate each SLO PromQL expression against Prometheus
  ├─ evaluate rolling baselines for anomaly
  └─ breach? ──▶ create incident(status=DETECTED) ──▶ start graph run
                                                       │
     ┌─────────────────────────────────────────────────┘
     ▼
  collect_evidence   (parallel: spans, logs, container states, recent git diffs,
                      config snapshot, verification history, similar past
                      incidents from pgvector)
     ▼
  diagnose           LLM → structured Pydantic output:
                     {fault_class ∈ {F01,F02,F03,F05,F06,F07,F08,F09}
                                     | UNKNOWN | INSUFFICIENT_EVIDENCE,
                      confidence: float, evidence_ids: [str],
                      rejected_alternatives: [{class, reason}]}
     ▼
  confidence < threshold OR INSUFFICIENT_EVIDENCE ──▶ escalate
  fault_class == UNKNOWN ──────────────────────────▶ unknown flow (PRD §8.4)
                                                      never auto-executes
     ▼
  plan               fault_class → repair action + inverse action (from catalogue)
     ▼
  risk_gate          safety_engine.permit(action, project, incident)
     │                 → ownership, allow-list, deny-list, inverse,
     │                   confidence, risk tier, blast radius, breaker, mode
     │
     ├─ DENY ─────────────────────────────────▶ escalate
     ├─ mode=SIMULATION ──────────────────────▶ plan + dry-run diff, STOP
     ├─ LOW   + mode=AUTONOMOUS ──────────────▶ execute
     ├─ MEDIUM ──▶ sandbox ──▶ await_approval ─▶ execute
     └─ HIGH ─────────────────▶ await_approval ─▶ execute
     ▼
  execute            acquire writer lock → push (action, inverse, pre_state)
                     onto undo stack → executor.run(action) with idem key
     │
     ├─ severity metric INCREASED after the action (FR-15c)
     │        └──▶ unwind undo stack IMMEDIATELY, do not wait for verify
     ▼
  verify             FAST verification (FR-07):
                     probe 1: health endpoints
                     probe 2: SLO expressions satisfied over a 120s window
                     probe 3: 3 deterministic quality checks (serial)
     │
     ├─ all pass ──▶ learn ──▶ resolved, new baseline captured, lock released
     └─ any fail ──▶ unwind undo stack in reverse ──▶ verify unwind against
                     pre-state witnesses ──▶ escalate
```

The severity early-abort edge is drawn explicitly because it is the mechanism `FR-15c` and the whole TNR claim rest on, and it was absent from the previous draft's diagram.

**What runs today (P2/P3, `F06` only).** The path above is the design. The implemented loop is:

```
harness invokes run_once()
  ─▶ deterministic detection (similarity healthy + grounding lost +
                              fast set failing NOW)
  ─▶ RCA: evidence ─▶ LLM ─▶ the ten-rule gate (§6.4)   [optional stage]
  ─▶ prepare: capture pre-state, derive the inverse
  ─▶ execute rollback_config
  ─▶ verify: health + the 3 quality cases
  ─▶ RESOLVED, or ESCALATED
```

There is no 15s detection tick, no `permit()`, no risk gate, no mode routing, no sandbox, no approval interrupt and no `learn` step. **The severity early-abort edge is not implemented either** — the F06 slice reaches verification and escalates on failure, which is the correct outcome but not the fast one `FR-15c` requires. Scheduled in P6. Without the mode plumbing, the loop cannot act unattended: it only runs when a harness calls it.

`RESOLVED` requires **all** of: verification passed, the repair proved applied, nothing outside the repair's scope changed, and the corpus fingerprint unchanged across the whole incident. Anything else escalates. A loop that reports success on a failed verification is a false-healing machine, which is the worst outcome in the design.

### 4.3 Live console path

The console reads state over HTTP and watches an in-flight loop over a
WebSocket.

```
browser ──HTTP──▶ GET  /v1/system        composed dependency health, identity,
                                          mode, corpus, live threshold
                  GET  /v1/preflight     the existing read-only check registry
                  GET  /v1/incidents     history, newest first
                  GET  /v1/incidents/:id one incident in full
                  GET  /v1/events        the replay buffer
                  POST /v1/loop/run      ONE pass of the existing loop
        ──WS────▶ /v1/ws                 every loop stage, as it happens
```

**Events, not polling, for the thing that moves.** `loop.run_once` takes an
optional `on_event(stage, status, message)` sink. The runner hands it a
closure that publishes to `kavach/api/events.py`, which fans out to each
connected WebSocket. The sink is observation-only: nothing in the loop reads a
return value, no branch depends on it, every call goes through `_notify` which
swallows exceptions, and `None` — the default — leaves the P2/P3 loop
byte-identical. A console that has gone away cannot take an in-flight repair
with it.

The health zone is the exception and polls at 5s. Those are independent cheap
probes with no event source behind them, and inventing a change-detection tick
to feed a socket would be more moving parts for a readout.

**One process, so no Redis.** This section previously specified Redis pub/sub,
and that is the right answer the moment a second control-plane replica exists.
There is one. Everything that would change is behind `publish` and `subscribe`
in `kavach/api/events.py`. Two bounded limits keep a wedged browser harmless:
a 256-event queue per subscriber, dropped oldest-first for that subscriber
alone, and a 500-event replay buffer.

**Replay, so a late console is not blind.** A socket receives the buffer before
the live stream, and the client de-duplicates on `seq`. Without that, opening
the console mid-incident would show an empty timeline, and a reconnect would
render every stage twice.

#### What the browser deliberately cannot say

`POST /v1/loop/run` takes no action name, no service, no container, no config
key, no threshold and no command string — only an `rca` toggle. There is no
docker route and no proxy to the target. The console reads state and asks for
one pass of the loop; it cannot bypass detection, bypass RCA validation, reach
the Docker socket, or name anything `permit()` will have to authorise.

Two consequences recorded on the wire rather than left to the client:
`RcaOut.confidence_is_calibrated` is always `false`, and
`SystemOut.mode_is_enforced` is always `false`. A second client cannot read the
confidence as a probability, or the mode as a gate, by mistake.

#### No timer, and that is load-bearing

**Nothing invokes the loop on a schedule.** A background detection tick that
healed unattended would need the mode check, and `permit()` does not exist
until P6 (`docs/decisions/0006`, amendment 2026-10-04). So a run happens
because an operator asked for one, from the console or a harness, and the
runner allows one at a time — the narrow stand-in for the A-Lock, since two
concurrent runs would each capture a pre-state and the second inverse would
point at the first run's faulty value.

**This constraint must not be removed before the safety engine lands.** It is
currently the only thing standing between the control plane and unattended
writes.

---

## 5. Database & storage

Single PostgreSQL 16 instance with pgvector. **No TimescaleDB in v1** — see §2.2. Telemetry retention is a scheduled delete, and the two high-volume tables carry a BRIN index on `ts`. If telemetry volume is ever *measured* as a problem, converting these two tables to hypertables is additive and requires no change to any query that goes through `ingestion/`.

```sql
-- Projects and their contract
projects(id, name, root_path, compose_file, compose_project, base_branch,
         mode, status, created_at)
--       ^^^^^^^^^^^^^^ compose_project is the ownership key (§6.3)
--                      base_branch is 'modernize-stack' for this target

slo_contracts(id, project_id, name, expression, comparator, threshold, window_s)
--                                  ^^^^^^^^^^ a PromQL EXPRESSION, not a
--                                  metric name. See §7 and FR-09a.

allowed_actions(id, project_id, action_name, max_risk_tier)
baselines(id, project_id, captured_at, config_hash, prompt_version,
          metrics_json, fast_eval_scores_json, rerank_threshold, is_current)

-- Telemetry (plain tables, BRIN on ts, 7-day retention via a delete job)
-- Column names are KAVACH's internal schema, deliberately decoupled from the
-- gen_ai.* spec (see §2.3). provider was gen_ai.system, is now
-- gen_ai.provider.name, and may change again; semconv_version records which
-- convention revision the row was normalised from.
telemetry_spans(ts, project_id, trace_id, span_id, parent_span_id, name,
                duration_ms, status, provider, endpoint, request_model,
                response_model, input_tokens, output_tokens, finish_reason,
                semconv_version, attributes JSONB)
telemetry_logs(ts, project_id, service, severity, body, attributes JSONB)

-- Verification and evaluation
verification_runs(id, project_id, incident_id NULL, kind, started_at,
                  pass_rate, mean_latency_ms, detail JSONB)
--                               kind ∈ {FAST, FULL}  — FR-07 vs FR-07a
verification_cases(id, run_id, question, answer, checks JSONB, passed)

-- Incidents
incidents(id, project_id, status, fault_class, service, detected_at,
          resolved_at, mttd_s, mttr_s, outcome)
evidence(id, incident_id, kind, source_ref, payload JSONB, collected_at)
diagnoses(id, incident_id, fault_class, confidence, evidence_ids TEXT[],
          rejected_alternatives JSONB, model, prompt_version, created_at)
hypotheses(id, incident_id, rank, description, confidence, tested, outcome)

-- Safety and execution
risk_decisions(id, incident_id, action_name, risk_tier, verdict, reasons JSONB,
               decided_by, typed_decision_frame JSONB,
               shadow_engine, shadow_verdict, shadow_agreed)
--             ^^^^^^^^^^^^^ Laya's independent answer. Recorded, never binding.
actions(id, incident_id, name, params JSONB, inverse_name, inverse_params JSONB,
        pre_state_witness JSONB, undo_stack_position,
        idempotency_key UNIQUE, status, started_at, finished_at, error)
verifications(id, incident_id, action_id, probe, passed, detail JSONB, ran_at)

-- Append-only. No UPDATE, no DELETE. Enforced by a trigger, not convention.
audit_log(id, project_id, incident_id, ts, actor, event, payload JSONB,
          prev_hash, hash)

-- Learning
incident_memory(id, incident_id, summary, embedding vector(768),
                fault_class, repair_action, worked BOOLEAN)
```

**On `audit_log`:** each row carries the hash of the previous row, forming a chain. A reviewer can verify no record was altered. This is cheap to implement and it is exactly the kind of property a panel will ask about.

**On `risk_decisions`:** `decided_by` is always the deterministic rule engine in v1. `shadow_*` records Laya's independent answer and whether it agreed. The `typed_decision_frame` column is the training corpus for a future fine-tune and costs nothing to populate now (`PRD.md` §7.1).

**Redis keyspaces:**
`kavach:idem:{key}` (idempotency, 24h TTL) · `kavach:cb:{project}:{service}:{fault}` (circuit breaker counters) · `kavach:blast:{project}` (rate windows) · `kavach:events` (pub/sub)

Redis is **not started yet**, and was not in Phase 0. Every one of those four keyspaces belongs to a check that does not exist yet — console pub/sub arrives in P4, persisted idempotency keys in P6 (`FR-16`, `FR-17`, `FR-18`, §4.3), and a container nothing connects to is a container whose health tells you nothing.

---

## 6. The safety engine

> **Implementation status, 2026-10-16: §6.1–§6.2 are BUILT and live.**
> `safety/engine.py` implements `permit()` with every step real; `safety/limits.py`
> holds blast radius and the breaker; `safety/writer_lock.py` is the A-Lock,
> process-local until a Postgres advisory lock replaces it. The loop calls the
> gate before any mutation, and the manifest supplies the policy.
>
> Two caveats stated rather than buried. **§6.3's Docker ownership checks are
> partly built**: compose-project and declared-service identity are enforced,
> the full ten-step container-resolution sequence is not, because no action
> touches a container yet. And `apply_patch` (§6.2.1) is specified with a fixed
> HIGH tier but **deliberately not registered** — it needs the sandbox, and
> registering an action whose safety precondition is unbuilt would let
> `permit()` authorise something that cannot yet be made safe.
>
> **Update, 2026-12-10.** Both caveats have moved. `apply_patch` is now
> registered, HIGH and fixed, behind the sandbox (ADR 0011). A container action
> now exists, `restart_container` (ADR 0042), and with it the first part of
> §6.3 that matters: see the status note at the end of §6.3 for what is and is
> not enforced. Two rules were added to `permit()`: an action registered
> `irreversible` passes step 4 but is forced to `REQUIRE_APPROVAL` in every
> mode, and a `RUNBOOK:<id>` plan always needs a human approval.

The single most important component. Its guarantee is **Transactional No-Regression (TNR)**, taken from STRATUS (NeurIPS'25, arXiv:2506.02009). Kavach implements the same three properties against Docker rather than Kubernetes.

### 6.0 TNR — the recoverability guarantee

| Property | Implementation in Kavach |
|---|---|
| **Writer exclusivity (A-Lock)** | A per-project advisory lock in Postgres. The executor acquires it before any mutation and the rollback path acquires the same lock. Execution and rollback can never interleave, and two incidents on one project serialise. Acquired in exactly one place: `safety/writer_lock.py`. The target exposes no competing writer (`PRD.md` §5.3) |
| **Faithful undo** | A per-incident **undo stack**, not a single inverse. Every state-mutating action pushes `(action, inverse, pre_state_witness)` before executing. Abort pops and applies in reverse order. A `pre_state_witness` is the captured prior value — container spec, config hash, prompt blob SHA, previous `RERANK_THRESHOLD`, previous LLM endpoint — so the inverse is deterministic and never asks a model to reconstruct it |
| **No regression** | A scalar severity metric derived from the SLO contract, sampled before and after each action. If severity increases, the stack unwinds immediately rather than waiting for the full verification window (§4.2) |

The ablation in the STRATUS paper is the reason this is non-negotiable: on AIOpsLab's 13 mitigation problems, naive retry without undo scores 23.1% against 69.2% with TNR. The undo mechanism is worth roughly 3× on mitigation success — more than any model choice in this stack.

**Implemented today:** the faithful-undo property, per action rather than per
incident. `executor/config_rollback.py` captures the pre-state witness in
`prepare()` and refuses to construct a rollback when no known-good baseline
was captured, so an action with nothing to invert to cannot exist. **Not
implemented:** the A-Lock (no `safety/writer_lock.py`, and nothing yet runs
two incidents concurrently), the undo stack as a structure, and the
no-regression early abort. All three are P6, and the stack matters from the
second action onward.

**Update, 2026-12-10.** Two of the three now exist. The undo stack is
`executor/undo_stack.py`, used by `loop.py` for every execution. The A-Lock is
`safety/writer_lock.py`, held around execution and rollback, but it is a
**process-local** lock, not the Postgres advisory lock specified above, and its
docstring says so. The no-regression early abort is still **not built**: the
loop unwinds on failed verification, not on a mid-window severity rise.
`restart_container` is the one action with no inverse; it is allowed only as
the narrow, approval-only exception in ADR 0042.

Two design notes that follow directly:

- **`executor/base.py` must make an action without an inverse unrepresentable**, enforced at registration time. An abstract `inverse()` with no implementation should fail to register, not fail at 3 a.m.
- **The inverse is deterministic data, never a model call.** This is the same conclusion `EvoUndo` reaches: asking an LLM to undo its own action hallucinates or produces incomplete inverses. Capture the pre-state witness; do not re-derive it.

### 6.1 The permit gate

It has one public entry point:

```python
def permit(action: Action, project: Project, incident: Incident) -> Verdict
```

`Verdict` is `ALLOW_AUTO | REQUIRE_SANDBOX | REQUIRE_APPROVAL | DENY`, always with a list of reasons.

Evaluation order — **every check must pass; the first failure short-circuits to DENY or escalation.** Steps 1-4 and 6-10 are implemented in `safety/engine.py` as of P5; step 5 (`F-UNK`) is P6. See the note at the head of §6. *Update, 2026-12-10: step 5 is built (an `UNKNOWN` or `INSUFFICIENT_EVIDENCE` diagnosis never executes). Step 1 checks the plan against the manifest, not live Docker state; see the status note at the end of §6.3.*


1. **Project ownership.** Does the action's target resolve to a container belonging to this project's compose project and to a declared service? No → `DENY`. See §6.3. This check runs first because it is the one that prevents Kavach touching something it was never onboarded against.
2. **Deny-list.** Is this a forbidden mutation — data deletion, database drop, scale-to-zero, migration, or an `EMBED_MODEL` change (`FR-30`)? Yes → `DENY`, unconditionally, in every mode.
3. **Allow-list.** Is `action.name` in `allowed_actions` for this project? Not listed → `DENY`. The default allow-list is empty and code must not add defaults.
4. **Inverse exists.** Does the action declare a working inverse? No → `REQUIRE_APPROVAL` at best, never auto. *As built, stricter: no inverse → `DENY`, approved or not. The one exception is an action registered `irreversible` (only `restart_container`), which passes this step and is then forced to `REQUIRE_APPROVAL` in every mode unless a human approved it (ADR 0042).*
5. **Unknown-failure gate.** Is the driving diagnosis `UNKNOWN`? Yes → never auto, never sandbox-and-execute; route to the unknown flow (`FR-29`, `PRD.md` §8.4).
6. **Confidence.** Is the driving diagnosis above the project threshold? No → `REQUIRE_APPROVAL`. *Implemented in `permit()` as of P5, and ALSO still enforced earlier by the RCA validator (§6.4, rule 4), which rejects a below-threshold diagnosis outright. The two are not redundant: the validator stops a low-confidence diagnosis becoming a plan at all, while this step covers a plan that reached the gate with a weak diagnosis attached. The validator is the stricter of the two and runs first, so in practice this step is reached only when confidence is absent rather than low.*
7. **Risk tier.** From the deterministic rule table (§6.2), keyed on `(action_name, target_kind, reversibility, data_touching)`.
8. **Blast radius.** ≤ 3 actions this incident, ≤ 5 incidents this hour → else `DENY` and halt automation.
9. **Circuit breaker.** `(service, fault_class)` healed ≤ 3 times in 30 min → else `DENY` and halt automation for that pair.
10. **Mode policy.** `SIMULATION` → never execute, always produce a plan and a dry-run diff. `APPROVAL` → everything to a human. `AUTONOMOUS` → LOW auto, MEDIUM to sandbox-then-approval, HIGH to human (`PRD.md` §5.4).

    **An operator approval is a third input to this step, and only to this step.** When the request carries `operator_approved` — set by `LoopRunner.approve()` to the incident whose plan a human read and accepted — this step returns `ALLOW_AUTO` for a LOW or MEDIUM action, and `REQUIRE_SANDBOX` for a HIGH one, because a fixed-HIGH action's sandbox is mandatory rather than routed (§6.5). Steps 1-9 have already run when this is reached, so an approval can never widen the allow-list, revive a denied mutation, reopen the breaker, or raise the blast-radius ceiling; what it satisfies is the mode gate and the confidence floor, the two whose entire content is *a human should look at this*.

    This was got wrong first and the live run caught it. Approval was initially implemented by flipping the project to `AUTONOMOUS` for one run, on the reasoning that an operator's yes is equivalent to standing permission. It is not: `AUTONOMOUS` routes a MEDIUM action to the sandbox, the sandbox does not exist until P7, and so the approved re-run of a real F06 parked at `AWAITING_APPROVAL` a second time — the operator's approval healed nothing, and approving again returned 409. An approval is evidence about one plan, not a mode, and modelling it as a mode produced an approval loop.

Every call writes a `risk_decisions` row including a `typed_decision_frame` — the compressed, Laya-shaped version of the decision (`which repair`, `what risk`, `execute automatically?`). When the Laya shadow engine is running (P7), its independent answer and the agreement flag land in the same row. **The shadow answer is never read by this function.**

### 6.2 Risk tier table (v1, deterministic)

Six actions. Everything else is HIGH by default-deny posture.

| Action | Tier | Reasoning | Inverse |
|---|---|---|---|
| `switch_llm_endpoint` | LOW | Config-only, instantly reversible, no data touched | Restore the previous endpoint from the witness |
| `restart_container` | **MEDIUM, irreversible, approval only** (ADR 0042, overriding the LOW first specified here) | A restarted process cannot be un-restarted, so it has no inverse. MEDIUM is the lowest tier at which the forced approval means something and the action can still run once approved. Never proposed by the model (`NOT_MODEL_PROPOSABLE`); reached only through a human-promoted runbook. Only containers in the manifest's `restartable_containers:` | **None.** `invert()` does nothing and `verify_restored()` returns false, so a failed verification is reported "prior state NOT fully restored" |
| `raise_memory_limit` | LOW | Additive, one step, capped. *Specified, not registered: no fault in the catalogue needs it* | Restore the previous limit from the container spec witness |
| `rollback_prompt` | MEDIUM | Changes application behaviour; reversible via git | Restore the prompt blob SHA from the witness |
| `rollback_config` | MEDIUM | Changes application behaviour; reversible via git + the config interface | Restore the previous config values from the witness |
| `apply_patch` | **HIGH, always** | **Generated content.** The only action whose payload the LLM authors rather than selects. Tier is fixed by the action, not computed — see §6.5 | `git revert` to the pre-state blob SHA on the incident branch. *As built: the inverse is the file's prior bytes, not git (ADR 0012)* |
| anything else | HIGH | Default-deny posture | — |

**Removed from the previous draft**, with reasons recorded in `PRD.md` §6.2: `flush_cache` (no cache exists; `F04` retired), `rebuild_index` (no vector index and no snapshot mechanism), `scale_replicas_up` (the target binds host port `8000:8000`; a replica cannot start), `retry_request` (no hook in the target's request path). `switch_model` is renamed `switch_llm_endpoint` because it switches an endpoint, not a provider (`PRD.md` §6.3).

### 6.2.1 `apply_patch` — the one generated action

**Decision, 2026-10-15.** Kavach may propose a *written* repair, not only a
selected one: an LLM-authored patch to a declared file. This is deliberately
the most constrained action in the catalogue, because it is the only one where
the model supplies content rather than picking a name.

**Why this does not dissolve the safety argument.** The project's claim is that
a deterministic layer, not the model, decides whether a write happens. That
claim survives because the *decision* stays deterministic even though the
*payload* is generated: every rule below is a plain comparison, evaluated
before anything is applied, and every one of them can reject.

| # | Constraint | Enforced by |
|---|---|---|
| 1 | **Risk tier is HIGH, fixed by the action.** Never auto-executes in any mode, including `AUTONOMOUS` | §6.2 table; `permit()` step 7 reads the tier, it does not compute one for this action |
| 2 | **Only paths the manifest declares** in `versioned_paths`. Prompts and config files. Not the source tree, not tests, not infrastructure | Path allow-list check before the patch is read |
| 3 | **Git is the inverse.** The patch commits to an incident branch off `kavach/ops`; the pre-state blob SHA is the witness and `git revert` is the undo | §13, the existing git isolation model |
| 4 | **Sandbox is mandatory, not routed.** The patch applies to a cloned stack first and fast verification runs there. No sandbox result, no proposal | `permit()` returns `REQUIRE_SANDBOX` unconditionally |
| 5 | **Diff budget.** Reject above a declared line and file count. A large diff is not a repair | Deterministic size check on the unified diff |
| 6 | **Deny-list is absolute and checked twice** — once on path, once on content. No patch may reach `embed_model`, a database schema, a migration, or the corpus | §6.1 step 2, before the allow-list, in every mode |

**Two further rules that matter more than they look.**

A patch is proposed as a **unified diff against a known blob SHA**, never as a
whole file. If the file moved since the witness was taken, the patch no longer
applies and the incident escalates rather than overwriting someone's work.

The model never executes `git`. It emits diff text; `executor/adapters/git.py`
is the only thing that touches a repository, under the same deny cases as every
other git operation (§13). There is no shell, no `exec` adapter, and `FR-27`
is unchanged: **no route, parameter or adapter accepts an arbitrary command
string.** A generated *diff* is data the executor applies; a generated
*command* would be arbitrary execution, and remains forbidden.

**What this is not.** It is not Kavach rewriting its own source, not Kavach
refactoring the target, and not autonomous development. It is a bounded,
reviewed, revertible edit to a file the operator declared healable — the same
shape as `rollback_prompt`, with the content authored instead of recalled.

### 6.3 Docker safety — project ownership

The docker socket mount is the most dangerous privilege in this system. An action that names a container is an action that could name *any* container on the host, including the control plane's own Postgres. Ownership verification is therefore a precondition, not a courtesy.

**Every Docker mutation follows this sequence, in this order, with no step skippable:**

```
1. verify project identity      container label com.docker.compose.project
                                == projects.compose_project
2. verify service identity      container label com.docker.compose.service
                                ∈ the services declared in kavach.yaml
3. verify action allow-listed   action_name ∈ allowed_actions (and not deny-listed)
4. verify compose membership    the container is in the approved compose project's
                                current container set, re-resolved now, not cached
5. verify inverse exists        action.inverse() is registered and constructible
6. record pre-state witness     container spec / config / blob SHA, as data
7. acquire writer lock          the per-project A-Lock (§6.0)
8. execute                      the adapter, with an idempotency key
9. verify                       fast verification (FR-07)
10. rollback when required      unwind the undo stack in reverse (§6.0)
```

Steps 1, 2 and 4 are new in this revision and implement `FR-26`. They are enforced in `safety/ownership.py` and called from `permit()` step 1, **not** inside the docker adapter — the adapter must never be the only thing standing between a typo and a wrong container.

Two supporting rules:

- **`executor/adapters/docker.py` is the only module in the repository that imports the docker SDK.** Enforced by a lint rule, not by convention.
- **No arbitrary execution, ever** (`FR-27`). There is no `exec` adapter, no shell adapter, no "run this command" parameter on any action. Every action is a named, registered adapter with a typed Pydantic parameter model. If a repair cannot be expressed as one, it is not in the catalogue.

**Status, 2026-12-10: the rule above is not yet met, and this is an open gap.**
`restart_container` (ADR 0042) is the first action that touches a container.
What protects it today:

- the container must be listed in the manifest's `restartable_containers:`, read when the plan is built;
- `restart_container.prepare()` refuses a container whose compose-project or service label is wrong;
- `executor/adapters/docker.py` refuses any container whose project label is not the target's, refuses Kavach's own project and the sandbox outright, and pins the restart to the container instance `prepare()` saw, so a replaced container is refused;
- `permit()` forces a human approval for it, in every mode.

What is missing: `safety/ownership.py` does not exist, and `permit()` step 1
compares the plan's compose project with the manifest's, which is the same
value. So the live checks of steps 1, 2 and 4 run in the action and the
adapter, not in the gate, which is exactly what the paragraph above forbids. A
design for moving them into `permit()` (the gate reads Docker itself, through a
lister wired in once) is drafted and awaits the owner's approval, because it
changes `safety/`.

---

### 6.4 The RCA validation gate — implemented in P3, `F06` only

> **Update, 2026-12-10.** `permit()` exists (P5), and the RCA gate now covers
> all five classes. Three additions since this section was written:
> - **Per-target frames and checks (ADR 0038).** A manifest's `evidence:` block
>   sets the application service, the healthy metric expectations and the
>   config keys. Validator check 9 now requires the known-good value the
>   *repair* writes (the threshold for F06, prompt digests for F07, captured
>   settings otherwise), and check 10 lets a target that declares 0 chunks
>   report 0, refusing a corpus that appears on it. Frames without the
>   declared facts keep the original rules.
> - **No prompt change for F06 on LightRAG (ADR 0040).** A rule naming each
>   setting's owner was tried, failed its replay bar and was reverted. The
>   deterministic `deterministic_agreement` check is what stops the wrong
>   diagnosis there, so the result is an escalation, not a wrong repair.
> - **Precedents and code excerpts (ADR 0041).** `EV-P..` items (past episodes)
>   and `EV-K..` items (declared source lines, secrets redacted) can appear in the
>   frame and be cited, but they **do not count** toward the 2-citation minimum,
>   so a diagnosis cannot pass on precedents or code alone.
>
> The text below is the P3 design and remains accurate for the pipeline's shape.

`permit()` above is the full safety engine and does not exist yet (`ROADMAP.md`
P6). What **does** exist is the gate between the LLM and the executor, in
`kavach/rca/`. It is a separate, narrower thing and the distinction matters: the
RCA gate decides whether a *diagnosis* may drive the one implemented repair.
`permit()` decides whether an *action* may run at all. When `permit()` lands,
the RCA gate stays — a diagnosis still has to be validated before it becomes a
proposal — and the confidence check migrates into `permit()`'s step ordering
(`FR-12`), where the specification always put it.

#### The pipeline

```
evidence normalisation ─▶ LLM (schema-constrained) ─▶ Pydantic validation
  ─▶ deterministic validation gate ─▶ the existing rollback_config action
  ─▶ the existing fast verification
```

#### The LLM executes nothing

The model may name a fault class, a service, a confidence, cited evidence IDs
and **one candidate repair from a closed vocabulary**. It has no path to the
executor, no free-text field that anything downstream reads as an instruction,
and no way to name an action with no implementation or no inverse. `reasoning`
exists for a human to audit; nothing branches on it.

RCA never widens what can run. Deterministic detection must still find the
fault, the repair is still the same single action with the same recorded
inverse, and verification is unchanged. RCA adds a gate and an explanation.

**A rejected diagnosis escalates.** It does not fall back to the deterministic
plan — a gate whose refusal can be ignored is decorative.

#### Schema-constrained output, not text parsing

`kavach/llm/client.py` sends Ollama's `format` field a **JSON Schema generated
from the Pydantic model** (`rca/schema.py`), so the constraint the decoder
enforces and the constraint validation enforces cannot drift apart. Output is
validated again on receipt, because a constrained decoder is a strong guarantee
and not a proof. Temperature 0 and a fixed seed: a diagnosis that changes
between identical inputs is not a diagnosis.

The schema offers the **full** catalogue — the eight classes plus `UNKNOWN` and
`INSUFFICIENT_EVIDENCE`, and no `F04` — even though only `F06` is implemented. A
model given one option always picks it, which would make both the diagnosis and
the gate meaningless.

`evidence_ids` is **required with a minimum of two**. It was optional at first,
and a real `llama3.2` run cited IDs inside the prose `reasoning` field while
leaving the array empty, twice, with every other field correct. A constrained
decoder is free to skip an optional field and prompting does not reliably fix
that; the requirement belongs in the grammar.

The client also **asserts it is not pointed at Toxiproxy** (`PRD.md` §6.3).
Kavach's own model path must survive a fault injected into the target's.

#### Evidence normalisation

`kavach/rca/evidence.py` builds a frame of ~33 items, each with a stable citable
ID, an observed value and **the healthy expectation** — never a verdict, so the
model is not asked to ratify a conclusion Kavach already reached.

| IDs | Kind |
|---|---|
| `EV-M01`–`EV-M09` | Metrics: retrieval similarity, kept chunks, empty-context ratio, corpus size, LLM error ratio and latency, DB pool, chat errors |
| `EV-S01` / `EV-S02` | Service identity, and the declared service set |
| `EV-C01`–`EV-C08` | Live config values, config hash, prompt file hashes |
| `EV-B01` | The captured known-good `rerank_threshold` |
| `EV-V00`–`EV-V03` | Fast-set overall result, plus one item per case |
| `EV-H01` | Health |
| `EV-L01`… | Recent backend log lines |

Two deliberate exclusions. **User content is filtered out of the log lines**
(`FR-28`): token counts are telemetry, question text is not. And Kavach's own
interpretation is excluded, for the reason above.

A missing signal is rendered as `None` and the prompt states that **no data is
not zero and not healthy**. Silently treating an absent series as `0` is how a
blind detector reports health.

#### The ten rules, all fail-closed

Evaluated in `kavach/rca/validate.py`, a pure function — nothing in it calls a
model, so the same diagnosis against the same evidence always produces the same
verdict.

| # | Rule | Rejects when |
|---|---|---|
| 1 | `schema_valid` | output missing, unparseable, or failing Pydantic |
| 2 | `actionable_claim` | `UNKNOWN` / `INSUFFICIENT_EVIDENCE` — honest non-answers, never executed (`FR-11`, `FR-29`) |
| 3 | `fault_class_supported` | the class has no implementation in this slice |
| 4 | `confidence_threshold` | below the manifest's `confidence_threshold` (`FR-12`) |
| 5 | `citations_resolve` | a cited ID resolves to nothing, or fewer than two cited (`FR-10`) |
| 6 | `service_declared` | the service is not one the manifest declares |
| 7 | `repair_permitted` | the proposed repair is not the permitted one for that class |
| 8 | `deterministic_agreement` | **the deterministic detector disagrees** on class or service, or did not detect at all |
| 9 | `baseline_available` | no captured known-good value to roll back *to* |
| 10 | `corpus_intact` | corpus size unknown or zero — then a config rollback is the wrong repair |

**Any rule that cannot be evaluated rejects.** There is no path where
uncertainty permits action. The engine never raises either: a transport failure
or a timeout is a rejection, not an exception thrown inside the healing path.

#### Rule 8 is the one that matters

**The deterministic detector remains authoritative on whether the conditions
for a fault actually hold.** The LLM's contribution is a cited, explained
diagnosis — not permission to act. If the model claims `F06` while independent
deterministic evidence says otherwise, the claim is rejected.

That is the whole defence against the failure mode this project is about:
SREGym found mitigation succeeds **22–62% of the time even when the diagnosis is
wrong**, because agents pattern-match a symptom to a fix that happens to work. A
confident wrong diagnosis passed straight to a repair is exactly how that
happens. Requiring agreement with independent evidence means a
plausible-but-wrong diagnosis cannot drive a write.

A corollary worth stating: because detection gates RCA, **a healthy system
never reaches the model**. There is no token cost, and no opportunity for a
model to invent an incident.

#### Confidence is not calibrated

**`confidence` is a raw model output, not a calibrated probability.** No
reliability diagram has been produced, no ECE has been measured, and nothing has
been fitted against observed correctness. Observed behaviour is a flat `0.90`
across repetitions, and `1.0` on an earlier run.

So `0.90` must **not** be described, in the console or the report, as "90%
likely to be correct". The manifest's `confidence_threshold` is therefore a
**floor that blocks obviously unconfident output**, not a probabilistic decision
boundary — and the gate's actual strength comes from rule 8, which does not read
the confidence number at all.

Calibration is future work. The Laya temperature refit (`ROADMAP.md` P7, §2.1)
is where ECE gets measured before and after, and that is the first point at
which a confidence number may be reported as a probability.

#### Current scope

`SUPPORTED_FAULT_CLASSES` is `{F06}` and `PERMITTED_REPAIR` is
`{F06: rollback_config}`. Every other catalogue class is a legitimate thing for
the model to **say** and an illegitimate thing to act on, so a correct
non-`F06` diagnosis is accepted as output and rejected as authority. Both
constants widen one fault class at a time, in P5, each with its own rejection
tests.

---

## 7. The onboarding manifest

`kavach.yaml` lives in the target project's repo and is the contract. Values below are the real ones for `Simple_RAG-Pipeline`.

```yaml
apiVersion: kavach/v1

project:
  name: simple-rag
  compose_file: ./docker-compose.yml
  compose_project: target_rag-app      # the ownership key, §6.3
  git:
    base_branch: modernize-stack       # NOT main — this is where the code lives
    ops_branch: kavach/ops
    push: false                        # Kavach never pushes. Not configurable to true.

services:
  backend:
    health: http://backend:8000/healthz
    role: application
  db:
    health: tcp://db:5432
    role: vector_store
  ollama:
    health: http://ollama:11434/api/tags
    role: model_server
  frontend:
    health: http://frontend:3000/
    role: ui
  toxiproxy:
    health: http://toxiproxy:8474/version
    role: fault_injection

llm_paths:                             # PRD §6.3 — one Ollama, two paths
  primary: http://toxiproxy:21434      # faulted by F01/F02
  backup:  http://toxiproxy:21435      # never faulted
  control_plane: http://ollama:11434   # Kavach's own calls, direct

# SLO contracts are PromQL EXPRESSIONS, evaluated by the detection engine.
# These are the metrics the target actually exposes (§4.1). No invented
# metric names, no fake `quantile` labels on a histogram.
slo:
  - name: chat_latency_p95
    expression: |
      histogram_quantile(0.95,
        sum by (le) (rate(http_request_duration_seconds_bucket{handler="/v1/chat"}[2m])))
    comparator: "<"
    threshold: 2.0
    window_s: 120

  - name: chat_error_ratio
    expression: |
      sum(rate(http_requests_total{handler="/v1/chat",status=~"5.."}[2m]))
        / clamp_min(sum(rate(http_requests_total{handler="/v1/chat"}[2m])), 1e-9)
    comparator: "<"
    threshold: 0.01
    window_s: 120

  - name: llm_error_ratio                      # F01
    expression: |
      sum(rate(ragapp_llm_requests_total{outcome="error"}[1m]))
        / clamp_min(sum(rate(ragapp_llm_requests_total[1m])), 1e-9)
    comparator: "<"
    threshold: 0.20
    window_s: 60

  - name: retrieval_similarity_p50             # F06
    expression: |
      histogram_quantile(0.50,
        sum by (le) (rate(ragapp_retrieval_top_similarity_bucket[5m])))
    comparator: ">="
    threshold: 0.45
    window_s: 300

  - name: tokens_per_request                   # F09
    expression: |
      sum(rate(ragapp_llm_tokens_total[5m]))
        / clamp_min(sum(rate(ragapp_llm_requests_total[5m])), 1e-9)
    comparator: "<"
    threshold: 1200
    window_s: 300

  - name: fast_eval_pass_rate                  # F06, F07 — emitted by Kavach
    expression: kavach_fast_eval_pass_rate{project="simple-rag"}
    comparator: ">="
    threshold: 0.85
    window_s: 300

verification:
  fast:                                # FR-07 — the live recovery probe
    # The case set lives in KAVACH, not here (PRD §13): it must be
    # deterministic, local, and independent of the target's RAGAS harness.
    # This key names it; it is not a path inside the target repo.
    set: kavach/verification/fast_set.yaml   # EXACTLY 3
    max_duration_s: 120                # serial when verifying; detection at once (ADR 0026)
  full:                                # FR-07a — research only, never in the loop
    runner: evaluation/evaluate.py     # the target's 40-case RAGAS harness
    schedule_s: 0                      # 0 = on demand only

versioned_paths:
  prompts: ./prompts                   # PRD §5.2 addition 6
  config: ./kavach/config.yaml

allowed_actions:        # default is EMPTY. Nothing here, nothing executes.
  - switch_llm_endpoint
  - restart_container
  - raise_memory_limit
  - rollback_prompt
  - rollback_config

denied_mutations:       # FR-30. Not overridable by allowed_actions.
  - embed_model_change
  - data_delete
  - database_drop
  - scale_to_zero
  - migration

mode: SIMULATION        # SIMULATION | APPROVAL | AUTONOMOUS
                        # Omitting this key means SIMULATION. PRD §5.4.
confidence_threshold: 0.75
```

### 7.1 What Kavach adds to the target

The complete, closed list is `PRD.md` §5.2. Restated here as the interfaces the architecture depends on:

| Addition | Interface it creates |
|---|---|
| OTel SDK + instrumentation | The spans and metrics in §4.1 |
| `GET /healthz` | Verification probe 1; preflight health check. Checks Postgres and Ollama, not just liveness |
| Config interface | §7.2 below |
| Token usage capture | `ragapp_llm_tokens_total` |
| `prompts/*.txt`, loaded per request | `rollback_prompt` without a container rebuild |
| `CHAOS_ENABLED`, default `false` | Removes 10–150ms of random noise from every latency baseline |
| Toxiproxy, two listeners | `F01`/`F02` injection, scoped to the primary path |
| Compose healthchecks | Preflight; `F03` detection |

### 7.2 The target's config interface

The narrowest possible control surface. One module in the target, no reasoning, no orchestration — it reads and writes a whitelist of runtime values.

```
GET  /v1/admin/config   → current values + config_hash   (pre-state witness)
PUT  /v1/admin/config   → set whitelisted keys
```

| Key | Serves | Settable |
|---|---|---|
| `llm_base_url` | `switch_llm_endpoint` (`F01`, `F02`) | yes |
| `llm_model` | `rollback_config` (`F08`) | yes |
| `rerank_threshold` | `rollback_config` (`F06`) | yes |
| `max_tokens` | `F09` clamp | yes |
| `chaos_enabled` | injection control | yes |
| **`embed_model`** | — | **NO. Permanently denied** (`FR-30`) |
| `db_*` | — | **NO** |

Authentication is a shared token in `KAVACH_ADMIN_TOKEN`. The route is unauthenticated-by-default-impossible: absent the token, it returns 401 and changes nothing.

**`embed_model` is the important exclusion.** The target's `backend/db.py` infers vector dimension from the embed-model name and runs `DROP TABLE document_chunks CASCADE` on mismatch. An `EMBED_MODEL` change therefore destroys the corpus. It is denied at the config interface *and* on Kavach's deny-list (§6.1 step 2) — two independent barriers, because one typo should not be able to delete the data the whole application exists to serve.

### 7.3 Manifest keys added since P8 (2026-12)

All optional. A manifest that omits them behaves exactly as before.

| Key | What it does | Record |
|---|---|---|
| `evidence:` | Per-target evidence frame: `application_service` (must be a declared service), `application_note`, `retrieval`, `metrics` (name → healthy expectation), `config_keys` (at most six), `fast_case_expected`, `fast_case_note`, `health_expected`, `log_container`. Absent → simple-rag's frame, byte for byte | ADR 0038 |
| `source_files:` | Plain relative paths, inside the target folder, of the source files the model may be shown excerpts from. Read-only; nothing outside the list is read | ADR 0041 §3 |
| `restartable_containers:` | Container names `restart_container` may act on. Read when the plan is built, so removing a name stops an old runbook at once | ADR 0042 |

The fast set a target uses is named by `verification.fast.set`; a set may
declare its own `sources_marker` (default `**sources:**`).

---

## 8. Fault injection harness

Lives outside the control plane so it can never leak into production code paths.

```
make inject FAULT=F01              # single injection against the onboarded target
make scenario NAME=demo-full       # scripted sequence for the review
make bench                         # 7 × 5 reps = 35, emits the metrics table
```

**Seven injectors for eight classes.** There is no `F04` (`PRD.md` §6.1), and `F03`'s injector is deferred (`PRD.md` §6.4).

| ID | Injector mechanism | Revert |
|---|---|---|
| `F01` | Toxiproxy `down` toxic on **listener A only** | Remove the toxic |
| `F02` | Toxiproxy `latency` toxic on **listener A only** | Remove the toxic |
| `F03` | **Deferred — no injector in v1** (`PRD.md` §6.4) | — |
| `F05` | Open and hold 10 Postgres connections, exhausting `SimpleConnectionPool(1, 10)` | Close the holder connections |
| `F06` | Raise `rerank_threshold` via the config interface (§7.2) | Restore the prior threshold |
| `F07` | Commit a degraded prompt to `prompts/answer.txt` on an incident branch | `git checkout` the prior blob |
| `F08` | Set `llm_model` to a nonexistent model via the config interface | Restore the prior value |
| `F09` | Commit a prompt that triples output length | `git checkout` the prior blob |

Each injector exposes `inject()`, `revert()` and `is_active()`, and `revert()` runs in the test teardown regardless of outcome so a failed run never leaves the stack broken.

**`F06` is the first vertical slice** (`ROADMAP.md` P2, with the LLM RCA layer in P3) because it works against the target as it stands, with no new infrastructure, and it produces the silent HTTP-200-with-no-useful-answer failure that `PRD.md` §2 is built on. Its repair is a config rollback, not an index rebuild; the target has no vector index, and inventing one would be building a feature in order to have something to fix. Index snapshot and rebuild are recorded as future scope (`PRD.md` §6.2).

**`F03` is deferred, and the reason is a design constraint, not laziness.** The target's compose sets `restart: always` on `backend`, so Docker restarts a killed container within seconds and wins the race against a 15s detection tick. Removing `restart: always` would make `F03` injectable by *weakening the target's existing resilience to manufacture a failure* — which is forbidden. The honest version is a memory limit low enough that the process OOMs again on every boot, producing a genuine crash-loop Docker cannot resolve; that is empirical work and is not scheduled. See `PRD.md` §6.4. **Do not write a placeholder `F03` injector.**

---

## 9. External services

| Service | Required? | Fallback |
|---|---|---|
| Ollama (local, the target's) | Yes, default | Any OpenAI-compatible endpoint via `KAVACH_LLM_BASE_URL` |
| Hosted LLM API | No | — |
| Docker daemon | Yes | None. Hard dependency |
| Git | Yes, for the target repo | None. Preflight blocks without it |
| Hosted telemetry SaaS | **No** | The target's Traceway **cloud** export stays env-gated and disabled. A **self-hosted** Traceway is accepted as an additional OTLP exporter (`ADR 0024`); it adds no network egress and no third-party dependency |
| Cloud embedding API | **No** | `PL-02`. The target's RAGAS evaluator needs `GEMINI_API_KEY` and is therefore not in any v1 path; the research evaluator must offer a local scoring option |

No third-party SaaS. No network egress required. This is deliberate: it makes the demo work on conference wifi and it keeps the project reviewable offline.

---

## 10. Deployment

Two compose projects, two networks, bridged where telemetry, the docker socket, and the shared Ollama cross.

```bash
make target-up   # the SUM: Simple_RAG-Pipeline, from its own repo
make up          # control plane: api, console, postgres+pgvector,
                 #                prometheus, otel-collector
                 # NOTE: no Ollama here, and no second Prometheus (§2.4).
                 # Redis joins this list in P4 — see §5.
make onboard     # preflight + baseline capture against the target
make demo        # scripted injection sequence
```

**`make up` is the one API.** It builds and publishes the control-plane API on
`API_PORT` (8080). `make dev-api` is a hot-reload copy of the *same* app and
runs on `DEV_API_PORT` (8081) — deliberately not 8080, because Docker Desktop on
Windows does not exclusively reserve a published port: a local uvicorn binds
8080 alongside the container without any error and silently shadows it for
`127.0.0.1` traffic while `localhost` still resolves to the container. Two
different builds answering one port, no warning. A separate port makes the
distinction visible instead.

**Compose is invoked with `--env-file .env`, and that flag is load-bearing.**
Compose reads `.env` from the *compose file's* directory, so the repo-root
`.env` was inert and every `${VAR}` silently fell back to its default — which
looked correct only because every variable had one. `make setup` creates `.env`
from `.env.example`, and never overwrites an existing one.

**The container cannot derive the repository root.** The package sits at
`/app/kavach` with no repository above it, so compose sets `KAVACH_KAVACH_ROOT=/app`
and mounts `harness/baselines` read-only. The target is reached through
`host.docker.internal`, because `localhost` inside the control-plane container
is the control plane.

The control plane mounts the docker socket read-write — this is the executor's only route to the target, and it is the single most dangerous privilege in the system. It is why project ownership (§6.3) and the deny-list run before the allow-list in `permit()`, and why `SIMULATION` is the default mode for every project (`PRD.md` §5.4).

**Platform note (`PL-03`).** The demo machine is Windows 11 with Docker Desktop. Docker socket semantics, `host.docker.internal` resolution, and the target's unconditional `deploy.resources.reservations.devices` nvidia block all behave differently there than on Linux. Phase 0 validates the socket mount and container control on the actual demo machine; this is not deferred to the phase that first needs it.

---

## 11. Scalability notes

Not needed for v1, recorded so the design does not foreclose it.

- **Multiple projects:** the graph is per-incident and stateless between runs; LangGraph's Postgres checkpointer already supports concurrent runs. Scaling means more workers, not more code. The writer lock is per-project, so projects never block each other.
- **Kubernetes:** `RuntimeAdapter` is the seam. A `K8sAdapter` implements the same `restart`, `get_state`, `set_limit` methods against the API server, and `safety/ownership.py` gains a namespace/label check alongside the compose-project check. No change to the graph, safety engine or console. This is **out of scope for v1** (`PRD.md` §11), and the target's existing `k8s/` manifests are not a head start on it — they are unused.
- **Telemetry volume:** plain Postgres with BRIN on `ts` and a 7-day delete job. If this is ever *measured* as a bottleneck, TimescaleDB hypertables are a drop-in for the two telemetry tables, then ClickHouse. Not before it is measured (§2.2).
- **LLM throughput:** RCA runs once per incident, not per request. Even a slow local model is fine. If it is not, the structured-output classification task fits a much smaller model.
- **The learning layer:** pgvector with an HNSW index handles hundreds of thousands of incidents on one node. This will never be the limit for this project.

---

## 12. Observing Kavach itself

The control plane is instrumented with the same OTel SDK it consumes from, and exports to the same collector. If the healing platform is the thing that breaks, it should be visible. This also gives the demo a nice property: the console can show Kavach's own health next to the project's.

---

## 13. Git isolation model

**Both repositories use a `kavach/ops` branch, for different reasons.**

| Repo | `main` | `kavach/ops` |
|---|---|---|
| **Target** (`Simple_RAG-Pipeline`) | Never modified. `FR-05` | Every Kavach-authored change to the target. Branched from `modernize-stack` |
| **Kavach** (this repo) | Holds accepted, reviewed work only | Active development lands here first |

The rest of this section is about the target, where the rule is a *safety* property. In Kavach's own repo it is a *review* convention: work is committed to `kavach/ops` and `main` moves only when the work is accepted. An earlier session committed Kavach work straight to `main` because this section described `kavach/ops` as a target-only concept; that is why it is stated explicitly here.

`FR-05` in one diagram. The target is a repository with two remotes, one of which belongs to a teammate, so "never push" is a safety property and not a style preference.

```
origin  → SwarajShedge27/Simple_RAG-Pipeline   ← a teammate's repo. NEVER pushed to.
fork    → NotArsal/Simple_RAG-Pipeline         ← the owner's fork.  NEVER pushed to.

main                      ← NEVER modified, NEVER checked out for a write
  │
  └── modernize-stack     ← the base branch. The working code lives here.
        │                    Kavach reads it. Kavach never commits to it.
        │
        └── kavach/ops    ← created by Kavach, from modernize-stack.
              │              Every Kavach-authored change lands here.
              │
              └── kavach/incident/{incident_id}
                             ← only when an incident needs an isolated
                               sequence of commits. Derived from kavach/ops,
                               never from main or modernize-stack.
```

Rules, enforced in `executor/adapters/git.py` and tested with deny cases:

| Rule | Enforcement |
|---|---|
| Never modify `main` | The adapter refuses any write when `HEAD` resolves to `main` |
| Never modify the user's working branch | Kavach checks out `kavach/ops`; it never commits to whatever branch it found |
| `kavach/ops` branches from `base_branch` (`modernize-stack`) | Created at onboarding, recorded in `projects.base_branch` |
| **Never push to any remote** | No `git push` code path exists. `kavach.yaml`'s `git.push: false` is documentation of a property, not a toggle |
| Never `commit --amend`, never force-push, never rewrite history | The audit trail and the undo stack both depend on commits being append-only |
| Never commit a secret | `.env`-shaped paths are refused; the target's `.gitignore` already excludes `.env*` and no `.env` is tracked |
| Capture pre-state before every mutation | The blob SHA of every file about to change is the `pre_state_witness` (§6.0) |
| Incident branches only when needed | Default is a commit on `kavach/ops`. An incident branch is for multi-commit sequences that may need unwinding as a unit |

**Preflight verifies before enabling:** the repo exists, the worktree is clean, `base_branch` exists, `kavach/ops` can be created from it, and `HEAD` is not `main`.
# DESIGN_SYSTEM.md — Kavach Console

> Visual rules for `apps/console/`. Every screen an AI agent generates **for the
> Kavach console** must obey this file, so the console reads as one instrument
> rather than a folder of pages.

---

## 0. Jurisdiction — what this document governs

**This document governs `apps/console/` and nothing else.**

| In scope | Out of scope |
|---|---|
| `apps/console/` — the Kavach operations console, Next.js 15 / Tailwind v4 / shadcn/ui | **The system under management's frontend.** `Simple_RAG-Pipeline`, the first reference workload, ships its own Next.js 14 / Tailwind 3 / lucide-react chat UI (`PRD.md` §5.1). It is an independent application with its own conventions |

**The console is a Kavach surface, not a RAG surface.** It renders incidents, evidence, diagnoses, actions and verification — the generic vocabulary of `ARCHITECTURE.md` §1.3. Where it currently shows workload-specific rows (`threshold`, `corpus`, a "grounded" case result), that is the first adapter's vocabulary leaking into a generic view, and it is recorded as debt in §1.4. Do not add more of it: a second workload must not require a second console.

Do not restyle, retokenise, or "bring into line" the target's UI. It is not a Kavach surface, it is the application Kavach is watching, and changing it is outside the eleven permitted target additions (`PRD.md` §5.2). `AGENTS.md` § Target boundary rule 11 says the same thing from the other direction.

One consequence worth stating because it looks like an inconsistency otherwise: the console is Next.js **15** with Tailwind **v4**, while the target is Next.js **14** with Tailwind **3**. That is two separate applications on two separate version tracks, not a migration anyone forgot to finish.

`docs/DESIGN-cursor.md` is **visual reference material only** and carries no authority. Where it disagrees with this file, this file wins.

---

## 1. Brand direction

**What this product is:** an instrument panel for a machine that is allowed to change your production system without asking. The person looking at it is deciding whether to trust it.

**The emotional job is therefore not "sleek AI product." It is trust under uncertainty.** Every design decision below serves one of three questions the user is silently asking:

1. What is happening right now?
2. How sure is the system, and on what evidence?
3. What is it about to do to me, and can it be undone?

**Direction:** a dark, dense, high-signal console in the lineage of a developer tool — deep blue-black ground, restrained surfaces, type-led hierarchy, and colour used as *data* rather than decoration. The reference point is a code editor's chrome, not a marketing dashboard.

**The one bold thing:** the **Loop Ring**. A single cyan→indigo gradient ring that sits on the active incident and advances through the seven loop stages. It is the only gradient in the product and the only non-user-triggered motion. Everything else is flat, quiet, and gets out of its way. If you are tempted to add a second gradient, a second animated element, or a glow on a card — don't. That is the accessory to remove before leaving the house.

### 1.1 Rules that follow from the direction

- **Colour is data.** Hue means risk tier or incident state, and nothing else. There is no "brand accent" applied to arbitrary elements.
- **Density over whitespace.** This is an operator's screen. A reviewer should be able to see an entire incident — evidence, diagnosis, plan, risk, verification — without scrolling.
- **Monospace is functional, not stylistic.** It is used only for machine-generated strings: trace IDs, container names, log lines, metric values, diffs, action names. Never for labels or headings. A monospace label would be costume; a monospace trace ID is legibility. The one exception is ASCII art, under the conditions in §7.12.
- **No decorative cards.** A bordered surface means "this is a discrete object with its own state." If the content has no state, it does not get a border.

---

## 2. Colour tokens

Dark is the primary theme and must be correct first. Light theme is a secondary obligation, not a design driver.

### 2.1 Base palette

```css
:root[data-theme="dark"] {
  /* Ground — blue-black, not neutral grey. Hue keeps the signal colours readable. */
  --k-bg:            #0A0E16;   /* page */
  --k-surface:       #121A26;   /* panels, cards */
  --k-surface-raised:#1B2634;   /* popovers, modals, hovered rows */
  --k-surface-sunken:#070A11;   /* log streams, code, diffs */

  /* Structure */
  --k-border:        #27364A;   /* default divider */
  --k-border-strong: #3A4C66;   /* focused / active object */
  --k-border-subtle: #1A2434;   /* internal rules inside a panel */

  /* Type */
  --k-text:          #E8EFF9;   /* primary */
  --k-text-muted:    #8FA3BF;   /* secondary, labels */
  --k-text-faint:    #5A6B85;   /* timestamps, disabled, placeholder */
  --k-text-inverse:  #0A0E16;   /* on filled signal surfaces */
}
```

### 2.2 Signal palette — risk

Risk is the user's primary anxiety. It gets the clearest, most separable hues.

```css
  --k-risk-low:      #3DD68C;   /* auto-executable */
  --k-risk-low-bg:   #0E2A1E;
  --k-risk-med:      #F2B33D;   /* sandbox / approval */
  --k-risk-med-bg:   #2E2412;
  --k-risk-high:     #F2605C;   /* human only */
  --k-risk-high-bg:  #2E1618;
  --k-risk-denied:   #8FA3BF;   /* blocked by allow-list or breaker */
  --k-risk-denied-bg:#1B2634;
```

### 2.3 Signal palette — incident state

Deliberately a different hue family from risk, so a user never confuses "this is dangerous" with "this is in progress."

```css
  --k-state-detected:  #4CB8F5;  /* breach raised */
  --k-state-collecting:#4CB8F5;
  --k-state-diagnosing:#9B8CFA;  /* the LLM is reasoning */
  --k-state-awaiting:  #F2B33D;  /* blocked on a human */
  --k-state-healing:   #22D3EE;  /* executing */
  --k-state-verifying: #7C7CF5;  /* probing */
  --k-state-resolved:  #3DD68C;
  --k-state-rolledback:#F58A47;  /* distinct from both resolved and escalated */
  --k-state-escalated: #F2605C;
```

`APPROVED` (ADR 0025 follow-up) takes no signal hue. It renders in `--k-text-muted` with a chevron, because that row is finished and its fix runs as another incident. Signal colours are for live state.

### 2.4 The one gradient

```css
  --k-loop-gradient: linear-gradient(135deg, #22D3EE 0%, #7C7CF5 100%);
```

Permitted uses, exhaustively: the Loop Ring stroke, the primary action button fill, and the 2px top border of the active incident panel. Nowhere else. Not on text, not on card backgrounds, not on the logo.

### 2.5 Confidence

Confidence is **never** encoded as a hue — a red "low confidence" would collide with high risk. It is a 5-segment bar in `--k-text-muted`, filled in `--k-text`, with the numeric value always shown beside it.

```css
  --k-confidence-track: #27364A;
  --k-confidence-fill:  #E8EFF9;
```

### 2.6 Light theme

Same token names, remapped. Do not invent new tokens for light.

```css
:root[data-theme="light"] {
  --k-bg: #FBFCFE;  --k-surface: #FFFFFF;  --k-surface-raised: #F4F7FB;
  --k-surface-sunken: #EEF2F8;
  --k-border: #DCE4EF;  --k-border-strong: #B4C2D6;  --k-border-subtle: #EBF0F7;
  --k-text: #0F1826;  --k-text-muted: #51627B;  --k-text-faint: #8295AF;
  --k-risk-low: #10915C;  --k-risk-med: #A86E06;  --k-risk-high: #C53831;
  /* state colours darken by the same amount; keep ≥4.5:1 on --k-surface */
}
```

---

## 3. Typography

**Geist Sans** for the interface, **JetBrains Mono** for machine strings. Two families, clearly distinct in form and in role, so the distinction carries information.

Geist is chosen over the reflexive Inter because its slightly narrower, more geometric forms hold up in dense tabular layouts and it pairs cleanly with a mono at the same optical size — which matters here, because sans and mono sit side by side on nearly every row.

```css
  --k-font-sans: "Geist", ui-sans-serif, system-ui, sans-serif;
  --k-font-mono: "JetBrains Mono", ui-monospace, "SF Mono", monospace;
```

### 3.1 Scale

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `--k-text-display` | 32 / 38 | 600 | Page title, one per screen |
| `--k-text-h1` | 24 / 32 | 600 | Section heading |
| `--k-text-h2` | 18 / 26 | 600 | Panel heading |
| `--k-text-h3` | 15 / 22 | 600 | Sub-panel, card title |
| `--k-text-body` | 14 / 22 | 400 | Default |
| `--k-text-sm` | 13 / 20 | 400 | Secondary, metadata |
| `--k-text-xs` | 12 / 18 | 500 | Badges, chips, table headers |
| `--k-mono-body` | 13 / 20 | 400 | Log lines, diffs, evidence payloads |
| `--k-mono-sm` | 12 / 18 | 400 | Trace IDs, container names, inline values |
| `--k-mono-metric` | 20 / 26 | 500 | Metric readouts, MTTD/MTTR values |

### 3.2 Typographic rules

- Measure: body prose capped at 72ch. Evidence and log panes are exempt and scroll horizontally.
- **Sentence case everywhere.** No ALL-CAPS labels, including table headers and badges. Use weight and `--k-text-muted` for de-emphasis instead.
- **No accented single words.** Do not colour or bold one word inside a heading for emphasis.
- Numbers in tables and metric readouts use `font-variant-numeric: tabular-nums`. A metric that jitters its own column width is a defect.
- Do not add a label above content that already explains itself. "Diagnosis" above a diagnosis is noise; the content's position in the loop already says what it is.

---

## 4. Spacing

4px base. Use the scale; nothing between the steps.

```css
  --k-space-1: 4px;    --k-space-2: 8px;    --k-space-3: 12px;
  --k-space-4: 16px;   --k-space-5: 24px;   --k-space-6: 32px;
  --k-space-7: 48px;   --k-space-8: 64px;
```

**Conventions:** 12px inside a chip or badge · 16px inside a card · 24px between cards · 32px between sections · 48px page gutter on desktop, 16px on mobile.

---

## 5. Radius, borders, elevation

```css
  --k-radius-sm:  4px;   /* badges, chips, inputs */
  --k-radius-md:  8px;   /* buttons, cards */
  --k-radius-lg:  12px;  /* panels, modals */
  --k-radius-full: 9999px; /* status pills, the Loop Ring */
```

**Radius encodes hierarchy.** Do not apply one radius to everything — that uniformity is exactly what makes a generated interface read as generated. Small interactive atoms get `sm`, containers get `md`, top-level surfaces get `lg`.

**Elevation on dark is carried by surface value and border, not by shadow.** Shadows barely read on `#0A0E16` and look like smudge.

| Level | Treatment |
|---|---|
| 0 — flat | `--k-surface`, no border |
| 1 — object | `--k-surface` + 1px `--k-border` |
| 2 — active object | `--k-surface` + 1px `--k-border-strong` |
| 3 — overlay | `--k-surface-raised` + 1px `--k-border-strong` + `0 16px 48px rgba(0,0,0,.6)` |

Overlays are the only place a shadow appears.

---

## 6. Layout

Three zones. The proportions are fixed because the operator's eye path is fixed: *where → what → why*.

```
┌────┬──────────────────────────────────┬─────────────────────────┐
│    │  Incident stream                 │  Inspector              │
│ 64 │  ────────────────────────────    │  ─────────────────────  │
│ px │  ◐ F01 primary endpoint outage   │  Evidence   (12)        │
│    │    backend · healing · 00:46     │   ▸ span 3f2a…  err 503 │
│ r  │  ────────────────────────────    │   ▸ logs backend · 14   │
│ a  │  ✓ F07 prompt regression         │   ▸ cfg rerank 0.35→0.9 │
│ i  │    backend · resolved · 2m14s    │                         │
│ l  │  ────────────────────────────    │  Diagnosis              │
│    │  ⚠ F06 retrieval collapse        │   retrieval_collapse    │
│ ◆  │    backend · awaiting approval   │   confidence 0.91       │
│    │                                  │                         │
│    │                                  │  Plan                   │
│    │                                  │   rollback_config [Med] │
│    │                                  │   undo: rerank → 0.35   │
│    │                                  │                         │
│    │                                  │  Verification           │
│    │                                  │   ✓ health ✓ slo ○ fast │
└────┴──────────────────────────────────┴─────────────────────────┘
  rail        flexible, min 480px            380px fixed
```

The inspector above shows the selected `F06` incident — MEDIUM risk, hence *awaiting approval*. Service names (`backend`) and action names (`rollback_config`, `switch_llm_endpoint`) are the real ones from `PRD.md` §6 and `ARCHITECTURE.md` §6.2; the third verification probe is labelled **fast**, not *eval*, because the live loop runs fast verification and never the full evaluator (`FR-07` vs `FR-07a`).

- **Left rail (64px):** projects and navigation, icons only, tooltip on hover. The mode indicator (`SIMULATION` / `APPROVAL` / `AUTONOMOUS`) lives at the bottom of the rail and is visible on every screen — this satisfies `UX-01` and it must never scroll away.
- **Pages (ADR 0029):** Operations, History, Logs, Metrics, Traces, and Onboarding and preflight, in that order on the rail. Operations is the three-zone layout below. The other pages share one frame (`components/ui/Page.tsx`): the rail, a title, one sentence on what the page answers, then sections.
- **Centre:** the incident stream, newest first, live. Rows are full-width and left-aligned. Left alignment, not centred, because the eye scans a vertical column of status glyphs.
- **Right inspector (380px fixed):** the selected incident's detail, in loop order: evidence → diagnosis → plan → risk → verification → audit. The order never changes, because the operator learns the position.

### 6.1 Breakpoints

```css
  --k-bp-sm: 640px;   --k-bp-md: 1024px;   --k-bp-lg: 1280px;   --k-bp-xl: 1600px;
```

- `< 640`: single column, inspector becomes a full-screen sheet. Rail becomes a bottom bar.
- `640–1024`: rail + stream, inspector as an overlay drawer.
- `1024–1280`: all three, inspector narrows to 320px.
- `≥ 1280`: the layout above.
- `≥ 1600`: stream and inspector both grow; the rail does not.

**Projector constraint (`UX-06`):** the layout must stay legible at 1280×720. Test the demo screens at that size specifically — a review room projector is the real target device.

---

## 7. Components

### 7.1 Loop Ring

The product's signature element. A circular progress ring, `--k-radius-full`, 3px stroke in `--k-loop-gradient`, with seven tick positions: collect · diagnose · plan · gate · execute · verify · learn.

- Advances to a stage only when that stage genuinely starts. It never animates ahead of real state.
- A slow, continuous rotation of the gradient *only* while a stage is in flight. Still when idle.
- Sizes: 20px inline in a stream row, 96px in the inspector header.
- On `prefers-reduced-motion`, the rotation stops; stage advancement still renders as discrete steps.
- **This is the only non-user-triggered motion in the product.**

### 7.2 Risk badge

`--k-radius-sm`, 12px horizontal padding, `--k-text-xs`, text in the tier colour on the tier's `-bg`, 1px border in the tier colour at 30% alpha. **Always carries an icon** — shield (low), shield-alert (medium), shield-x (high), ban (denied). Sentence case: "Low", not "LOW".

### 7.3 Incident row

Height 64px. Grid: `[20px ring] [1fr title+meta] [auto state pill] [auto duration]`.
Title is the fault class ID and name in sans; the service name and timestamps in `--k-mono-sm`, `--k-text-faint`. Hovered row lifts to `--k-surface-raised`; selected row gets `--k-border-strong` and a 2px left bar in its state colour.

### 7.4 Evidence item

Collapsed: a one-line summary with a kind icon and a mono source reference.
Expanded: the payload in `--k-surface-sunken` with `--k-mono-body`, horizontally scrollable, never wrapped.
**Every evidence item carries a stable `evidence_id` shown in mono.** Diagnosis citations link to these IDs — that link is the whole trust mechanism, so it must be visible, not implied.

### 7.5 Diagnosis card

Fault class as `--k-text-h3`. Confidence bar plus numeric value immediately beside it. Beneath, the cited evidence IDs as clickable mono chips. Beneath that, a collapsed "Ruled out" list showing rejected alternatives and the reason each was rejected.

An `INSUFFICIENT_EVIDENCE` result is **not** an error state. It renders in `--k-text-muted` with a neutral icon and the text "Not enough evidence to diagnose." Styling it as a failure would train the user to distrust the system's honesty, which is the one behaviour we most want to encourage.

### 7.6 Action plan

Action name in mono. Params as a key/value grid. The inverse action shown directly beneath, prefixed `undo:`, in `--k-text-muted` mono. The inverse is never hidden behind a disclosure — the user's question is "can this be undone", and the answer must be on screen.

### 7.7 Approval dialog

Overlay, elevation 3, max-width 640px. Order is fixed: diagnosis → proposed diff → sandbox verification result → risk rationale → inverse action → controls.
**The approve button is disabled until the diff region has been scrolled to its end.** Approving unread is the failure mode this product exists to prevent.
Reject requires a reason; the reason feeds the knowledge base.

### 7.8 Verification strip

Three probes in a row: health · SLO window · fast quality. Each is a pill with an icon — pending (hollow circle), passed (check), failed (cross). All three must be visibly present even before they run, so a missing probe is obvious.

The third probe is labelled **fast quality**, not "eval". The live loop runs fast verification — 3 deterministic cases (`FR-07`) — and never the full research evaluator (`FR-07a`), which cannot fit the `PF-04` budget. Labelling it "eval" would imply the console is showing a 40-case run that it is not.

### 7.9 Mode switch

A segmented control, three options. The active segment is filled; `AUTONOMOUS` is the only one that uses `--k-loop-gradient` as its fill. Switching *into* `AUTONOMOUS` opens a confirmation listing exactly which actions become auto-executable for this project. Switching out is immediate and needs no confirmation.

### 7.10 Audit entry

A dense table row, mono throughout. Columns: timestamp · actor · event · risk · verdict · outcome.
The hash-chain link renders as a small chain icon; a broken chain renders in `--k-risk-high` with the text "Chain broken". There is no edit control anywhere on this view — the absence is the point.

### 7.11 Metric readout

`--k-mono-metric` value, `--k-text-xs` muted label beneath, optional 48px sparkline. Used for MTTD, MTTR, auto-resolution rate. No card border — these are readings, not objects.

### 7.12 ASCII art

Permitted in two forms and nowhere else. Added by `docs/decisions/0027`. Nothing in this section relaxes §2.4 (one gradient), §9 (the Loop Ring is the only motion) or §11.

**Source.** Pieces come from the `ascii-magic-art` library (MIT, `https://www.ascii-magic.com/ascii`). A piece is **copied into the repo** with its licence text and source URL beside it. It is never loaded from `ascii-magic.com` at run time and never fetched by `npx` at run time: the demo must work offline (§6.1, `UX-06`), and a safety console does not run a third-party script. The photo-based pieces `ocean-sunset` and `starry-ridge` are under the Unsplash licence, not MIT, and are never copied in.

**A. Decorative, still frames.** Permitted in exactly three places:

1. the empty states ("No active incident", "No incidents"),
2. the rail brand mark,
3. the boot and connecting screen.

Rules:

- **One frame, no timer, no `requestAnimationFrame`.** Not animated, not on hover.
- **One size, `.k-ascii-art`: 8px mono on an 8px line.** The smallest type token (`--k-mono-sm`, 12/18) would make an 18-row frame 324px tall. This size is for decorative still frames only, where no character has to be read; data-bound ASCII uses `--k-mono-sm`.
- **One ink, `--k-text-muted`.** No signal hue, no gradient, no glow. The brand mark is flat ink and never takes `--k-loop-gradient` (§2.4).
- **It never carries meaning.** `aria-hidden="true"`; the sentence beside it says everything it says. An empty state keeps its sentence and its primary action (§8) and drops the art the moment real data arrives.
- **Technical and structural subjects only.** No mascots, wands, sparkles or characters (§11). This product's argument is that its reasoning is inspectable, not that it is magic.
- **Fits 1280×720 without scrolling.** The rail mark must be legible at 40×40, and where it cannot be, the rail shows the text initial instead.

**B. Data-bound.** ASCII drawn from real values. The library's stock pieces are not used for this: they carry hard-coded demo data (labels such as `payments-svc`, release numbers). A data-bound piece is our own function from the real value to a frame of text.

Rules:

- **Only values the API returned.** If there is no value, draw nothing and show the §8 empty or pending state. Never placeholder or sample numbers, in the product or in a screenshot.
- **Every plotted value is also printed as a number beside it**, as confidence already is (§2.5). A bar rounds; the number does not. State the bar's resolution where it is drawn.
- **Unknown stays visible.** A probe or stage that has not run, or is not implemented, renders as pending, never omitted. The SLO-window probe stays permanently pending (§7.8).
- **Redraws when the data changes, and does not animate between states.** A data change is state, not motion. No easing, no tween, no idle effect.
- **Monospace with `font-variant-numeric: tabular-nums`**, like every other machine value (§3.2).
- **Hue only as §2 allows:** risk tier or incident state, and only where its text label is also on screen. Otherwise `--k-text`, `--k-text-muted`.
- **`aria-hidden="true"` on the art, and an adjacent text summary** that carries the same facts (§10).

Initial set, each verified against the generated API types:

| Piece | Reads | Fields |
|---|---|---|
| Loop stages | the live events of the selected incident | `EventOut.stage`, `EventOut.status` |
| Incident durations | the incident history | `IncidentSummary.detected_at`, `IncidentSummary.resolved_at` (empty means no end time: still running, or finished without RESOLVED. Drawn as "—", never as a bar, never as complete) |
| Verification probes | the selected incident's verification | `VerificationOut.health_ok`, `quality_ok`, `cases[].passed`, `cases[].latency_s`, `total_s`, `budget_s` |
| Stage timings | the Traces page, one run | stored `EventOut.stage`, `EventOut.status`, `EventOut.at`; each stage from its first line to its last, the bar scaled to the whole run (ADR 0029) |

Anything not in this table needs to be added to it, with the field it reads, before it is built.

---

## 8. States

Every interactive element defines all of these. A component is not done until they exist.

| State | Treatment |
|---|---|
| Default | Elevation per §5 |
| Hover | Surface steps up one level. 120ms ease-out. No scale, no shadow bloom |
| Focus | 2px `--k-border-strong` ring, 2px offset. **Never removed.** Visible on dark and light |
| Active | Surface steps up; 1px inset border in the element's own signal colour |
| Disabled | 40% opacity, `cursor: not-allowed`, and a `title` explaining *why* it is disabled |
| Loading | Skeleton blocks in `--k-surface-raised`. Never a spinner for content; spinners only inside buttons |
| Empty | An invitation, not an apology. "No incidents. Kavach is watching 5 services." plus the primary next action |
| Error | What failed, in plain language, and the command or control that fixes it. No apology, no vague "something went wrong" |

### 8.1 Writing in the interface

- Active voice. A button says what happens: "Approve repair", not "Submit".
- The same verb all the way through a flow. "Approve repair" → toast "Repair approved" → audit event "approved".
- Name things as the user understands them. "Backup model", not "fallback provider adapter".
- Errors never apologise and are never vague. "Preflight failed: no health endpoint for `pgvector`. Add one under `services.pgvector.health` in kavach.yaml."
- Empty states are directions. "No projects yet. Point Kavach at a compose file to start."

---

## 9. Motion

Sparing and deliberate. Motion that answers a user action is welcome; motion that decorates is not.

```css
  --k-dur-fast: 120ms;   /* hover, focus */
  --k-dur-base: 200ms;   /* expand, collapse, drawer */
  --k-dur-slow: 400ms;   /* loop stage advance */
  --k-ease: cubic-bezier(.2,0,.2,1);
```

Permitted: hover/focus transitions, disclosure expand/collapse, drawer and overlay entry, the Loop Ring stage advance, and a single state-colour crossfade when an incident changes state.

ASCII art (§7.12) adds no motion. A decorative piece is a still frame; a data-bound piece redraws when its data changes and does not animate between states. The Loop Ring remains the only motion that is not a response to a user action.

**Forbidden:** fade-and-slide-up entrances on page sections or lists, staggered reveals, any looping animation other than the Loop Ring, parallax, animated gradients on backgrounds.

All motion respects `prefers-reduced-motion: reduce` — transitions drop to 0ms, the ring stops rotating, state changes still render.

---

## 10. Accessibility

Non-negotiable. The console is read on a projector by people who did not build it.

- **Contrast:** `--k-text` on `--k-surface` ≥ 7:1. `--k-text-muted` ≥ 4.5:1. Every signal colour on its paired `-bg` ≥ 4.5:1. Verify after any token change; do not assume.
- **Never colour alone.** Every risk tier, incident state and probe result carries an icon and a text label. A reviewer with deuteranopia must be able to distinguish LOW from HIGH, and a projector will wash out your greens regardless.
- **Keyboard:** every action reachable by keyboard. Focus order follows the loop order in the inspector. Approval dialogs trap focus and return it on close. `Esc` closes any overlay.
- **Semantics:** real `<button>`, real `<table>` for the audit log, real headings in order. The incident stream is a `<ul>` of `<li>`, not a div soup.
- **Live regions:** incident state changes announce via `aria-live="polite"`. A new HIGH-risk approval request uses `aria-live="assertive"`.
- **Targets:** 40×40px minimum for anything clickable, 44×44 on touch.
- **Zoom:** usable at 200% without horizontal page scroll. Evidence panes may scroll internally.
- **ASCII art** (§7.12) is `aria-hidden="true"` and never the only carrier of a fact: the same facts are in adjacent text, which a screen reader and a washed-out projector can both read. Its ink is `--k-text-muted`, which must meet the 4.5:1 contrast above.

---

## 10.1 Implemented in P4, and where it knowingly differs

The console implements §2–§6 as written: tokens as CSS variables and TS
constants, both themes with dark primary, the type scale, the 4px spacing
scale, radius-encodes-hierarchy, surface-and-border elevation, and the three
zones. §7 components exist except where the thing they describe does not.

| § | Difference | Why |
|---|---|---|
| 7.9 Mode switch | **None since P6.** Built as the segmented control, with the AUTONOMOUS confirmation | P4 shipped an indicator because `permit()` did not exist and the loop read no mode. Both arrived in P6, and the control with them (`ModeSwitch.tsx`) |
| 7.7 Approval dialog | Built as an **inline panel at the top of the inspector**, not an overlay. The fixed order, the scroll-to-end gate on Approve and the required reject reason are implemented. Not modal, so no focus trap | Why inline rather than an overlay was not recorded. Noted 2026-11-13 so the difference is visible |
| 7.10 Audit entry | **No audit view in the console.** The history table reads incidents, and is not called an audit view | The hash-chained log exists since P6 (`GET /v1/audit`, verified on read). A console view of it has not been built |
| 7.11 Metric readout | Built in the health zone as **Fleet**: MTTR, repair success, healed, awaiting. No sparkline, and no MTTD | The store's fleet metrics carry no MTTD. Bench MTTD lives in `harness/reports/` |
| 7.8 Verification strip | Three probes render; **the SLO-window probe is permanently pending** | Only two of the three `FR-07` probes are implemented. Hiding the third would make a two-probe verification look complete |
| 6 Layout | A **fourth** zone: health sits between the rail and the stream | The P4 brief puts system health in the left zone. The fixed widths were re-derived so the row still fits 1280px — the first attempt overflowed by 8px, which a test now guards |
| 6 Breakpoints | Below 1024 the inspector **stacks below** rather than becoming an overlay drawer | Every zone stays reachable; nothing hides behind a control that does not exist yet |

Fonts are self-hosted from npm (`geist`, `@fontsource/jetbrains-mono`) rather
than fetched from a font CDN, because the demo has to work offline and a
build-time webfont fetch is a network dependency in the build.

---

## 11. Anti-patterns

Specific things not to generate in this product. These are the tells.

- A hero section with a big gradient number and supporting stats. This is a console; there is no hero.
- Identical rounded cards with the same radius and the same soft grey shadow repeated down the page.
- ALL-CAPS tracked-out eyebrow labels above headings.
- Metadata strings joined with middle dots (`A · B · C`) used as decoration. Used as a compact service/time separator in a row is fine; used as a styling flourish is not.
- `→` appended to button and link text.
- A second gradient anywhere.
- Glassmorphism, blur backdrops, glow effects on cards.
- Emoji as status icons. Use the icon set.
- Numbered markers (`01 / 02 / 03`) on anything that is not genuinely a sequence. The loop stages *are* a sequence and may be numbered. A feature list is not.
- A monospace face on labels, headings or body copy.
- Toasts for events the user can already see on screen.
- Sparkles, wands, or any visual vocabulary that frames the AI as magic. This product's entire argument is that its reasoning is inspectable.
- ASCII art anywhere other than the §7.12 placements, or any animated ASCII.
- An ASCII chart, gauge or table that shows placeholder, sample or demo numbers, in the product or in a screenshot.
- Loading an ASCII piece from a CDN, or fetching one with `npx`, at run time.
- ASCII art whose subject is a character, a mascot or a scene. Structure and data only.
