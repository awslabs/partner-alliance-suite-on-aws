/**
 * Module pour générer le rapport HTML inline (appelé depuis test-and-report.js)
 */

const fs = require('fs');
const path = require('path');

function categorizeError(error) {
  if (error.includes('AssertionError')) return 'Assertion';
  if (error.includes('TypeError')) return 'Type Error';
  if (error.includes('ReferenceError')) return 'Reference Error';
  if (error.includes('ValidationError')) return 'Validation Error';
  if (error.includes('statusCode')) return 'HTTP Status Error';
  if (error.includes('Mock')) return 'Mock Error';
  if (error.includes('Template has')) return 'CDK Template Error';
  if (error.includes('Cannot find module')) return 'Module Error';
  return 'Other';
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

module.exports = function generateHtmlReport(report, reportsDir) {
  const { summary, failures } = report;
  
  // Calculer les types d'erreurs
  const errorTypes = {};
  if (failures && failures.length > 0) {
    failures.forEach(failure => {
      const type = categorizeError(failure.error);
      errorTypes[type] = (errorTypes[type] || 0) + 1;
    });
  }
  
  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport d'Échecs de Tests - ${new Date(report.timestamp).toLocaleString()}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      padding: 20px;
      line-height: 1.6;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 10px;
      margin-bottom: 30px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .header h1 { font-size: 2em; margin-bottom: 10px; }
    .header .timestamp { opacity: 0.9; font-size: 0.9em; }
    
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .summary-card {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .summary-card h3 {
      color: #666;
      font-size: 0.9em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    .summary-card .value {
      font-size: 2em;
      font-weight: bold;
      color: #333;
    }
    .summary-card.failed .value { color: #e53e3e; }
    .summary-card.passed .value { color: #38a169; }
    .summary-card.rate .value { color: #3182ce; }
    
    .error-types {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .error-types h2 { margin-bottom: 15px; color: #333; }
    .error-type-item {
      display: flex;
      justify-content: space-between;
      padding: 10px;
      border-bottom: 1px solid #eee;
    }
    .error-type-item:last-child { border-bottom: none; }
    .error-type-badge {
      background: #e53e3e;
      color: white;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 0.9em;
    }
    
    .failures {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .failures h2 { margin-bottom: 20px; color: #333; }
    
    .failure-item {
      border-left: 4px solid #e53e3e;
      padding: 15px;
      margin-bottom: 20px;
      background: #fff5f5;
      border-radius: 4px;
    }
    .failure-header {
      display: flex;
      justify-content: space-between;
      align-items: start;
      margin-bottom: 10px;
      flex-wrap: wrap;
      gap: 10px;
    }
    .failure-title {
      font-weight: bold;
      color: #333;
      flex: 1;
      min-width: 300px;
    }
    .failure-file {
      color: #666;
      font-size: 0.9em;
      font-family: 'Courier New', monospace;
      background: #f7fafc;
      padding: 2px 8px;
      border-radius: 4px;
    }
    .failure-error {
      background: #fff;
      padding: 15px;
      border-radius: 4px;
      font-family: 'Courier New', monospace;
      font-size: 0.85em;
      overflow-x: auto;
      white-space: pre-wrap;
      color: #c53030;
      margin-top: 10px;
      max-height: 300px;
      overflow-y: auto;
    }
    
    .filter-bar {
      margin-bottom: 20px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .filter-btn {
      padding: 8px 16px;
      border: 1px solid #cbd5e0;
      background: white;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .filter-btn:hover { background: #edf2f7; }
    .filter-btn.active {
      background: #667eea;
      color: white;
      border-color: #667eea;
    }
    
    .search-box {
      flex: 1;
      min-width: 300px;
    }
    .search-box input {
      width: 100%;
      padding: 8px 16px;
      border: 1px solid #cbd5e0;
      border-radius: 4px;
      font-size: 1em;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Rapport d'Échecs de Tests</h1>
      <div class="timestamp">Généré le ${new Date(report.timestamp).toLocaleString('fr-FR')}</div>
    </div>
    
    <div class="summary">
      <div class="summary-card failed">
        <h3>Tests en Échec</h3>
        <div class="value">${summary.totalFailures}</div>
      </div>
      <div class="summary-card passed">
        <h3>Tests Réussis</h3>
        <div class="value">${summary.totalPassed}</div>
      </div>
      <div class="summary-card">
        <h3>Total de Tests</h3>
        <div class="value">${summary.totalTests}</div>
      </div>
      <div class="summary-card rate">
        <h3>Taux de Réussite</h3>
        <div class="value">${summary.successRate}%</div>
      </div>
      <div class="summary-card">
        <h3>Fichiers Concernés</h3>
        <div class="value">${summary.failedFiles}</div>
      </div>
    </div>
    
    ${failures && failures.length > 0 ? `
    <div class="error-types">
      <h2>🏷️ Types d'Erreurs</h2>
      ${Object.entries(errorTypes)
        .sort((a, b) => b[1] - a[1])
        .map(([type, count]) => `
          <div class="error-type-item">
            <span>${type}</span>
            <span class="error-type-badge">${count}</span>
          </div>
        `).join('')}
    </div>
    ` : `
    <div class="error-types">
      <h2>✅ Aucune Erreur</h2>
      <div class="error-type-item">
        <span>Tous les tests sont passés avec succès!</span>
      </div>
    </div>
    `}
    
    ${failures && failures.length > 0 ? `
    <div class="failures">
      <h2>🔍 Détails des Échecs (${failures.length})</h2>
      
      <div class="filter-bar">
        <div class="search-box">
          <input type="text" id="searchInput" placeholder="Rechercher dans les échecs..." />
        </div>
        <button class="filter-btn active" data-filter="all">Tous</button>
        ${Object.keys(errorTypes).map(type => `
          <button class="filter-btn" data-filter="${type}">${type}</button>
        `).join('')}
      </div>
      
      <div id="failuresList">
        ${failures.map((failure, index) => `
          <div class="failure-item" data-type="${categorizeError(failure.error)}">
            <div class="failure-header">
              <div class="failure-title">${index + 1}. ${escapeHtml(failure.testName)}</div>
              <div class="failure-file">${escapeHtml(failure.file.split(/[/\\]/).pop())}</div>
            </div>
            <div class="failure-error">${escapeHtml(failure.error)}</div>
          </div>
        `).join('')}
      </div>
    </div>
    ` : `
    <div class="failures">
      <h2>🎉 Félicitations!</h2>
      <div style="text-align: center; padding: 40px; background: white; border-radius: 8px;">
        <div style="font-size: 4em; margin-bottom: 20px;">✅</div>
        <h3 style="color: #38a169; margin-bottom: 10px;">Tous les tests sont passés!</h3>
        <p style="color: #666;">Aucun échec détecté dans cette exécution de tests.</p>
      </div>
    </div>
    `}
  </div>
  
  <script>
    // Filtrage
    const filterBtns = document.querySelectorAll('.filter-btn');
    const failureItems = document.querySelectorAll('.failure-item');
    const searchInput = document.getElementById('searchInput');
    
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const filter = btn.dataset.filter;
        failureItems.forEach(item => {
          if (filter === 'all' || item.dataset.type === filter) {
            item.style.display = 'block';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
    
    // Recherche
    searchInput.addEventListener('input', (e) => {
      const search = e.target.value.toLowerCase();
      failureItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(search) ? 'block' : 'none';
      });
    });
  </script>
</body>
</html>`;

  const htmlFile = path.join(reportsDir, 'test-failures.html');
  fs.writeFileSync(htmlFile, html);
  return htmlFile;
};
