import { supabase } from "@/integrations/supabase/client";
import type { BitType } from "./api";

const WEEKS = [
  {
    title: "How surgical robots are built",
    goal: "Understand the main components of a surgical robot and how they fit together.",
    bits: [
      ["What makes a robot 'surgical'?", "Distinguish surgical robots from industrial ones."],
      ["The surgeon console", "Describe how the surgeon sees and controls the system."],
      ["Patient-side cart and arms", "Explain degrees of freedom and the remote center of motion."],
      ["Recent milestones in robotic surgery", "Identify the main developments of the last few months."],
      ["Sketch a system from memory", "Draw and label the main components of a robotic system."],
      ["Week 1 review", "Connect the components into one mental model."],
    ],
  },
  {
    title: "Instruments and vision",
    goal: "Learn how wristed instruments and 3D vision change what surgeons can do.",
    bits: [
      ["Wristed instruments", "Explain why EndoWrist-style tools matter in tight spaces."],
      ["Stereo 3D endoscopes", "Understand how depth perception is recreated."],
      ["Tremor filtering and motion scaling", "Describe how the robot refines hand movements."],
      ["New instrument research", "Survey recent instrument innovations."],
      ["Compare laparoscopic vs robotic", "Reason about trade-offs for a specific procedure."],
      ["Week 2 review", "Consolidate what you learned about instruments and vision."],
    ],
  },
  {
    title: "Haptics, autonomy and safety",
    goal: "Explore the frontier: force feedback, autonomous tasks and safety design.",
    bits: [
      ["The haptics gap", "Explain why most systems lack force feedback and why it matters."],
      ["Levels of surgical autonomy", "Describe the 0–5 autonomy scale."],
      ["Safety interlocks and fault handling", "Understand how systems fail safely."],
      ["Autonomy research this season", "Find recent results on autonomous suturing."],
      ["Design a safety check", "Propose a safety mechanism for one failure mode."],
      ["Week 3 review", "Pull together the frontier topics."],
    ],
  },
  {
    title: "Clinical reality and the market",
    goal: "See how robots are adopted, trained for, and evaluated in hospitals.",
    bits: [
      ["Training surgeons on robots", "Describe simulation and credentialing paths."],
      ["Evidence: outcomes and costs", "Weigh clinical benefits against costs."],
      ["The competitive landscape", "Name the major systems and what sets them apart."],
      ["Latest market and regulatory news", "Summarize recent approvals and launches."],
      ["Write a one-page brief", "Explain surgical robotics to a hospital board."],
      ["Final review", "Reflect on the month and what to explore next."],
    ],
  },
];

const SAMPLE_CONTENT_1 = `## A robot that never acts alone

Most "surgical robots" today are **teleoperated**: the surgeon sits at a console and every movement of the instruments comes from their hands. The robot is a very precise intermediary, not an independent actor.

Three properties make a robot *surgical* rather than industrial:

1. **Sterility and patient contact** — arms are draped and instruments are sterilized or single-use.
2. **A fixed pivot point** — instruments enter through small incisions and must pivot around that point (the *remote center of motion*) to avoid tearing tissue.
3. **Human in the loop** — safety comes from the surgeon's control, with the system filtering and scaling motion.

> Think of it less as a robot surgeon and more as a pair of superhuman hands.

**Quick check:** Why can't an instrument simply move freely in space once inside the patient?`;

const SAMPLE_CONTENT_2 = `## The surgeon console

The console is where the surgeon *lives* during the operation. It has three jobs:

- **Vision** — a stereo viewer shows a magnified 3D image from the endoscope.
- **Control** — two hand controllers ("masters") map finger and wrist motion onto the instruments.
- **Mode switching** — foot pedals swap between instruments, move the camera, or activate energy.

Because the surgeon's eyes and hands are aligned in the viewer, movements feel natural: moving your hand left moves the instrument left *on screen*, regardless of where the arm actually is.`;

export async function loadDemoPlan() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 27);
  const { data: plan, error } = await supabase
    .from("plans")
    .insert({
      user_id: u.user.id,
      topic: "Surgical robotics fundamentals",
      goal: "Understand how surgical robots work, where the field is heading, and how they are used in real hospitals.",
      language: "en",
      status: "active",
      research_window_months: 3,
      start_date: today.toISOString().slice(0, 10),
      end_date: end.toISOString().slice(0, 10),
      is_demo: true,
    })
    .select()
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("You already have an active plan.");
    throw error;
  }
  const types: BitType[] = ["concept", "concept", "concept", "research", "practice", "review"];
  let position = 0;
  const firstIds: string[] = [];
  for (let w = 0; w < WEEKS.length; w++) {
    const wk = WEEKS[w]!;
    const { data: week, error: we } = await supabase
      .from("weeks")
      .insert({ plan_id: plan.id, number: w + 1, title: wk.title, goal: wk.goal })
      .select()
      .single();
    if (we) throw we;
    const rows = (wk.bits as [string, string][]).map(([title, objective], i) => {
      position++;
      const type = types[i]!;
      return {
        plan_id: plan.id,
        week_id: week.id,
        position,
        day_label: i === 5 ? `Week ${w + 1} · Saturday review` : `Week ${w + 1} · Day ${i + 1}`,
        type,
        practice_format: type === "practice" ? ("challenge" as const) : null,
        research_window_months: type === "research" ? 3 : null,
        title,
        objective,
        content: position === 1 ? SAMPLE_CONTENT_1 : position === 2 ? SAMPLE_CONTENT_2 : null,
        reference_answer:
          position === 1
            ? "Because the instrument passes through a fixed incision in the body wall; moving it freely would tear tissue. It must pivot around the remote center of motion."
            : null,
        status: position === 1 ? ("done" as const) : position === 2 ? ("presented" as const) : ("pending" as const),
        presented_at: position <= 2 ? new Date().toISOString() : null,
        completed_at: position === 1 ? new Date().toISOString() : null,
      };
    });
    const { data: inserted, error: be } = await supabase.from("bits").insert(rows).select("id, position");
    if (be) throw be;
    if (w === 0) firstIds.push(...inserted.sort((a, b) => a.position - b.position).map((b) => b.id));
  }
  await supabase.from("sources").insert({
    bit_id: firstIds[0]!,
    title: "Robotic surgery: an overview",
    url: "https://en.wikipedia.org/wiki/Robot-assisted_surgery",
    publisher: "Wikipedia",
    why_it_matters: "A broad, linked overview to anchor the vocabulary of the month.",
  });
  await supabase.from("notes").insert([
    {
      bit_id: firstIds[0]!,
      kind: "quick_check_answer",
      text: "Because it goes through a hole in the body wall, so it has to pivot there.",
      claude_response: "Exactly — that pivot is the remote center of motion. We'll look at how the arm enforces it on Day 3.",
      covered_later_by: firstIds[2]!,
    },
    {
      bit_id: firstIds[0]!,
      kind: "takeaway",
      text: "Surgical robots today are precise teleoperated hands, not autonomous surgeons.",
    },
  ]);
  return plan.id;
}

export async function deleteDemoPlans() {
  const { error } = await supabase.from("plans").delete().eq("is_demo", true);
  if (error) throw error;
}
