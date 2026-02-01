// Global data storage
let rawData = [];
let filteredData = [];

// Chart instances
let genderDistChart, bmiChart, caloriesChart;

// Colors matching your Power BI theme
const colors = {
  male: '#7cb87c',      // Green
  female: '#b0b0b0',    // Gray
  maleLight: 'rgba(124, 184, 124, 0.8)',
  femaleLight: 'rgba(176, 176, 176, 0.8)'
};

// Load CSV data
async function loadData() {
  try {
    const response = await fetch('gym_members_exercise_tracking.csv');
    const csvText = await response.text();

    Papa.parse(csvText, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: function(results) {
        rawData = results.data;
        filteredData = [...rawData];
        initializeDashboard();
      }
    });
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

// Initialize the dashboard
function initializeDashboard() {
  setupEventListeners();
  updateDashboard();
}

// Setup filter event listeners
function setupEventListeners() {
  // Gender filters
  document.getElementById('filterFemale').addEventListener('change', applyFilters);
  document.getElementById('filterMale').addEventListener('change', applyFilters);

  // Workout type filters
  document.getElementById('filterCardio').addEventListener('change', applyFilters);
  document.getElementById('filterHIIT').addEventListener('change', applyFilters);
  document.getElementById('filterStrength').addEventListener('change', applyFilters);
  document.getElementById('filterYoga').addEventListener('change', applyFilters);
  
  // Frequency range - dual sliders + number inputs
  document.getElementById('freqMin').addEventListener('change', function() {
    document.getElementById('freqMinSlider').value = this.value;
    applyFilters();
  });
  document.getElementById('freqMax').addEventListener('change', function() {
    document.getElementById('freqMaxSlider').value = this.value;
    applyFilters();
  });
  document.getElementById('freqMinSlider').addEventListener('input', function() {
    document.getElementById('freqMin').value = this.value;
    applyFilters();
  });
  document.getElementById('freqMaxSlider').addEventListener('input', function() {
    document.getElementById('freqMax').value = this.value;
    applyFilters();
  });

  // Age range - dual sliders + number inputs
  document.getElementById('ageMin').addEventListener('change', function() {
    document.getElementById('ageMinSlider').value = this.value;
    applyFilters();
  });
  document.getElementById('ageMax').addEventListener('change', function() {
    document.getElementById('ageMaxSlider').value = this.value;
    applyFilters();
  });
  document.getElementById('ageMinSlider').addEventListener('input', function() {
    document.getElementById('ageMin').value = this.value;
    applyFilters();
  });
  document.getElementById('ageMaxSlider').addEventListener('input', function() {
    document.getElementById('ageMax').value = this.value;
    applyFilters();
  });
}

// Apply filters to data
function applyFilters() {
  const showFemale = document.getElementById('filterFemale').checked;
  const showMale = document.getElementById('filterMale').checked;

  const showCardio = document.getElementById('filterCardio').checked;
  const showHIIT = document.getElementById('filterHIIT').checked;
  const showStrength = document.getElementById('filterStrength').checked;
  const showYoga = document.getElementById('filterYoga').checked;

  const freqMin = parseInt(document.getElementById('freqMin').value) || 2;
  const freqMax = parseInt(document.getElementById('freqMax').value) || 5;

  const ageMin = parseInt(document.getElementById('ageMin').value) || 18;
  const ageMax = parseInt(document.getElementById('ageMax').value) || 59;

  // If no gender selected, show all genders
  const anyGender = !showFemale && !showMale;
  // If no workout type selected, show all workout types
  const anyWorkout = !showCardio && !showHIIT && !showStrength && !showYoga;

  filteredData = rawData.filter(row => {
    // Gender filter (if none selected, show all)
    const genderMatch = anyGender || 
                       (showFemale && row.Gender === 'Female') ||
                       (showMale && row.Gender === 'Male');

    // Workout type filter (if none selected, show all)
    const workoutMatch = anyWorkout ||
                        (showCardio && row.Workout_Type === 'Cardio') ||
                        (showHIIT && row.Workout_Type === 'HIIT') ||
                        (showStrength && row.Workout_Type === 'Strength') ||
                        (showYoga && row.Workout_Type === 'Yoga');

    // Frequency filter - use the correct column name with spaces
    const freq = row['Workout_Frequency (days/week)'];
    const freqMatch = freq >= freqMin && freq <= freqMax;

    // Age filter
    const ageMatch = row.Age >= ageMin && row.Age <= ageMax;

    return genderMatch && workoutMatch && freqMatch && ageMatch;
  });

  updateDashboard();
}

// Update all dashboard components
function updateDashboard() {
  updateKPIs();
  updateGenderDistChart();
  updateBMIChart();
  updateCaloriesChart();
}

// Update KPI values
function updateKPIs() {
  if (filteredData.length === 0) {
    document.getElementById('avgMaxBpm').textContent = '--';
    document.getElementById('avgBpm').textContent = '--';
    document.getElementById('avgFatPct').textContent = '--';
    document.getElementById('avgCalories').textContent = '--';
    document.getElementById('avgDuration').textContent = '--';
    return;
  }

  const avgMaxBpm = average(filteredData.map(d => d.Max_BPM));
  const avgBpm = average(filteredData.map(d => d.Avg_BPM));
  const avgFatPct = average(filteredData.map(d => d.Fat_Percentage));
  const avgCalories = average(filteredData.map(d => d.Calories_Burned));
  const avgDuration = average(filteredData.map(d => d['Session_Duration (hours)']));

  document.getElementById('avgMaxBpm').textContent = avgMaxBpm.toFixed(2);
  document.getElementById('avgBpm').textContent = avgBpm.toFixed(2);
  document.getElementById('avgFatPct').textContent = avgFatPct.toFixed(2);
  document.getElementById('avgCalories').textContent = avgCalories.toFixed(2);
  document.getElementById('avgDuration').textContent = avgDuration.toFixed(2);
}

// Gender Distribution Chart with hover tooltips
function updateGenderDistChart() {
  const maleCount = filteredData.filter(d => d.Gender === 'Male').length;
  const femaleCount = filteredData.filter(d => d.Gender === 'Female').length;
  const total = maleCount + femaleCount;

  const malePercent = total > 0 ? ((maleCount / total) * 100).toFixed(2) : 0;
  const femalePercent = total > 0 ? ((femaleCount / total) * 100).toFixed(2) : 0;

  // Update legend
  document.getElementById('genderDistLegend').innerHTML = `
    <div class="legend-item">
      <span class="legend-dot" style="background: ${colors.male}"></span>
      Male ${maleCount} (${malePercent}%)
    </div>
    <div class="legend-item">
      <span class="legend-dot" style="background: ${colors.female}"></span>
      Female ${femaleCount} (${femalePercent}%)
    </div>
  `;

  const ctx = document.getElementById('genderDistChart').getContext('2d');

  if (genderDistChart) {
    genderDistChart.data.datasets[0].data = [maleCount, femaleCount];
    genderDistChart.update();
  } else {
    genderDistChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Male', 'Female'],
        datasets: [{
          data: [maleCount, femaleCount],
          backgroundColor: [colors.male, colors.female],
          borderWidth: 0,
          cutout: '60%'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            titleColor: '#333',
            bodyColor: '#333',
            borderColor: '#ddd',
            borderWidth: 1,
            cornerRadius: 8,
            padding: 12,
            displayColors: true,
            callbacks: {
              title: function(context) {
                return 'Gender';
              },
              label: function(context) {
                const label = context.label;
                const value = context.raw;
                const percentage = total > 0 ? ((value / total) * 100).toFixed(2) : 0;
                return `${label}: ${value} (${percentage}%)`;
              },
              afterLabel: function(context) {
                return `Count of Gender: ${context.raw}`;
              }
            }
          }
        }
      }
    });
  }
}

// BMI by Gender Chart with hover tooltips
function updateBMIChart() {
  const maleData = filteredData.filter(d => d.Gender === 'Male');
  const femaleData = filteredData.filter(d => d.Gender === 'Female');

  const maleBMI = maleData.length > 0 ? average(maleData.map(d => d.BMI)) : 0;
  const femaleBMI = femaleData.length > 0 ? average(femaleData.map(d => d.BMI)) : 0;
  const totalBMI = maleBMI + femaleBMI;

  const malePercent = totalBMI > 0 ? ((maleBMI / totalBMI) * 100).toFixed(0) : 0;
  const femalePercent = totalBMI > 0 ? ((femaleBMI / totalBMI) * 100).toFixed(0) : 0;

  // Update legend
  document.getElementById('bmiLegend').innerHTML = `
    <div class="legend-item">
      <span class="legend-dot" style="background: ${colors.female}"></span>
      Female ${femaleBMI.toFixed(1)}... (${femalePercent}%)
    </div>
    <div class="legend-item">
      <span class="legend-dot" style="background: ${colors.male}"></span>
      Male ${maleBMI.toFixed(1)}... (${malePercent}%)
    </div>
  `;

  const ctx = document.getElementById('bmiChart').getContext('2d');

  if (bmiChart) {
    bmiChart.data.datasets[0].data = [femaleBMI, maleBMI];
    bmiChart.update();
  } else {
    bmiChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Female', 'Male'],
        datasets: [{
          data: [femaleBMI, maleBMI],
          backgroundColor: [colors.female, colors.male],
          borderWidth: 0,
          cutout: '60%'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            titleColor: '#333',
            bodyColor: '#333',
            borderColor: '#ddd',
            borderWidth: 1,
            cornerRadius: 8,
            padding: 12,
            displayColors: true,
            callbacks: {
              title: function(context) {
                return 'Gender';
              },
              label: function(context) {
                const label = context.label;
                const value = context.raw.toFixed(2);
                const percentage = totalBMI > 0 ? ((context.raw / totalBMI) * 100).toFixed(0) : 0;
                return `${label}: ${value} (${percentage}%)`;
              },
              afterLabel: function(context) {
                return `Average BMI: ${context.raw.toFixed(2)}`;
              }
            }
          }
        }
      }
    });
  }
}

// Calories Burned vs Session Duration Chart with hover tooltips
function updateCaloriesChart() {
  // Group data by session duration (rounded) and calculate average calories
  const grouped = {};

  filteredData.forEach(d => {
    const duration = Math.round(d['Session_Duration (hours)'] * 100) / 100; // Round to 2 decimals
    if (!grouped[duration]) {
      grouped[duration] = [];
    }
    grouped[duration].push(d.Calories_Burned);
  });

  // Sort by duration and create chart data
  const sortedDurations = Object.keys(grouped).map(Number).sort((a, b) => a - b);
  const labels = sortedDurations;
  const data = sortedDurations.map(d => average(grouped[d]));

  const ctx = document.getElementById('caloriesChart').getContext('2d');

  if (caloriesChart) {
    caloriesChart.data.labels = labels;
    caloriesChart.data.datasets[0].data = data;
    caloriesChart.update();
  } else {
    caloriesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Average Calories Burned',
          data: data,
          borderColor: colors.male,
          backgroundColor: 'rgba(124, 184, 124, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 8,
          pointHoverBackgroundColor: colors.male,
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        scales: {
          x: {
            title: {
              display: true,
              text: 'Session_Duration (hours)',
              color: '#a0b0a0'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.1)'
            },
            ticks: {
              color: '#a0b0a0'
            }
          },
          y: {
            title: {
              display: true,
              text: 'Average of Calories_Burned',
              color: '#a0b0a0'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.1)'
            },
            ticks: {
              color: '#a0b0a0',
              callback: function(value) {
                if (value >= 1000) return (value / 1000) + 'K';
                return value;
              }
            },
            min: 0
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            titleColor: '#333',
            bodyColor: '#333',
            borderColor: '#ddd',
            borderWidth: 1,
            cornerRadius: 8,
            padding: 12,
            displayColors: true,
            callbacks: {
              title: function(context) {
                return `Session Duration: ${context[0].label} hours`;
              },
              label: function(context) {
                return `Average of Calories_Burned: ${context.raw.toFixed(2)}`;
              },
              afterBody: function(context) {
                const duration = context[0].label;
                return `\n● Average of Calories: ${context[0].raw.toFixed(0)}`;
              }
            }
          }
        }
      }
    });
  }
}

// Utility: Calculate average
function average(arr) {
  if (arr.length === 0) return 0;
  const validNums = arr.filter(n => typeof n === 'number' && !isNaN(n));
  if (validNums.length === 0) return 0;
  return validNums.reduce((a, b) => a + b, 0) / validNums.length;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', loadData);
