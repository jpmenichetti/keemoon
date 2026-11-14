---
name: start-learning-month
description: Use when the user wants to start a new monthly learning plan, pick a learning topic, or create the learning agent's daily scheduled task.
---

# Start a learning month

Creates a 4-week learning plan, saves it to the Learning Agent app through its MCP connector, and makes sure the daily scheduled task exists.

## Requirements

The Learning Agent MCP connector must be connected (tools include get_settings, update_settings, list_plans, create_plan, get_progress). If it is missing, tell the user to add it from the app's Setup page and stop.

## Steps

1. **Check current state.** Call `get_settings`. If timezone or daily_run_time is empty, this is a first-time user: ask for their time zone and the time they want their daily bit (suggest 7:40), then save both with `update_settings`. Then call `list_plans`. If a plan is active, show its progress (`get_progress`) and ask: finish it first, abandon it, or replace it.
2. **Pick the topic.** If the user named one, use it. Otherwise propose 3 topics with one line each on why they could be interesting, and let the user choose. Ask what they want to get out of the month (the goal) in one short question.
3. **Draft the plan.** 4 weeks, each with a title and goal. Each week has 6 bits:
   - Days 1-5 (Mon-Fri): a mix of concept, research and practice bits. Aim for roughly 2-3 concept, 1-2 research, 1 practice per week.
   - Day 6 (Saturday): a review bit.
   - Each bit has a type, a short title and a one-line objective. Practice bits also have a format: question, reflection or challenge (5 minutes max).
   - Build from foundations to frontier: week 1 basics, week 4 current state and the user's own angle.
4. **Suggest a research window.** Default is 3 months. Suggest shorter (1 month) for fast-moving topics like AI news, longer (6-12 months) for slow ones like regulation or academic fields. Mention it in one line.
5. **Show the plan compactly** (one line per bit, grouped by week) and let the user adjust it. Iterate until they approve.
6. **Save.** Call `create_plan` with topic, goal, language, start_date (next Monday unless the user says otherwise), research_window_months, and the weeks and bits.
7. **Scheduled task.** Check the user's existing scheduled tasks. If no daily learning task exists, create one:
   - Name: "Daily learning bit"
   - Schedule: Monday to Saturday at the user's daily_run_time, in their timezone from settings. Example for 7:40 in Santiago: CRON_TZ=America/Santiago 40 7 * * 1-6.
   - Prompt: "Use the daily-learning-bit skill to deliver today's learning bit from the Learning Agent."
   - Push notification on.
   If it already exists, do not create another.
8. **Confirm** in two lines: the topic, the start date, and when the first bit will arrive.

## Rules

- The plan's language is the language the user writes in to start it. Write all titles and objectives in it, and save it as the plan's language.
- Never create a second active plan without the user's explicit choice.
- Don't write any bit content now; content is written on the day by the daily-learning-bit skill.
