document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('compare-form');
  const runBtn = document.getElementById('run-btn');
  const btnText = form.querySelector('.btn-text');
  const loader = form.querySelector('.loader');
  const resultsSection = document.getElementById('results-section');
  const figmaImg = document.getElementById('figma-image');
  const screenshotImg = document.getElementById('web-screenshot');
  const issuesList = document.getElementById('issues-list');
  const filterBtns = document.querySelectorAll('.filter-btn');

  let currentDifferences = [];

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const figmaUrl = document.getElementById('figma-url').value;
    let nodeId = document.getElementById('node-id').value;

    // Auto-extract Node ID if not provided explicitly but exists in URL
    if (!nodeId && figmaUrl.includes('node-id=')) {
      try {
        const urlObj = new URL(figmaUrl);
        nodeId = urlObj.searchParams.get('node-id');
        if (nodeId) nodeId = nodeId.replace('-', ':'); // Figma URLs sometimes use '-' instead of ':'
      } catch (err) {
        console.warn('Could not parse URL');
      }
    }

    if (!nodeId) {
      alert('Could not find Node ID. Please ensure your Figma URL contains "?node-id=..."');
      return;
    }

    const webUrl = document.getElementById('web-url').value;

    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/comparison/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ figmaUrl, nodeId, webUrl })
      });

      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error || 'Failed to compare');

      currentDifferences = data.differences;
      displayResults(data.figmaImageUrl, data.screenshot, currentDifferences);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  });

  function setLoading(isLoading) {
    runBtn.disabled = isLoading;
    if (isLoading) {
      btnText.classList.add('hidden');
      loader.classList.remove('hidden');
      resultsSection.classList.add('hidden');
    } else {
      btnText.classList.remove('hidden');
      loader.classList.add('hidden');
    }
  }

  function displayResults(figmaImageUrl, screenshotBase64, diffs) {
    figmaImg.src = figmaImageUrl;
    screenshotImg.src = `data:image/png;base64,${screenshotBase64}`;
    resultsSection.classList.remove('hidden');
    renderIssues(diffs, 'all');
  }

  function renderIssues(diffs, filter) {
    issuesList.innerHTML = '';
    const filtered = filter === 'all' ? diffs : diffs.filter(d => d.severity === filter);
    
    if (!filtered || filtered.length === 0) {
      issuesList.innerHTML = '<p style="color: var(--success); padding: 1rem;">No issues found matching this filter! 🎉</p>';
      return;
    }

    filtered.forEach(diff => {
      const card = document.createElement('div');
      card.className = `issue-card ${diff.severity || 'info'}`;
      
      card.innerHTML = `
        <div class="issue-header">
          <span class="issue-type">${(diff.issueType || 'unknown').replace('_', ' ')}</span>
          <span class="issue-badge ${diff.severity || 'info'}">${diff.severity || 'info'}</span>
        </div>
        <div class="issue-body">
            <strong>Expected (Figma):</strong> ${diff.expected || 'N/A'}<br/>
            <strong>Actual (Web):</strong> ${diff.actual || 'N/A'}<br/><br/>
            ${diff.details || ''}
        </div>
      `;
      issuesList.appendChild(card);
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      const filter = e.target.dataset.filter;
      renderIssues(currentDifferences, filter);
    });
  });
});
