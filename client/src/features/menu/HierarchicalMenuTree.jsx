import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronRight,
  FileText,
  Folder,
  GripVertical,
} from "lucide-react";
import "../../styles/menu-management.css";

function SortableMenuRow({
  row,
  expanded,
  toggleExpand,
  onEdit,
  onDelete,
  deletingId,
  isBusy,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="menu-tree-node">
      <div
        className={`menu-tree-row ${row.depth === 0 ? "menu-tree-root" : "menu-tree-child"} ${isDragging ? "is-dragging" : ""}`}
        data-level={row.depth}
        style={{ "--tree-depth": row.depth }}
      >
        <div
          className="menu-tree-name"
          style={{ paddingLeft: `${row.depth * 28}px` }}
        >
          {row.depth > 0 && <span className="menu-tree-connector" aria-hidden="true" />}
          <button
            type="button"
            className="menu-tree-drag-handle"
            {...attributes}
            {...listeners}
            title="Drag to reorder or change parent"
            aria-label={`Drag ${row.name}`}
          >
            <GripVertical size={15} />
          </button>
          {row.hasChildren ? (
            <button
              type="button"
              className={`menu-tree-toggle ${expanded[row.id] ? "is-expanded" : ""}`}
              onClick={() => toggleExpand(row.id)}
              title={expanded[row.id] ? "Collapse submenu" : "Expand submenu"}
              aria-label={expanded[row.id] ? "Collapse submenu" : "Expand submenu"}
              aria-expanded={Boolean(expanded[row.id])}
            >
              <ChevronRight size={14} />
            </button>
          ) : (
            <span className="menu-tree-leaf-icon" aria-hidden="true">
              <FileText size={14} />
            </span>
          )}
          {row.hasChildren && (
            <span className="menu-tree-folder-icon" aria-hidden="true">
              <Folder size={15} />
            </span>
          )}
          <div className="menu-tree-details">
            <span className="menu-tree-title">{row.name || "Unnamed Menu"}</span>
            <span className="menu-tree-controller">{row.subtitle || "—"}</span>
          </div>
        </div>
        <div className="menu-tree-status">
          <span className={`menu-status-badge ${row.statusClass || "menu-status-active"}`}>
            {row.status || "—"}
          </span>
        </div>
        <div className="menu-tree-actions">
          {onEdit && (
            <button
              type="button"
              className="menu-tree-edit-button"
              onClick={() => onEdit(row.source)}
              disabled={isBusy}
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="menu-tree-delete-button"
              onClick={() => onDelete(row.source)}
              disabled={isBusy || row.deleteDisabled}
            >
              {deletingId === row.id ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function HierarchicalMenuTree({
  rows,
  expanded,
  toggleExpand,
  onEdit,
  onDelete,
  deletingId = null,
  isBusy = false,
  onDragEnd,
  onExpandAll,
  onCollapseAll,
  onRetry,
  isSaving = false,
  loading = false,
  error = "",
  emptyMessage = "No menus found.",
  headerName = "Menu Name",
  orderLabel = "Order",
  statusLabel = "Status",
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  return (
    <div className="menu-tree-card">
      {(onExpandAll || onCollapseAll) && (
        <div className="menu-tree-controls">
          {onExpandAll && (
            <button
              type="button"
              onClick={onExpandAll}
              className="menu-tree-edit-button"
            >
              Expand All
            </button>
          )}
          {onCollapseAll && (
            <button
              type="button"
              onClick={onCollapseAll}
              className="menu-tree-delete-button"
            >
              Collapse All
            </button>
          )}
        </div>
      )}

      {isSaving && (
        <div className="menu-tree-message" role="status">
          Saving menu hierarchy...
        </div>
      )}

      <div className="menu-tree-header">
        <div className="menu-tree-header-name">{headerName}</div>
        <div className="menu-tree-header-status">{statusLabel}</div>
        <div className="menu-tree-header-actions">Actions</div>
      </div>

      {loading ? (
        <div className="menu-tree-message" role="status">Loading menus...</div>
      ) : error ? (
        <div className="menu-tree-error" role="alert">
          <p>{error}</p>
          {onRetry && (
            <button
              className="menu-tree-retry"
              type="button"
              onClick={onRetry}
            >
              Retry
            </button>
          )}
        </div>
      ) : rows.length === 0 ? (
        <div className="menu-tree-message">{emptyMessage}</div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={rows.map((row) => row.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="menu-tree-list">
              {rows.map((row) => (
                <SortableMenuRow
                  key={row.id}
                  row={row}
                  expanded={expanded}
                  toggleExpand={toggleExpand}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  deletingId={deletingId}
                  isBusy={isBusy}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

export default HierarchicalMenuTree;
