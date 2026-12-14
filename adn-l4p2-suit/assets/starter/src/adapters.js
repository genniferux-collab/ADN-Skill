// Optional integration points. Keep credentials in a server; never place secrets in this file.
// onSubmit receives {prompt,commandId,attachments,task}; templateId/parameters are optional template metadata.
// Return {task:{...}} only after a real backend response. Task IDs stay separate from attention-event IDs.
// onOpenTask receives a task. Return true if the host handled navigation; otherwise the local detail opens.
// loadTasks optionally returns an authoritative complete task array; errors retain the last snapshot.
// loadAttentionEvents optionally returns independent events with taskIds, capabilityIds and objectId.
// loadEventDetail({eventId,event,tasks,signal}) returns authoritative event detail or null.
// It never creates steps, artifacts or progress from a task percentage.
// artifactActions maps declared result action IDs to handlers receiving {eventId,artifact,actionId}.
// Register only implemented host operations. A rejected Promise keeps the action available to retry.
export const adapters={onSubmit:null,onOpenTask:null,loadTasks:null,loadAttentionEvents:null,loadEventDetail:null,downloadArtifact:null,artifactActions:{}};
