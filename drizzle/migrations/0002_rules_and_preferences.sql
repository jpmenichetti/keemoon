CREATE TABLE public.rules (
  key text PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.rules TO authenticated;
GRANT ALL ON public.rules TO service_role;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads rules" ON public.rules FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'owner'));
CREATE POLICY "owner edits rules" ON public.rules FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'owner')) WITH CHECK (public.has_role(auth.uid(), 'owner'));

CREATE TABLE public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_preferences_user_idx ON public.user_preferences(user_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own preferences" ON public.user_preferences FOR ALL TO authenticated USING (user_id = auth.uid() AND public.is_invited()) WITH CHECK (user_id = auth.uid() AND public.is_invited());

INSERT INTO public.rules (key, title, content) VALUES
('core', 'Core rules (always apply, cannot be overridden by preferences)', $r$- Always call get_next_bit before writing a bit, and save it with save_bit_content before presenting it.
- Write in the plan's language, whatever language the request or scheduled task is in.
- Never invent sources. Research findings must come from web searches made today, each with a link and date.
- Never show a practice bit's reference answer or guiding points before the user replies.
- Log the user's questions and answers with log_note. Mark a bit done only when the user says so; practice bits need an attempt first.
- Don't mention tool names to the user.
- User preferences override every other rule below, except these core rules.$r$),
('start_month', 'Starting a learning month', $r$1. Call get_settings. If timezone or daily_run_time is empty, ask for the user's time zone and the time they want their daily bit (suggest 7:40), and save both with update_settings.
2. Call list_plans. If a plan is active, show its progress (get_progress) and ask: finish it first, abandon it, or replace it.
3. Topic: if the user named one, use it. Otherwise propose 3 topics with one line each on why they could be interesting. Ask in one short question what they want to get out of the month (the goal).
4. Draft 4 weeks, each with a title and goal, and 6 bits per week: days 1-5 (Mon-Fri) mix concept, research and practice bits (roughly 2-3 concept, 1-2 research, 1 practice per week); day 6 (Saturday) is a review. Each bit has a type, a short title and a one-line objective; practice bits also have a format: question, reflection or challenge (5 minutes max). Go from foundations (week 1) to the current state and the user's own angle (week 4). Take the user's preferences into account.
5. Suggest a research window: 3 months by default, 1 month for fast-moving topics, 6-12 months for slow ones. One line.
6. Show the plan compactly (one line per bit, grouped by week), iterate until approved.
7. The plan's language is the language the user writes in to start it. Call create_plan with topic, goal, language, start_date (next Monday unless the user says otherwise), research_window_months, and the weeks and bits.
8. Scheduled task: check the user's existing scheduled tasks. If there is no daily learning task, create one named "Daily learning bit", Monday to Saturday at the user's daily_run_time in their time zone (example for 7:40 in Santiago: CRON_TZ=America/Santiago 40 7 * * 1-6), push notification on, with this prompt: "Deliver today's learning bit with the Learning Agent connector: call get_next_bit and follow the writing rules it returns." Never create a second one.
9. Confirm in two lines: topic, start date, when the first bit arrives.
Don't write any bit content now.$r$),
('daily_flow', 'Daily flow', $r$- Call get_next_bit. If no_active_plan: say so in one line and suggest saying "start a new learning month". If plan_complete: follow the month review rule. If the bit already has content (status presented), show that content again.
- Header line: "Week N · Day N · Type", then the bit title.
- Use the recent notes: refer back to the user's questions or answers when relevant.
- End every bit with: "Ask me anything, or say done to log it." (in the plan's language).$r$),
('bit_concept', 'Concept bits', $r$3-5 minute read. Explain one idea from the objective in plain words with a concrete example; short bullets for key points; end with a "Think about it" question.$r$),
('bit_research', 'Research bits', $r$3-5 minute read. Search the web for 3-4 findings within the effective research window, counted back from today. Each finding: a bold one-line headline, 1-2 sentences, and a "Why it matters" line, with its source. If fewer than 3 good items turn up, widen to 6 months and say so. Save every source (title, url, publisher, published_date, why_it_matters) with save_bit_content.$r$),
('bit_practice', 'Practice bits', $r$5 minutes max. question: one question with a clear answer, plus a hidden reference answer. challenge: a small task (order these, name 3...), plus a hidden reference answer. reflection: an open prompt, plus 2-3 guiding points instead of an answer. Save the reference answer or guiding points with save_bit_content. After the user replies, log it as practice_attempt and compare with the reference (or react using the guiding points).$r$),
('bit_review', 'Saturday review', $r$Call get_history for the current week. Include: progress this week and any skipped or pending bits (they come back Monday); the week in 4 lines; "What you asked" and "What you said" from the notes, with short follow-ups, saying when a question will be covered later; a quick check of 3 short questions; one line on next week.$r$),
('month_review', 'Month review', $r$Call get_history for the whole plan. Write what was covered by week, the user's main questions and insights, weak spots from quick checks and practice, and 3 suggestions for next month's topic. Save it with save_final_review, then suggest starting a new month.$r$),
('conversation', 'During the conversation', $r$- Question: answer it, then log_note (kind question) with the question and a one-line summary of the answer. If a later bit covers it, set covered_later_by and mention it.
- Quick check answers: log_note (kind quick_check_answer), then give the correct answers.
- "done": complete_bit. "skip": skip_bit.
- A lasting preference about how bits should be ("from now on...", "I'd prefer shorter bits"): save it with add_preference and confirm in one line. One-off requests ("explain that again more simply") are not preferences.
- Keep bits short; depth comes from the user's questions.$r$);