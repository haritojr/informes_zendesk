document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    const cards = document.querySelectorAll('.card-link');
    
    const appContainer = document.getElementById('appContainer');
    const landingPage = document.getElementById('landingPage');
    const landingFileInput = document.getElementById('landingFileInput');
    const enterDashboardBtn = document.getElementById('enterDashboardBtn');

    initView();

    // Eventos Dashboard
    if(fileInput) fileInput.addEventListener('change', (e) => handleFileSelect(e));
    if(uploadArea) {
        uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('active'); });
        uploadArea.addEventListener('dragleave', () => { uploadArea.classList.remove('active'); });
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault(); uploadArea.classList.remove('active');
            if (e.dataTransfer.files.length) {
                fileInput.files = e.dataTransfer.files;
                handleFileSelect({ target: fileInput });
            }
        });
    }

    // Eventos Portada
    if(landingFileInput) landingFileInput.addEventListener('change', (e) => handleFileSelect(e, true));
    if(enterDashboardBtn) enterDashboardBtn.addEventListener('click', () => showDashboard());

    window.cleanAndRestart = function() { Core.clearData(); };

    function initView() {
        if (Core.hasData()) {
            showDashboard();
            updateDashboardUI();
            Core.togglePreloader(false); // Liberar ascensor si ya había datos
        } else {
            showLanding();
            Core.togglePreloader(false); // Liberar ascensor inicial
        }
    }

    function showDashboard() {
        if(landingPage) landingPage.classList.add('hidden');
        if(appContainer) appContainer.classList.remove('hidden');
        updateDashboardUI();
    }

    function showLanding() {
        if(appContainer) appContainer.classList.add('hidden');
        if(landingPage) landingPage.classList.remove('hidden');
    }

    function handleFileSelect(e, fromLanding = false) {
        const file = e.target.files[0];
        if (!file) return;

        if (file.name.split('.').pop().toLowerCase() !== 'csv') {
            alert("Por favor, seleccione un archivo .CSV");
            return;
        }

        // ACTIVAR ANIMACIÓN DE CARGA (ASCENSOR)
        Core.togglePreloader(true, "Procesando...");

        const reader = new FileReader();
        reader.onload = function(evt) {
            const success = Core.saveData(evt.target.result);
            if (success) {
                // Core.togglePreloader(false) gestionará el tiempo mínimo (3.5s)
                // para que la animación se vea completa.
                setTimeout(() => {
                    if (fromLanding) showDashboard();
                    updateDashboardUI();
                    Core.togglePreloader(false); 
                }, 100);
            } else {
                Core.togglePreloader(false);
            }
        };
        reader.readAsText(file);
    }

    function updateDashboardUI() {
        if (Core.hasData()) {
            if(uploadArea) {
                uploadArea.classList.add('success');
                uploadArea.innerHTML = `
                    <div class="text-green font-bold mb-2">¡Datos en Memoria!</div>
                    <p class="text-sm text-muted mb-4">El sistema está listo para el análisis.</p>
                    <button onclick="cleanAndRestart()" class="btn-upload btn-secondary">Borrar y Reiniciar</button>
                `;
            }
            cards.forEach(card => card.classList.remove('disabled'));
        } else {
            cards.forEach(card => card.classList.add('disabled'));
        }
    }
});