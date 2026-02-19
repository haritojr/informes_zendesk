let rawData = [];

document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('appSidebar');

    if(toggleBtn && sidebar) {
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
    
    const searchInput = document.getElementById('searchInput');
    if(searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = rawData.filter(d => d.name.toLowerCase().includes(term));
            renderTable(filtered);
        });
    }
});

window.addEventListener('load', () => {
    if (!Core.hasData()) {
        window.location.href = 'index.html';
        return;
    }
    
    Papa.parse(Core.getData(), {
        header: false, skipEmptyLines: true,
        complete: (results) => processData(results.data),
        error: () => Core.togglePreloader(false)
    });
});

function processData(rows) {
    if (!rows || rows.length < 2) { Core.togglePreloader(false); return; }

    const header = rows[0].map(c => String(c).toLowerCase().trim());
    
    let orgIdx = -1;
    let reqIdx = -1;
    let countIdx = -1;

    // --- DETECCIÓN DE COLUMNAS ---
    orgIdx = header.findIndex(h => h.includes('organiz')); // "Nombre de organización del ticket"
    
    // Solicitante: Búsqueda estricta
    reqIdx = header.indexOf('nombre del solicitante');
    if (reqIdx === -1) reqIdx = header.findIndex(h => h.includes('solicitante') && !h.includes('agente'));
    
    countIdx = header.findIndex(h => h.includes('ticket') || h.includes('cantidad')); // ID del ticket a veces sirve de conteo

    const tree = {};

    for(let i=1; i<rows.length; i++) {
        const row = rows[i];
        if(!row) continue;

        const org = row[orgIdx];
        if(!org || org.toLowerCase().includes('total')) continue;
        
        // Si no detectamos columna solicitante, usamos "Desconocido"
        const req = (reqIdx !== -1 && row[reqIdx]) ? row[reqIdx] : "Sin Identificar";
        
        let qty = 1; 
        // En este informe, cada fila es 1 ticket, así que qty=1 por defecto está bien.
        
        if(!tree[org]) tree[org] = { total: 0, reqs: {} };
        tree[org].total += qty;
        tree[org].reqs[req] = (tree[org].reqs[req] || 0) + qty;
    }

    rawData = Object.entries(tree).map(([name, data]) => ({
        name,
        total: data.total,
        users: Object.entries(data.reqs).map(([r, c]) => ({ name: r, count: c })).sort((a,b)=>b.count-a.count)
    })).sort((a,b) => b.total - a.total);

    renderTable(rawData);
    Core.togglePreloader(false);
}

function renderTable(data) {
    const tbody = document.getElementById('dataTable');
    if(!tbody) return;
    tbody.innerHTML = '';

    data.forEach((org, idx) => {
        const tr = document.createElement('tr');
        tr.className = 'row-parent';
        tr.onclick = () => toggleRow(tr, `detail-${idx}`);
        tr.innerHTML = `
            <td><span class="toggle-icon">▶</span></td>
            <td class="text-bold">${org.name}</td>
            <td>${org.users.length}</td>
            <td class="text-right text-bold">${org.total}</td>
        `;
        tbody.appendChild(tr);

        const trChild = document.createElement('tr');
        trChild.id = `detail-${idx}`;
        trChild.className = 'row-child';
        
        const innerRows = org.users.map(u => `
            <tr>
                <td>${u.name}</td>
                <td class="text-right">${u.count}</td>
            </tr>
        `).join('');

        trChild.innerHTML = `
            <td colspan="4" class="p-0" style="padding:0">
                <table class="nested-table">
                    <thead><tr><th>Solicitante</th><th class="text-right">Tickets</th></tr></thead>
                    <tbody>${innerRows}</tbody>
                </table>
            </td>
        `;
        tbody.appendChild(trChild);
    });
}

function toggleRow(tr, childId) {
    tr.classList.toggle('expanded');
    const child = document.getElementById(childId);
    if(child) child.classList.toggle('show');
}