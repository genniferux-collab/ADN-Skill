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
  const [skill,session,impact,verification] = detail.steps;
  const [businessId,ifitId,lossId] = impact.artifactIds;
  const {intent,...event} = detail.event;
  const ifitTitle = '查询IFIT会话与丢包信息';
  const progress = impact.runningText?.split(' · ').at(-1);
  const lossCount = detail.artifacts.find(item => item.id === ifitId)?.content?.fields?.find(field => field.label === '丢弃包数/总包数')?.emphasis;
  const highlight = lossCount && event.summary.includes(lossCount) ? {emphasis:lossCount} : {};
  const conclusion = {text:event.summary,artifactIds:[ifitId],...highlight};
  const historicalRows = [
    {id:'session',title:session.title,description:session.description,artifactIds:[businessId]},
    {id:'ifit',title:ifitTitle,description:session.description,artifactIds:[ifitId]},
    {id:'observation',title:'结论',description:conclusion.text,...highlight}
  ];
  return {
    ...detail,
    canvasVariant:'intent-process',canvasHeadingStepId:impact.id,
    event:{...event,processConclusion:conclusion},
    artifacts:detail.artifacts.map(artifact => {
      if (artifact.id !== businessId || artifact.content?.type !== 'facts') return artifact;
      const fields = artifact.content.fields.map(field => field.label === 'IP地址规则数' ? {...field,label:'IP地址规划数'} : field);
      return {...artifact,content:{...artifact.content,fields}};
    }),
    steps:[
      skill,
      {id:impact.id,title:impact.title,description:intent,history:historicalRows,completed:true,initiallyExpanded:true},
      {...session,artifactIds:[businessId],initiallyExpanded:true},
      {id:'fault-ifit',title:ifitTitle,runningText:[session.description,progress].filter(Boolean).join(' · '),artifactIds:[ifitId,lossId]},
      verification
    ],
    activeIndex:3,activeArtifactIndex:1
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
