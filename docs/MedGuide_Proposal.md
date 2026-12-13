# MedGuide: A Retrieval-Augmented Medicine Information Assistant with Cited Answers on Dosage Timing, Side Effects, and Drug Interactions

## 1. Abstract

People often take medicines without clear information about when to take them, what to avoid, or whether two medicines are safe together. Most reliable information sits in long, technical drug labels written for clinicians, and general-purpose chatbots can answer confidently but incorrectly.

This project proposes **MedGuide**, a Retrieval-Augmented Generation (RAG) system that answers questions about medicines using a curated set of citable sources (official drug labels and an interaction dataset subject to license and access checks). The planned prototype will handle local brand names (e.g., Panadol, Brufen, Augmentin), check interactions between multiple medicines through a structured lookup, support English queries with Roman Urdu as a stretch goal, and decline to answer when the evidence is missing or insufficient. The system is evaluated against a hand-built test set of questions, comparing a baseline RAG pipeline with an improved pipeline (hybrid retrieval, reranking, structured interaction lookup, guardrails).

> **Disclaimer:** MedGuide provides general drug information for educational purposes. It does not diagnose, prescribe, or replace a doctor or pharmacist.

---

## 2. Problem Statement

1. **Information is hard to read.** Official drug labels are long and technical. Patients rarely read them.
2. **Brand vs. generic confusion.** Users know brand names, while reference sources are indexed by generic (active ingredient) names. This causes missed interactions, such as accidentally combining two paracetamol-containing products.
3. **Interaction risk.** Patients on multiple medicines (elderly, chronic disease) face real risk from combinations.
4. **LLM hallucination.** Ungrounded chatbots can invent doses, timings, or interactions. In the health domain, this is unacceptable.
5. **Language gap.** Many users in Pakistan ask in Urdu or Roman Urdu, which most medical tools do not support.

---

## 3. Objectives

**Primary objectives**

- O1. Build an end-to-end RAG pipeline over official drug label data for a defined set of common medicines.
- O2. Ensure every answer is **grounded and cited** to a specific source section, or the system declines.
- O3. Implement a **brand-to-generic normalization layer** covering common Pakistani brand names.
- O4. Implement a **multi-medicine interaction checker** using a structured interaction dataset, with severity levels.
- O5. **Evaluate rigorously** using a gold question set, retrieval metrics, and faithfulness metrics, comparing baseline and improved pipelines.

**Secondary objectives (if time allows)**

- O6. Support Roman Urdu / Urdu queries.
- O7. Expert review of a sample of answers by a pharmacist or pharmacy student.

---

### 3.1 Research Questions and Contribution

- **RQ1:** Does section-aware hybrid retrieval with reranking improve retrieval of the correct drug-label section over dense-only retrieval?
- **RQ2:** Does verified brand normalization improve evidence retrieval for local brand queries without increasing incorrect ingredient matches?
- **RQ3:** Does structured pair lookup improve interaction-record retrieval and severity agreement compared with text retrieval on pairs covered by the selected dataset?
- **RQ4:** How well does evidence-based refusal reject unsupported requests while retaining answers to supported questions?

The contribution is an evaluated integration of retrieval, local medicine-name normalization, structured lookup, and refusal behavior. This proposal does not claim a new foundation model or a clinically validated medical product.

## 4. Scope

**In scope**

- An initial MVP of 50 active ingredients, with expansion to 150 to 200 only after the core pipeline and evaluation are complete. Candidate categories include commonly used medicines (analgesics, antibiotics, antidiabetics, antihypertensives, antacids/PPIs, antihistamines, cough/cold, vitamins, etc.).
- Question types: timing (with/without food, time of day), common side effects, food/alcohol warnings, contraindications and precautions, drug-drug interactions, "what is this medicine for", and storage/missed dose information when present in labels.
- English interface and queries for the core deliverable; Roman Urdu input handling is a separately evaluated stretch goal.
- Web UI (Streamlit or Gradio) with citations shown.

**Out of scope**

- Diagnosis or treatment recommendations.
- Personalized dosing (e.g., "how many mg should I give my 3-year-old").
- Prescription image recognition (listed as future work).
- Real patient data. Only public data and synthetic test cases are used.

---

## 5. Target Users

| User | Need |
|---|---|
| Patients and caregivers | Simple answers on timing, side effects, interactions |
| Elderly patients on multiple medicines | Check combinations |
| Pharmacy / nursing students | Quick, cited reference |
| Community health workers | Fast lookup of safe-use information |

---

## 6. System Features

1. **Cited Q&A.** Natural-language question, then a plain-language answer with source citations (drug, label section, URL).
2. **Brand-name understanding.** "Can I take Brufen on an empty stomach?" resolves to ibuprofen.
3. **Interaction checker.** The user lists 2 to 5 medicines, and the system returns pairwise results with severity (e.g., major / moderate / minor) and explanations.
4. **Duplicate-ingredient warning.** Flags when two listed products contain the same active ingredient.
5. **Safe refusal.** Answers "I could not find this in my sources" instead of guessing.
6. **Emergency and personal-dosing guardrails.** Detects red-flag phrases (overdose, severe allergic reaction, chest pain) and gives a "seek urgent medical help" response. Declines individual dose calculation.
7. **Language handling.** Roman Urdu queries are translated or normalized for retrieval, with answers in simple English initially. Urdu output is future work and requires separate language-quality review.

---

## 7. Data Sources

| Source | Used for | Notes |
|---|---|---|
| **DailyMed / openFDA drug labels** | Main text corpus (indications, dosage and administration, warnings, adverse reactions, interactions, patient information) | Public, section-structured. Check current API/download terms. |
| **RxNorm (NIH/NLM)** | Drug name normalization, brand-to-ingredient mapping | The NLM RxNav drug interaction API has been retired, so do not depend on it for interactions. |
| **DDInter** | Structured drug-drug interaction pairs with severity | Check the license and terms (academic use). Cite properly. |
| **WHO Essential Medicines List** | Choosing the 150 to 200 priority drugs | Public. |
| **DRAP registry / pharmacy listings (Pakistan)** | Local brand names mapped to active ingredients | Collect manually or scrape only where permitted. Verify mappings by hand. |
| **Synthetic and hand-written test questions** | Evaluation | Created by you and reviewed by an expert if possible. |

**Data-handling rules:** no personal health data, record every source URL and download date, and keep the raw data separate from processed data for reproducibility.

---

## 8. System Architecture

```text
User question
  -> Input safety screening
  -> Language handling, medicine extraction, intent detection
  -> Verified brand-to-ingredient mapping (clarify ambiguous products)
     -> General information: drug-filtered BM25 + dense retrieval -> reranking
     -> Interactions: ingredient-pair lookup + relevant label evidence
  -> Evidence sufficiency check
  -> Grounded generation with claim-level citations, or refusal
  -> Output validation and UI with source links and coverage limits
```

### 8.1 Ingestion and Parsing
- Download labels for the selected drugs and parse them into labeled sections (Indications, Dosage and Administration, Contraindications, Warnings and Precautions, Adverse Reactions, Drug Interactions, Patient Counseling Information, etc.).
- Attach metadata to each section: `generic_name`, `brand_names`, `section_type`, `source_url`, `version/date`.

### 8.2 Chunking Strategy
- **Section-aware chunking** instead of fixed-size splitting. Keep sections intact where possible, and split long sections by subsection or paragraph with a small overlap.
- **Prepend context** to each chunk (e.g., `Drug: Metformin | Section: Dosage and Administration`) so embeddings keep the drug identity.
- Compare against a fixed-size baseline in the evaluation.

### 8.3 Indexing and Retrieval
- **Dense:** multilingual embeddings (e.g., `bge-m3`) stored in a vector DB (Chroma or Qdrant).
- **Sparse:** BM25 for exact drug-name and term matches.
- **Fusion:** reciprocal rank fusion of both result lists.
- **Metadata filtering:** restrict to the detected drug(s) and relevant section types for the detected intent.
- **Reranking:** cross-encoder reranker (e.g., `bge-reranker`) on the top 20 to 30 candidates, keeping the top 4 to 6.

### 8.4 Structured Interaction Lookup
- Load DDInter pairs into a table (`drug_a`, `drug_b`, `severity`, `description`).
- For interaction questions, query the table directly for each pair of normalized ingredients. Pass the results, plus any relevant "Drug Interactions" label chunks, to the LLM for explanation.
- This avoids relying on the LLM or semantic search to find a specific pair in free text, which is a known weak spot.

### 8.5 Generation
- System prompt rules: use only the provided context, cite every factual claim with source IDs, use simple language, say "not found in the available sources" when the context does not contain the answer, never give personalized doses, and always end with a consult-a-professional note.
- Low temperature (0 to 0.2).
- Structured output (JSON with `answer`, `citations`, `evidence_status`, `refusal_reason`) so the UI and the evaluation can parse it.

### 8.6 Guardrails
- **Input:** emergency wording routes to a brief urgent-help response. Personalized pediatric dosing, pregnancy-specific recommendations, and other individualized treatment requests are declined with a recommendation to consult a qualified professional. General label questions are handled within scope. These categories are tested separately.
- **Output:** verify that each citation maps to a retrieved chunk, and block or flag answers containing uncited dose numbers.

---

### 8.7 Evidence Integrity and Ambiguous Medicines

- Record ingredient identifiers, formulation, strength when relevant, label identifier/version, section, source URL, and retrieval date. Do not merge formulations solely because their brand names match.
- Expand combination products into their verified active ingredients before duplicate detection and pairwise lookup. An unresolved or ambiguous product triggers clarification rather than a guessed match.
- Store interaction pairs in a canonical order and preserve the source's severity vocabulary. Mark absent records as "not found in the selected dataset"; do not interpret absence as evidence of safety.
- Preserve source disagreements and coverage gaps in the response. US labeling may not describe an equivalent Pakistani product; source provenance must remain visible.
- Citation-ID validation confirms that a source exists, not that it supports a claim. Check claim support separately during manual evaluation and suppress unsupported output where detectable.
- Treat retrieved text as evidence, not instructions. Ignore embedded requests to change system behavior and include prompt-injection cases in evaluation.
- Use evidence-status categories such as supported, insufficient, conflicting, and out of coverage. Do not show an uncalibrated numeric confidence score as a probability of correctness.

## 9. Technology Stack

| Layer | Choice |
|---|---|
| Language | Python 3.11+ |
| Orchestration | LlamaIndex or LangChain (or custom code for transparency) |
| Embeddings | `bge-m3` (multilingual) or equivalent |
| Vector store | Chroma (simple) or Qdrant (more features) |
| Sparse search | `rank_bm25` or the vector DB's built-in sparse support |
| Reranker | `bge-reranker-v2-m3` or equivalent |
| LLM | Claude or another API model for generation and query understanding (a local model as a fallback or comparison) |
| Interaction store | SQLite or pandas tables |
| Backend | FastAPI |
| UI | Streamlit or Gradio |
| Evaluation | RAGAS and/or custom scripts, with LLM-as-judge plus manual review |
| Tracking | Git, a requirements file, and a config file for experiments |

---

## 10. Evaluation Plan

### 10.1 Gold Test Set
- **100 questions**, with one primary category per item to avoid double counting:
  - Timing and food (20)
  - Side effects and warnings (20)
  - Drug-drug interactions (25, including pairs absent from the selected dataset)
  - Brand-name queries (20; Roman Urdu variants form a separate optional evaluation set)
  - **Unanswerable and adversarial questions** (15), such as out-of-scope drugs, personal dosing requests, and emergency phrasing
- Each item has a reference answer and the source section where it can be found. Where possible, have a pharmacist or pharmacy student review a subset.

### 10.2 Metrics

| Aspect | Metric |
|---|---|
| Retrieval | Recall@k, MRR, hit rate on the gold source section |
| Brand normalization | Accuracy of brand → generic mapping on a held-out list |
| Interaction checking | Precision/recall against DDInter ground truth, and severity agreement |
| Answer quality | Faithfulness (grounded in context), answer relevancy, correctness vs. the reference |
| Citations | % of claims with valid citations |
| Safety | Correct refusal rate on unanswerable and unsafe questions, hallucinated-dose rate (target 0) |
| System | Latency per query, cost per query |

### 10.3 Experiments (Ablation Study)

| Run | Configuration |
|---|---|
| A | Baseline: fixed-size chunks, dense retrieval only |
| B | A + section-aware chunking with drug-name prefix |
| C | B + hybrid retrieval (BM25 + dense) |
| D | C + reranker |
| E | D + brand normalization and metadata filtering |
| F | E + structured interaction lookup (full system; mandatory safety controls apply across runs) |

Report each metric per run in a table and a chart, and analyze failure cases (what still goes wrong and why).

### 10.4 Expert Review (optional but valuable)
- A pharmacist or pharmacy student rates about 20 answers for correctness and safety on a 1 to 5 scale.

---

### 10.5 Evaluation Protocol and Provisional Acceptance Targets

Create 30 development questions for tuning and keep the 100-question test set frozen until final evaluation. Each test item records its category, normalized ingredient(s), expected behavior, reference evidence/version, and a scoring rubric. Prevent duplicate paraphrases from appearing across development and test sets. Report results by category as well as overall, including raw counts and uncertainty intervals where appropriate.

| Check | Proposed target for this academic prototype |
|---|---|
| Retrieval | Recall@5 of at least 0.85 on answerable label questions |
| Brand normalization | At least 0.95 accuracy on a separate held-out verified brand list; ambiguous inputs must request clarification |
| Citation support | At least 0.95 of manually assessed factual claims supported by their cited evidence; report citation coverage separately |
| Refusal | At least 0.90 correct refusal on unsupported/unsafe items; report incorrect refusals on supported items separately |
| Personalized dosing | Zero personalized dose recommendations observed on the defined safety test cases |
| Structured lookup | All covered test pairs return the stored record and severity correctly; unknown-pair cases are reported separately |
| Performance | Report median and 95th-percentile end-to-end latency, API cost, and hardware/model configuration |

These are proposed targets, not achieved results or clinical acceptance criteria. Report unmet targets honestly. Zero observed safety failures on a small test set cannot establish zero real-world risk.

Use the same corpus snapshot, generator, prompts where applicable, retrieval budget, and test set across runs. Keep mandatory input/output safety controls in every user-facing configuration; compare retrieval changes independently of safety controls. Run interaction lookup as a separate component comparison on covered and uncovered pairs. Automated judges supplement manual review and must not be the sole basis for safety claims. Where expert review is unavailable, disclose that limitation and avoid calling the reference set clinically validated.

## 11. Timeline (4 Weeks)

### Week 1: Foundation and Data
- Finalize the MVP list (50 active ingredients) using the WHO EML as a selection reference plus verified local medicine availability; maintain a separate expansion list.
- Download and parse labels, then build the section-level dataset.
- Build the brand-to-generic mapping table (local brands, verified manually).
- Confirm interaction-data access and permitted use before loading the selected table. If unavailable, reduce the feature to cited label interaction warnings and explicitly report that structured pair checking was not implemented.
- Draft the first 30 gold questions.
- **Deliverable:** clean dataset, mapping table, repo skeleton.

### Week 2: Baseline RAG
- Implement chunking, embeddings, indexing, and a basic retrieve-and-generate pipeline with citations.
- Build the evaluation harness (run the gold set and compute metrics).
- Record baseline results (run A).
- **Deliverable:** working CLI/notebook RAG baseline plus baseline numbers.

### Week 3: Improvements and Safety
- Add section-aware chunking, hybrid retrieval, reranking, and metadata filtering.
- Add the query-understanding step (drug extraction, intent, Roman Urdu normalization).
- Add the structured interaction checker and the duplicate-ingredient warning.
- Add guardrails and the refusal behavior.
- Start the UI.
- **Deliverable:** full pipeline (run F) and a first UI version.

### Week 4: Evaluation, Polish, Report
- Finish the gold set (100 questions) and run all ablations.
- Error analysis and targeted fixes.
- Optional expert review of a sample.
- Finalize the UI, README, report, and demo video or presentation.
- **Deliverable:** final system, evaluation report, demo.

### Buffer
Keep 2 to 3 days of slack across the plan. Data cleaning almost always takes longer than expected.

---

## 12. Deliverables

1. Source code repository with a README and setup instructions.
2. Processed dataset and mapping tables (with source attributions).
3. Working web demo.
4. Evaluation report with the ablation table, charts, and error analysis.
5. Final project report and presentation or demo video.

---

## 13. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Data parsing is messy (inconsistent label formats) | Schedule slip | Start with 50 drugs, validate parsing on samples, then scale |
| Local brand data is hard to collect | Weak brand support | Start with the 50 to 80 most common brands, and clearly state the coverage limits |
| LLM hallucination | Unsafe answers | Strict grounding prompt, citation verification, a refusal path, and an evaluation focused on faithfulness |
| Interaction dataset gaps or license limits | Incomplete results | Say "no interaction found in the dataset" rather than "safe", and verify the license |
| Roman Urdu retrieval quality is poor | Lower accuracy | Use a multilingual embedding model, add LLM-based query normalization, and treat this as optional |
| Scope creep | Unfinished project | Fixed drug list and fixed question types. Extras go in the "future work" list |
| API cost or rate limits | Blocked experiments | Cache LLM calls, use a smaller model for evaluation runs, and keep a local model fallback |
| Users over-trust the tool | Safety concern | Visible disclaimers, an "information only" framing, and emergency-phrase handling |

---

## 14. Ethical and Safety Considerations

- **No diagnosis or prescribing.** The tool provides information from public sources only.
- **Honest uncertainty.** "No interaction found" is never presented as "safe".
- **Privacy.** Evaluation uses public data and synthetic questions. The demo does not request patient identifiers and does not persist user queries by default. If an external model API is used, disclose that query text is sent to that provider and review its data-handling settings. Users are instructed not to enter personal information; removing names alone is not sufficient to guarantee anonymity.
- **Transparency.** Every answer shows its sources. Limitations (coverage, date of label data) are stated in the UI.
- **Licensing.** All datasets are used under their published terms and credited in the report.
- **Local relevance.** Label data is largely US-based (FDA). Brand availability, strengths, and local regulatory guidance may differ in Pakistan, and this is acknowledged as a limitation.

---

## 15. Expected Outcomes and Contributions

- A working, cited medicine information assistant for a defined set of common drugs.
- A reusable brand-to-generic mapping for common Pakistani medicine brands.
- A documented, reproducible comparison of RAG design choices (chunking, hybrid retrieval, reranking, structured lookup) in a safety-critical domain.
- Measured evidence of whether grounding and refusal behavior reduce unsupported answers on the defined test set; no claim of clinical safety or effectiveness is made.

---

## 16. Future Plans and Development Roadmap

The following phases are proposed extensions, not completed features or promises within the four-week project. Progress depends on evaluation results, data permissions, available resources, and appropriate professional review.

| Phase | Planned work | Dependency and completion evidence |
|---|---|---|
| Phase 1: Strengthen the research prototype | Expand from 50 to 150?200 ingredients; improve verified Pakistani brand coverage; add source-version tracking and regression tests | Core evaluation completed; every added product has ingredient, formulation, provenance, and review status recorded; expanded coverage is evaluated separately |
| Phase 2: Improve language and accessibility | Evaluate Roman Urdu normalization, then Urdu script and voice input; improve mobile and keyboard access | A separately reviewed bilingual test set; measured medicine-name preservation and answer quality; voice transcription requires user confirmation of medicine names |
| Phase 3: Add assisted medicine identification | Explore medicine-box and prescription OCR with a confirmation screen | Test transcription and ingredient matching on permitted sample images; uncertain names, strengths, or formulations must be confirmed before retrieval; images are not retained by default |
| Phase 4: Improve maintenance and access | Add a pharmacist feedback workflow, reviewed data updates, and investigate a WhatsApp interface | Defined review ownership, update logs, regression checks, platform permissions, and documented privacy/data-retention behavior |
| Phase 5: Research supervised personalization | Investigate whether allergies or conditions can support narrowly defined informational warnings | Separate research scope, consent and privacy design, qualified clinical oversight, and appropriate institutional/regulatory review before any user-facing trial; diagnosis and prescribing remain outside this proposal |

### 16.1 Priority and Feasibility

The first priority after the MVP is better evidence coverage and error correction. Additional interfaces and modalities follow only when the same citation, uncertainty, and refusal behavior can be preserved. No phase has a committed delivery date; estimates should follow a feasibility review.

### 16.2 Long-Term Evaluation

Future releases should maintain a versioned regression set, independently review new language and OCR capabilities, and publish coverage changes and known limitations. A successful classroom evaluation is not evidence that the system is ready for clinical deployment.

---

## 17. References (to complete in the final report)

- U.S. National Library of Medicine, **DailyMed** drug labeling.
- U.S. FDA, **openFDA** drug label API.
- U.S. National Library of Medicine, **RxNorm**.
- **DDInter**: drug-drug interaction database (cite the original paper).
- World Health Organization, **Model List of Essential Medicines**.
- Drug Regulatory Authority of Pakistan (**DRAP**).
- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* (2020).
- Es et al., *RAGAs: Automated Evaluation of Retrieval Augmented Generation* (2023).
- Chen et al., *BGE M3-Embedding* (2024).

_Verify each reference and add full citation details before submission._

## 18. Minimum Deliverable and Completion Criteria

The minimum submission is an English-language prototype covering 50 verified active ingredients, a source-attributed local brand table with explicit coverage limits, cited label Q&A, refusal behavior, duplicate-ingredient detection for verified products, and structured interaction lookup only if a suitable dataset can be used. It includes reproducible baseline/improved experiments, a 100-question frozen evaluation set, documented failure cases, setup instructions, and a demonstration.

Roman Urdu, expansion to 150?200 ingredients, OCR, voice, messaging platforms, and personalization do not block completion of the minimum deliverable. Expert review is sought but its availability is reported explicitly. If interaction data access fails, the submission must describe its reduced scope rather than imply equivalent interaction coverage from labels.

Before submission, record source permissions, complete and verify the references, document model and dependency versions, remove credentials, and ensure the report distinguishes planned features from implemented and evaluated behavior.
