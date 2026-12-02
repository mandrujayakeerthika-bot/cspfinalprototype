export function evaluateDecision({ aiResult, blockThreshold }) {
  const startTime = performance.now();
  const isBlocked = aiResult.threatScore >= blockThreshold;

  const decision = isBlocked ? 'BLOCK_QUARANTINE' : 'SAFE_DELIVERY';
  const actionTaken = isBlocked
    ? 'Payload isolated in zero-trust quarantine; external links neutralized and user alerted.'
    : 'Verified clean; delivered to recipient endpoint with cryptographic integrity badge.';

  const activePipelinePath = isBlocked
    ? ['INPUT_INGESTION', 'PRE_PROCESSING', 'MULTI_MODAL_AI_CORE', 'RISK_FUSION', 'BLOCK_QUARANTINE', 'FEDERATED_FEEDBACK']
    : ['INPUT_INGESTION', 'PRE_PROCESSING', 'MULTI_MODAL_AI_CORE', 'RISK_FUSION', 'SAFE_DELIVERY', 'FEDERATED_FEEDBACK'];

  return {
    decision,
    isBlocked,
    thresholdUsed: blockThreshold,
    actionTaken,
    activePipelinePath,
    stageLatencyMs: Number((performance.now() - startTime).toFixed(2))
  };
}
