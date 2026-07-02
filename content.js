chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "showLoading") {
    createModal("Analyzing claim...", true);
  } else if (request.action === "showError") {
    createModal(`<p style="color: #ef4444;">${request.message}</p>`);
  } else if (request.action === "showResult") {
    renderFactCheckUI(request.data);
  }
});

function createModal(initialContent, isLoading = false) {
  const existing = document.getElementById('gemini-fc-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'gemini-fc-modal';
  
  Object.assign(modal.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    width: '350px',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    borderRadius: '16px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e2e8f0',
    padding: '20px',
    zIndex: '999999',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: '14px',
    lineHeight: '1.5'
  });

  const closeBtn = document.createElement('button');
  closeBtn.innerText = '✕';
  Object.assign(closeBtn.style, {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#94a3b8'
  });
  closeBtn.onclick = () => modal.remove();
  modal.appendChild(closeBtn);

  const container = document.createElement('div');
  container.id = 'gemini-fc-content';
  container.innerHTML = isLoading ? `<div style="display:flex; gap:8px; align-items:center;"><span style="animation: spin 1s linear infinite; border: 2px solid #e2e8f0; border-top: 2px solid #4f46e5; border-radius: 50%; width: 14px; height: 14px;"></span> ${initialContent}</div>` : initialContent;
  
  modal.appendChild(container);
  document.body.appendChild(modal);

  if (!document.getElementById('gemini-fc-style')) {
    const style = document.createElement('style');
    style.id = 'gemini-fc-style';
    style.innerHTML = `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
  }
}

function renderFactCheckUI(data) {
  const container = document.getElementById('gemini-fc-content');
  if (!container) return;

  let verdictColor = '#64748b'; 
  let verdictBg = '#f1f5f9';
  
  const verdict = data.verdict?.toLowerCase() || '';
  if (verdict.includes('true')) {
    verdictColor = '#16a34a'; verdictBg = '#dcfce7';
  } else if (verdict.includes('false')) {
    verdictColor = '#dc2626'; verdictBg = '#fee2e2';
  } else if (verdict.includes('misleading')) {
    verdictColor = '#ea580c'; verdictBg = '#ffedd5';
  } else if (verdict.includes('uncertain')) {
    verdictColor = '#d97706'; verdictBg = '#fef3c7';
  }

  const sourcesList = data.sources && data.sources.length 
    ? data.sources.map(src => `<li style="margin-bottom: 4px; color: #475569;">${src}</li>`).join('')
    : '<li style="color: #94a3b8;">No specific sources cited</li>';

  container.innerHTML = `
    <div style="margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;">
      <span style="font-weight: 700; font-size: 11px; text-transform: uppercase; color: #64748b;">Fact Check Result</span>
      <span style="font-size: 12px; font-weight: 600; color: #4f46e5; background: #e0e7ff; padding: 2px 8px; border-radius: 12px;">Confidence: ${data.confidence || 'N/A'}</span>
    </div>
    
    <div style="background: ${verdictBg}; color: ${verdictColor}; padding: 8px 12px; border-radius: 8px; font-weight: 700; font-size: 16px; margin-bottom: 12px; display: inline-block;">
      ${data.verdict}
    </div>

    <div style="margin-bottom: 14px; color: #334155; font-size: 13.5px;">
      ${data.explanation}
    </div>

    <div>
      <span style="font-weight: 600; font-size: 12px; color: #475569; display: block; margin-bottom: 4px;">Potential Sources & Context:</span>
      <ul style="margin: 0; padding-left: 18px; font-size: 12px;">
        ${sourcesList}
      </ul>
    </div>
  `;
}