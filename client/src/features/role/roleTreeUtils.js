
/**
 * Role privilege tree utilities.
 * Supports nested menu structures and cascading checkbox selection.
 */

// Extract menu ID from possible menu object shapes
export const getMenuId = (menu) =>
  String(menu?.id ?? menu?.menu_id ?? menu?._id ?? "");

// Extract children from possible tree object shapes
export const getMenuChildren = (menu) =>
  menu?.children ?? menu?.child ?? menu?.submenus ?? [];

// Recursively collect all IDs in a menu tree
export const collectMenuIds = (tree = []) => {
  const ids = [];

  const walk = (nodes) => {
    for (const node of nodes || []) {
      const id = getMenuId(node);

      if (id) ids.push(id);

      walk(getMenuChildren(node));
    }
  };

  walk(tree);
  return ids;
};

// Recursively select or deselect a node and all descendants
export const setNodeAndDescendants = (
  tree,
  targetId,
  checked
) => {
  const result = structuredClone(tree || []);

  const updateDescendants = (node, value) => {
    const id = getMenuId(node);

    if (id) {
      node._selected = value;
    }

    getMenuChildren(node).forEach((child) =>
      updateDescendants(child, value)
    );
  };

  const findAndUpdate = (nodes) => {
    for (const node of nodes || []) {
      if (getMenuId(node) === String(targetId)) {
        updateDescendants(node, checked);
        return true;
      }

      if (findAndUpdate(getMenuChildren(node))) {
        return true;
      }
    }

    return false;
  };

  findAndUpdate(result);
  return result;
};

// Calculate whether parents should be selected based on descendants
export const updateParentSelection = (tree) => {
  const result = structuredClone(tree || []);

  const processNode = (node) => {
    const children = getMenuChildren(node);

    children.forEach(processNode);

    if (children.length > 0) {
      node._selected = children.every(
        (child) => child._selected === true
      );
    }
  };

  result.forEach(processNode);
  return result;
};

// Toggle a node and cascade the selection
export const toggleMenuSelection = (
  tree,
  targetId,
  checked
) => {
  const updatedTree = setNodeAndDescendants(
    tree,
    targetId,
    checked
  );

  return updateParentSelection(updatedTree);
};

// Set all menu items selected or deselected
export const setAllMenuSelection = (tree, checked) => {
  const result = structuredClone(tree || []);

  const walk = (nodes) => {
    for (const node of nodes || []) {
      node._selected = checked;
      walk(getMenuChildren(node));
    }
  };

  walk(result);
  return result;
};

// Get selected menu IDs
export const getSelectedMenuIds = (tree = []) => {
  const selectedIds = [];

  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (node._selected === true) {
        const id = getMenuId(node);

        if (id) selectedIds.push(id);
      }

      walk(getMenuChildren(node));
    }
  };

  walk(tree);
  return selectedIds;
};

// Apply saved privilege IDs to the menu tree
export const applySelectedMenuIds = (
  tree,
  selectedIds = []
) => {
  const selectedSet = new Set(
    selectedIds.map(String)
  );

  const result = structuredClone(tree || []);

  const walk = (nodes) => {
    for (const node of nodes || []) {
      node._selected = selectedSet.has(getMenuId(node));
      walk(getMenuChildren(node));
    }
  };

  walk(result);
  return updateParentSelection(result);
};

// Determine whether all menu items are selected
export const areAllMenusSelected = (tree = []) => {
  const allIds = collectMenuIds(tree);
  const selectedIds = getSelectedMenuIds(tree);

  return allIds.length > 0 && allIds.length === selectedIds.length;
};
