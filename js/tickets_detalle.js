let fullData = {};

window.addEventListener('load', () => {
    if (!Core || !Core.hasData()) {
        window.location.href = 'index.html';
        return;
    }
    
    if (typeof Papa === 'undefined' || window.papaError) {
        alert("Error de conexión: Librería PapaParse no disponible.");
        Core.togglePreloader(false);
        return;
    }
    
    const csv = Core.getData();
    
    Papa.parse(csv, {
        header: true, // Parseo con cabeceras activado para acceder por nombre
        skipEmptyLines: true, 
        complete: (results) => processData(results.data, results.meta.fields),
        error: (err) => { console.error(err); Core.togglePreloader(false); }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const orgSearch = document.getElementById('orgSearch');
    if(orgSearch) {
        orgSearch.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const items = document.querySelectorAll('.org-list-item');
            items.forEach(item => {
                const txt = item.innerText.toLowerCase();
                item.style.display = txt.includes(term) ? 'block' : 'none';
            });
        });
    }
});

function processData(rows, headers) {
    if (!headers) { Core.togglePreloader(false); return; }

    // Detectar nombres exactos de columnas del CSV proporcionado
    const colOrg = headers.find(h => h.toLowerCase().includes('organiz'));
    
    // Búsqueda específica para tu CSV
    const colReq = headers.find(h => h === 'Nombre del solicitante') || 
                   headers.find(h => h.toLowerCase().includes('solicitante') && !h.toLowerCase().includes('agente'));

    const colAgent = headers.find(h => h === 'Nombre del agente asignado') || 
                     headers.find(h => h.toLowerCase().includes('agente') || h.toLowerCase().includes('asignado'));
                     
    const colTime = headers.find(h => h.toLowerCase().includes('tiempo') || h.toLowerCase().includes('min'));
    const colDate = headers.find(h => h.toLowerCase().includes('creado') || h.toLowerCase().includes('fecha'));
    const colId = headers.find(h => h.toLowerCase().includes('id'));

    fullData = {};
    
    rows.forEach(row => {
        const org = row[colOrg];
        if(org) {
            if(!fullData[org]) fullData[org] = [];
            
            // Extracción robusta
            let timeVal = 0;
            if (colTime && row[colTime]) {
                timeVal = parseFloat(row[colTime].replace(',', '.')) || 0;
            }

            fullData[org].push({
                id: colId ? (row[colId] || '-') : '-',
                req: colReq ? (row[colReq] || 'Desc.') : 'Desc.',
                agent: colAgent ? (row[colAgent] || 'Sin Asignar') : 'Sin Asignar',
                date: colDate ? (row[colDate] || '-') : '-',
                time: timeVal
            });
        }
    });

    renderList(Object.keys(fullData).sort());
    Core.togglePreloader(false);
}

function renderList(orgs) {
    const list = document.getElementById('orgList');
    if(!list) return;
    list.innerHTML = '';
    
    if(orgs.length === 0) {
        list.innerHTML = '<div class="p-4 text-center text-muted text-sm">Sin datos disponibles</div>';
        return;
    }

    orgs.forEach(org => {
        const div = document.createElement('div');
        div.className = 'org-list-item';
        div.innerText = org;
        div.onclick = () => showDetail(org, div);
        list.appendChild(div);
    });
}

function showDetail(org, el) {
    document.querySelectorAll('.org-list-item').forEach(d => d.classList.remove('active'));
    el.classList.add('active');

    const prompt = document.getElementById('selectPrompt');
    const view = document.getElementById('detailView');
    
    if(prompt) prompt.classList.add('hidden');
    if(view) view.classList.remove('hidden');

    const tickets = fullData[org] || [];
    
    document.getElementById('detailTitle').innerText = org;
    document.getElementById('detailTotal').innerText = tickets.length;
    
    const sumTime = tickets.reduce((a,b) => a + b.time, 0);
    document.getElementById('detailTimeTotal').innerText = sumTime.toFixed(1);
    document.getElementById('detailAvg').innerText = tickets.length ? (sumTime / tickets.length).toFixed(1) : '0';

    const tbody = document.getElementById('detailTableBody');
    if(tbody) {
        tbody.innerHTML = tickets.map(t => `
            <tr>
                <td class="text-mono text-bold">#${t.id}</td>
                <td>${t.req}</td>
                <td class="text-muted italic text-sm">${t.agent}</td>
                <td class="text-sm">${t.date.split(' ')[0]}</td>
                <td class="text-right text-bold">${t.time}</td>
            </tr>
        `).join('');
    }
}