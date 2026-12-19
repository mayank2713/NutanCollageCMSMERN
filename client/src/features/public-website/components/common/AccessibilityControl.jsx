import { useEffect, useState } from "react";

export default function AccessibilityControl({ enlarged, onToggle, language }) {
  const [open, setOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [highlightLinks, setHighlightLinks] = useState(false);

  useEffect(() => {
    const root = document.querySelector(".public-website");
    root?.classList.toggle("public-high-contrast", highContrast);
    root?.classList.toggle("public-highlight-links", highlightLinks);
  }, [highContrast, highlightLinks]);

  const reset = () => {
    if (enlarged) onToggle();
    setHighContrast(false);
    setHighlightLinks(false);
  };

  return (
    <div className={`public-accessibility-control${open ? " is-open" : ""}`}>
      {open && (
        <div className="public-accessibility-panel" role="group" aria-label={language === "en" ? "Accessibility options" : "सुलभता विकल्प"}>
          <button type="button" aria-pressed={enlarged} onClick={onToggle}>
            <i className="fa fa-font" aria-hidden="true" />
            {language === "en" ? "Text size" : "पाठ का आकार"}
            <span>{enlarged ? "A−" : "A+"}</span>
          </button>
          <button type="button" aria-pressed={highContrast} onClick={() => setHighContrast((value) => !value)}>
            <i className="fa fa-adjust" aria-hidden="true" />
            {language === "en" ? "High contrast" : "उच्च कंट्रास्ट"}
          </button>
          <button type="button" aria-pressed={highlightLinks} onClick={() => setHighlightLinks((value) => !value)}>
            <i className="fa fa-link" aria-hidden="true" />
            {language === "en" ? "Highlight links" : "लिंक हाइलाइट करें"}
          </button>
          <button type="button" onClick={reset}>
            <i className="fa fa-undo" aria-hidden="true" />
            {language === "en" ? "Reset" : "रीसेट"}
          </button>
        </div>
      )}
      <button
        className="public-accessibility-toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <i className="fa fa-universal-access" aria-hidden="true" />
        {language === "en" ? "Accessibility" : "सुलभता"}
        <i className={`fa fa-chevron-${open ? "down" : "up"}`} aria-hidden="true" />
      </button>
    </div>
  );
}
