# NutanCollegeCMS — Modern Tree Design Implementation

- **Node Connectors:** Added `.menu-tree-connector` with CSS vertical (`::before`) and horizontal (`::after`) connector lines for nested child nodes (`row.depth > 0`).
- **Modern Controls & Icons:** Replaced plain text arrows/handles with `lucide-react` icons (`GripVertical`, `ChevronRight`, `Folder`, `FileText`), rounded toggle button with smooth 90° rotation, and distinct `.menu-tree-root` / `.menu-tree-child` / `.is-dragging` states.
- **Preserved:** 100% of `@dnd-kit` drag-and-drop, `row.id`, `row.order`, `toggleExpand`, `onEdit`, `onDelete`, and backend API payloads.
