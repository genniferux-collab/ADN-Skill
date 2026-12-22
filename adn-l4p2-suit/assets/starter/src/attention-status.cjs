const timer = './assets/uploads/pixso-site-tips/icons/timer.svg';
const eventStates = {
  decision: { label: '待人工决策', tone: 'critical', order: 0, light: 'pixso-home-light/event-review.svg', dark: 'pixso-site-tips/icons/manual-decision-orange.svg' },
  manual: { label: '待人工接管', tone: 'error', order: 0, light: 'pixso-home-light/event-manual.svg', dark: 'pixso-home/manual.svg' },
  failed: { label: '分析失败', tone: 'error', order: 0 },
  processing: { label: '处置中', tone: 'adn-home-running', order: 1, light: 'pixso-home-light/event-processing.svg', dark: 'pixso-home/robot.svg' },
  queued: { label: '待处置', tone: 'info', order: 2, light: timer, dark: timer },
  closed: { label: '已处置', tone: 'adn-home-completed', order: 1, light: './assets/event-framework/icons/step-done-light.svg', dark: './assets/event-framework/icons/step-done.svg' },
  paused: { label: '已暂停', tone: 'adn-home-paused', order: 2, light: timer, dark: timer },
};

function isAttentionStatus(value) {
  return Object.hasOwn(eventStates, value);
}

module.exports = { eventStates, isAttentionStatus };
