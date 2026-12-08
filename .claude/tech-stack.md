# Technology Stack & Implementation Guidelines

> **AGENT INSTRUCTION:** This file is the **Single Source of Truth (SSOT)** for all default implementation stack decisions in this repository. The Orchestrator Agent and any sub-agents must strictly adhere to these specifications during code generation, refactoring, and architectural planning, unless explicitly overridden by a user prompt for a specific task.

## 1. Core Stack Overview

| Layer | Technology / Pattern | Strictness |
| :--- | :--- | :--- |
| **Backend** | TypeScript on Node.js | Mandatory |
| **API Style** | REST APIs (JSON Contracts) | Mandatory |
| **UI Pattern** | Browser-based HTML / CSS / JS | Mandatory |
| **Data Storage** | Excel-based (Append-only) | Conditional (When in scope) |
| **Quality Gates** | Unit, Integration, and E2E Tests | Mandatory |

---

## 2. Detailed Implementation Rules

### Backend: TypeScript on Node.js
* **Language:** Strictly use TypeScript (`.ts`). Do not generate plain JavaScript (`.js`) files for backend logic.
* **Typing:** Enforce strict type checking. Avoid using `any`; define explicit `interface` or `type` definitions for all data structures.
* **Runtime:** Assume a modern Node.js environment (LTS). Use native ES Modules (`import`/`export`) over CommonJS (`require`).

### API Style: REST with JSON Contracts
* **Architecture:** Design endpoints following standard RESTful conventions (proper use of `GET`, `POST`, `PUT`, `DELETE`, etc.).
* **Contracts:** All request payloads and responses must use `application/json`.
* **Status Codes:** Return semantically correct HTTP status codes (e.g., `200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`, `500 Internal Server Error`).
* **Validation:** Validate incoming JSON payloads against expected schemas before processing.

### UI Pattern: Standard Web Technologies
* **Core Technologies:** Build user interfaces using standard browser-based HTML5, CSS3, and modern Vanilla JavaScript (ES6+).
* **Constraint:** Do not introduce heavy frontend frameworks (e.g., React, Angular, Vue) or complex build steps unless explicitly instructed.
* **Compliance:** Ensure strict behavior parity with approved requirements. Focus on clean, semantic markup and responsive styling.

### Data Storage: Excel-Based Persistence
* **Trigger:** Apply this pattern *only* when spreadsheet persistence is explicitly in scope for the feature.
* **Mutation Pattern:** **Append-Only.** 
  * **DO NOT** overwrite, update, or delete existing rows in the spreadsheet.
  * **DO** write new states, transactions, or updates as new rows at the bottom of the target sheet.
* **Auditability:** Include timestamps on appended rows to maintain a clear chronological log of data changes.

---

## 2a. Approved Exceptions (Travel Booking App)

The defaults above stay in force. These deviations were chosen in `docs/architecture.md` and accepted
in `docs/design-review.md`, so agents must treat them as the project's stack, not as violations:

| Default | Exception | Scope | Rationale |
| :--- | :--- | :--- | :--- |
| Vanilla HTML/CSS/JS UI, no heavy frameworks | **React 18 + Vite + Tailwind CSS + React Router + TanStack Query**, all in TypeScript | `src/frontend/` only | Component model fits the search/results UI; URL-driven search params (`docs/architecture.md`, Technology choices) |
| Native ES Modules | **CommonJS output** (`"module": "CommonJS"` in `src/backend/tsconfig.json`); the frontend is ES modules | `src/backend/` only | Express + `tsx watch` / `tsc` setup. Moving to ESM is optional future work; new backend code still uses `import`/`export` syntax |

Anything not listed here (for example another UI framework or a database) still needs an explicit user override.

---

## 3. Quality Gates & Testing

No implementation is considered complete until it passes the following quality gates. Any new feature or modified behavior must include corresponding tests:

1. **Unit Tests:** Verify isolated functions, classes, and business logic (especially TypeScript backend utilities).
2. **Integration Tests:** Verify the interaction between components, specifically testing REST API endpoints, JSON contract validation, and Excel file I/O operations.
3. **End-to-End (E2E) Tests:** Verify the complete user flow from the browser-based UI, through the REST API, down to the persistence layer to ensure behavior parity with requirements.

---

## 4. Orchestrator Runtime Checklist
Before marking a task as complete, the agent must verify:
- [ ] Is all backend code written in valid, strictly-typed TypeScript?
- [ ] Do all APIs communicate exclusively via JSON and follow REST principles?
- [ ] Is the UI built using standard HTML/CSS/JS matching the exact requirements?
- [ ] If Excel storage was used, is the logic strictly *append-only*?
- [ ] Have Unit, Integration, and E2E tests been created/updated for the changed behavior?