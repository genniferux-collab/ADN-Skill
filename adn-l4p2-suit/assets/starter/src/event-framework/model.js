export function stepState(index, phase, activeIndex, selectedId, id, completed = false) {
  const running = !completed && phase === 'running' && index === activeIndex;
  return {
    done: completed || phase === 'complete' || phase === 'running' && index < activeIndex,
    running,
    selected: running || selectedId === id,
    visible: phase === 'complete' || phase === 'running' && index <= activeIndex
  };
}
export function nextFeedback(current, value) {
  return current === value ? null : value;
}
export function disclosureState(steps, phase, activeIndex, completeBehavior = 'collapsed') {
  return {
    expanded: phase !== 'complete' || completeBehavior === 'expanded',
    open: Object.fromEntries(steps.map((step, i) => [step.id, phase === 'complete' ? completeBehavior === 'expanded' : phase === 'running' && (i === activeIndex || i < activeIndex && step.initiallyExpanded === true)]))
  };
}
export const stepArtifactIds = step => step.artifactIds || (step.artifactId ? [step.artifactId] : []);
export const owningStep = (steps, id) => steps.find(s => stepArtifactIds(s).includes(id));
export function artifactState(artifact, steps, phase, activeIndex, {
  activeArtifactIndex = 0,
  generationMode = 'sequential'
} = {}) {
  const index = steps.findIndex(s => stepArtifactIds(s).includes(artifact.id));
  if (phase === 'complete') return {
    visible: true,
    generating: false
  };
  if (phase !== 'running' || index < 0 || index > activeIndex) return {
    visible: false,
    generating: false
  };
  if (steps[index].completed || index < activeIndex) return {
    visible: true,
    generating: false
  };
  if (generationMode === 'parallel') return {
    visible: true,
    generating: true
  };
  const position = stepArtifactIds(steps[index]).indexOf(artifact.id),
    current = Math.max(0, Math.min(stepArtifactIds(steps[index]).length - 1, activeArtifactIndex));
  return {
    visible: position <= current,
    generating: position === current
  };
}
export function loadingStage(artifact, state) {
  if (!state.generating) return 'ready';
  if (artifact.loadingStage === 'content') return 'content';
  return artifact.loadingStage === 'skeleton' && ['report', 'table'].includes(artifact.kind) ? 'skeleton' : 'preparing';
}
export function orderedGroups(steps, artifacts) {
  const used = new Set();
  const groups = steps.map(step => ({
    step,
    artifacts: stepArtifactIds(step).map(id => artifacts.find(a => a.id === id)).filter(a => {
      if (!a || used.has(a.id)) return false;
      used.add(a.id);
      return true;
    })
  }));
  const rest = artifacts.filter(a => !used.has(a.id));
  if (rest.length) groups.push({
    step: null,
    artifacts: rest
  });
  return groups;
}

// A source snapshot can publish a diagnostic conclusion before its workflow finishes.
export function visibleConclusion(event, phase, final, artifacts, stateFor) {
  if (phase === 'complete') {
    const text = (event.conclusionBlocks || []).map(block => block.text).filter(Boolean).join('\n') || event.summary || '';
    return text || final ? {
      text,
      artifactIds: final ? [final.id] : []
    } : null;
  }
  const result = phase === 'running' && event.processConclusion;
  if (!result?.text) return null;
  const ids = result.artifactIds || [];
  const ready = ids.every(id => {
    const artifact = artifacts.find(item => item.id === id);
    if (!artifact) return false;
    const state = stateFor(artifact);
    return state.visible && !state.generating;
  });
  return ready ? {
    text: result.text,
    emphasis: result.emphasis,
    artifactIds: ids
  } : null;
}

// Fit complete tags plus a reserved +N indicator into at most two flex rows.
export function fitArtifactTags(width, widths, moreWidth) {
  if (width <= 0) return 0;
  const fits = items => {
    let rows = 1,
      used = 0;
    for (const value of items) {
      const w = Math.min(width, value);
      if (used && used + 8 + w > width + .1) {
        rows++;
        used = 0;
      }
      used += (used ? 8 : 0) + w;
      if (rows > 2) return false;
    }
    return true;
  };
  for (let n = widths.length; n >= 0; n--) if (fits([...widths.slice(0, n), ...(n < widths.length ? [moreWidth(widths.length - n)] : [])])) return n;
  return 0;
}
export function finalResultType(artifact) {
  return artifact.artifactType || (artifact.kind === 'alarm' ? 'alarm' : 'report');
}
export function artifactIconSpec(artifact, {
  final = false
} = {}) {
  if (!final) {
    const textured = /^final-(report|alarm-)/.test(artifact.icon || '') || /final-(report|alarm-)/.test(artifact.iconSrc || '');
    return textured ? {
      name: 'artifact'
    } : {
      name: artifact.icon || 'artifact',
      src: artifact.iconSrc
    };
  }
  const type = finalResultType(artifact);
  if (type === 'report' || type === 'document') return {
    name: 'final-report'
  };
  if (type === 'alarm') {
    const icons = {
      pending: 'final-alarm-pending',
      processing: 'final-alarm-processing',
      closed: 'final-alarm-closed'
    };
    const name = icons[artifact.dispositionStatus];
    if (!name) throw new Error('Alarm artifact requires dispositionStatus: pending, processing or closed');
    return {
      name
    };
  }
  return {
    name: artifact.icon || 'artifact',
    src: artifact.iconSrc
  };
}
