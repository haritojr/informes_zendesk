let rawData = [];
let chartInstance = null;

window.addEventListener('load', () => {
    if (!Core.hasData()) {
        window.location.href = 'index.html';
        return;
    }
    
    Papa.parse(Core.getData(), {
        header: false, skipEmptyLines: true,
        complete: (results) => processData(results.data)
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    if(searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            renderTable(rawData.filter(d => d.name.toLowerCase().includes(term)));
        });
    }
});

function processData(rows) {
    let orgIdx = 0, countIdx = -1;
    const header = rows[0].map(c => String(c).toLowerCase());
    
    header.forEach((h, i) => {
        if (h.includes('organiz') || h.includes('empresa')) orgIdx = i;
        if (h.includes('ticket') || h.includes('cantidad')) countIdx = i;
    });

    const counts = {};
    for(let i=1; i<rows.length; i++) {
        const row = rows[i];
        const org = row[orgIdx];
        if(!org || org.toLowerCase().includes('total')) continue;
        
        let qty = 1;
        if(countIdx !== -1) qty = parseFloat(row[countIdx]) || 1;
        counts[org] = (counts[org] || 0) + qty;
    }

    rawData = Object.entries(counts)
        .map(([name, val]) => ({ name, value: val }))
        .sort((a,b) => b.value - a.value);

    updateUI();
    Core.togglePreloader(false);
}

function updateUI() {
    const total = rawData.reduce((a,b) => a + b.value, 0);
    
    const elTotal = document.getElementById('totalTickets');
    const elOrgs = document.getElementById('totalOrgs');
    const elAvg = document.getElementById('avgTickets');

    if(elTotal) elTotal.innerText = total.toLocaleString();
    if(elOrgs) elOrgs.innerText = rawData.length.toLocaleString();
    if(elAvg) elAvg.innerText = rawData.length ? (total / rawData.length).toFixed(1) : '0';

    const canvas = document.getElementById('orgChart');
    if(canvas) {
        const ctx = canvas.getContext('2d');
        const top20 = rawData.slice(0, 20);
        
        if(chartInstance) chartInstance.destroy();
        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: top20.map(d => d.name),
                datasets: [{
                    label: 'Tickets',
                    data: top20.map(d => d.value),
                    backgroundColor: '#c92228',
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y', // Barras horizontales
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    }

    renderTable(rawData);
}

function renderTable(data) {
    const tbody = document.getElementById('dataTable');
    if(!tbody) return;
    tbody.innerHTML = data.map(d => `
        <tr>
            <td class="text-medium">${d.name}</td>
            <td class="text-right text-bold">${d.value}</td>
        </tr>
    `).join('');
}