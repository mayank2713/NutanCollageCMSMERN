# NutanCollegeCMS — Logo Settings Data Flow

1. **Admin CMS Logo:** `comm_settings.admin_logo` → `/uploads/logo/<filename>` → `Sidebar.jsx` (`object-fit: contain`, fallback `/logo.png`).
2. **Public Header Logo:** `comm_settings.logo` → `PublicHeader.jsx` (independent).
3. **Public Footer Logo:** `comm_settings.favicon` → `PublicFooter.jsx` (independent).
