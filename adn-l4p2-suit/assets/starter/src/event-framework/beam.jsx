import React from 'react';
import { BorderBeam } from 'border-beam';
export default function IntelligenceBeam({
  active = false,
  radius = 16,
  duration = 2
}) {
  return <BorderBeam className="ck-intelligence-beam" size="md" colorVariant="colorful" strength={.7} duration={duration} borderRadius={radius} active={active} theme="dark" aria-hidden="true"><span /></BorderBeam>;
}
