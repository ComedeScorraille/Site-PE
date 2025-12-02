fetch('/http/Sidebar/sidebar.html')
.then(response => response.text())
.then(data => {
    document.body.insertAdjacentHTML('afterbegin', data);

    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const navbar = document.getElementById('navbar');
    const userDropdown = document.getElementById('userDropdown');
    const dropdownToggle = document.getElementById('dropdownToggle');
    const userMenuTrigger = document.querySelector('.user-menu-trigger');
    const profileAvatar = document.getElementById('profileAvatar'); 
    
    // ⭐️ Cible du conteneur de titre ⭐️
    const navbarTitle = document.getElementById('navbarTitle');

    const defaultPhotoPath = "/http/Compte/Photo_de_profil/Default.png";
    const photoBaseUrl = "/http/Compte/Photo_de_profil/";
    const closeDelay = 300; 
    let sidebarCloseTimeout = null;
    let dropdownCloseTimeout = null; 

    // ===============================================
    // ⭐️ GESTION LOGIQUE DU TITRE (NOUVEAU) ⭐️
    // ===============================================
    // Le script vérifie si la page a défini un titre spécifique
    if (navbarTitle) {
        if (typeof window.PAGE_TITLE !== 'undefined' && window.PAGE_TITLE) {
            // Si la page a défini un titre, on l'utilise
            navbarTitle.textContent = window.PAGE_TITLE;
        } else {
            // Sinon, titre par défaut (Optionnel)
            navbarTitle.textContent = "Mon Permis"; 
        }
    }

    // ===============================================
    // ⭐️ FONCTIONS ASYNCHRONES USER ⭐️
    // ===============================================
    async function getUserData() {
        try {
            const response = await fetch('/http/Sidebar/get_user_statut.php'); 
            const data = await response.json();
            return data.data || data; 
        } catch (error) {
            console.error("Erreur data user:", error); 
            return { photo_profil: null }; 
        }
    }

    async function initializeUserMenu() {
        const userData = await getUserData();

        if (profileAvatar) {
            const photoFileName = userData.photo_profil;
            if (photoFileName && photoFileName !== 'Default.png') {
                profileAvatar.src = photoBaseUrl + photoFileName;
            } else {
                profileAvatar.src = defaultPhotoPath;
            }
        }

        if (userDropdown) {
            const myTroopLink = document.createElement('a');
            myTroopLink.href = "/http/Troupe/troupe.html"; 
            myTroopLink.textContent = "Ma troupe";
            
            const logoutLink = userDropdown.querySelector('.logout');
            const divider = userDropdown.querySelector('.divider');

            if (divider) userDropdown.insertBefore(myTroopLink, divider); 
            else if (logoutLink) userDropdown.insertBefore(myTroopLink, logoutLink);
        }
    }

    // ===============================================
    // ⭐️ GESTION DES MENUS (Classique) ⭐️
    // ===============================================
    function openDropdown() {
        if (userDropdown && userDropdown.style.display !== 'block') {
             userDropdown.style.display = 'block';
             dropdownToggle.style.transform = 'rotate(180deg)';
        }
    }

    function closeDropdown() {
        if (userDropdown && userDropdown.style.display === 'block') {
            userDropdown.style.display = 'none';
            dropdownToggle.style.transform = 'rotate(0deg)';
        }
    }

    function closeSidebar() {
        if (sidebar.classList.contains('active')) {
            sidebar.classList.remove('active');
            document.body.classList.remove('sidebar-open');
        }
    }

    // --- INITIALISATION ---
    initializeUserMenu(); 

    // --- EVÈNEMENTS SIDEBAR ---
    menuToggle.addEventListener('mouseenter', () => {
        if (!sidebar.classList.contains('active')) {
            sidebar.classList.add('active');
            document.body.classList.add('sidebar-open');
        }
    });
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
            document.body.classList.toggle('sidebar-open'); 
        });
    }

    if (sidebar && navbar) {
        const sidebarAndNavbar = [sidebar, navbar];
        sidebarAndNavbar.forEach(el => el.addEventListener('mouseenter', () => clearTimeout(sidebarCloseTimeout)));
        sidebarAndNavbar.forEach(el => {
            el.addEventListener('mouseleave', (e) => {
                if (!sidebarAndNavbar.some(el => el.contains(e.relatedTarget))) {
                    dropdownCloseTimeout = setTimeout(closeSidebar, closeDelay);
                }
            });
        });
    }
    
    // --- EVÈNEMENTS DROPDOWN ---
    if (userMenuTrigger && userDropdown && navbar) { 
        userMenuTrigger.addEventListener('mouseenter', openDropdown);
        const elementsToStayOn = [userMenuTrigger, userDropdown]; 
        elementsToStayOn.forEach(el => el.addEventListener('mouseenter', () => clearTimeout(dropdownCloseTimeout)));
        elementsToStayOn.forEach(el => {
            el.addEventListener('mouseleave', (e) => {
                if (!elementsToStayOn.some(el => el.contains(e.relatedTarget))) {
                    dropdownCloseTimeout = setTimeout(closeDropdown, closeDelay);
                }
            });
        });

        userMenuTrigger.addEventListener('click', (e) => {
            const isClickOnLink = e.target.closest('.dropdown-menu a');
            if (userDropdown.style.display === 'block' && isClickOnLink) {
                 closeDropdown(); return; 
            }
            e.preventDefault(); e.stopPropagation(); 
            if (userDropdown.style.display === 'block') { closeDropdown(); } 
            else { openDropdown(); closeSidebar(); }
        });
    }

    document.addEventListener('click', (e) => {
        const isMenuToggleClicked = menuToggle && menuToggle.contains(e.target);
        if (sidebar.classList.contains('active') && !sidebar.contains(e.target) && !isMenuToggleClicked) {
            closeSidebar(); 
        }
        const isUserMenuTriggerClicked = userMenuTrigger && userMenuTrigger.contains(e.target);
        if (userDropdown && userDropdown.style.display === 'block' && !isUserMenuTriggerClicked) {
             if (!userDropdown.contains(e.target)) closeDropdown();
        }
    });
});