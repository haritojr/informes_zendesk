let rawData = [];
let chartInstance = null;

window.addEventListener('load', () => {
    // 1. Verificación de Datos
    if (!Core || !Core.hasData()) {
        window.location.href = 'index.html';
        return;
    }
    
    // 2. Carga segura de librería
    if (typeof Papa === 'undefined') {
        alert("Error: Librería PapaParse no cargada.");
        // Aquí NO hay preloader que ocultar porque se eliminó del HTML
        return;
    }

    try {
        Papa.parse(Core.getData(), {
            header: false,
            skipEmptyLines: true,
            complete: (results) => processData(results.data),
            error: (err) => { console.error(err); }
        });
    } catch(e) {
        console.error(e);
    }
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
    if (!rows || rows.length < 2) {
        alert("El archivo CSV parece estar vacío.");
        return;
    }

    const header = rows[0].map(c => String(c).toLowerCase().trim());
    let nameIdx = -1;
    let countIdx = -1;

    // Lógica estricta
    nameIdx = header.findIndex(h => h.includes('solicitante') || h.includes('requester'));

    if (nameIdx === -1) {
        nameIdx = header.findIndex(h => 
            (h.includes('nombre') || h.includes('user') || h.includes('cliente')) && 
            !h.includes('agente') && !h.includes('tecnico')
        );
    }

    if (nameIdx === -1 && header.length > 2) nameIdx = 2; // Fallback común

    countIdx = header.findIndex(h => h.includes('ticket') || h.includes('cantidad'));

    const counts = {};
    
    for(let i=1; i<rows.length; i++) {
        const row = rows[i];
        if (!row || row.length <= nameIdx) continue;

        const nameRaw = row[nameIdx];
        if(!nameRaw || typeof nameRaw !== 'string' || nameRaw.toLowerCase().includes('total')) continue;
        
        const name = nameRaw.trim();
        if(!name) continue;

        let qty = 1;
        if(countIdx !== -1 && row[countIdx]) {
            const parsed = parseFloat(row[countIdx]);
            qty = isNaN(parsed) ? 1 : parsed;
        }
        
        counts[name] = (counts[name] || 0) + qty;
    }

    rawData = Object.entries(counts)
        .map(([name, val]) => ({ name, value: val }))
        .sort((a,b) => b.value - a.value);

    updateUI();
}

function updateUI() {
    const total = rawData.reduce((a,b) => a + b.value, 0);
    
    const elTotal = document.getElementById('totalTickets');
    const elReqs = document.getElementById('totalRequesters');
    const elAvg = document.getElementById('avgTickets');

    if(elTotal) elTotal.innerText = total.toLocaleString();
    if(elReqs) elReqs.innerText = rawData.length.toLocaleString();
    if(elAvg) elAvg.innerText = rawData.length ? (total / rawData.length).toFixed(1) : '0';

    const canvas = document.getElementById('requesterChart');
    if(canvas) {
        const ctx = canvas.getContext('2d');
        const topData = rawData.slice(0, 15); // Top 15 para que no se vea apretado
        
        if(chartInstance) chartInstance.destroy();
        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: topData.map(d => d.name),
                datasets: [{
                    label: 'Tickets',
                    data: topData.map(d => d.value),
                    backgroundColor: '#c92228',
                    borderRadius: 4,
                    barPercentage: 0.8 // Barras más gruesas
                }]
            },
            options: {
                indexAxis: 'y', // <--- HORIZONTAL
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                    y: { grid: { display: false } }
                }
            }
        });
    }

    renderTable(rawData);
}

function renderTable(data) {
    const tbody = document.getElementById('dataTable');
    if(!tbody) return;
    
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" class="text-center p-4">No se encontraron datos</td></tr>';
        return;
    }

    tbody.innerHTML = data.map(d => `
        <tr>
            <td class="text-medium">${d.name}</td>
            <td class="text-right text-bold">${d.value}</td>
        </tr>
    `).join('');
}