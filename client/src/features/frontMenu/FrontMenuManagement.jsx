import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import {
  fetchFrontMenus,
  deleteFrontMenu,
  saveFrontMenuHierarchy,
} from "../../services/frontMenuService";
import HierarchicalMenuTree from "../menu/HierarchicalMenuTree";
import "../../styles/front-menu.css";
import { buildTree, flattenTree, flattenVisibleTree } from "../menu/menuTreeUtils";

const LOCATIONS = [
  { id: 1, label: "Top Menu", path: "/admin/menu/15" },
  { id: 3, label: "Side Menu", path: "/admin/menu/26" },
  { id: 2, label: "Bottom/Footer Menu", path: "/admin/menu/16" },
];

const CONTENT_TYPES = {
  1: "Page",
  2: "Module",
  3: "Custom Link",
  4: "Custom HTML",
};

const getSubtreeEndIndex = (items, startIndex) => {
  const startDepth = items[startIndex]?.depth;
  if (startDepth === undefined) return startIndex;

  let endIndex = startIndex + 1;
  while (endIndex < items.length && items[endIndex].depth > startDepth) {
    endIndex += 1;
  }
  return endIndex;
};

const recomputeParents = (items) => {
  const stack = [];
  return items.map((item) => {
    while (stack.length && stack[stack.length - 1].depth >= item.depth) {
      stack.pop();
    }

    const parentId = item.depth === 0
      ? 0
      : (stack[stack.length - 1]?.id || 0);
    const next = { ...item, parentId };
    stack.push(next);
    return next;
  });
};

const normalizeOrders = (items, order = { value: 0 }) => {
  items.forEach((item) => {
    item.s_order = ++order.value;
    if (item.children?.length) normalizeOrders(item.children, order);
  });
  return items;
};

function FrontMenuManagement({ initialLocation = 1 }) {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const location = initialLocation;
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expanded, setExpanded] = useState({});

  const loadMenus = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetchFrontMenus(location);
      const rows = response.data || [];
      setMenus(rows);

      const nextExpanded = {};
      const collect = (items) => {
        items.forEach((item) => {
          if (item.children.length) {
            nextExpanded[item.id] = true;
            collect(item.children);
          }
        });
      };
      const tree = buildTree(
        rows
          .map((item) => ({
            ...item,
            id: Number(item.id),
            parentId: Number(item.parent_id || 0),
            s_order: Number(item.menu_order || 1),
            menu_name: item.title_en,
          }))
          .sort((a, b) => a.s_order - b.s_order)
      );
      collect(tree);
      setExpanded(nextExpanded);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Front Menu.");
    } finally {
      setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    const routeNotice = routeLocation.state?.notice;
    if (!routeNotice) return;

    void Promise.resolve().then(() => {
      setNotice(routeNotice);
      navigate(routeLocation.pathname, { replace: true, state: null });
    });
  }, [navigate, routeLocation.pathname, routeLocation.state]);

  useEffect(() => {
    void Promise.resolve().then(loadMenus);
  }, [loadMenus]);

  const menuTree = useMemo(() => {
    const sortedMenus = menus
      .map((item) => ({
        ...item,
        id: Number(item.id),
        parentId: Number(item.parent_id || 0),
        s_order: Number(item.menu_order || 1),
        menu_name: item.title_en,
      }))
      .sort((a, b) => a.s_order - b.s_order);
    return buildTree(sortedMenus);
  }, [menus]);

  const knownMenuIds = useMemo(
    () => new Set(menus.map((item) => Number(item.id))),
    [menus]
  );
  const representedMenuIds = useMemo(
    () => new Set(flattenTree(menuTree).map((item) => Number(item.id))),
    [menuTree]
  );
  const orphanedMenus = useMemo(
    () => menus.filter(
      (item) =>
        Number(item.parent_id || 0) !== 0 &&
        !knownMenuIds.has(Number(item.parent_id))
    ),
    [menus, knownMenuIds]
  );
  const unreachableMenus = useMemo(
    () => menus.filter((item) => !representedMenuIds.has(Number(item.id))),
    [menus, representedMenuIds]
  );

  const visibleMenus = useMemo(
    () => flattenVisibleTree(menuTree, expanded),
    [menuTree, expanded]
  );

  const treeRows = [
    ...visibleMenus.map((item) => ({
      id: item.id,
      depth: item.depth,
      name: item.title_en,
      subtitle: orphanedMenus.some((menu) => Number(menu.id) === Number(item.id))
        ? `Missing parent menu ${item.parent_id}; existing relationship retained`
        : item.title_hi
          ? `Hindi: ${item.title_hi}`
          : "Front Menu entry",
      order: item.menu_order,
      status: CONTENT_TYPES[item.page_module_link] || "Unknown type",
      statusClass: "menu-status-active",
      deleteDisabled: Number(item.id) === 1,
      hasChildren: Boolean(item.children?.length) || menus.some(
        (child) => Number(child.parent_id || 0) === Number(item.id)
      ),
      source: item,
    })),
    ...unreachableMenus.map((item) => ({
      id: Number(item.id),
      depth: 0,
      name: item.title_en,
      subtitle: `Unreachable parent relationship (ID ${item.parent_id}); edit to repair`,
      order: item.menu_order,
      status: CONTENT_TYPES[item.page_module_link] || "Unknown type",
      statusClass: "menu-status-active",
      deleteDisabled: Number(item.id) === 1,
      hasChildren: menus.some(
        (child) => Number(child.parent_id || 0) === Number(item.id)
      ),
      source: item,
    })),
  ];

  const toggleExpand = (menuId) => {
    setExpanded((previous) => ({
      ...previous,
      [menuId]: !previous[menuId],
    }));
  };

  const handleExpandAll = () => {
    const next = {};
    const collect = (items) => {
      items.forEach((item) => {
        if (item.children?.length) {
          next[item.id] = true;
          collect(item.children);
        }
      });
    };
    collect(menuTree);
    setExpanded(next);
  };

  const handleDelete = async (menu) => {
    if (Number(menu.id) === 1) {
      setError("The Home menu is protected and cannot be deleted.");
      return;
    }

    if (!window.confirm(`Delete "${menu.title_en}" and all its child menu entries?`)) {
      return;
    }

    try {
      setDeletingId(menu.id);
      setError("");
      setNotice("");
      const response = await deleteFrontMenu(menu.id);
      setNotice(response.message || "Menu deleted successfully.");
      await loadMenus();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete menu.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over, delta } = event;
    if (!over || active.id === over.id || saving) return;

    const originalFlat = flattenTree(menuTree);
    const activeIndex = originalFlat.findIndex((item) => item.id === active.id);
    const overIndex = originalFlat.findIndex((item) => item.id === over.id);
    if (activeIndex < 0 || overIndex < 0) return;

    const draggedEnd = getSubtreeEndIndex(originalFlat, activeIndex);
    const draggedBlock = originalFlat.slice(activeIndex, draggedEnd);
    const draggedIds = new Set(draggedBlock.map((item) => item.id));
    if (draggedIds.has(over.id)) return;

    const remaining = originalFlat.filter((item) => !draggedIds.has(item.id));
    const targetIndex = remaining.findIndex((item) => item.id === over.id);
    if (targetIndex < 0) return;

    const insertAfter = delta.y > 0;
    const insertionIndex = insertAfter
      ? getSubtreeEndIndex(remaining, targetIndex)
      : targetIndex;
    const previous = remaining[insertionIndex - 1];
    const next = remaining[insertionIndex];
    const minimumDepth = next?.depth ?? 0;
    const maximumDepth = previous ? previous.depth + 1 : 0;
    const originalDepth = draggedBlock[0].depth;
    const proposedDepth = originalDepth + Math.round(delta.x / 24);
    const projectedDepth = Math.max(
      minimumDepth,
      Math.min(proposedDepth, maximumDepth)
    );
    const depthChange = projectedDepth - originalDepth;
    const adjustedBlock = draggedBlock.map((item) => ({
      ...item,
      depth: Math.max(0, item.depth + depthChange),
    }));

    const reordered = [
      ...remaining.slice(0, insertionIndex),
      ...adjustedBlock,
      ...remaining.slice(insertionIndex),
    ];
    const updatedTree = normalizeOrders(buildTree(recomputeParents(reordered)));
    const orphanParentById = new Map(
      orphanedMenus.map((item) => [Number(item.id), Number(item.parent_id)])
    );
    const updatedMenus = [
      ...flattenTree(updatedTree).map((item) => ({
        ...item,
        parent_id:
          item.id !== Number(active.id) && orphanParentById.has(Number(item.id))
            ? orphanParentById.get(Number(item.id))
            : item.parentId,
        menu_order: item.s_order,
      })),
      ...unreachableMenus,
    ];
    setMenus(updatedMenus);
    setNotice("Hierarchy changed. Select Save All Menu to persist.");

    const destinationParentId = updatedMenus.find(
      (item) => Number(item.id) === Number(active.id)
    )?.parent_id;
    if (destinationParentId) {
      setExpanded((previousState) => ({
        ...previousState,
        [destinationParentId]: true,
      }));
    }
  };

  const saveHierarchy = async () => {
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const payload = [];
      let menuOrder = 0;
      const traverse = (items, parentId = 0) => {
        items.forEach((item) => {
          menuOrder += 1;
          const existingParentId = Number(item.parent_id || 0);
          const savedParentId =
            parentId ||
            (existingParentId && !knownMenuIds.has(existingParentId)
              ? existingParentId
              : 0);
          payload.push({
            id: Number(item.id),
            parentID: savedParentId,
            parent_id: savedParentId,
            menu_order: menuOrder,
          });
          traverse(item.children || [], Number(item.id));
        });
      };
      traverse(menuTree);
      const response = await saveFrontMenuHierarchy(payload);
      setNotice(response.message || "Data successfully updated.");
      await loadMenus();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save menu hierarchy.");
    } finally {
      setSaving(false);
    }
  };

  const addPath = location === 2
    ? "/admin/front-menu/footer/new"
    : location === 3
      ? "/admin/front-menu/side/new"
      : "/admin/front-menu/top/new";
  const locationLabel =
    LOCATIONS.find((item) => item.id === location)?.label || "Front Menu";

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title={`${locationLabel} Management`}
        description="Manage the public website navigation hierarchy and its linked content."
        actions={<Button onClick={() => navigate(addPath)}>Add Menu</Button>}
      />

      <nav className="front-menu-tabs" aria-label="Front Menu locations">
        {LOCATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={location === item.id ? "active" : ""}
            aria-current={location === item.id ? "page" : undefined}
            onClick={() => {
              setNotice("");
              navigate(item.path);
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {notice && <div className="front-menu-alert success" role="status">{notice}</div>}

      <div className="front-menu-tree-actions">
        <Button
          variant="secondary"
          onClick={saveHierarchy}
          loading={saving}
          disabled={
            loading || menus.length === 0 || unreachableMenus.length > 0
          }
        >
          Save All Menu
        </Button>
      </div>

      {orphanedMenus.length > 0 && (
        <div className="front-menu-alert warning" role="status">
          {orphanedMenus.length} menu record(s) reference a missing parent. Their
          existing relationships will be preserved until you choose a valid
          parent in Edit.
        </div>
      )}
      {unreachableMenus.length > 0 && (
        <div className="front-menu-alert error" role="alert">
          Some menu records could not be placed in the tree because their
          relationships contain a cycle. Correct those entries before saving
          the hierarchy.
        </div>
      )}

      <HierarchicalMenuTree
        rows={treeRows}
        expanded={expanded}
        toggleExpand={toggleExpand}
        onEdit={(item) => navigate(`/admin/front-menu/${item.id}/edit`)}
        onDelete={handleDelete}
        deletingId={deletingId}
        isBusy={deletingId !== null || saving}
        onDragEnd={handleDragEnd}
        onExpandAll={handleExpandAll}
        onCollapseAll={() => setExpanded({})}
        isSaving={saving}
        loading={loading}
        error={error}
        onRetry={loadMenus}
        emptyMessage={`No ${locationLabel.toLowerCase()} records found.`}
        headerName={locationLabel}
        orderLabel="Order"
        statusLabel="Content Type"
      />
    </ModulePageLayout>
  );
}

export default FrontMenuManagement;
