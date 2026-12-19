
import { useEffect, useState } from "react";

import {
  fetchMenuTree,
  fetchAllMenus,
  deleteMenu,
  saveMenuHierarchy,
} from "../../services/menuService";

import MenuForm from "./MenuForm";
import HierarchicalMenuTree from "./HierarchicalMenuTree";

import {
  flattenTree,
  flattenVisibleTree,
  buildTree,
  createHierarchyPayload,
} from "../../features/menu/menuTreeUtils";

// ============================================================
// TREE HELPERS
// ============================================================

const getSubtreeEndIndex = (items, startIndex) => {
  if (startIndex < 0 || startIndex >= items.length) {
    return startIndex;
  }

  const startDepth = items[startIndex].depth;

  let endIndex = startIndex + 1;

  while (
    endIndex < items.length &&
    items[endIndex].depth > startDepth
  ) {
    endIndex++;
  }

  return endIndex;
};


const recomputeFlatHierarchy = (items) => {
  const stack = [];
  const result = [];

  items.forEach((item) => {
    const node = { ...item };

    while (
      stack.length > 0 &&
      stack[stack.length - 1].depth >= node.depth
    ) {
      stack.pop();
    }

    node.parentId =
      node.depth === 0
        ? 0
        : stack.length > 0
          ? stack[stack.length - 1].id
          : 0;

    result.push(node);
    stack.push(node);
  });

  return result;
};


const normalizeOrders = (tree) => {
  tree.forEach((item, index) => {
    item.s_order = index + 1;

    if (item.children?.length) {
      normalizeOrders(item.children);
    }
  });

  return tree;
};


// ============================================================
// MENU MANAGEMENT
// ============================================================

function MenuManagement() {
  const [menus, setMenus] = useState([]);
  const [flatMenus, setFlatMenus] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const [expanded, setExpanded] = useState({});

  const [editingMenu, setEditingMenu] = useState(null);
  const [deletingMenuId, setDeletingMenuId] = useState(null);

  const [savingHierarchy, setSavingHierarchy] = useState(false);

  // ==========================================================
  // LOAD MENUS
  // ==========================================================

  useEffect(() => {
    loadMenus();
  }, []);

  async function loadMenus() {
    try {
      setLoading(true);
      setError("");

      const [treeResponse, flatResponse] = await Promise.all([
        fetchMenuTree(),
        fetchAllMenus(),
      ]);

      if (treeResponse.success && flatResponse.success) {
        setMenus(treeResponse.data);
        setFlatMenus(flatResponse.data);

        // Automatically expand all menus with children.
        const expandedMenus = {};

        const expandAll = (items) => {
          items.forEach((item) => {
            if (item.children?.length > 0) {
              expandedMenus[item.id] = true;
              expandAll(item.children);
            }
          });
        }

        expandAll(treeResponse.data);
        setExpanded(expandedMenus);
      } else {
        setError("Failed to load menus.");
      }
    } catch (err) {
      console.error("Menu API Error:", err);
      setError("Unable to connect to the menu API.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // EXPAND / COLLAPSE
  // ==========================================================

  const toggleExpand = (menuId) => {
    setExpanded((previous) => ({
      ...previous,
      [menuId]: !previous[menuId],
    }));
  };

  const handleExpandAll = () => {
    const expandedMenus = {};

    const expandAll = (items) => {
      items.forEach((item) => {
        if (item.children?.length > 0) {
          expandedMenus[item.id] = true;
          expandAll(item.children);
        }
      });
    };

    expandAll(menus);
    setExpanded(expandedMenus);
  };

  const handleCollapseAll = () => {
    setExpanded({});
  };

  // ==========================================================
  // EDIT
  // ==========================================================

  const handleEdit = (menu) => {
    setDeleteError("");
    setEditingMenu(menu);
  };

  const handleCancelEdit = () => {
    setEditingMenu(null);
  };

  // ==========================================================
  // DELETE
  // ==========================================================

  const handleDelete = async (menu) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${menu.menu_name}"?\n\nIf this menu has child menus, the entire hierarchy will be deleted.\n\nThis action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingMenuId(menu.id);
      setDeleteError("");
      setError("");

      const response = await deleteMenu(menu.id);

      if (response.success) {
        setEditingMenu(null);

        await loadMenus();

        window.alert(response.message);
      }
    } catch (err) {
      console.error("Menu Delete Error:", err);

      const serverMessage = err.response?.data?.message;

      if (serverMessage) {
        setDeleteError(serverMessage);
      } else {
        setDeleteError(
          "Unable to delete menu. Please try again."
        );
      }
    } finally {
      setDeletingMenuId(null);
    }
  };

  // ==========================================================
  // DRAG AND DROP
  // ==========================================================

  const handleDragEnd = async (event) => {
    const { active, over, delta } = event;

    if (!over || active.id === over.id || savingHierarchy) {
      return;
    }

    // Preserve original hierarchy for rollback.
    const originalTree = menus;

    // Flatten the complete tree.
    const originalFlat = flattenTree(menus);

    const activeIndex = originalFlat.findIndex(
      (item) => item.id === active.id
    );

    const overIndex = originalFlat.findIndex(
      (item) => item.id === over.id
    );

    if (activeIndex === -1 || overIndex === -1) {
      return;
    }

    // Find the complete dragged subtree.
    const activeEndIndex = getSubtreeEndIndex(
      originalFlat,
      activeIndex
    );

    const draggedBlock = originalFlat.slice(
      activeIndex,
      activeEndIndex
    );

    const draggedIds = new Set(
      draggedBlock.map((item) => item.id)
    );

    // Prevent moving inside the dragged subtree.
    if (draggedIds.has(over.id)) {
      return;
    }

    // Remove the dragged subtree.
    const remainingFlat = originalFlat.filter(
      (item) => !draggedIds.has(item.id)
    );

    const targetIndex = remainingFlat.findIndex(
      (item) => item.id === over.id
    );

    if (targetIndex === -1) {
      return;
    }

    // Determine insertion position.
    const insertAfter = delta.y > 0;

    let insertionIndex = targetIndex;

    if (insertAfter) {
      insertionIndex = getSubtreeEndIndex(
        remainingFlat,
        targetIndex
      );
    }

    const originalDepth = draggedBlock[0].depth;

    const previousItem =
      insertionIndex > 0
        ? remainingFlat[insertionIndex - 1]
        : null;

    const nextItem =
      insertionIndex < remainingFlat.length
        ? remainingFlat[insertionIndex]
        : null;

    // Determine allowed depth.
    const maxDepth = previousItem
      ? previousItem.depth + 1
      : 0;

    const minDepth = nextItem
      ? nextItem.depth
      : 0;

    let projectedDepth = Math.max(
      0,
      originalDepth + Math.round(delta.x / 24)
    );

    projectedDepth = Math.max(
      minDepth,
      Math.min(projectedDepth, maxDepth)
    );

    // Preserve relative depths of descendants.
    const depthDifference = projectedDepth - originalDepth;

    const adjustedBlock = draggedBlock.map((item) => ({
      ...item,
      depth: item.depth + depthDifference,
    }));

    // Insert dragged subtree.
    const reorderedFlat = [
      ...remainingFlat.slice(0, insertionIndex),
      ...adjustedBlock,
      ...remainingFlat.slice(insertionIndex),
    ];

    // Recalculate parent IDs.
    const normalizedFlat = recomputeFlatHierarchy(
      reorderedFlat
    );

    // Rebuild hierarchical tree.
    const updatedTree = buildTree(normalizedFlat);

    normalizeOrders(updatedTree);

    // Optimistic UI update.
    setMenus(updatedTree);
    setSavingHierarchy(true);

    // Expand destination parent.
    const destinationParentId = normalizedFlat.find(
      (item) => item.id === active.id
    )?.parentId;

    if (destinationParentId && destinationParentId !== 0) {
      setExpanded((previous) => ({
        ...previous,
        [destinationParentId]: true,
      }));
    }

    // Save hierarchy.
    try {
      const payload = createHierarchyPayload(updatedTree);

      await saveMenuHierarchy(payload);

      const flatResponse = await fetchAllMenus();

      if (flatResponse.success) {
        setFlatMenus(flatResponse.data);
      }

      const treeResponse = await fetchMenuTree();

      if (treeResponse.success) {
        setMenus(treeResponse.data);
      }
    } catch (err) {
      console.error("Menu Reorder Error:", err);

      // Restore original hierarchy.
      setMenus(originalTree);

      window.alert(
        err.response?.data?.message ||
        "Unable to save menu hierarchy. Changes have been reverted."
      );
    } finally {
      setSavingHierarchy(false);
    }
  };

  // ==========================================================
  // VISIBLE MENUS
  // ==========================================================

  const visibleMenus = flattenVisibleTree(
    menus,
    expanded
  );
  const treeRows = visibleMenus.map((menu) => ({
    id: menu.id,
    depth: menu.depth,
    name: menu.menu_name,
    subtitle: `Controller: ${menu.controller_name || "-"}`,
    order: menu.s_order,
    status: menu.is_active === 1 ? "Active" : "Inactive",
    statusClass:
      menu.is_active === 1
        ? "menu-status-active"
        : "menu-status-inactive",
    hasChildren: flatMenus.some(
      (item) => Number(item.p_menu_id) === Number(menu.id)
    ),
    source: menu,
  }));

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="menu-management">

      {/* Heading */}
      <div className="menu-management-heading">
        <h2>Admin Menu Management</h2>

        <p>
          Manage the hierarchical menu structure of the CMS.
        </p>
      </div>

      {/* Add / Edit Menu Form */}
      <MenuForm
        menus={flatMenus}
        onMenuCreated={loadMenus}
        editingMenu={editingMenu}
        onCancelEdit={handleCancelEdit}
      />

      {/* Delete Error */}
      {deleteError && (
        <div className="menu-tree-error">
          <p>{deleteError}</p>

          <button
            type="button"
            onClick={() => setDeleteError("")}
          >
            Dismiss
          </button>
        </div>
      )}

      <HierarchicalMenuTree
        rows={treeRows}
        expanded={expanded}
        toggleExpand={toggleExpand}
        onEdit={handleEdit}
        onDelete={handleDelete}
        deletingId={deletingMenuId}
        isBusy={deletingMenuId !== null}
        onDragEnd={handleDragEnd}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
        onRetry={loadMenus}
        isSaving={savingHierarchy}
        loading={loading}
        error={error}
      />
    </div>
  );
}

export default MenuManagement;
