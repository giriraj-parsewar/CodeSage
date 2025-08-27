import { createReviewer } from "./reviewer.js";
import { shouldReviewFile, chunkPatch } from "./diff.js";
import { setCheckPending, setCheckConclusion } from "./checks.js";

export default (app) => {
  app.on(["pull_request.opened", "pull_request.synchronize", "pull_request.reopened", "pull_request.ready_for_review"], async (context) => {
    const { pull_request, repository } = context.payload;
    if (pull_request.draft) return;

    const reviewer = createReviewer();
    const repo = { owner: repository.owner.login, repo: repository.name, pull_number: pull_request.number };

    await setCheckPending(context, repo, "AI Code Review");

    const files = await context.octokit.pulls.listFiles(repo).then(r => r.data);
    const comments = [];
    const summaryFindings = [];

    for (const f of files) {
      if (!shouldReviewFile(f)) continue;
      const chunks = chunkPatch(f.patch);
      for (const c of chunks) {
        const ai = await reviewer.review({
          filename: f.filename,
          patch: c.hunk,
          status: f.status,
          additions: f.additions,
          deletions: f.deletions
        });

        summaryFindings.push(...ai.summary);
        for (const note of ai.inlineNotes) {
          comments.push({ path: f.filename, body: note.body, side: "RIGHT", line: note.lineNumber });
        }
      }
    }

    if (comments.length || summaryFindings.length) {
      const body = `### 🤖 AI Review Summary\n${summaryFindings.map((s,i)=>`${i+1}. ${s}`).join("\n") || "_No issues found_"}\n\n> Model: ${process.env.MODEL}`;
      await context.octokit.pulls.createReview({ ...repo, event: "COMMENT", body, comments: comments.slice(0, 50) });
      await setCheckConclusion(context, repo, "AI Code Review", comments.length ? "action_required" : "success");
    } else {
      await setCheckConclusion(context, repo, "AI Code Review", "success");
    }
  });
};
