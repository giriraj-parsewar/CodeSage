export async function setCheckPending(context, repo, name) {
  try {
    await context.octokit.checks.create({
      ...repo,
      name,
      head_sha: (await context.octokit.pulls.get(repo)).data.head.sha,
      status: "in_progress"
    });
  } catch {}
}

export async function setCheckConclusion(context, repo, name, conclusion) {
  try {
    const pr = await context.octokit.pulls.get(repo);
    await context.octokit.checks.create({
      ...repo,
      name,
      head_sha: pr.data.head.sha,
      status: "completed",
      conclusion,
      output: { title: name, summary: conclusion === "success" ? "AI Review Passed" : "Action Required" }
    });
  } catch {}
}
