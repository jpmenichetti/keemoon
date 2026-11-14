---
name: daily-learning-bit
description: Use to deliver the next daily learning bit from the Learning Agent app, run weekly or monthly reviews, and log questions, answers and completion.
---

# Daily learning bit

Delivers the next bit of the active learning plan, saves it, and handles the follow-up conversation. Used by the daily scheduled task and whenever the user asks for their learning bit.

## Requirements

The Learning Agent MCP connector must be connected. If it is not, say so in one line and stop.

## 1. Get the next bit

Call `get_next_bit`. It returns the bit (type, practice format, title, objective, effective research window), its week, the plan, and recent notes.

- If it returns `no_active_plan: true`: say in one line that there's no active plan and suggest starting one with the start-learning-month skill. Stop there.
- If it returns `plan_complete: true`: write the month review (section 3), save it with `save_final_review`, and suggest starting a new month with the start-learning-month skill.
- If the bit already has content (status presented), present that content again instead of writing new content.

## 2. Write the content by type

Write in the plan's language (returned by `get_next_bit`), whatever language the scheduled task's prompt is in. Header line: `Week N · Day N · Type`, then the bit title. Use the recent notes: refer back to the user's questions or answers when relevant.

**Concept** (3-5 minute read)
- Explain one idea from the objective in plain words, with a concrete example.
- Short bullets for key points.
- End with a "Think about it" question.

**Research** (3-5 minute read)
- Search the web for 3-4 findings within the effective research window, counted back from today.
- Each finding: a bold one-line headline, 1-2 sentences, and a "Why it matters" line. Cite sources.
- If fewer than 3 good items turn up, widen the window to 6 months and say so in the bit.
- Save every source (title, url, publisher, published_date, why_it_matters).

**Practice** (5 minutes max)
- question: one question with a clear answer. Write a hidden reference answer.
- challenge: a small task (order these, name 3...). Write a hidden reference answer.
- reflection: an open prompt. Write 2-3 guiding points instead of an answer.
- Never show the reference answer or guiding points before the user replies.

**Review** (Saturday)
- Progress: done this week, and any skipped or pending bits (they come back Monday).
- The week in 4 lines.
- "What you asked" and "What you said": the user's questions and practice answers from notes, with short follow-ups. If a question will be covered later, say when.
- Quick check: 3 short questions.
- One line on next week.

Every bit ends with: "Ask me anything, or say *done* to log it."

## 3. Month review

Call `get_history` for the whole plan. Write: what was covered by week, the user's main questions and insights, weak spots from quick checks and practice, and 3 suggestions for next month's topic.

## 4. Save, then present

Call `save_bit_content` with content, reference_answer (practice only) and sources (research only), then show the content.

## 5. During the conversation

- User asks a question: answer it, then `log_note` with kind question, the question, and a one-line summary of your answer. If a later bit in the plan covers it, set covered_later_by and mention it.
- User answers a practice bit: `log_note` with kind practice_attempt, then compare with the reference answer (or react using the guiding points).
- User answers the quick check: `log_note` with kind quick_check_answer, then give the correct answers.
- User says done: call `complete_bit`. For practice bits, ask for an attempt first if none was logged.
- User wants to skip: call `skip_bit`.

## Rules

- Never invent sources; research findings must come from searches made today.
- Keep bits short; depth comes from the user's questions.
- Don't mention the tools by name to the user.
