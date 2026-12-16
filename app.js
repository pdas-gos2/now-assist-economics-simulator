/*===== NOW ASSIST ECONOMICS SIMULATOR =====*/

const app = {
  scenarios: {},
  currentScenario: 'base-case',
  STORAGE_KEY: 'now-assist-simulator-v1',

  init() {
    this.loadFromStorage();
    this.setupEventListeners();
    this.showSection('overview');
    this.renderSkillPortfolio();
    this.updateAllCalculations();
  },

  saveToStorage() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.scenarios));
  },
  
  loadFromStorage() {
    const data = localStorage.getItem(this.STORAGE_KEY);
    this.scenarios = data ? JSON.parse(data) : this.getDefaultScenarios();
    this.saveToStorage();
  },

  exportJSON() {
    const json = JSON.stringify(this.scenarios, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `now-assist-scenarios-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  },

  importJSON() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const imported = JSON.parse(evt.target.result);
          this.scenarios = Array.isArray(imported) ? imported : [imported];
          this.currentScenario = this.scenarios[0]?.id || 'base-case';
          this.saveToStorage();
          this.renderScenarioList();
          this.renderSkillPortfolio();
          this.updateAllCalculations();
          alert('Scenarios imported successfully');
        } catch (err) {
          alert('Error parsing JSON: ' + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  },

  getDefaultScenarios() {
    return [
      {
        id: 'base-case',
        name: 'Base Case',
        assumptions: {
          durationMonths: 3,
          availableAssists: 80000,
          annualIncidents: 30000,
          annualSRs: 114000
        },
        costs: {
          entitlementCost: null,
          incrementalCost: null,
          implementationCost: null,
          ongoingCost: null
        },
        skills: [
          {
            id: 'skill-1',
            name: 'Knowledge Article Optimization',
            description: 'Optimize knowledge articles for relevance and accuracy',
            adoptionRate: 0.3,
            executionsPerTx: 0.5,
            assistsPerExecution: 2,
            dependencyFactor: 0.75,
            minutesSaved: 15,
            labourRate: 50,
            status: 'active',
            notes: 'Candidate skill - requires confirmation'
          },
          {
            id: 'skill-2',
            name: 'Incident Summarization',
            description: 'Generate concise summaries of incident details',
            adoptionRate: 0.5,
            executionsPerTx: 1,
            assistsPerExecution: 3,
            dependencyFactor: 0.8,
            minutesSaved: 20,
            labourRate: 50,
            status: 'active',
            notes: 'Candidate skill - requires confirmation'
          },
          {
            id: 'skill-3',
            name: 'Resolution Note Generation',
            description: 'Generate resolution notes from incident context',
            adoptionRate: 0.4,
            executionsPerTx: 0.8,
            assistsPerExecution: 2,
            dependencyFactor: 0.7,
            minutesSaved: 12,
            labourRate: 50,
            status: 'active',
            notes: 'Candidate skill - requires confirmation'
          }
        ]
      }
    ];
  },

  calcEligibleTransactions(scenario, skill) {
    const dur = scenario.assumptions.durationMonths / 12;
    const vol = skill.eligibleVolume === 'incidents' ? scenario.assumptions.annualIncidents : scenario.assumptions.annualSRs;
    return Math.round(vol * dur);
  },

  calcEligibleExecutions(scenario, skill) {
    const eligible = this.calcEligibleTransactions(scenario, skill);
    return Math.round(eligible * skill.adoptionRate * skill.executionsPerTx);
  },

  calcAssistConsumption(scenario, skill) {
    return this.calcEligibleExecutions(scenario, skill) * skill.assistsPerExecution;
  },

  calcTotalConsumption(scenario) {
    return scenario.skills.filter(s => s.status === 'active').reduce((sum, s) => sum + this.calcAssistConsumption(scenario, s), 0);
  },

  calcPotentialHours(scenario, skill) {
    const execs = this.calcEligibleExecutions(scenario, skill);
    return (execs * skill.minutesSaved) / 60;
  },

  calcRealizedHours(scenario, skill) {
    return this.calcPotentialHours(scenario, skill) * skill.dependencyFactor;
  },

  calcPotentialValue(scenario, skill) {
    return this.calcPotentialHours(scenario, skill) * skill.labourRate;
  },

  calcRealizedValue(scenario, skill) {
    return this.calcRealizedHours(scenario, skill) * skill.labourRate;
  },

  setupEventListeners() {
    document.querySelectorAll('[data-section]').forEach(btn => {
      btn.addEventListener('click', (e) => this.showSection(e.target.dataset.section));
    });
    
    this.renderScenarioList();
    document.getElementById('add-skill-btn')?.addEventListener('click', () => this.addSkill());
    document.getElementById('export-json-btn')?.addEventListener('click', () => this.exportJSON());
    document.getElementById('import-json-btn')?.addEventListener('click', () => this.importJSON());
    document.getElementById('export-csv-btn')?.addEventListener('click', () => this.exportCSV());
  },

  renderScenarioList() {
    const list = document.getElementById('scenario-list');
    if (!list) return;
    list.innerHTML = this.scenarios.map(s => `
      <button class="scenario-btn ${s.id === this.currentScenario ? 'active' : ''}" 
        data-scenario="${s.id}">${s.name}</button>
    `).join('');
    
    list.querySelectorAll('.scenario-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentScenario = btn.dataset.scenario;
        this.renderScenarioList();
        this.renderSkillPortfolio();
        this.updateAllCalculations();
      });
    });
  },

  renderSkillPortfolio() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const container = document.getElementById('skill-portfolio-items');
    if (!container) return;
    
    container.innerHTML = scenario.skills.map((skill) => `
      <div class="skill-card">
        <div class="skill-header">
          <input type="text" class="skill-name-input" value="${skill.name}" 
            data-skill="${skill.id}" data-field="name" placeholder="Skill name"/>
          <button class="btn-small" onclick="app.removeSkill('${skill.id}')">Remove</button>
        </div>
        <input type="text" class="skill-input" value="${skill.description}" 
          data-skill="${skill.id}" data-field="description" placeholder="Description"/>
        
        <div class="input-row">
          <div>
            <label>Adoption Rate (%)</label>
            <input type="number" class="skill-input" value="${(skill.adoptionRate * 100).toFixed(0)}" 
              data-skill="${skill.id}" data-field="adoptionRate" data-factor="0.01" min="0" max="100"/>
          </div>
          <div>
            <label>Executions/Transaction</label>
            <input type="number" class="skill-input" value="${skill.executionsPerTx.toFixed(2)}" 
              data-skill="${skill.id}" data-field="executionsPerTx" step="0.1" min="0"/>
          </div>
          <div>
            <label>Assists/Execution</label>
            <input type="number" class="skill-input" value="${skill.assistsPerExecution}" 
              data-skill="${skill.id}" data-field="assistsPerExecution" min="0"/>
          </div>
        </div>

        <div class="input-row">
          <div>
            <label>Dependency Factor (%)</label>
            <input type="number" class="skill-input" value="${(skill.dependencyFactor * 100).toFixed(0)}" 
              data-skill="${skill.id}" data-field="dependencyFactor" data-factor="0.01" min="0" max="100"/>
          </div>
          <div>
            <label>Minutes Saved</label>
            <input type="number" class="skill-input" value="${skill.minutesSaved}" 
              data-skill="${skill.id}" data-field="minutesSaved" min="0"/>
          </div>
          <div>
            <label>Labour Rate ($/hr)</label>
            <input type="number" class="skill-input" value="${skill.labourRate}" 
              data-skill="${skill.id}" data-field="labourRate" step="0.01" min="0"/>
          </div>
        </div>

        <input type="text" class="skill-input" value="${skill.notes || ''}" 
          data-skill="${skill.id}" data-field="notes" placeholder="Notes"/>
      </div>
    `).join('');

    container.querySelectorAll('.skill-input, .skill-name-input').forEach(input => {
      input.addEventListener('change', (e) => this.updateSkillField(e.target));
    });
  },

  updateSkillField(input) {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    const skill = scenario.skills.find(s => s.id === input.dataset.skill);
    if (!skill) return;
    
    let value = input.value;
    const field = input.dataset.field;
    const factor = parseFloat(input.dataset.factor) || 1;
    
    if (input.type === 'number') {
      value = isNaN(value) ? 0 : parseFloat(value) * factor;
    }
    
    skill[field] = value;
    this.saveToStorage();
    this.updateAllCalculations();
  },

  addSkill() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    scenario.skills.push({
      id: `skill-${Date.now()}`,
      name: 'New Skill',
      description: '',
      eligibleVolume: 'incidents',
      adoptionRate: 0.1,
      executionsPerTx: 1,
      assistsPerExecution: 1,
      dependencyFactor: 0.5,
      minutesSaved: 10,
      labourRate: 50,
      status: 'active',
      notes: ''
    });
    this.saveToStorage();
    this.renderSkillPortfolio();
    this.updateAllCalculations();
  },

  removeSkill(id) {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    scenario.skills = scenario.skills.filter(s => s.id !== id);
    this.saveToStorage();
    this.renderSkillPortfolio();
    this.updateAllCalculations();
  },

  updateAssumptions(field, value) {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    scenario.assumptions[field] = isNaN(value) ? 0 : parseInt(value);
    this.saveToStorage();
    this.updateAllCalculations();
  },

  updateCost(field, value) {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    scenario.costs[field] = value === '' ? null : parseFloat(value);
    this.saveToStorage();
    this.updateAllCalculations();
  },

  showSection(section) {
    document.querySelectorAll('[data-section-content]').forEach(el => el.style.display = 'none');
    const target = document.querySelector(`[data-section-content="${section}"]`);
    if (target) target.style.display = 'block';
    
    if (section === 'skill-portfolio') this.renderSkillPortfolio();
    if (section === 'financial') this.renderFinancial();
    if (section === 'comparison') this.renderComparison();
    
    document.querySelectorAll('[data-section]').forEach(el => el.classList.remove('active'));
    document.querySelector(`[data-section="${section}"]`)?.classList.add('active');
  },

  updateAllCalculations() {
    this.updateOverview();
    this.updateConsumption();
    this.updateValueMeasurement();
    this.updateFinancial();
  },

  updateOverview() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const total = this.calcTotalConsumption(scenario);
    const remaining = scenario.assumptions.availableAssists - total;
    const utilization = (total / scenario.assumptions.availableAssists * 100).toFixed(1);
    
    const potentialHours = scenario.skills.filter(s => s.status === 'active').reduce((sum, s) => sum + this.calcPotentialHours(scenario, s), 0);
    const realizedHours = scenario.skills.filter(s => s.status === 'active').reduce((sum, s) => sum + this.calcRealizedHours(scenario, s), 0);
    const realizedValue = scenario.skills.filter(s => s.status === 'active').reduce((sum, s) => sum + this.calcRealizedValue(scenario, s), 0);
    
    document.getElementById('overview-assists-available').textContent = scenario.assumptions.availableAssists.toLocaleString('en-CA');
    document.getElementById('overview-assists-consumed').textContent = total.toLocaleString('en-CA');
    document.getElementById('overview-assists-remaining').textContent = remaining.toLocaleString('en-CA');
    document.getElementById('overview-utilization').textContent = utilization + '%';
    document.getElementById('overview-potential-hours').textContent = potentialHours.toLocaleString('en-CA', {maximumFractionDigits: 0});
    document.getElementById('overview-realized-hours').textContent = realizedHours.toLocaleString('en-CA', {maximumFractionDigits: 0});
    document.getElementById('overview-realized-value').textContent = '$' + realizedValue.toLocaleString('en-CA', {maximumFractionDigits: 0});
    
    if (total > scenario.assumptions.availableAssists) {
      document.getElementById('over-allocation-warning').style.display = 'block';
      document.getElementById('over-allocation-amount').textContent = (total - scenario.assumptions.availableAssists).toLocaleString('en-CA');
    } else {
      document.getElementById('over-allocation-warning').style.display = 'none';
    }

    this.renderAssumptions();
  },

  renderAssumptions() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const container = document.getElementById('assumptions-container');
    if (!container) return;
    
    container.innerHTML = `
      <div class="input-row">
        <div>
          <label>Experiment Duration (months)</label>
          <input type="number" id="duration-input" value="${scenario.assumptions.durationMonths}" min="1" max="36"/>
        </div>
        <div>
          <label>Available Assists</label>
          <input type="number" id="assists-input" value="${scenario.assumptions.availableAssists}" min="0"/>
        </div>
      </div>
      <div class="input-row">
        <div>
          <label>Annual Incident Volume</label>
          <input type="number" id="incidents-input" value="${scenario.assumptions.annualIncidents}" min="0"/>
        </div>
        <div>
          <label>Annual Service Request Volume</label>
          <input type="number" id="srs-input" value="${scenario.assumptions.annualSRs}" min="0"/>
        </div>
      </div>
    `;
    
    document.getElementById('duration-input')?.addEventListener('change', (e) => this.updateAssumptions('durationMonths', e.target.value));
    document.getElementById('assists-input')?.addEventListener('change', (e) => this.updateAssumptions('availableAssists', e.target.value));
    document.getElementById('incidents-input')?.addEventListener('change', (e) => this.updateAssumptions('annualIncidents', e.target.value));
    document.getElementById('srs-input')?.addEventListener('change', (e) => this.updateAssumptions('annualSRs', e.target.value));
  },

  updateConsumption() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const container = document.getElementById('consumption-details');
    if (!container) return;
    
    const total = this.calcTotalConsumption(scenario);
    
    container.innerHTML = scenario.skills.map(s => {
      const consumption = this.calcAssistConsumption(scenario, s);
      return `
        <div class="consumption-row">
          <div>${s.name}</div>
          <div>${consumption.toLocaleString('en-CA')}</div>
        </div>
      `;
    }).join('') + `
      <div class="consumption-row">
        <div><strong>TOTAL</strong></div>
        <div><strong>${total.toLocaleString('en-CA')}</strong></div>
      </div>
    `;
  },

  updateValueMeasurement() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const container = document.getElementById('value-details');
    if (!container) return;
    
    container.innerHTML = scenario.skills.map(s => {
      const potential = this.calcPotentialValue(scenario, s);
      const realized = this.calcRealizedValue(scenario, s);
      return `
        <div class="value-row">
          <div>${s.name}</div>
          <div>$${potential.toLocaleString('en-CA', {maximumFractionDigits: 0})}</div>
          <div>$${realized.toLocaleString('en-CA', {maximumFractionDigits: 0})}</div>
        </div>
      `;
    }).join('');
  },

  renderFinancial() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const container = document.getElementById('cost-inputs');
    if (!container) return;
    
    container.innerHTML = `
      <div class="input-row">
        <div>
          <label>Entitlement/Licence Cost</label>
          <input type="number" placeholder="Leave blank if unknown" value="${scenario.costs.entitlementCost || ''}" step="0.01" data-field="entitlementCost"/>
        </div>
        <div>
          <label>Incremental AI Cost</label>
          <input type="number" placeholder="Leave blank if unknown" value="${scenario.costs.incrementalCost || ''}" step="0.01" data-field="incrementalCost"/>
        </div>
      </div>
      <div class="input-row">
        <div>
          <label>Implementation Cost</label>
          <input type="number" placeholder="Leave blank if unknown" value="${scenario.costs.implementationCost || ''}" step="0.01" data-field="implementationCost"/>
        </div>
        <div>
          <label>Ongoing Operating Cost (3-month period)</label>
          <input type="number" placeholder="Leave blank if unknown" value="${scenario.costs.ongoingCost || ''}" step="0.01" data-field="ongoingCost"/>
        </div>
      </div>
    `;
    
    container.querySelectorAll('input').forEach(input => {
      input.addEventListener('change', (e) => this.updateCost(e.target.dataset.field, e.target.value));
    });

    this.updateFinancial();
  },

  updateFinancial() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    if (!scenario) return;
    
    const realizedValue = scenario.skills.filter(s => s.status === 'active').reduce((sum, s) => sum + this.calcRealizedValue(scenario, s), 0);
    
    const totalCost = (scenario.costs.entitlementCost || 0) + 
                      (scenario.costs.incrementalCost || 0) + 
                      (scenario.costs.implementationCost || 0) + 
                      (scenario.costs.ongoingCost || 0);
    
    const hasAllCosts = scenario.costs.entitlementCost !== null && 
                        scenario.costs.incrementalCost !== null && 
                        scenario.costs.implementationCost !== null && 
                        scenario.costs.ongoingCost !== null;
    
    const container = document.getElementById('financial-summary');
    if (!container) return;
    
    if (!hasAllCosts) {
      container.innerHTML = `
        <div class="financial-metric">
          <span>Estimated Realized Capacity Value:</span>
          <span class="value">$${realizedValue.toLocaleString('en-CA', {maximumFractionDigits: 0})}</span>
        </div>
        <div class="info-box">Insufficient cost information entered. Financial ROI cannot be calculated until all costs are provided.</div>
      `;
    } else {
      const netValue = realizedValue - totalCost;
      const roi = totalCost > 0 ? (netValue / totalCost * 100) : 0;
      const bcRatio = totalCost > 0 ? (realizedValue / totalCost) : 0;
      
      container.innerHTML = `
        <div class="financial-metric">
          <span>Estimated Realized Capacity Value:</span>
          <span class="value">$${realizedValue.toLocaleString('en-CA', {maximumFractionDigits: 0})}</span>
        </div>
        <div class="financial-metric">
          <span>Total Relevant Cost (3-month):</span>
          <span class="value">$${totalCost.toLocaleString('en-CA', {maximumFractionDigits: 0})}</span>
        </div>
        <div class="financial-metric">
          <span>Estimated Net Economic Value:</span>
          <span class="value ${netValue >= 0 ? 'positive' : 'negative'}">$${netValue.toLocaleString('en-CA', {maximumFractionDigits: 0})}</span>
        </div>
        <div class="financial-metric">
          <span>Benefit-to-Cost Ratio:</span>
          <span class="value">${bcRatio.toFixed(2)}:1</span>
        </div>
        <div class="financial-metric">
          <span>Estimated Economic ROI:</span>
          <span class="value ${roi >= 0 ? 'positive' : 'negative'}">${roi.toFixed(1)}% (economic scenario)</span>
        </div>
      `;
    }
  },

  renderComparison() {
    const container = document.getElementById('comparison-container');
    if (!container) return;
    
    container.innerHTML = `
      <p>Scenario comparison feature allows side-by-side analysis of scenarios.</p>
      <p>Current scenario: ${this.scenarios.find(s => s.id === this.currentScenario)?.name}</p>
    `;
  },

  exportCSV() {
    const scenario = this.scenarios.find(s => s.id === this.currentScenario);
    let csv = 'NOW ASSIST ECONOMICS ANALYSIS\n';
    csv += `Scenario: ${scenario.name}\n`;
    csv += `Generated: ${new Date().toLocaleString('en-CA')}\n\n`;
    csv += 'ASSUMPTIONS\n';
    csv += `Experiment Duration (months),${scenario.assumptions.durationMonths}\n`;
    csv += `Available Assists,${scenario.assumptions.availableAssists}\n`;
    csv += `Annual Incident Volume,${scenario.assumptions.annualIncidents}\n\n`;
    csv += 'SKILLS\n';
    csv += 'Name,Adoption Rate,Minutes Saved,Labour Rate\n';
    scenario.skills.forEach(s => {
      csv += `"${s.name}",${s.adoptionRate},${s.minutesSaved},${s.labourRate}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `now-assist-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}