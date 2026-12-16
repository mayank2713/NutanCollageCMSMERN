
/**
 * Flatten a hierarchical menu tree.
 * Preserves menu data and adds parentId and depth.
 */
export const flattenTree = (items, parentId = 0, depth = 0) => {
  return items.reduce((result, item) => {
    const { children = [], ...rest } = item;

    result.push({
      ...rest,
      parentId,
      depth,
    });

    if (children.length > 0) {
      result.push(...flattenTree(children, item.id, depth + 1));
    }

    return result;
  }, []);
};


/**
 * Flatten only currently visible menus.
 * Children of collapsed menus are excluded.
 */
export const flattenVisibleTree = (items, expanded, depth = 0, parentId = 0) => {
  const result = [];

  items.forEach((item) => {
    const { children = [], ...rest } = item;

    result.push({
      ...rest,
      parentId,
      depth,
    });

    if (children.length > 0 && expanded[item.id]) {
      result.push(
        ...flattenVisibleTree(
          children,
          expanded,
          depth + 1,
          item.id
        )
      );
    }
  });

  return result;
};


/**
 * Convert flat menu data back into a hierarchical tree.
 * Items must contain parentId.
 */
export const buildTree = (items) => {
  const nodeMap = new Map();
  const roots = [];

  items.forEach((item) => {
    nodeMap.set(item.id, {
      ...item,
      children: [],
    });
  });

  items.forEach((item) => {
    const node = nodeMap.get(item.id);

    if (item.parentId === null || item.parentId === 0) {
      roots.push(node);
    } else {
      const parent = nodeMap.get(item.parentId);

      if (parent) {
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    }
  });

  return roots;
};


/**
 * Move an item in a flat array.
 */
export const moveItem = (items, fromIndex, toIndex) => {
  const result = [...items];

  const [movedItem] = result.splice(fromIndex, 1);

  if (!movedItem) {
    return items;
  }

  result.splice(toIndex, 0, movedItem);

  return result;
};


/**
 * Get descendants of a menu from a flat list.
 */
export const getDescendantIds = (items, parentId) => {
  const descendants = [];

  const children = items.filter(
    (item) => item.parentId === parentId
  );

  children.forEach((child) => {
    descendants.push(child.id);

    descendants.push(
      ...getDescendantIds(items, child.id)
    );
  });

  return descendants;
};


/**
 * Prevent a menu from being placed inside itself
 * or any of its descendants.
 */
export const isInvalidParent = (items, menuId, newParentId) => {
  if (newParentId === null || newParentId === 0) {
    return false;
  }

  if (menuId === newParentId) {
    return true;
  }

  return getDescendantIds(items, menuId).includes(newParentId);
};


/**
 * Generate the complete backend hierarchy payload.
 */
export const createHierarchyPayload = (tree) => {
  const payload = [];

  const traverse = (items, parentId = 0) => {
    items.forEach((item, index) => {
      payload.push({
        id: item.id,
        p_menu_id: parentId,
        s_order: index + 1,
      });

      if (item.children?.length) {
        traverse(item.children, item.id);
      }
    });
  };

  traverse(tree);

  return payload;
};


/**
 * Find a menu recursively in a tree.
 */
export const findMenuById = (items, menuId) => {
  for (const item of items) {
    if (item.id === menuId) {
      return item;
    }

    if (item.children?.length) {
      const found = findMenuById(item.children, menuId);

      if (found) {
        return found;
      }
    }
  }

  return null;
};


/**
 * Calculate the projected depth while dragging.
 *
 * The horizontal movement controls nesting.
 * The previous and next items limit valid nesting.
 */
export const getProjection = ({
  items,
  activeId,
  overId,
  horizontalDelta,
  indentWidth = 24,
}) => {
  const activeIndex = items.findIndex(
    (item) => item.id === activeId
  );

  const overIndex = items.findIndex(
    (item) => item.id === overId
  );

  if (activeIndex === -1 || overIndex === -1) {
    return null;
  }

  const reorderedItems = moveItem(
    items,
    activeIndex,
    overIndex
  );

  const activeItem = reorderedItems[overIndex];

  const previousItem = reorderedItems[overIndex - 1];
  const nextItem = reorderedItems[overIndex + 1];

  const proposedDepth =
    activeItem.depth +
    Math.round(horizontalDelta / indentWidth);

  const maxDepth = previousItem
    ? previousItem.depth + 1
    : 0;

  const minDepth = nextItem
    ? nextItem.depth
    : 0;

  const projectedDepth = Math.max(
    minDepth,
    Math.min(proposedDepth, maxDepth)
  );

  let parentId = 0;

  if (projectedDepth > 0 && previousItem) {
    if (previousItem.depth === projectedDepth - 1) {
      parentId = previousItem.id;
    } else if (previousItem.depth >= projectedDepth) {
      for (let i = overIndex - 1; i >= 0; i--) {
        if (reorderedItems[i].depth === projectedDepth - 1) {
          parentId = reorderedItems[i].id;
          break;
        }
      }
    }
  }

  return {
    activeIndex,
    overIndex,
    projectedDepth,
    parentId,
    reorderedItems,
  };
};


/**
 * Apply projected depth and parent information
 * to a reordered flat list.
 */
export const applyProjection = (
  items,
  activeId,
  projectedDepth,
  parentId
) => {
  return items.map((item) => {
    if (item.id === activeId) {
      return {
        ...item,
        depth: projectedDepth,
        parentId,
      };
    }

    return item;
  });
};
