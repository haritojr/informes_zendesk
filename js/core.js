const APP_KEY = 'mp_tickets_data';

const Core = {
    loadingStartTime: 0, 

    // Preloader: Ahora verifica si el elemento existe antes de actuar
    togglePreloader: (show, text = "Cargando...") => {
        const el = document.getElementById('preloader');
        const txtEl = document.getElementById('preloaderText');
        
        // SI NO EXISTE EL PRELOADER (Páginas internas), SALIMOS SIN ERROR
        if (!el) return;

        if (txtEl) txtEl.innerText = text;
        
        if (show) {
            Core.loadingStartTime = Date.now();
            el.classList.remove('hidden');
            void el.offsetWidth; 
            el.style.opacity = '1';
        } else {
            const minDuration = 5000; // 5 segundos para ver el ascensor
            const elapsed = Date.now() - Core.loadingStartTime;
            const remaining = minDuration - elapsed;

            if (remaining > 0) {
                console.log(`Esperando ${remaining}ms para animación...`);
                setTimeout(() => hideElement(el), remaining);
            } else {
                hideElement(el);
            }
        }

        function hideElement(element) {
            element.style.opacity = '0';
            setTimeout(() => element.classList.add('hidden'), 500);
        }
    },

    saveData: (csvText) => {
        try {
            sessionStorage.setItem(APP_KEY, csvText);
            return true;
        } catch (e) {
            console.error("Storage Error", e);
            alert("Error: Archivo muy grande.");
            return false;
        }
    },

    getData: () => sessionStorage.getItem(APP_KEY),

    clearData: () => {
        sessionStorage.removeItem(APP_KEY);
        window.location.reload();
    },

    hasData: () => {
        const data = sessionStorage.getItem(APP_KEY);
        return data && data.length > 0;
    }
};

window.addEventListener('load', () => {
    // Configuración del Sidebar (común a todas las páginas)
    const toggleBtn = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('appSidebar');

    if (toggleBtn && sidebar) {
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
});