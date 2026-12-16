
import React from "react";
import {
  getMenuId,
  getMenuChildren,
  toggleMenuSelection,
  setAllMenuSelection,
  areAllMenusSelected,
  getSelectedMenuIds,
} from "./roleTreeUtils";

const PrivilegeTree = ({
  tree = [],
  onChange,
  expandedIds = [],
  onExpandedChange,
}) => {
  const expandedSet = new Set(expandedIds.map(String));

  const handleToggle = (menuId, checked) => {
    const updatedTree = toggleMenuSelection(
      tree,
      menuId,
      checked
    );

    onChange?.(updatedTree);
  };

  const handleSelectAll = (checked) => {
    const updatedTree = setAllMenuSelection(tree, checked);
    onChange?.(updatedTree);
  };

  const toggleExpand = (menuId) => {
    const id = String(menuId);

    const updated = expandedSet.has(id)
      ? expandedIds.filter((item) => String(item) !== id)
      : [...expandedIds, id];

    onExpandedChange?.(updated);
  };

  const renderNode = (node, level = 0) => {
    const id = getMenuId(node);
    const children = getMenuChildren(node);
    const hasChildren = children.length > 0;
    const isExpanded = expandedSet.has(id);

    return (
      <div className="privilege-node" key={id}>
        <div
          className="privilege-node-row"
          style={{ paddingLeft: `${level * 24}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              className="privilege-expand-btn"
              onClick={() => toggleExpand(id)}
              aria-label={isExpanded ? "Collapse menu" : "Expand menu"}
            >
              {isExpanded ? "−" : "+"}
            </button>
          ) : (
            <span className="privilege-expand-placeholder" />
          )}

          <label className="privilege-checkbox-label">
            <input
              type="checkbox"
              checked={node._selected === true}
              onChange={(event) =>
                handleToggle(id, event.target.checked)
              }
            />

            <span className="privilege-menu-name">
              {node.menu_name ??
                node.name ??
                node.title ??
                "Unnamed Menu"}
            </span>
          </label>
        </div>

        {hasChildren && isExpanded && (
          <div className="privilege-children">
            {children.map((child) =>
              renderNode(child, level + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  const allSelected = areAllMenusSelected(tree);
  const selectedIds = getSelectedMenuIds(tree);

  return (
    <div className="privilege-tree-container">
      <div className="privilege-tree-toolbar">
        <label className="privilege-select-all">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(event) =>
              handleSelectAll(event.target.checked)
            }
          />

          <span>
            {allSelected ? "Uncheck All" : "Check All"}
          </span>
        </label>

        <span className="privilege-selection-count">
          {selectedIds.length} selected
        </span>
      </div>

      <div className="privilege-tree">
        {tree.length > 0 ? (
          tree.map((node) => renderNode(node))
        ) : (
          <div className="privilege-empty">
            No menu items available.
          </div>
        )}
      </div>
    </div>
  );
};

export default PrivilegeTree;
