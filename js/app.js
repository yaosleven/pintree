/**
 * Pintree - Bookmark Management Application
 * Main JavaScript file for handling UI interactions and bookmark rendering
 */

// ==================== Sidebar Management ====================

/**
 * Initialize sidebar functionality for mobile off-canvas menu
 */
function initSidebar() {
  const openSidebarButton = document.getElementById('open-sidebar-button');
  const closeSidebarButton = document.getElementById('close-sidebar-button');
  const offCanvasMenu = document.getElementById('off-canvas-menu');
  const offCanvasBackdrop = document.getElementById('off-canvas-backdrop');
  const offCanvasContent = document.getElementById('off-canvas-content');

  if (!openSidebarButton || !closeSidebarButton) return;

  // Function to open the sidebar
  const openSidebar = () => {
    offCanvasMenu.classList.remove('hidden');
    setTimeout(() => {
      offCanvasBackdrop.classList.add('opacity-100');
      offCanvasContent.classList.add('translate-x-0');
    }, 10);
  };

  // Function to close the sidebar
  const closeSidebar = () => {
    offCanvasBackdrop.classList.remove('opacity-100');
    offCanvasContent.classList.remove('translate-x-0');
    setTimeout(() => {
      offCanvasMenu.classList.add('hidden');
    }, 300);
  };

  // Event listeners for open and close buttons
  openSidebarButton.addEventListener('click', openSidebar);
  closeSidebarButton.addEventListener('click', closeSidebar);
  offCanvasBackdrop.addEventListener('click', closeSidebar);
}

// ==================== Search Functionality ====================

/**
 * Search bookmarks by query
 * @param {string} query - Search query string
 */
function searchBookmarks(query) {
  fetch('json/pintree.json')
    .then(response => response.json())
    .then(data => {
      const results = searchInData(data, query.toLowerCase());
      renderBookmarks(results, [{ title: 'Search Results', children: results }]);
      document.getElementById('clearSearchButton').classList.remove('hidden');
    })
    .catch(error => console.error('Error searching bookmarks:', error));
}

/**
 * Recursively search through bookmark data
 * @param {Array} data - Bookmark data array
 * @param {string} query - Lowercase search query
 * @returns {Array} - Matching results
 */
function searchInData(data, query) {
  let results = [];
  data.forEach(item => {
    if (item.title.toLowerCase().includes(query)) {
      results.push(item);
    }
    if (item.children) {
      const childResults = searchInData(item.children, query);
      if (childResults.length > 0) {
        results = results.concat(childResults);
      }
    }
  });
  return results;
}

/**
 * Clear search results and reset UI to default state
 */
function clearSearchResults() {
  fetch('json/pintree.json')
    .then(response => response.json())
    .then(data => {
      const secondLayer = data[0].children;
      renderNavigation(secondLayer, document.getElementById('navigation'));
      renderBookmarks(secondLayer, [{ title: 'Bookmark', children: secondLayer }]);
      document.getElementById('searchInput').value = '';
      document.getElementById('clearSearchButton').classList.add('hidden');
    })
    .catch(error => console.error('Error clearing search results:', error));
}

// ==================== Card Creation ====================

/**
 * Create a bookmark card element
 * @param {string} title - Bookmark title
 * @param {string} url - Bookmark URL
 * @param {string} icon - Icon URL
 * @returns {HTMLElement} - Card element
 */
function createCard(title, url, icon) {
  const card = document.createElement('div');
  card.className = 'cursor-pointer flex items-center hover:shadow-sm transition-shadow p-4 bg-white shadow-sm ring-1 ring-gray-900/5 dark:pintree-ring-gray-800 rounded-lg hover:bg-gray-100 dark:pintree-bg-gray-900 dark:hover:pintree-bg-gray-800';
  card.onclick = () => window.open(url, '_blank');

  const cardIcon = document.createElement('img');
  cardIcon.src = icon || 'assets/default-icon.svg';
  cardIcon.alt = title;
  cardIcon.className = 'w-8 h-8 mr-4 rounded-full flex-shrink-0 card-icon-bg';

  // Handle broken image URLs
  cardIcon.onerror = () => {
    cardIcon.src = 'assets/default-icon.svg';
  };

  const cardContent = document.createElement('div');
  cardContent.className = 'flex flex-col overflow-hidden';

  const cardTitle = document.createElement('h2');
  cardTitle.className = 'text-sm font-medium mb-1 truncate dark:text-gray-400';
  cardTitle.innerText = title;

  // Clean URL by removing http(s) and trailing slash
  const cleanUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const cardUrl = document.createElement('p');
  cardUrl.className = 'text-xs text-gray-400 dark:text-gray-600 dark:hover:text-gray-400 truncate';
  cardUrl.innerText = cleanUrl;

  cardContent.appendChild(cardTitle);
  cardContent.appendChild(cardUrl);

  card.appendChild(cardIcon);
  card.appendChild(cardContent);

  return card;
}

/**
 * Create a folder card element
 * @param {string} title - Folder title
 * @param {Array} children - Folder children
 * @param {Array} path - Current navigation path
 * @returns {HTMLElement} - Folder card element
 */
function createFolderCard(title, children, path) {
  const card = document.createElement('div');
  card.className = 'folder-card text-gray rounded-lg cursor-pointer flex flex-col items-center';
  card.onclick = () => {
    const newPath = path.concat({ title, children });
    renderBookmarks(children, newPath);
    updateSidebarActiveState(newPath);
  };

  const cardIcon = document.createElement('div');
  cardIcon.innerHTML = `
    <svg viewBox="0 0 100 80" class="folder__svg">
      <rect x="0" y="0" width="100" height="80" class="folder__back" />
      <rect x="15" y="8" width="70" height="60" class="paper-1" />
      <rect x="10" y="18" width="80" height="50" class="paper-2" />
      <rect x="0" y="10" width="100" height="70" class="folder__front" />
      <rect x="0" y="10" width="100" height="70" class="folder__front right" />
    </svg>
  `;
  cardIcon.className = 'mb-2';

  const cardTitle = document.createElement('h2');
  cardTitle.className = 'text-xs font-normal text-center w-full truncate dark:text-gray-400';
  cardTitle.innerText = title;

  card.appendChild(cardIcon);
  card.appendChild(cardTitle);

  return card;
}

// ==================== Navigation Rendering ====================

/**
 * Render sidebar navigation from folder data
 * @param {Array} folders - Array of folder objects
 * @param {HTMLElement} container - Container element
 * @param {boolean} isFirstRender - Whether this is the initial render
 * @param {Array} path - Current navigation path
 */
function renderNavigation(folders, container, isFirstRender = false, path = []) {
  if (!container) return;
  
  container.innerHTML = '';
  folders.forEach((folder, index) => {
    if (folder.type === 'folder') {
      const navItem = document.createElement('li');
      navItem.className = 'items-center group flex justify-between gap-x-3 rounded-md p-2 text-gray-700 dark:text-gray-400 hover:text-main-500 hover:bg-gray-50 dark:hover:pintree-bg-gray-800 bg-opacity-50';

      const navLinkContainer = document.createElement('div');
      navLinkContainer.className = 'flex items-center space-x-2 truncate';

      const folderIcon = document.createElement('span');
      folderIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7a2 2 0 012-2h4l2 2h7a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></svg>';

      const navLink = document.createElement('a');
      navLink.className = 'flex text-sm leading-6 font-semibold dark:text-gray-400';
      navLink.innerText = folder.title;

      navLinkContainer.appendChild(folderIcon);
      navLinkContainer.appendChild(navLink);

      const toggleIcon = document.createElement('span');
      toggleIcon.className = 'ml-2 transform transition-transform';
      toggleIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>';

      navItem.appendChild(navLinkContainer);
      if (folder.children && folder.children.length > 0) {
        navItem.appendChild(toggleIcon);
      }
      container.appendChild(navItem);

      if (folder.children && folder.children.length > 0) {
        const subList = document.createElement('ul');
        subList.className = 'ml-4 space-y-2 hidden';
        renderNavigation(folder.children, subList, false, path.concat({ title: folder.title, children: folder.children }));
        container.appendChild(subList);

        if (isFirstRender && index === 0) {
          subList.classList.remove('hidden');
          toggleIcon.classList.add('rotate-90');
        }

        navItem.onclick = (e) => {
          e.stopPropagation();
          document.querySelectorAll('#navigation .sidebar-active').forEach(el => el.classList.remove('sidebar-active'));
          navItem.classList.add('sidebar-active');
          subList.classList.toggle('hidden');
          if (subList.children.length > 0) {
            toggleIcon.classList.toggle('rotate-90');
          }
          renderBookmarks(folder.children, path.concat({ title: folder.title, children: folder.children }));
        };
      } else {
        navItem.onclick = (e) => {
          e.stopPropagation();
          document.querySelectorAll('#navigation .sidebar-active').forEach(el => el.classList.remove('sidebar-active'));
          navItem.classList.add('sidebar-active');
          renderBookmarks(folder.children, path.concat({ title: folder.title, children: folder.children }));
        };
      }
    }
  });
}

// ==================== Breadcrumbs Rendering ====================

/**
 * Render breadcrumbs for navigation path
 * @param {Array} path - Array of path items with title and children
 */
function renderBreadcrumbs(path) {
  const breadcrumbsPath = document.getElementById('breadcrumbs-path');
  if (!breadcrumbsPath) return;
  
  breadcrumbsPath.innerHTML = '';

  path.forEach((item, index) => {
    const breadcrumb = document.createElement('span');
    breadcrumb.className = 'cursor-pointer hover:underline';
    breadcrumb.innerText = item.title;
    breadcrumb.onclick = () => {
      const newPath = path.slice(0, index + 1);
      renderBookmarks(item.children, newPath);
      updateSidebarActiveState(newPath);
      document.getElementById('clearSearchButton').classList.add('hidden');
    };

    breadcrumbsPath.appendChild(breadcrumb);

    if (index < path.length - 1) {
      const separator = document.createElement('span');
      separator.innerText = ' > ';
      breadcrumbsPath.appendChild(separator);
    }
  });
}

// ==================== Sidebar Active State ====================

/**
 * Update the active state of sidebar items based on current path
 * @param {Array} path - Current navigation path
 */
function updateSidebarActiveState(path) {
  document.querySelectorAll('#navigation .sidebar-active').forEach(el => el.classList.remove('sidebar-active'));

  let currentNav = document.getElementById('navigation');

  path.forEach((item, index) => {
    if (!currentNav) return;
    
    const items = currentNav.querySelectorAll('li');
    items.forEach(navItem => {
      const navLink = navItem.querySelector('a');
      if (navLink && navLink.innerText === item.title) {
        if (index === path.length - 1) {
          navItem.classList.add('sidebar-active');
        }

        if (index < path.length - 1) {
          const subList = navItem.querySelector('ul');
          if (subList) {
            subList.classList.remove('hidden');
            currentNav = subList;
          }
        }
      }
    });
  });
}

// ==================== No Results Message ====================

/**
 * Display a message when no search results are found
 */
function showNoResultsMessage() {
  const container = document.getElementById('bookmarks');
  if (!container) return;
  
  container.innerHTML = '';

  const messageContainer = document.createElement('div');
  messageContainer.className = 'flex flex-col items-center justify-center h-full';

  const icon = document.createElement('svg');
  icon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  icon.setAttribute('class', 'h-16 w-16 text-gray-500');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('stroke', 'currentColor');
  icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m9-3a9 9 0 11-18 0 9 9 0 0118 0z" />';

  const title = document.createElement('h2');
  title.className = 'text-gray-500 text-xl font-semibold mt-4';
  title.innerText = 'Oops, Nothing to See Here!';

  const message = document.createElement('p');
  message.className = 'text-gray-500 mt-2';
  message.innerText = 'Try another search or discover more cool stuff elsewhere!';

  messageContainer.appendChild(icon);
  messageContainer.appendChild(title);
  messageContainer.appendChild(message);

  container.appendChild(messageContainer);
}

// ==================== Bookmarks Rendering ====================

/**
 * Render bookmarks from data
 * @param {Array} data - Bookmark data array
 * @param {Array} path - Current navigation path
 */
function renderBookmarks(data, path) {
  const container = document.getElementById('bookmarks');
  if (!container) return;
  
  container.innerHTML = '';

  // Render breadcrumbs
  renderBreadcrumbs(path);

  // Separate folders and links
  const folders = data.filter(item => item.type === 'folder');
  const links = data.filter(item => item.type === 'link');

  if (folders.length === 0 && links.length === 0) {
    showNoResultsMessage();
    return;
  }

  // Create folder section
  if (folders.length > 0) {
    const folderSection = document.createElement('div');
    folderSection.className = 'grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 2xl:grid-cols-12 gap-6';
    folders.forEach(folder => {
      const card = createFolderCard(folder.title, folder.children, path);
      folderSection.appendChild(card);
    });
    container.appendChild(folderSection);
  }

  // Add separator line if there are links
  if (folders.length > 0 && links.length > 0) {
    const separator = document.createElement('hr');
    separator.className = 'my-1 border-t-1 border-gray-200 dark:pintree-border-gray-800';
    container.appendChild(separator);
  }

  // Create link section
  if (links.length > 0) {
    const linkSection = document.createElement('div');
    linkSection.className = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-6';
    links.forEach(link => {
      const card = createCard(link.title, link.url, link.icon);
      linkSection.appendChild(card);
    });
    container.appendChild(linkSection);
  }

  // Update sidebar active state
  updateSidebarActiveState(path);
}

// ==================== Theme Management ====================

/**
 * Apply dark theme
 */
function applyDarkTheme() {
  document.documentElement.classList.add('dark');
  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  if (sunIcon) sunIcon.classList.add('hidden');
  if (moonIcon) moonIcon.classList.remove('hidden');
}

/**
 * Apply light theme
 */
function applyLightTheme() {
  document.documentElement.classList.remove('dark');
  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  if (sunIcon) sunIcon.classList.remove('hidden');
  if (moonIcon) moonIcon.classList.add('hidden');
}

/**
 * Toggle theme between dark and light
 */
function toggleTheme() {
  if (document.documentElement.classList.contains('dark')) {
    applyLightTheme();
  } else {
    applyDarkTheme();
  }
}

/**
 * Apply color theme based on preference
 * @param {string} theme - 'dark' or 'light'
 */
function applyColorTheme(theme) {
  if (theme === 'dark') {
    applyDarkTheme();
  } else {
    applyLightTheme();
  }
}

/**
 * Initialize theme functionality
 */
function initTheme() {
  const themeToggleButton = document.getElementById('themeToggleButton');
  if (themeToggleButton) {
    themeToggleButton.addEventListener('click', toggleTheme);
  }

  // Automatically apply theme according to system theme settings
  const prefersDarkTheme = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyColorTheme(prefersDarkTheme ? 'dark' : 'light');

  // Listen for changes in the color theme
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    applyColorTheme(event.matches ? 'dark' : 'light');
  });
}

// ==================== Data Loading ====================

/**
 * Load and render bookmark data
 */
function loadBookmarks() {
  fetch('json/pintree.json')
    .then(response => response.json())
    .then(data => {
      // Hide loading spinner
      const loadingSpinner = document.getElementById('loading-spinner');
      if (loadingSpinner) loadingSpinner.style.display = 'none';

      const firstLayer = data;
      
      // Render navigation using the first layer of data
      renderNavigation(firstLayer, document.getElementById('navigation'), true);
      
      // Render bookmarks using the first layer of data
      renderBookmarks(firstLayer, [{ title: 'Bookmark', children: firstLayer }]);

      // Automatically select and show the first item
      if (firstLayer.length > 0) {
        const firstItem = firstLayer[0];
        updateSidebarActiveState([{ title: firstItem.title, children: firstItem.children }]);
        renderBookmarks(firstItem.children, [
          { title: 'Bookmark', children: firstLayer },
          { title: firstItem.title, children: firstItem.children }
        ]);
      }
    })
    .catch(error => {
      console.error('Error loading bookmarks:', error);
      const loadingSpinner = document.getElementById('loading-spinner');
      if (loadingSpinner) loadingSpinner.style.display = 'none';
    });
}

// ==================== Mobile Menu ====================

/**
 * Initialize mobile menu functionality
 */
function initMobileMenu() {
  const openSidebarButton = document.getElementById('open-sidebar-button');
  if (openSidebarButton) {
    openSidebarButton.addEventListener('click', function () {
      const navigation = document.getElementById('navigation');
      const sidebar2 = document.getElementById('sidebar-2');
      if (navigation && sidebar2) {
        var navigationClone = navigation.cloneNode(true);
        sidebar2.appendChild(navigationClone);
      }
    });
  }
}

// ==================== Footer ====================

/**
 * Initialize footer with current year
 */
function initFooter() {
  const yearElement = document.getElementById('currentYear');
  if (yearElement) {
    const currentYear = new Date().getFullYear();
    yearElement.textContent = currentYear;
  }
}

// ==================== Search Event Listeners ====================

/**
 * Initialize search event listeners
 */
function initSearchListeners() {
  const searchInput = document.getElementById('searchInput');
  const searchButton = document.getElementById('searchButton');
  const clearSearchButton = document.getElementById('clearSearchButton');

  if (searchInput) {
    // Search on pressing Enter
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        const query = event.target.value;
        searchBookmarks(query);
      }
    });
  }

  if (searchButton) {
    // Search on button click
    searchButton.addEventListener('click', function () {
      const query = document.getElementById('searchInput').value;
      searchBookmarks(query);
    });
  }

  if (clearSearchButton) {
    clearSearchButton.addEventListener('click', clearSearchResults);
  }
}

// ==================== Initialization ====================

/**
 * Initialize all application components
 */
function initApp() {
  initSidebar();
  initTheme();
  initMobileMenu();
  initFooter();
  initSearchListeners();
  loadBookmarks();
}

// Start the application when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
