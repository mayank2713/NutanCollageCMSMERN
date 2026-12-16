
function ModulePageHeader({ title, description, actions }) {
  return (
    <div className="module-header">
      <div className="module-header-main">
        <h1>{title}</h1>

        {description && <p>{description}</p>}
      </div>

      {actions && (
        <div className="module-header-actions">
          {actions}
        </div>
      )}
    </div>
  );
}

export default ModulePageHeader;
