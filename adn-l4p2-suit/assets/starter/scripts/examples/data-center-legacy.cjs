// Build-time compatibility for previously shipped data-center demo snapshots.
const {createHash} = require('node:crypto');
// Content signatures of the shipped v2.0.29 examples. Reused IDs in user examples are independent.
const legacyExamples = [
  ['attention-demo-fault-running-0', '87edd312dc87d13957ac0fee16cca7f2235dcb8003087696587d8f0d74a4caef', upgradeFaultSnapshot],
  ['dc-event-inspection', 'e5ef3dbfe38e7ee656326635678c70e803bf2c131febd18cdfc8c931d4ffc2f2', upgradeInspectionSnapshot]
];

function snapshotSignature(detail) {
  const json = JSON.stringify(detail, (key, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(name => [name, value[name]]));
  });
  return createHash('sha256').update(json).digest('hex');
}

function upgradeFaultSnapshot(detail) {
  const impact = detail.steps[2];
  const [businessId,ifitId] = impact.artifactIds;
  const event = detail.event;
  const lossCount = detail.artifacts.find(item => item.id === ifitId)?.content?.fields?.find(field => field.label === '丢弃包数/总包数')?.emphasis;
  const highlight = lossCount && event.summary.includes(lossCount) ? {emphasis:lossCount} : {};
  const conclusion = {text:event.summary,artifactIds:[ifitId],...highlight};
  return {
    ...detail,
    canvasVariant:'intent-process',canvasHeadingStepId:impact.id,
    event:{...event,processConclusion:conclusion},
    artifacts:detail.artifacts.map(artifact => {
      if (artifact.id !== businessId || artifact.content?.type !== 'facts') return artifact;
      const fields = artifact.content.fields.map(field => field.label === 'IP地址规则数' ? {...field,label:'IP地址规划数'} : field);
      return {...artifact,content:{...artifact.content,fields}};
    })
  };
}

function upgradeInspectionSnapshot(detail) {
  return {...detail, finalArtifactId:'inspection-summary', completeBehavior:'collapsed'};
}

function upgradeBundledExamples(config) {
  const examples = config.exampleEventDetails;
  if (!examples) return;
  for (const [id, signature, upgrade] of legacyExamples) {
    const detail = examples[id];
    if (detail && detail.canvasVariant === undefined && detail.finalArtifactId === undefined && snapshotSignature(detail) === signature) {
      examples[id] = upgrade(detail);
    }
  }
}

module.exports = {upgradeBundledExamples};
