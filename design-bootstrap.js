(() => {
    const root = document.documentElement;
    root.setAttribute('data-nav-style', 'horizontal');
    try {
        const navStyle = localStorage.getItem('app_nav_style');
        if (navStyle === 'horizontal' || navStyle === 'sidebar') root.setAttribute('data-nav-style', navStyle);
        const savedDesign = localStorage.getItem('app_design');
        const savedTheme = localStorage.getItem('app_theme');
        document.documentElement.setAttribute(
            'data-design',
            savedDesign === 'new-dashboard' ? 'new-dashboard' : 'current'
        );
        const theme = savedTheme === 'light' ? 'light' : 'dark';
        document.documentElement.style.backgroundColor = theme === 'light' ? '#f4f5f7' : '#0f172a';
        document.documentElement.style.colorScheme = theme;
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
        }
    } catch (error) {
        document.documentElement.setAttribute('data-design', 'current');
    }
})();
