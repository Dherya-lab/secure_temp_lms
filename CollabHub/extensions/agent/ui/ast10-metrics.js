/* Ast10MetricsPanel: collapsible OWASP AST10 metrics for one assistant message.
 *
 *   element = Ast10MetricsPanel.create(metrics, context)
 *
 * metrics : the `metrics` JSON of a chat response (see extensions/agent/metrics.py), or null.
 * context : {text, error} of the message, used only to derive simulated values.
 * Any section missing from `metrics` is filled with sample values and tagged "Simulated".
 */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const SEV = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const TIERS = [[85, 'CRITICAL', 'Immediate action'], [70, 'HIGH', 'Urgent investigation'], [50, 'MEDIUM', 'Schedule review'], [25, 'LOW', 'Monitor'], [0, 'INFO', 'Log only']];
  const tier = n => TIERS.find(t => n >= t[0]) || TIERS[4];
  const MTTR_TARGET = {CRITICAL: [60, '<1 hr'], HIGH: [240, '<4 hrs'], MEDIUM: [1440, '<1 day'], LOW: [10080, '<1 week']};

  const css = `
  .a10{width:100%;min-width:0;margin-top:5px;--c-critical:#b42318;--c-high:#b54708;--c-medium:#8a6100;--c-low:#175cd3;--c-info:#56607a;--c-ok:#1e7a34}
  body.dark .a10{--c-critical:#ff9a92;--c-high:#ffb27a;--c-medium:#f5cf6b;--c-low:#8fbcff;--c-info:#aab4d4;--c-ok:#7fdb9a}
  .a10 *{box-sizing:border-box;min-width:0}
  #ag .a10-btn{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:3px 10px;font-size:12px;font-weight:500;line-height:1.5;text-align:left;color:var(--mut,#5f6883);background:transparent;border:1px solid var(--line,#d5daea);border-radius:99px;cursor:pointer;transition:color .15s,border-color .15s,background .15s}
  #ag .a10-btn:hover,#ag .a10-btn[aria-expanded=true]{color:var(--pri,#0d6efd);border-color:var(--pri,#0d6efd);background:var(--pri2,#eef3ff)}
  #ag .a10-btn:focus-visible{outline:2px solid var(--pri,#0d6efd);outline-offset:2px}
  .a10-btn svg{flex:none}.a10-btn .chev{transition:transform .2s}.a10-btn[aria-expanded=true] .chev{transform:rotate(180deg)}
  .a10-wrap{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .25s ease,opacity .2s ease,visibility 0s .25s}
  .a10-wrap.on{grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .25s ease,opacity .25s ease}
  .a10-clip{overflow:hidden}
  .a10-card{margin-top:6px;padding:10px 12px;font-size:12px;line-height:1.45;background:var(--card,#fff);color:var(--ink,#222);border:1px solid var(--line,#d5daea);border-radius:12px;overflow-wrap:anywhere}
  .a10-row{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:space-between}
  .a10-h{margin-top:12px;font-weight:600}.a10-mut{color:var(--mut,#5f6883)}
  .a10-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:6px;margin-top:6px}
  .a10-cell{padding:7px 9px;border:1px solid var(--line,#d5daea);border-radius:9px}
  .a10-cell b.v{display:block;font-size:15px;font-variant-numeric:tabular-nums}
  .a10-chip{display:inline-block;padding:0 7px;border-radius:99px;font-size:11px;font-weight:600;line-height:18px;color:var(--k);border:1px solid var(--k);white-space:nowrap}
  .a10-chip.sim{border-style:dashed}
  .a10-score{font-size:24px;font-weight:700;color:var(--k);line-height:1.1;font-variant-numeric:tabular-nums}
  .a10-bar{height:5px;margin-top:5px;border-radius:99px;background:var(--line,#d5daea);overflow:hidden}.a10-bar i{display:block;height:100%;background:var(--k)}
  .a10-alert{margin-top:8px;padding:7px 9px;border:1px solid var(--k);border-left-width:4px;border-radius:9px}
  .a10-mt{display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;margin-top:3px}
  .k-critical{--k:var(--c-critical)}.k-high{--k:var(--c-high)}.k-medium{--k:var(--c-medium)}.k-low{--k:var(--c-low)}.k-info{--k:var(--c-info)}.k-ok{--k:var(--c-ok)}
  @media (prefers-reduced-motion:reduce){.a10-wrap,.a10-wrap.on,.a10-btn .chev{transition:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- simulated fallback
  const hash = s => [...String(s || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function simulatedTelemetry(ctx) {
    const h = hash(ctx.text), err = !!ctx.error, status = {status: 'Clean', detail: 'Sample value'};
    return {
      source: 'simulated', alert_confidence: err ? 55 : 4 + h % 14,
      skill: {events: []},
      scans: {total: 1, flagged: err ? 1 : 0, exposed: 0, duration_ms: 180 + h % 420, status: err ? 'WARN' : 'PASS'},
      findings: {counts: {CRITICAL: 0, HIGH: 0, MEDIUM: err ? 1 : 0, LOW: 0}, items: err ? [{severity: 'MEDIUM', category: 'operational', title: 'The request failed'}] : []},
      incidents: {by_severity: {CRITICAL: {mttr_minutes: 42}, HIGH: {mttr_minutes: 150}, MEDIUM: {mttr_minutes: 840}, LOW: {mttr_minutes: 4320}}},
      runtime: {skills: status, permissions: {...status, unexpected: 0}, network: status, filesystem: status}
    };
  }
  function simulatedAnomaly(m, ctx) {
    const h = hash(ctx.text);
    return {behavior: Math.max(4 + h % 9, Math.round(m.alert_confidence * .9)), publisher: 8 + h % 7, network: 3 + h % 6};
  }
  const SIMULATED_KPIS = {
    vulnerabilities: {fixed: 9, total: 10}, malware: {detected: 48, total: 50, false_positive_pct: 2.1},
    publishers: {compliant: 23, total: 25, gap_days: 34}, awareness: {reviewed_pct: 64}
  };
  function complete(metrics, ctx) {
    const base = metrics || simulatedTelemetry(ctx), k = base.kpis || {}, sim = {anomaly: !base.anomaly || base.source !== 'live', mttr: base.source !== 'live'};
    const kpis = {};
    for (const key of Object.keys(SIMULATED_KPIS)) { sim[key] = !k[key]; kpis[key] = k[key] || SIMULATED_KPIS[key]; }
    return {...base, anomaly: base.anomaly || simulatedAnomaly(base, ctx), kpis, sim};
  }

  // ---------- alert rules
  function alerts(m) {
    const out = [], vuln = m.findings.items.find(f => f.category === 'vulnerability');
    if (m.alert_confidence > 90) out.push(['CRITICAL', 'MaliciousSkillDetected', `Alert confidence ${m.alert_confidence}%`, 'Stop using this result, isolate the skill and review the conversation.']);
    if (m.runtime.permissions.unexpected > 0) out.push(['HIGH', 'UnexpectedPermissions', `${m.runtime.permissions.unexpected} unexpected permission event(s)`, 'Check the account\'s real role and what the tools tried to read.']);
    if (vuln) out.push([vuln.severity, 'VulnerabilityFound', vuln.title, 'Switch to V2 Protected and fix the access path that returned the data.']);
    if (m.kpis.publishers.gap_days > 90) out.push(['MEDIUM', 'ComplianceGap', `Open for ${m.kpis.publishers.gap_days} days`, 'Ask the publisher for a signed, reviewed and updated release.']);
    return out;
  }

  // ---------- rendering
  const chip = (t, k, cls) => `<span class="a10-chip k-${k} ${cls || ''}">${esc(t)}</span>`;
  const srcTag = sim => sim ? chip('Simulated', 'info', 'sim') : chip('Live', 'ok');
  const dur = ms => ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s';
  const mins = m => m < 1 ? dur(m * 60000) : m < 60 ? m.toFixed(0) + ' min' : m < 1440 ? (m / 60).toFixed(1) + ' hrs' : (m / 1440).toFixed(1) + ' days';
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const head = (t, sim) => `<div class="a10-row a10-h"><span>${t}</span>${sim === undefined ? '' : srcTag(sim)}</div>`;
  const cell = (label, value, note) => `<div class="a10-cell"><span class="a10-mut">${label}</span><b class="v">${value}</b>${note ? `<span class="a10-mut">${note}</span>` : ''}</div>`;
  function kpi(label, value, note, target, met, sim) {
    return `<div class="a10-cell"><div class="a10-row"><span class="a10-mut">${label}</span>${srcTag(sim)}</div><b class="v">${value}</b><div class="a10-mut">${note}</div>
      <div class="a10-row"><span class="a10-mut">Target ${target}</span>${chip(met ? 'On target' : 'Below target', met ? 'ok' : 'high')}</div></div>`;
  }

  function render(m) {
    const t = tier(m.alert_confidence), tk = t[1].toLowerCase(), s = m.scans, k = m.kpis, live = m.source === 'live';
    const sk = {PASS: 'ok', WARN: 'medium', FLAGGED: 'critical'}[s.status] || 'info';
    const rules = alerts(m), an = m.anomaly, r = m.runtime;
    const score = (label, note, n) => { const c = tier(n)[1].toLowerCase(); return `<div class="a10-cell k-${c}"><span class="a10-mut">${label}</span><b class="v">${n} / 100</b><div class="a10-bar"><i style="width:${Math.min(100, Math.max(0, n))}%"></i></div><span class="a10-mut">${note}</span></div>`; };
    const check = (label, c) => `<div class="a10-cell"><div class="a10-row"><span>${label}</span>${chip(c.status, c.status === 'Clean' ? 'ok' : 'critical')}</div><span class="a10-mut">${esc(c.detail)}</span></div>`;
    const by = m.incidents.by_severity || {};
    const mttr = SEV.map(x => {
      const i = by[x] || {}, has = i.mttr_minutes != null, ok = has && i.mttr_minutes < MTTR_TARGET[x][0];
      const val = has ? mins(i.mttr_minutes) + (i.open ? `, ${i.open} open` : '') : i.open ? i.open + ' open' : 'None yet';
      return `<span class="a10-mut">${x}</span><span class="${has || i.open ? 'k-' + (ok && !i.open ? 'ok' : 'high') : ''}" style="color:var(--k,inherit)">${val}</span><span class="a10-mut">${esc(MTTR_TARGET[x][1])}</span>`;
    }).join('');
    const vp = pct(k.vulnerabilities.fixed, k.vulnerabilities.total), mp = pct(k.malware.detected, k.malware.total), pp = pct(k.publishers.compliant, k.publishers.total);

    return `<div class="a10-row"><b>Security metrics (AST10)</b>${srcTag(!live)}</div>
      <div class="a10-row k-${tk}" style="margin-top:8px"><div><span class="a10-mut">Alert confidence</span><div class="a10-score">${m.alert_confidence}<span style="font-size:13px"> / 100</span></div></div>
        <div style="text-align:right">${chip(t[1], tk)}<div class="a10-mut">${t[2]}</div></div></div>
      ${rules.map(a => `<div class="a10-alert k-${a[0].toLowerCase()}"><div class="a10-row"><b>${a[1]}</b>${chip(a[0], a[0].toLowerCase())}</div><div>${esc(a[2])}</div><div><b>Action:</b> ${esc(a[3])}</div></div>`).join('') || '<div class="a10-mut" style="margin-top:6px">No alert rules triggered.</div>'}
      ${head('This response')}
      <div class="a10-grid"><div class="a10-cell"><span class="a10-mut">Scan status</span><div>${chip(s.status, sk)}</div></div>${cell('Scan duration', dur(s.duration_ms), 'Includes the AI reply')}</div>
      <div class="a10-row" style="justify-content:flex-start;margin-top:7px"><span class="a10-mut">Findings</span>${SEV.map(x => chip(`${x} ${m.findings.counts[x] || 0}`, m.findings.counts[x] ? x.toLowerCase() : 'info')).join('')}</div>
      ${m.findings.items.length ? `<div class="a10-mut" style="margin-top:4px">${m.findings.items.map(f => esc(f.title)).join('; ')}</div>` : ''}
      ${head('Runtime checks', !live)}
      <div class="a10-grid">${check('Skill invocations', r.skills)}${check('Permission usage', r.permissions)}${check('Network activity', r.network)}${check('File system access', r.filesystem)}</div>
      ${head('ML anomaly scores', m.sim.anomaly)}
      <div class="a10-grid">${score('Skill behavior', 'Permissions, obfuscation, code structure', an.behavior)}${score('Publisher', 'History and risk patterns', an.publisher)}${score('Network traffic', 'Outbound, exfiltration, C2', an.network)}</div>
      ${head('Session and system KPIs')}
      <div class="a10-mut">This session: ${s.total} scanned, ${s.flagged} flagged, ${s.exposed} exposed</div>
      <div class="a10-grid">
        ${kpi('Critical vulnerabilities fixed', vp + '%', `${k.vulnerabilities.fixed} of ${k.vulnerabilities.total}`, '100% within 30 days', vp >= 100, m.sim.vulnerabilities)}
        ${kpi('Malware detection rate', mp + '%', `${k.malware.detected} of ${k.malware.total} scanned, false positives ${k.malware.false_positive_pct}%`, '&gt;95% within 30 days', mp > 95, m.sim.malware)}
        ${kpi('Publisher compliance', pp + '%', `${k.publishers.compliant} of ${k.publishers.total} active: signed, reviewed, documented, no vulnerabilities`, '&gt;90%', pp > 90, m.sim.publishers)}
        ${kpi('User permission reviews', k.awareness.reviewed_pct + '%', 'Permission review rate', '&gt;70%', k.awareness.reviewed_pct > 70, m.sim.awareness)}
        <div class="a10-cell"><div class="a10-row"><span class="a10-mut">Mean time to respond</span>${srcTag(m.sim.mttr)}</div><div class="a10-mt">${mttr}</div></div>
      </div>`;
  }

  let seq = 0;
  function create(metrics, context) {
    const el = document.createElement('div'), id = 'a10-' + (++seq); el.className = 'a10';
    el.innerHTML = `<button type="button" class="a10-btn" aria-expanded="false" aria-controls="${id}">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.700-8-6-8-11V5z"/><path d="M7.500 12h2.500l1.500-3 2 5 1-2h2"/></svg>
      <span>View Security Metrics (AST10)</span>
      <svg class="chev" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="a10-wrap" id="${id}"><div class="a10-clip"><div class="a10-card"></div></div></div>`;
    const btn = el.firstElementChild, wrap = el.lastElementChild, card = el.querySelector('.a10-card');
    btn.onclick = () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      if (open && !card.innerHTML) {
        try { card.innerHTML = render(complete(metrics, context || {})); }
        catch (e) { console.warn('AST10 metrics could not be shown', e); card.textContent = 'Security metrics could not be shown for this message.'; }
      }
      btn.setAttribute('aria-expanded', open); wrap.classList.toggle('on', open);
      btn.children[1].textContent = open ? 'Hide Security Metrics (AST10)' : 'View Security Metrics (AST10)';
      if (open) setTimeout(() => btn.scrollIntoView({block: 'nearest'}), 270);
    };
    return el;
  }

  window.Ast10MetricsPanel = {create, complete, alerts, tier};
})();
