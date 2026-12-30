// The life of a run. A rejected run goes back to the start.
export const RUN_STAGES = ["Prepare", "Approval", "Approved", "Paid"];
export const runStage = (status?: string) =>
  status === "paid" ? RUN_STAGES.length : status === "approved" ? 2 : status === "pending_approval" ? 1 : 0;
