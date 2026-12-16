
function Button({
  children,
  variant = "primary",
  size = "medium",
  type,
  onClick,
  disabled = false,
  loading = false,
  icon = null,
  className = "",
}) {
  const buttonType = type || (onClick ? "button" : "submit");

  return (
    <button
      type={buttonType}
      className={`cms-button cms-button-${variant} cms-button-${size} ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading && <span className="cms-button-spinner" />}

      {!loading && icon && (
        <span className="cms-button-icon">{icon}</span>
      )}

      <span className="cms-button-content">{children}</span>
    </button>
  );
}

export default Button;
